import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'

import type { FlowData, FlowEdge, FlowNode } from './core/types'
import { ConnectNodeDialog, KeyboardShortcutsPopover } from './features/canvas'
import { Agentflow } from './Agentflow'

expect.extend(toHaveNoViolations)

jest.mock('reactflow')
jest.mock('axios')

const sampleNodes: FlowNode[] = [
    {
        id: 'startAgentflow_0',
        type: 'agentflowNode',
        position: { x: 100, y: 100 },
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
        position: { x: 400, y: 100 },
        data: {
            id: 'llmAgentflow_0',
            name: 'llmAgentflow',
            label: 'LLM 0',
            outputAnchors: [{ id: 'llmAgentflow_0-output-0', name: 'llmAgentflow', label: 'LLM 0', type: 'llmAgentflow' }]
        }
    }
]

const sampleFlow: FlowData = {
    nodes: sampleNodes,
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 }
}

describe('Agentflow WCAG 2.1 AA accessibility', () => {
    it('has zero axe violations in light mode', async () => {
        const { container } = render(<Agentflow apiBaseUrl='https://example.com' initialFlow={sampleFlow} isDarkMode={false} />)
        await waitFor(() => {
            expect(container.querySelector('.agentflow-canvas')).toBeInTheDocument()
        })
        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })

    it('has zero axe violations in dark mode', async () => {
        const { container } = render(<Agentflow apiBaseUrl='https://example.com' initialFlow={sampleFlow} isDarkMode={true} />)
        await waitFor(() => {
            expect(container.querySelector('.agentflow-canvas')).toBeInTheDocument()
        })
        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })

    it('ConnectNodeDialog validates connections and has zero axe violations', async () => {
        const onConnect = jest.fn()
        const onClose = jest.fn()
        const existingEdges: FlowEdge[] = [
            {
                id: 'edge_1',
                type: 'agentflowEdge',
                source: 'startAgentflow_0',
                sourceHandle: 'startAgentflow_0-output-0',
                target: 'llmAgentflow_0',
                targetHandle: 'llmAgentflow_0'
            }
        ]

        const { baseElement, rerender } = render(
            <ConnectNodeDialog
                open={true}
                sourceNodeId='startAgentflow_0'
                nodes={sampleNodes}
                edges={[]}
                onConnect={onConnect}
                onClose={onClose}
            />
        )

        const results = await axe(baseElement)
        expect(results).toHaveNoViolations()

        fireEvent.click(screen.getByRole('button', { name: 'Connect' }))
        expect(onConnect).toHaveBeenCalledWith({
            source: 'startAgentflow_0',
            sourceHandle: 'startAgentflow_0-output-0',
            target: 'llmAgentflow_0',
            targetHandle: 'llmAgentflow_0'
        })
        expect(onClose).toHaveBeenCalled()

        // Duplicate connection displays accessible alert
        rerender(
            <ConnectNodeDialog
                open={true}
                sourceNodeId='startAgentflow_0'
                nodes={sampleNodes}
                edges={existingEdges}
                onConnect={onConnect}
                onClose={onClose}
            />
        )
        fireEvent.click(screen.getByRole('button', { name: 'Connect' }))
        expect(screen.getByRole('alert')).toHaveTextContent(/already connected/i)
    })

    it('KeyboardShortcutsPopover renders shortcuts and closes on Escape with zero axe violations', async () => {
        const onToggle = jest.fn()
        const onClose = jest.fn()
        const { baseElement, rerender } = render(
            <main>
                <KeyboardShortcutsPopover open={false} onToggle={onToggle} onClose={onClose} />
            </main>
        )

        expect(screen.getByRole('button', { name: 'Keyboard shortcuts' })).toHaveAttribute('aria-expanded', 'false')

        rerender(
            <main>
                <KeyboardShortcutsPopover open={true} onToggle={onToggle} onClose={onClose} />
            </main>
        )
        expect(screen.getByRole('button', { name: 'Keyboard shortcuts', hidden: true })).toHaveAttribute('aria-expanded', 'true')
        const results = await axe(baseElement)
        expect(results).toHaveNoViolations()

        fireEvent.keyDown(screen.getByText('Canvas Keyboard Shortcuts'), { key: 'Escape' })
        expect(onClose).toHaveBeenCalled()
    })
})
