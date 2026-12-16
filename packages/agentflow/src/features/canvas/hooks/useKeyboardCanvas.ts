import { useCallback, useEffect, useRef, useState } from 'react'

import type { FlowDataCallback, FlowEdge, FlowNode } from '@/core/types'
import {
    canExecuteCanvasKeyboardMutation,
    computeArrowNudgeDelta,
    computeStaggeredPosition,
    hasOpenModalDialog,
    isEditableOrOverlayTarget
} from '@/core/utils'
import { useAgentflowContext } from '@/infrastructure/store'

const UNDO_TIMEOUT_MS = 8000
const NUDGE_DEBOUNCE_MS = 250

export interface UndoSnapshot {
    nodes: FlowNode[]
    edges: FlowEdge[]
    label: string
}

export interface UseKeyboardCanvasProps {
    nodes: FlowNode[]
    edges: FlowEdge[]
    readOnly?: boolean
    containerRef: React.RefObject<HTMLDivElement | null>
    setLocalNodes: React.Dispatch<React.SetStateAction<FlowNode[]>>
    setLocalEdges: React.Dispatch<React.SetStateAction<FlowEdge[]>>
    onAddNode: (nodeType: string, position?: { x: number; y: number }) => FlowNode | undefined
    onOpenEditNode: (nodeId: string) => void
    onFlowChange?: FlowDataCallback
}

/**
 * Fail-closed keyboard canvas authoring hook for Agentflow:
 * - Delete-only removal (Backspace is a no-op) with 8-second Undo snapshot
 * - Arrow (16px) and Shift+Arrow (64px) nudging with 250ms debounce & keyup/blur flush
 * - Enter to edit selected node, C to open ConnectNodeDialog, ? to toggle shortcuts popover
 * - Viewport-centered staggered keyboard node insertion with focus handoff
 */
export function useKeyboardCanvas({
    nodes,
    edges,
    readOnly = false,
    containerRef,
    setLocalNodes,
    setLocalEdges,
    onAddNode,
    onOpenEditNode,
    onFlowChange
}: UseKeyboardCanvasProps) {
    const { state, setDirty } = useAgentflowContext()

    const [undoState, setUndoState] = useState<UndoSnapshot | null>(null)
    const [connectSourceNodeId, setConnectSourceNodeId] = useState<string | null>(null)
    const [shortcutsOpen, setShortcutsOpen] = useState(false)
    const [liveAnnouncement, setLiveAnnouncement] = useState('')
    const [alertAnnouncement, setAlertAnnouncement] = useState('')

    const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const nudgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const pendingNudgeRef = useRef<{ nodes: FlowNode[]; label: string; x: number; y: number } | null>(null)
    const insertionCountRef = useRef(0)
    const lastConnectSourceRef = useRef<string | null>(null)

    const onFlowChangeRef = useRef(onFlowChange)
    onFlowChangeRef.current = onFlowChange

    const edgesRef = useRef(edges)
    edgesRef.current = edges

    const getViewport = useCallback(() => {
        return state.reactFlowInstance?.getViewport() || { x: 0, y: 0, zoom: 1 }
    }, [state.reactFlowInstance])

    const clearUndoTimer = useCallback(() => {
        if (undoTimerRef.current) {
            clearTimeout(undoTimerRef.current)
            undoTimerRef.current = null
        }
    }, [])

    const clearNudgeTimer = useCallback(() => {
        if (nudgeTimerRef.current) {
            clearTimeout(nudgeTimerRef.current)
            nudgeTimerRef.current = null
        }
    }, [])

    const flushPendingNudge = useCallback(() => {
        clearNudgeTimer()
        const pending = pendingNudgeRef.current
        if (!pending) return

        pendingNudgeRef.current = null
        setDirty(true)
        onFlowChangeRef.current?.({
            nodes: pending.nodes,
            edges: edgesRef.current,
            viewport: getViewport()
        })
        setLiveAnnouncement(`${pending.label} moved to x ${Math.round(pending.x)}, y ${Math.round(pending.y)}`)
    }, [clearNudgeTimer, setDirty, getViewport])

    useEffect(() => {
        return () => {
            clearUndoTimer()
            clearNudgeTimer()
        }
    }, [clearUndoTimer, clearNudgeTimer])

    const handleCloseUndoSnackbar = useCallback(() => {
        clearUndoTimer()
        setUndoState(null)
    }, [clearUndoTimer])

    const handleUndoDelete = useCallback(() => {
        if (!undoState || readOnly) return

        clearUndoTimer()
        setLocalNodes(undoState.nodes)
        setLocalEdges(undoState.edges)
        setDirty(true)
        onFlowChangeRef.current?.({
            nodes: undoState.nodes,
            edges: undoState.edges,
            viewport: getViewport()
        })
        setUndoState(null)
        setLiveAnnouncement(`Restored ${undoState.label}`)
    }, [undoState, readOnly, clearUndoTimer, setLocalNodes, setLocalEdges, setDirty, getViewport])

    const openConnectDialog = useCallback(
        (nodeId: string) => {
            if (readOnly) return
            lastConnectSourceRef.current = nodeId
            setConnectSourceNodeId(nodeId)
        },
        [readOnly]
    )

    const closeConnectDialog = useCallback(() => {
        const restoreId = lastConnectSourceRef.current
        setConnectSourceNodeId(null)
        if (restoreId && containerRef.current) {
            requestAnimationFrame(() => {
                const target = containerRef.current?.querySelector<HTMLElement>(`[data-node-id="${restoreId}"]`)
                target?.focus()
            })
        }
    }, [containerRef])

    const toggleShortcuts = useCallback(() => {
        setShortcutsOpen((prev) => !prev)
    }, [])

    const closeShortcuts = useCallback(() => {
        setShortcutsOpen(false)
    }, [])

    const focusNodeOrAddButton = useCallback(
        (nodeId?: string) => {
            requestAnimationFrame(() => {
                const container = containerRef.current
                if (!container) return
                if (nodeId) {
                    const nodeEl = container.querySelector<HTMLElement>(`[data-node-id="${nodeId}"]`)
                    if (nodeEl) {
                        nodeEl.focus()
                        return
                    }
                }
                const addBtn = container.querySelector<HTMLElement>('[data-testid="add-nodes-button"]')
                addBtn?.focus()
            })
        },
        [containerRef]
    )

    const handleKeyboardAddNode = useCallback(
        (nodeType: string) => {
            if (readOnly) return undefined

            let center = { x: 200, y: 200 }
            const container = containerRef.current
            if (container && state.reactFlowInstance?.screenToFlowPosition) {
                const rect = container.getBoundingClientRect()
                if (rect.width > 0 && rect.height > 0) {
                    center = state.reactFlowInstance.screenToFlowPosition({
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2
                    })
                }
            }

            const position = computeStaggeredPosition(center, insertionCountRef.current)
            insertionCountRef.current += 1

            const created = onAddNode(nodeType, position)
            if (created) {
                setLiveAnnouncement(`Added ${created.data.label || created.id} node`)
                focusNodeOrAddButton(created.id)
            }
            return created
        },
        [readOnly, containerRef, state.reactFlowInstance, onAddNode, focusNodeOrAddButton]
    )

    const handleCanvasKeyDown = useCallback(
        (event: KeyboardEvent | React.KeyboardEvent<HTMLDivElement>) => {
            // Undo shortcut (Ctrl+Z / Cmd+Z) when delete undo snapshot is active
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
                if (
                    !readOnly &&
                    undoState &&
                    !isEditableOrOverlayTarget(event.target) &&
                    !hasOpenModalDialog(containerRef.current?.ownerDocument)
                ) {
                    event.preventDefault()
                    handleUndoDelete()
                }
                return
            }

            // Toggle keyboard shortcuts popover with '?'
            if (event.key === '?' && !isEditableOrOverlayTarget(event.target) && !hasOpenModalDialog(containerRef.current?.ownerDocument)) {
                event.preventDefault()
                toggleShortcuts()
                return
            }

            if (
                !canExecuteCanvasKeyboardMutation({
                    readOnly,
                    key: event.key,
                    repeat: event.repeat,
                    target: event.target,
                    container: containerRef.current
                })
            ) {
                return
            }

            const selectedNodes = nodes.filter((n) => n.selected)
            const selectedEdges = edges.filter((e) => e.selected)

            // Delete-only removal with Undo snapshot
            if (event.key === 'Delete') {
                if (selectedNodes.length === 0 && selectedEdges.length === 0) return

                event.preventDefault()
                const deletedNodeIds = new Set(selectedNodes.map((n) => n.id))
                const deletedEdgeIds = new Set(selectedEdges.map((e) => e.id))

                const firstDeletedIdx = nodes.findIndex((n) => deletedNodeIds.has(n.id))
                const remainingNodes = nodes.filter((n) => !deletedNodeIds.has(n.id))
                const remainingEdges = edges.filter(
                    (e) => !deletedEdgeIds.has(e.id) && !deletedNodeIds.has(e.source) && !deletedNodeIds.has(e.target)
                )

                const label =
                    selectedNodes.length === 1
                        ? selectedNodes[0].data.label || selectedNodes[0].id
                        : selectedNodes.length > 1
                        ? `${selectedNodes.length} nodes`
                        : selectedEdges.length === 1
                        ? 'connection'
                        : `${selectedEdges.length} connections`

                clearUndoTimer()
                setUndoState({ nodes, edges, label })
                undoTimerRef.current = setTimeout(() => {
                    setUndoState(null)
                    undoTimerRef.current = null
                }, UNDO_TIMEOUT_MS)

                setLocalNodes(remainingNodes)
                setLocalEdges(remainingEdges)
                setDirty(true)
                onFlowChangeRef.current?.({
                    nodes: remainingNodes,
                    edges: remainingEdges,
                    viewport: getViewport()
                })
                setLiveAnnouncement(`Deleted ${label}. Press Control Z to undo.`)

                const nextFocusNode = remainingNodes[Math.min(Math.max(firstDeletedIdx, 0), remainingNodes.length - 1)] ?? remainingNodes[0]
                focusNodeOrAddButton(nextFocusNode?.id)
                return
            }

            // Arrow-key nudging (16px normal, 64px with Shift) with trailing 250ms debounce
            const delta = computeArrowNudgeDelta(event.key, event.shiftKey)
            if (delta && selectedNodes.length > 0) {
                event.preventDefault()
                const selectedIds = new Set(selectedNodes.map((n) => n.id))
                const updatedNodes = nodes.map((n) =>
                    selectedIds.has(n.id) ? { ...n, position: { x: n.position.x + delta.dx, y: n.position.y + delta.dy } } : n
                )
                const primaryNode = updatedNodes.find((n) => n.id === selectedNodes[0].id) || updatedNodes[0]
                setLocalNodes(updatedNodes)
                pendingNudgeRef.current = {
                    nodes: updatedNodes,
                    label: primaryNode.data.label || primaryNode.id,
                    x: primaryNode.position.x,
                    y: primaryNode.position.y
                }
                clearNudgeTimer()
                nudgeTimerRef.current = setTimeout(flushPendingNudge, NUDGE_DEBOUNCE_MS)
                return
            }

            // Enter opens node editor for single selected node
            if (event.key === 'Enter' && selectedNodes.length === 1) {
                event.preventDefault()
                onOpenEditNode(selectedNodes[0].id)
                return
            }

            // C opens ConnectNodeDialog for single selected connectable node
            if (
                event.key.toLowerCase() === 'c' &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.altKey &&
                selectedNodes.length === 1 &&
                selectedNodes[0].data.name !== 'stickyNoteAgentflow'
            ) {
                event.preventDefault()
                openConnectDialog(selectedNodes[0].id)
            }
        },
        [
            readOnly,
            undoState,
            handleUndoDelete,
            toggleShortcuts,
            containerRef,
            nodes,
            edges,
            clearUndoTimer,
            setLocalNodes,
            setLocalEdges,
            setDirty,
            getViewport,
            focusNodeOrAddButton,
            clearNudgeTimer,
            flushPendingNudge,
            onOpenEditNode,
            openConnectDialog
        ]
    )

    const handleCanvasKeyUp = useCallback(
        (event: KeyboardEvent | React.KeyboardEvent<HTMLDivElement>) => {
            if (computeArrowNudgeDelta(event.key) && pendingNudgeRef.current) {
                flushPendingNudge()
            }
        },
        [flushPendingNudge]
    )

    const handleCanvasBlur = useCallback(() => {
        if (pendingNudgeRef.current) {
            flushPendingNudge()
        }
    }, [flushPendingNudge])

    useEffect(() => {
        const container = containerRef.current
        if (!container) return

        const onKeyDown = (event: KeyboardEvent) => handleCanvasKeyDown(event)
        const onKeyUp = (event: KeyboardEvent) => handleCanvasKeyUp(event)
        const onFocusOut = (event: FocusEvent) => {
            if (!event.relatedTarget || !container.contains(event.relatedTarget as Node)) {
                handleCanvasBlur()
            }
        }

        container.addEventListener('keydown', onKeyDown)
        container.addEventListener('keyup', onKeyUp)
        container.addEventListener('focusout', onFocusOut)
        return () => {
            container.removeEventListener('keydown', onKeyDown)
            container.removeEventListener('keyup', onKeyUp)
            container.removeEventListener('focusout', onFocusOut)
        }
    }, [containerRef, handleCanvasKeyDown, handleCanvasKeyUp, handleCanvasBlur])

    return {
        undoState,
        handleUndoDelete,
        handleCloseUndoSnackbar,
        connectSourceNodeId,
        openConnectDialog,
        closeConnectDialog,
        shortcutsOpen,
        toggleShortcuts,
        closeShortcuts,
        liveAnnouncement,
        setLiveAnnouncement,
        alertAnnouncement,
        setAlertAnnouncement,
        handleKeyboardAddNode,
        handleCanvasKeyDown,
        handleCanvasKeyUp,
        handleCanvasBlur
    }
}
