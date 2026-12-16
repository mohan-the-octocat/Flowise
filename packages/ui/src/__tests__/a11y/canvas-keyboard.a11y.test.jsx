import { useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { render, screen, fireEvent } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ThemeProvider } from '@mui/material/styles'
import themes from '@/themes'
import {
    ARROW_NUDGE_STEP,
    ARROW_NUDGE_SHIFT_STEP,
    NUDGE_COMMIT_DEBOUNCE_MS,
    isEditableTarget,
    canExecuteCanvasKeyboardMutation,
    getArrowNudgeDelta,
    createDebouncedNudgeCommit
} from '@/utils/keyboardCanvas'
import useCanvasKeyboardAuthoring from '@/hooks/useCanvasKeyboardAuthoring'
import ConnectNodeDialog from '@/ui-component/dialog/ConnectNodeDialog'

const lightTheme = themes({ isDarkMode: false })

const sampleNodes = [
    {
        id: 'node_1',
        position: { x: 100, y: 100 },
        data: {
            id: 'node_1',
            label: 'LLM Chain',
            name: 'llmChain',
            outputAnchors: [{ id: 'node_1-output-llmChain-LLMChain', label: 'LLMChain' }],
            inputAnchors: []
        }
    },
    {
        id: 'node_2',
        position: { x: 400, y: 100 },
        data: {
            id: 'node_2',
            label: 'Prompt Template',
            name: 'promptTemplate',
            outputAnchors: [],
            inputAnchors: [{ id: 'node_2-input-prompt-BasePromptTemplate', label: 'Prompt' }]
        }
    }
]

const CanvasKeyboardHarness = ({ canEdit = true, readOnly = false, isMarketplace = false, onDirty = jest.fn() }) => {
    const containerRef = useRef(null)
    const [nodes, setNodes] = useState(sampleNodes)
    const [edges, setEdges] = useState([
        {
            id: 'edge_1',
            source: 'node_1',
            sourceHandle: 'node_1-output-llmChain-LLMChain',
            target: 'node_2',
            targetHandle: 'node_2-input-prompt-BasePromptTemplate'
        }
    ])
    const [selectedNode, setSelectedNode] = useState(sampleNodes[0])

    const { politeAnnouncement, undoBanner, handleUndoDelete } = useCanvasKeyboardAuthoring({
        containerRef,
        nodes,
        setNodes,
        edges,
        setEdges,
        selectedNode,
        setSelectedNode,
        canEdit,
        readOnly,
        isMarketplace,
        setDirty: onDirty
    })

    return (
        <div ref={containerRef} role='region' aria-label='Test workflow canvas'>
            <div data-testid='live-polite' role='status'>
                {politeAnnouncement}
            </div>
            <div data-testid='node-count'>{nodes.length}</div>
            <div data-testid='node-pos'>{nodes[0] ? `${nodes[0].position.x},${nodes[0].position.y}` : 'none'}</div>
            {nodes.map((node) => (
                <button key={node.id} type='button' data-node-id={node.id} aria-label={node.data.label}>
                    {node.data.label}
                </button>
            ))}
            <input aria-label='Node search' type='text' />
            {undoBanner.open && (
                <button type='button' onClick={handleUndoDelete}>
                    Undo Delete
                </button>
            )}
        </div>
    )
}

CanvasKeyboardHarness.propTypes = {
    canEdit: PropTypes.bool,
    readOnly: PropTypes.bool,
    isMarketplace: PropTypes.bool,
    onDirty: PropTypes.func
}

describe('BR-07: Fail-closed UI canvas keyboard authoring, debounce, Delete+Undo, and ConnectNodeDialog', () => {
    beforeEach(() => {
        jest.useFakeTimers()
    })

    afterEach(() => {
        jest.useRealTimers()
    })

    test('fail-closed guard matrix blocks mutations when readOnly, isMarketplace, !hasPermission, repeat, editable, or modal dialog active', () => {
        const container = document.createElement('div')
        const nodeEl = document.createElement('div')
        const inputEl = document.createElement('input')
        const cmEl = document.createElement('div')
        cmEl.className = 'cm-content'
        const cmChild = document.createElement('span')
        cmEl.appendChild(cmChild)
        const pmEl = document.createElement('div')
        pmEl.className = 'ProseMirror'
        const pmChild = document.createElement('p')
        pmEl.appendChild(pmChild)

        container.appendChild(nodeEl)
        container.appendChild(inputEl)
        container.appendChild(cmEl)
        container.appendChild(pmEl)
        document.body.appendChild(container)

        const ref = { current: container }

        expect(
            canExecuteCanvasKeyboardMutation({ readOnly: true, hasPermission: true, containerRef: ref, event: { target: nodeEl } })
        ).toBe(false)
        expect(
            canExecuteCanvasKeyboardMutation({ isMarketplace: true, hasPermission: true, containerRef: ref, event: { target: nodeEl } })
        ).toBe(false)
        expect(canExecuteCanvasKeyboardMutation({ hasPermission: false, containerRef: ref, event: { target: nodeEl } })).toBe(false)
        expect(
            canExecuteCanvasKeyboardMutation({
                hasPermission: true,
                rejectRepeat: true,
                containerRef: ref,
                event: { target: nodeEl, repeat: true }
            })
        ).toBe(false)
        expect(isEditableTarget(inputEl)).toBe(true)
        expect(isEditableTarget(cmChild)).toBe(true)
        expect(isEditableTarget(pmChild)).toBe(true)
        expect(canExecuteCanvasKeyboardMutation({ hasPermission: true, containerRef: ref, event: { target: cmChild } })).toBe(false)
        expect(canExecuteCanvasKeyboardMutation({ hasPermission: true, containerRef: ref, event: { target: pmChild } })).toBe(false)

        // Open modal dialog blocks mutation
        const dialog = document.createElement('div')
        dialog.setAttribute('role', 'dialog')
        document.body.appendChild(dialog)
        expect(canExecuteCanvasKeyboardMutation({ hasPermission: true, containerRef: ref, event: { target: nodeEl } })).toBe(false)
        document.body.removeChild(dialog)

        // Valid editable canvas target passes
        expect(canExecuteCanvasKeyboardMutation({ hasPermission: true, containerRef: ref, event: { target: nodeEl } })).toBe(true)

        document.body.removeChild(container)
    })

    test('getArrowNudgeDelta uses 16px default and 64px with Shift; debounced commit coalesces rapid nudges', () => {
        expect(getArrowNudgeDelta('ArrowRight', false)).toEqual({ dx: ARROW_NUDGE_STEP, dy: 0 })
        expect(getArrowNudgeDelta('ArrowDown', true)).toEqual({ dx: 0, dy: ARROW_NUDGE_SHIFT_STEP })

        const onCommit = jest.fn()
        const debouncer = createDebouncedNudgeCommit(onCommit, NUDGE_COMMIT_DEBOUNCE_MS)

        debouncer.schedule()
        debouncer.schedule()
        debouncer.schedule()
        expect(onCommit).not.toHaveBeenCalled()

        jest.advanceTimersByTime(NUDGE_COMMIT_DEBOUNCE_MS)
        expect(onCommit).toHaveBeenCalledTimes(1)

        // Immediate flush on keyup/blur
        debouncer.schedule()
        debouncer.flush()
        expect(onCommit).toHaveBeenCalledTimes(2)
        jest.advanceTimersByTime(NUDGE_COMMIT_DEBOUNCE_MS)
        expect(onCommit).toHaveBeenCalledTimes(2)
    })

    test('Backspace never deletes nodes; Delete deletes selected node with Undo restoration; Arrow nudges commit on keyup', () => {
        const onDirty = jest.fn()
        render(<CanvasKeyboardHarness canEdit={true} onDirty={onDirty} />)

        const node1 = screen.getByRole('button', { name: 'LLM Chain' })
        node1.focus()

        // Backspace is ignored
        fireEvent.keyDown(node1, { key: 'Backspace' })
        expect(screen.getByTestId('node-count')).toHaveTextContent('2')

        // ArrowRight nudges 16px, Shift+ArrowDown nudges 64px
        fireEvent.keyDown(node1, { key: 'ArrowRight' })
        fireEvent.keyDown(node1, { key: 'ArrowDown', shiftKey: true })
        expect(screen.getByTestId('node-pos')).toHaveTextContent('116,164')
        expect(onDirty).not.toHaveBeenCalled()

        fireEvent.keyUp(node1, { key: 'ArrowDown' })
        expect(onDirty).toHaveBeenCalledTimes(1)

        // Delete removes node & offers Undo
        fireEvent.keyDown(node1, { key: 'Delete' })
        expect(screen.getByTestId('node-count')).toHaveTextContent('1')
        expect(screen.getByRole('button', { name: 'Undo Delete' })).toBeInTheDocument()

        // Clicking Undo restores the node
        fireEvent.click(screen.getByRole('button', { name: 'Undo Delete' }))
        expect(screen.getByTestId('node-count')).toHaveTextContent('2')
    })

    test('Read-only / marketplace / unauthorized canvas blocks Delete and Arrow nudges completely', () => {
        const onDirty = jest.fn()
        render(<CanvasKeyboardHarness canEdit={false} readOnly={true} isMarketplace={true} onDirty={onDirty} />)

        const node1 = screen.getByRole('button', { name: 'LLM Chain' })
        node1.focus()

        fireEvent.keyDown(node1, { key: 'ArrowRight' })
        fireEvent.keyDown(node1, { key: 'Delete' })
        expect(screen.getByTestId('node-pos')).toHaveTextContent('100,100')
        expect(screen.getByTestId('node-count')).toHaveTextContent('2')
        expect(onDirty).not.toHaveBeenCalled()
    })

    test('ConnectNodeDialog validates incompatible connections with role="alert", accepts valid connections, and passes jest-axe', async () => {
        jest.useRealTimers()
        const onConnect = jest.fn()
        const onClose = jest.fn()

        const { rerender, baseElement } = render(
            <ThemeProvider theme={lightTheme}>
                <ConnectNodeDialog
                    open={true}
                    sourceNode={sampleNodes[0]}
                    nodes={sampleNodes}
                    isValidConnection={() => false}
                    onConnect={onConnect}
                    onClose={onClose}
                />
            </ThemeProvider>
        )

        fireEvent.click(screen.getByRole('button', { name: 'Connect' }))
        expect(screen.getByRole('alert')).toHaveTextContent(/Connection rejected/i)
        expect(onConnect).not.toHaveBeenCalled()

        const results = await axe(baseElement, {
            rules: {
                region: { enabled: false }
            }
        })
        expect(results).toHaveNoViolations()

        rerender(
            <ThemeProvider theme={lightTheme}>
                <ConnectNodeDialog
                    open={true}
                    sourceNode={sampleNodes[0]}
                    nodes={sampleNodes}
                    isValidConnection={() => true}
                    onConnect={onConnect}
                    onClose={onClose}
                />
            </ThemeProvider>
        )

        fireEvent.click(screen.getByRole('button', { name: 'Connect' }))
        expect(onConnect).toHaveBeenCalledTimes(1)
        expect(onConnect.mock.calls[0][0]).toEqual({
            source: 'node_1',
            sourceHandle: 'node_1-output-llmChain-LLMChain',
            target: 'node_2',
            targetHandle: 'node_2-input-prompt-BasePromptTemplate'
        })
    })
})
