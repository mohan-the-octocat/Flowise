import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import type { FlowData } from './core/types'
import { Agentflow } from './Agentflow'

jest.mock('reactflow')
jest.mock('axios')

const twoNodeFlow: FlowData = {
    nodes: [
        {
            id: 'startAgentflow_0',
            type: 'agentflowNode',
            position: { x: 100, y: 100 },
            selected: true,
            data: {
                id: 'startAgentflow_0',
                name: 'startAgentflow',
                label: 'Start',
                outputAnchors: [{ id: 'startAgentflow_0-output-0', name: 'startAgentflow', label: 'Start', type: 'startAgentflow' }]
            }
        },
        {
            id: 'llmAgentflow_0',
            type: 'agentflowNode',
            position: { x: 350, y: 100 },
            selected: false,
            data: {
                id: 'llmAgentflow_0',
                name: 'llmAgentflow',
                label: 'LLM 0',
                outputAnchors: [{ id: 'llmAgentflow_0-output-0', name: 'llmAgentflow', label: 'LLM 0', type: 'llmAgentflow' }]
            }
        }
    ],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 }
}

describe('Agentflow keyboard canvas integration', () => {
    it('supports Delete + Undo snackbar, ignores Backspace, and opens Connect dialog via C and custom event', async () => {
        const onFlowChange = jest.fn()
        const { container } = render(<Agentflow apiBaseUrl='https://example.com' initialFlow={twoNodeFlow} onFlowChange={onFlowChange} />)

        const canvas = container.querySelector('.agentflow-canvas') as HTMLElement
        expect(canvas).toHaveAttribute('role', 'region')
        expect(canvas).toHaveAttribute('aria-label', 'Agentflow editor')

        // Backspace is a strict no-op
        fireEvent.keyDown(canvas, { key: 'Backspace' })
        expect(onFlowChange).not.toHaveBeenCalled()

        // Press C to open ConnectNodeDialog for selected node
        fireEvent.keyDown(canvas, { key: 'c' })
        await waitFor(() => {
            expect(screen.getByRole('dialog')).toBeInTheDocument()
            expect(screen.getByText('Connect Start')).toBeInTheDocument()
        })

        // Connect Start -> LLM 0 via keyboard dialog
        fireEvent.click(screen.getByRole('button', { name: 'Connect' }))
        await waitFor(() => {
            expect(onFlowChange).toHaveBeenCalled()
            const lastCall = onFlowChange.mock.calls[onFlowChange.mock.calls.length - 1][0]
            expect(lastCall.edges).toHaveLength(1)
        })

        // Dispatch toolbar custom event to reopen ConnectNodeDialog
        canvas.dispatchEvent(new CustomEvent('agentflow:open-connect-dialog', { bubbles: true, detail: { nodeId: 'startAgentflow_0' } }))
        await waitFor(() => {
            expect(screen.getByText('Connect Start')).toBeInTheDocument()
        })
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        })

        // Delete removes selected node and shows Undo button
        fireEvent.keyDown(canvas, { key: 'Delete' })
        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
        })

        // Click Undo restores the node
        fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
        await waitFor(() => {
            const lastCall = onFlowChange.mock.calls[onFlowChange.mock.calls.length - 1][0]
            expect(lastCall.nodes).toHaveLength(2)
        })
    })

    it('blocks Delete and Connect mutations in readOnly mode while keeping shortcuts popover accessible', async () => {
        const onFlowChange = jest.fn()
        const { container } = render(
            <Agentflow apiBaseUrl='https://example.com' initialFlow={twoNodeFlow} readOnly={true} onFlowChange={onFlowChange} />
        )
        const canvas = container.querySelector('.agentflow-canvas') as HTMLElement

        fireEvent.keyDown(canvas, { key: 'Delete' })
        fireEvent.keyDown(canvas, { key: 'c' })
        expect(onFlowChange).not.toHaveBeenCalled()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

        fireEvent.keyDown(canvas, { key: '?' })
        await waitFor(() => {
            expect(screen.getByText('Canvas Keyboard Shortcuts')).toBeInTheDocument()
        })
    })

    it('QA boundary (PRD BR-01 / Spec 4.7.1): blocks Cmd/Ctrl+S in readOnly mode, outside container, and inside editable controls', () => {
        const onSave = jest.fn()
        const { container } = render(
            <div>
                <button data-testid='outside-btn' type='button'>
                    Outside
                </button>
                <Agentflow apiBaseUrl='https://example.com' initialFlow={twoNodeFlow} readOnly={true} onSave={onSave} />
            </div>
        )
        const canvas = container.querySelector('.agentflow-canvas') as HTMLElement
        const outsideBtn = screen.getByTestId('outside-btn')

        fireEvent.keyDown(canvas, { key: 's', ctrlKey: true })
        expect(onSave).not.toHaveBeenCalled()

        fireEvent.keyDown(outsideBtn, { key: 's', ctrlKey: true })
        expect(onSave).not.toHaveBeenCalled()
    })

    it('blocks Cmd/Ctrl+S on editable canvas when focus is outside, in editable input, or when modal dialog is open', () => {
        const onSave = jest.fn()
        const { container } = render(
            <div>
                <button data-testid='outside-btn' type='button'>
                    Outside
                </button>
                <Agentflow apiBaseUrl='https://example.com' initialFlow={twoNodeFlow} onSave={onSave} />
            </div>
        )
        const canvas = container.querySelector('.agentflow-canvas') as HTMLElement
        const outsideBtn = screen.getByTestId('outside-btn')

        // Outside container must not trigger save
        fireEvent.keyDown(outsideBtn, { key: 's', ctrlKey: true })
        expect(onSave).not.toHaveBeenCalled()

        // Editable field inside container must not trigger save
        const input = document.createElement('input')
        canvas.appendChild(input)
        fireEvent.keyDown(input, { key: 's', ctrlKey: true })
        expect(onSave).not.toHaveBeenCalled()
        input.remove()

        // Open portal dialog must block save
        const dialog = document.createElement('div')
        dialog.setAttribute('role', 'dialog')
        document.body.appendChild(dialog)
        fireEvent.keyDown(canvas, { key: 's', ctrlKey: true })
        expect(onSave).not.toHaveBeenCalled()
        dialog.remove()

        // Repeat keydown must not trigger save
        fireEvent.keyDown(canvas, { key: 's', ctrlKey: true, repeat: true })
        expect(onSave).not.toHaveBeenCalled()

        // Direct canvas Ctrl+S when editable triggers save
        fireEvent.keyDown(canvas, { key: 's', ctrlKey: true })
        expect(onSave).toHaveBeenCalledTimes(1)
    })

    it('QA boundary (PRD BR-03(e)): exposes Agentflow editor region accessible name', () => {
        const { container } = render(<Agentflow apiBaseUrl='https://example.com' initialFlow={twoNodeFlow} />)
        const region = container.querySelector('[role="region"]') as HTMLElement
        expect(region).toHaveAttribute('aria-label', 'Agentflow editor')
    })
})
