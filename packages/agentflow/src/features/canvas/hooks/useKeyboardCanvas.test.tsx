import { createRef } from 'react'

import { act, fireEvent, renderHook } from '@testing-library/react'

import type { FlowEdge, FlowNode } from '@/core/types'

import { useKeyboardCanvas } from './useKeyboardCanvas'

const mockSetDirty = jest.fn()
const mockGetViewport = jest.fn(() => ({ x: 0, y: 0, zoom: 1 }))
const mockScreenToFlowPosition = jest.fn(({ x, y }: { x: number; y: number }) => ({ x, y }))

jest.mock('@/infrastructure/store', () => ({
    useAgentflowContext: () => ({
        state: {
            reactFlowInstance: {
                getViewport: mockGetViewport,
                screenToFlowPosition: mockScreenToFlowPosition
            }
        },
        setDirty: mockSetDirty
    })
}))

const makeNode = (id: string, label: string, selected = false, name = 'llmAgentflow', x = 100, y = 100): FlowNode => ({
    id,
    type: 'agentflowNode',
    position: { x, y },
    selected,
    data: { id, name, label }
})

const makeEdge = (id: string, source: string, target: string, selected = false): FlowEdge => ({
    id,
    type: 'agentflowEdge',
    source,
    target,
    selected
})

describe('useKeyboardCanvas', () => {
    let container: HTMLDivElement
    let nodeTarget: HTMLDivElement
    let addBtn: HTMLButtonElement

    beforeEach(() => {
        jest.useFakeTimers()
        jest.clearAllMocks()

        container = document.createElement('div')
        nodeTarget = document.createElement('div')
        nodeTarget.setAttribute('data-node-id', 'node_1')
        nodeTarget.tabIndex = 0
        addBtn = document.createElement('button')
        addBtn.setAttribute('data-testid', 'add-nodes-button')
        container.appendChild(nodeTarget)
        container.appendChild(addBtn)
        document.body.appendChild(container)
    })

    afterEach(() => {
        jest.useRealTimers()
        container.remove()
    })

    it('deletes selected nodes and incident edges on Delete, and restores on Ctrl+Z Undo', () => {
        const nodes = [makeNode('node_1', 'LLM 1', true), makeNode('node_2', 'LLM 2', false)]
        const edges = [makeEdge('e1', 'node_1', 'node_2')]
        const setLocalNodes = jest.fn()
        const setLocalEdges = jest.fn()
        const onFlowChange = jest.fn()
        const containerRef = createRef<HTMLDivElement>()
        ;(containerRef as { current: HTMLDivElement | null }).current = container

        const { result } = renderHook(() =>
            useKeyboardCanvas({
                nodes,
                edges,
                containerRef,
                setLocalNodes,
                setLocalEdges,
                onAddNode: jest.fn(),
                onOpenEditNode: jest.fn(),
                onFlowChange
            })
        )

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'Delete' })
        })

        expect(setLocalNodes).toHaveBeenCalledWith([nodes[1]])
        expect(setLocalEdges).toHaveBeenCalledWith([])
        expect(mockSetDirty).toHaveBeenCalledWith(true)
        expect(onFlowChange).toHaveBeenCalledWith({
            nodes: [nodes[1]],
            edges: [],
            viewport: { x: 0, y: 0, zoom: 1 }
        })
        expect(result.current.undoState?.label).toBe('LLM 1')
        expect(result.current.liveAnnouncement).toContain('Deleted LLM 1')

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'z', ctrlKey: true })
        })

        expect(setLocalNodes).toHaveBeenLastCalledWith(nodes)
        expect(setLocalEdges).toHaveBeenLastCalledWith(edges)
        expect(result.current.undoState).toBeNull()
        expect(result.current.liveAnnouncement).toContain('Restored LLM 1')
    })

    it('ignores Backspace, key-repeat Delete, and all mutations in readOnly mode', () => {
        const nodes = [makeNode('node_1', 'LLM 1', true)]
        const setLocalNodes = jest.fn()
        const setLocalEdges = jest.fn()
        const containerRef = createRef<HTMLDivElement>()
        ;(containerRef as { current: HTMLDivElement | null }).current = container

        const { rerender } = renderHook(
            ({ readOnly }: { readOnly: boolean }) =>
                useKeyboardCanvas({
                    nodes,
                    edges: [],
                    readOnly,
                    containerRef,
                    setLocalNodes,
                    setLocalEdges,
                    onAddNode: jest.fn(),
                    onOpenEditNode: jest.fn()
                }),
            { initialProps: { readOnly: false } }
        )

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'Backspace' })
            fireEvent.keyDown(nodeTarget, { key: 'Delete', repeat: true })
        })
        expect(setLocalNodes).not.toHaveBeenCalled()

        rerender({ readOnly: true })
        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'Delete' })
            fireEvent.keyDown(nodeTarget, { key: 'ArrowRight' })
            fireEvent.keyDown(nodeTarget, { key: 'c' })
        })
        expect(setLocalNodes).not.toHaveBeenCalled()
    })

    it('nudges selected nodes by 16px and 64px (Shift) and commits on debounce or keyup/blur', () => {
        const nodes = [makeNode('node_1', 'LLM 1', true, 'llmAgentflow', 100, 200)]
        const setLocalNodes = jest.fn()
        const onFlowChange = jest.fn()
        const containerRef = createRef<HTMLDivElement>()
        ;(containerRef as { current: HTMLDivElement | null }).current = container

        const { result } = renderHook(() =>
            useKeyboardCanvas({
                nodes,
                edges: [],
                containerRef,
                setLocalNodes,
                setLocalEdges: jest.fn(),
                onAddNode: jest.fn(),
                onOpenEditNode: jest.fn(),
                onFlowChange
            })
        )

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'ArrowRight' })
        })
        expect(setLocalNodes).toHaveBeenCalledWith([{ ...nodes[0], position: { x: 116, y: 200 } }])
        expect(onFlowChange).not.toHaveBeenCalled()

        act(() => {
            fireEvent.keyUp(nodeTarget, { key: 'ArrowRight' })
        })
        expect(onFlowChange).toHaveBeenCalledTimes(1)
        expect(result.current.liveAnnouncement).toBe('LLM 1 moved to x 116, y 200')

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'ArrowDown', shiftKey: true })
        })
        expect(setLocalNodes).toHaveBeenLastCalledWith([{ ...nodes[0], position: { x: 100, y: 264 } }])

        act(() => {
            jest.advanceTimersByTime(250)
        })
        expect(onFlowChange).toHaveBeenCalledTimes(2)
        expect(result.current.liveAnnouncement).toBe('LLM 1 moved to x 100, y 264')

        // Flush on focusout/blur
        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'ArrowLeft' })
        })
        act(() => {
            result.current.handleCanvasBlur()
        })
        expect(onFlowChange).toHaveBeenCalledTimes(3)
    })

    it('opens node editor on Enter, ConnectNodeDialog on C, and toggles shortcuts on ?', () => {
        const nodes = [makeNode('node_1', 'LLM 1', true)]
        const onOpenEditNode = jest.fn()
        const containerRef = createRef<HTMLDivElement>()
        ;(containerRef as { current: HTMLDivElement | null }).current = container

        const { result } = renderHook(() =>
            useKeyboardCanvas({
                nodes,
                edges: [],
                containerRef,
                setLocalNodes: jest.fn(),
                setLocalEdges: jest.fn(),
                onAddNode: jest.fn(),
                onOpenEditNode
            })
        )

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'Enter' })
        })
        expect(onOpenEditNode).toHaveBeenCalledWith('node_1')

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'c' })
        })
        expect(result.current.connectSourceNodeId).toBe('node_1')

        act(() => {
            result.current.closeConnectDialog()
        })
        expect(result.current.connectSourceNodeId).toBeNull()

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: '?' })
        })
        expect(result.current.shortcutsOpen).toBe(true)

        act(() => {
            result.current.closeShortcuts()
        })
        expect(result.current.shortcutsOpen).toBe(false)
    })

    it('deletes selected edges, auto-expires undo after 8s, and supports staggered keyboard node insertion', () => {
        const nodes = [makeNode('node_1', 'LLM 1', false), makeNode('node_2', 'LLM 2', false)]
        const edges = [makeEdge('e1', 'node_1', 'node_2', true)]
        const setLocalEdges = jest.fn()
        const createdNode = makeNode('node_3', 'Agent 1', false)
        const onAddNode = jest.fn().mockReturnValue(createdNode)
        const containerRef = createRef<HTMLDivElement>()
        ;(containerRef as { current: HTMLDivElement | null }).current = container

        const { result } = renderHook(() =>
            useKeyboardCanvas({
                nodes,
                edges,
                containerRef,
                setLocalNodes: jest.fn(),
                setLocalEdges,
                onAddNode,
                onOpenEditNode: jest.fn()
            })
        )

        act(() => {
            fireEvent.keyDown(nodeTarget, { key: 'Delete' })
        })
        expect(setLocalEdges).toHaveBeenCalledWith([])
        expect(result.current.undoState?.label).toBe('connection')

        act(() => {
            jest.advanceTimersByTime(8000)
        })
        expect(result.current.undoState).toBeNull()

        act(() => {
            result.current.handleKeyboardAddNode('agentAgentflow')
            result.current.handleKeyboardAddNode('agentAgentflow')
        })
        expect(onAddNode).toHaveBeenNthCalledWith(1, 'agentAgentflow', { x: 200, y: 200 })
        expect(onAddNode).toHaveBeenNthCalledWith(2, 'agentAgentflow', { x: 240, y: 240 })
        expect(result.current.liveAnnouncement).toBe('Added Agent 1 node')
    })

    it('suppresses canvas shortcuts inside editable inputs and dialog overlays', () => {
        const nodes = [makeNode('node_1', 'LLM 1', true)]
        const setLocalNodes = jest.fn()
        const onOpenEditNode = jest.fn()
        const input = document.createElement('input')
        container.appendChild(input)

        const containerRef = createRef<HTMLDivElement>()
        ;(containerRef as { current: HTMLDivElement | null }).current = container

        const { result } = renderHook(() =>
            useKeyboardCanvas({
                nodes,
                edges: [],
                containerRef,
                setLocalNodes,
                setLocalEdges: jest.fn(),
                onAddNode: jest.fn(),
                onOpenEditNode
            })
        )

        act(() => {
            fireEvent.keyDown(input, { key: 'Delete' })
            fireEvent.keyDown(input, { key: 'Enter' })
            fireEvent.keyDown(input, { key: '?' })
        })
        expect(setLocalNodes).not.toHaveBeenCalled()
        expect(onOpenEditNode).not.toHaveBeenCalled()
        expect(result.current.shortcutsOpen).toBe(false)

        // Portal dialog outside container must also suppress canvas shortcuts
        const portalDialog = document.createElement('div')
        portalDialog.setAttribute('role', 'dialog')
        document.body.appendChild(portalDialog)
        try {
            act(() => {
                fireEvent.keyDown(nodeTarget, { key: 'Delete' })
                fireEvent.keyDown(nodeTarget, { key: 'Enter' })
                fireEvent.keyDown(nodeTarget, { key: '?' })
            })
            expect(setLocalNodes).not.toHaveBeenCalled()
            expect(onOpenEditNode).not.toHaveBeenCalled()
            expect(result.current.shortcutsOpen).toBe(false)
        } finally {
            portalDialog.remove()
        }
    })
})
