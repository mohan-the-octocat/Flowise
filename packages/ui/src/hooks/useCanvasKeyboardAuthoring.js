import { useCallback, useEffect, useRef, useState } from 'react'
import { cloneDeep } from 'lodash'
import { canExecuteCanvasKeyboardMutation, createDebouncedNudgeCommit, getArrowNudgeDelta, isEditableTarget } from '@/utils/keyboardCanvas'

const UNDO_TIMEOUT_MS = 8000

const getSelectedNodes = (nodes, selectedNode) => {
    const list = Array.isArray(nodes) ? nodes : []
    const flagged = list.filter((node) => node?.selected || node?.data?.selected)
    if (flagged.length > 0) return flagged
    if (selectedNode?.id) {
        const match = list.find((node) => node.id === selectedNode.id)
        if (match) return [match]
    }
    return []
}

const focusNodeOrFallback = (containerEl, nodeId) => {
    requestAnimationFrame(() => {
        if (!containerEl) return
        if (nodeId) {
            const escapedId =
                typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
                    ? CSS.escape(nodeId)
                    : String(nodeId).replace(/["\\]/g, '\\$&')
            const targetNode = containerEl.querySelector(`[data-node-id="${escapedId}"]`)
            if (targetNode && typeof targetNode.focus === 'function') {
                targetNode.focus()
                return
            }
        }
        const addFab = containerEl.querySelector('[data-testid="canvas-add-node-fab"]')
        if (addFab && typeof addFab.focus === 'function') {
            addFab.focus()
        }
    })
}

export const useCanvasKeyboardAuthoring = ({
    containerRef,
    nodes = [],
    setNodes,
    edges = [],
    setEdges,
    selectedNode,
    setSelectedNode,
    canEdit = true,
    readOnly = false,
    isMarketplace = false,
    setDirty,
    onEditNode,
    onOpenConnectDialog,
    onToggleShortcuts
}) => {
    const [politeAnnouncement, setPoliteAnnouncement] = useState('')
    const [assertiveAnnouncement, setAssertiveAnnouncement] = useState('')
    const [undoBanner, setUndoBanner] = useState({ open: false, message: '' })

    const undoSnapshotRef = useRef(null)
    const undoTimerRef = useRef(null)
    const nodesRef = useRef(nodes)
    const edgesRef = useRef(edges)
    const selectedNodeRef = useRef(selectedNode)

    useEffect(() => {
        nodesRef.current = nodes
    }, [nodes])

    useEffect(() => {
        edgesRef.current = edges
    }, [edges])

    useEffect(() => {
        selectedNodeRef.current = selectedNode
    }, [selectedNode])

    const announcePolite = useCallback((message) => {
        setPoliteAnnouncement('')
        requestAnimationFrame(() => {
            setPoliteAnnouncement(message)
        })
    }, [])

    const announceAssertive = useCallback((message) => {
        setAssertiveAnnouncement('')
        requestAnimationFrame(() => {
            setAssertiveAnnouncement(message)
        })
    }, [])

    const nudgeCommitRef = useRef(null)
    useEffect(() => {
        const controller = createDebouncedNudgeCommit((payload) => {
            if (typeof setDirty === 'function') {
                setDirty()
            }
            if (payload?.label) {
                announcePolite(`Moved ${payload.label} to x ${Math.round(payload.x)}, y ${Math.round(payload.y)}`)
            }
        })
        nudgeCommitRef.current = controller
        return () => {
            controller.cancel()
        }
    }, [setDirty, announcePolite])

    useEffect(() => {
        return () => {
            if (undoTimerRef.current) {
                clearTimeout(undoTimerRef.current)
            }
        }
    }, [])

    const clearUndoTimer = () => {
        if (undoTimerRef.current) {
            clearTimeout(undoTimerRef.current)
            undoTimerRef.current = null
        }
    }

    const handleCloseUndoBanner = useCallback(() => {
        clearUndoTimer()
        setUndoBanner({ open: false, message: '' })
    }, [])

    const handleUndoDelete = useCallback(() => {
        const snapshot = undoSnapshotRef.current
        if (!snapshot) return
        if (readOnly || isMarketplace || !canEdit) return

        undoSnapshotRef.current = null
        clearUndoTimer()
        setUndoBanner({ open: false, message: '' })

        const { deletedNodes, deletedEdges } = snapshot
        if (deletedNodes.length > 0 && typeof setNodes === 'function') {
            setNodes((prev = []) => {
                const existingIds = new Set(prev.map((n) => n.id))
                const toRestore = deletedNodes.filter((n) => !existingIds.has(n.id))
                return prev.concat(toRestore)
            })
        }
        if (deletedEdges.length > 0 && typeof setEdges === 'function') {
            setEdges((prev = []) => {
                const existingIds = new Set(prev.map((e) => e.id))
                const toRestore = deletedEdges.filter((e) => !existingIds.has(e.id))
                return prev.concat(toRestore)
            })
        }

        if (typeof setDirty === 'function') {
            setDirty()
        }

        const primaryRestored = deletedNodes[0]
        if (primaryRestored) {
            if (typeof setSelectedNode === 'function') {
                setSelectedNode(primaryRestored)
            }
            focusNodeOrFallback(containerRef?.current, primaryRestored.id)
            announcePolite(`Restored ${primaryRestored.data?.label || primaryRestored.id}`)
        } else if (deletedEdges.length > 0) {
            announcePolite(`Restored ${deletedEdges.length} connection${deletedEdges.length > 1 ? 's' : ''}`)
        }
    }, [readOnly, isMarketplace, canEdit, setNodes, setEdges, setDirty, setSelectedNode, containerRef, announcePolite])

    const handleKeyDown = useCallback(
        (event) => {
            if (!event) return

            if (containerRef?.current && event.target && !containerRef.current.contains(event.target)) {
                return
            }

            if (event.key === '?' && !isEditableTarget(event.target)) {
                event.preventDefault()
                if (typeof onToggleShortcuts === 'function') {
                    onToggleShortcuts()
                }
                return
            }

            // Undo shortcut (Ctrl+Z / Cmd+Z) while recent delete snapshot is active
            if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
                if (
                    undoSnapshotRef.current &&
                    canExecuteCanvasKeyboardMutation({
                        readOnly,
                        isMarketplace,
                        hasPermission: canEdit,
                        event,
                        containerRef,
                        rejectRepeat: true
                    })
                ) {
                    event.preventDefault()
                    handleUndoDelete()
                }
                return
            }

            // Enter on focused node wrapper opens edit dialog when supported
            if (event.key === 'Enter' && !event.repeat && event.target?.getAttribute?.('data-node-id')) {
                const focusedNodeId = event.target.getAttribute('data-node-id')
                const matchedNode = (nodesRef.current || []).find((n) => n.id === focusedNodeId)
                if (matchedNode) {
                    if (typeof setSelectedNode === 'function') {
                        setSelectedNode(matchedNode)
                    }
                    if (typeof onEditNode === 'function') {
                        event.preventDefault()
                        onEditNode(event, matchedNode)
                    }
                }
                return
            }

            // Connect dialog shortcut ('c')
            if (event.key.toLowerCase() === 'c' && !event.ctrlKey && !event.metaKey && !event.altKey) {
                if (isEditableTarget(event.target)) return
                const allowed = canExecuteCanvasKeyboardMutation({
                    readOnly,
                    isMarketplace,
                    hasPermission: canEdit,
                    event,
                    containerRef,
                    rejectRepeat: true
                })
                if (!allowed) {
                    if (readOnly || isMarketplace || !canEdit) {
                        announcePolite('Canvas is read-only. Editing is disabled.')
                    }
                    return
                }
                const targetNodes = getSelectedNodes(nodesRef.current, selectedNodeRef.current)
                if (targetNodes.length > 0 && typeof onOpenConnectDialog === 'function') {
                    event.preventDefault()
                    onOpenConnectDialog(targetNodes[0])
                }
                return
            }

            // Arrow-key nudge (16px / Shift 64px) with debounced dirty commit
            const nudgeDelta = getArrowNudgeDelta(event.key, event.shiftKey)
            if (nudgeDelta) {
                if (isEditableTarget(event.target)) return
                const targetNodes = getSelectedNodes(nodesRef.current, selectedNodeRef.current)
                if (targetNodes.length === 0) return

                const allowed = canExecuteCanvasKeyboardMutation({
                    readOnly,
                    isMarketplace,
                    hasPermission: canEdit,
                    event,
                    containerRef,
                    rejectRepeat: false
                })
                if (!allowed) {
                    if (readOnly || isMarketplace || !canEdit) {
                        announcePolite('Canvas is read-only. Editing is disabled.')
                    }
                    return
                }

                event.preventDefault()
                const selectedIds = new Set(targetNodes.map((n) => n.id))
                let movedPrimary = null

                if (typeof setNodes === 'function') {
                    setNodes((prev = []) =>
                        prev.map((node) => {
                            if (!selectedIds.has(node.id)) return node
                            const nextPos = {
                                x: (node.position?.x ?? 0) + nudgeDelta.dx,
                                y: (node.position?.y ?? 0) + nudgeDelta.dy
                            }
                            if (!movedPrimary) {
                                movedPrimary = {
                                    label: node.data?.label || node.id,
                                    x: nextPos.x,
                                    y: nextPos.y
                                }
                            }
                            return {
                                ...node,
                                position: nextPos
                            }
                        })
                    )
                }

                if (!movedPrimary && targetNodes[0]) {
                    movedPrimary = {
                        label: targetNodes[0].data?.label || targetNodes[0].id,
                        x: (targetNodes[0].position?.x ?? 0) + nudgeDelta.dx,
                        y: (targetNodes[0].position?.y ?? 0) + nudgeDelta.dy
                    }
                }

                if (movedPrimary) {
                    nudgeCommitRef.current?.schedule(movedPrimary)
                }
                return
            }

            // Delete-only removal (BLK-05: Backspace is intentionally ignored)
            if (event.key === 'Delete') {
                if (isEditableTarget(event.target)) return
                const allowed = canExecuteCanvasKeyboardMutation({
                    readOnly,
                    isMarketplace,
                    hasPermission: canEdit,
                    event,
                    containerRef,
                    rejectRepeat: true
                })
                if (!allowed) {
                    if (readOnly || isMarketplace || !canEdit) {
                        announcePolite('Canvas is read-only. Deletion is disabled.')
                    }
                    return
                }

                const currentNodes = nodesRef.current || []
                const currentEdges = edgesRef.current || []
                const selectedNodes = getSelectedNodes(currentNodes, selectedNodeRef.current)
                const selectedEdgeList = currentEdges.filter((edge) => edge?.selected)

                if (selectedNodes.length === 0 && selectedEdgeList.length === 0) {
                    return
                }

                event.preventDefault()

                const deletedNodeIds = new Set(selectedNodes.map((n) => n.id))
                const deletedEdgeIds = new Set(selectedEdgeList.map((e) => e.id))

                const incidentEdges = currentEdges.filter(
                    (edge) => deletedEdgeIds.has(edge.id) || deletedNodeIds.has(edge.source) || deletedNodeIds.has(edge.target)
                )
                const remainingNodes = currentNodes.filter((n) => !deletedNodeIds.has(n.id))
                const fallbackFocusNodeId = remainingNodes[0]?.id || null

                undoSnapshotRef.current = {
                    deletedNodes: cloneDeep(selectedNodes),
                    deletedEdges: cloneDeep(incidentEdges),
                    fallbackFocusNodeId
                }

                if (deletedNodeIds.size > 0 && typeof setNodes === 'function') {
                    setNodes(remainingNodes)
                }
                if (incidentEdges.length > 0 && typeof setEdges === 'function') {
                    const incidentIds = new Set(incidentEdges.map((e) => e.id))
                    setEdges(currentEdges.filter((edge) => !incidentIds.has(edge.id)))
                }
                if (typeof setSelectedNode === 'function') {
                    setSelectedNode(remainingNodes[0] || null)
                }
                if (typeof setDirty === 'function') {
                    setDirty()
                }

                focusNodeOrFallback(containerRef?.current, fallbackFocusNodeId)

                const deletedLabel =
                    selectedNodes.length === 1
                        ? selectedNodes[0].data?.label || selectedNodes[0].id
                        : selectedNodes.length > 1
                        ? `${selectedNodes.length} nodes`
                        : `${selectedEdgeList.length} connection${selectedEdgeList.length > 1 ? 's' : ''}`

                const message = `Deleted ${deletedLabel}`
                announcePolite(message)
                clearUndoTimer()
                setUndoBanner({ open: true, message })
                undoTimerRef.current = setTimeout(() => {
                    undoSnapshotRef.current = null
                    setUndoBanner({ open: false, message: '' })
                }, UNDO_TIMEOUT_MS)
            }
        },
        [
            containerRef,
            readOnly,
            isMarketplace,
            canEdit,
            handleUndoDelete,
            setSelectedNode,
            onEditNode,
            onOpenConnectDialog,
            onToggleShortcuts,
            setNodes,
            setEdges,
            setDirty,
            announcePolite
        ]
    )

    const handleKeyUp = useCallback((event) => {
        if (event && getArrowNudgeDelta(event.key, event.shiftKey)) {
            nudgeCommitRef.current?.flush()
        }
    }, [])

    const handleBlur = useCallback(() => {
        nudgeCommitRef.current?.flush()
    }, [])

    useEffect(() => {
        const containerEl = containerRef?.current
        if (!containerEl) return undefined

        containerEl.addEventListener('keydown', handleKeyDown)
        containerEl.addEventListener('keyup', handleKeyUp)
        containerEl.addEventListener('focusout', handleBlur)

        return () => {
            containerEl.removeEventListener('keydown', handleKeyDown)
            containerEl.removeEventListener('keyup', handleKeyUp)
            containerEl.removeEventListener('focusout', handleBlur)
        }
    }, [containerRef, handleKeyDown, handleKeyUp, handleBlur])

    return {
        politeAnnouncement,
        assertiveAnnouncement,
        announcePolite,
        announceAssertive,
        undoBanner,
        handleUndoDelete,
        handleCloseUndoBanner,
        handleKeyDown,
        handleKeyUp,
        handleBlur
    }
}

export default useCanvasKeyboardAuthoring
