import { act, fireEvent, render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'

import type { FlowNode } from '@/core/types'

import { ValidationFeedback } from './ValidationFeedback'

expect.extend(toHaveNoViolations)

jest.mock('@/infrastructure/store', () => ({
    useAgentflowContext: () => ({
        state: { reactFlowInstance: { setCenter: jest.fn() } }
    }),
    useConfigContext: () => ({
        isDarkMode: false
    })
}))

describe('ValidationFeedback accessibility', () => {
    beforeEach(() => {
        jest.useFakeTimers()
    })

    afterEach(() => {
        jest.useRealTimers()
    })

    it('announces validation summary via debounced polite live region and has zero axe violations', async () => {
        const nodes: FlowNode[] = [
            {
                id: 'llm_0',
                type: 'agentflowNode',
                position: { x: 100, y: 100 },
                data: { id: 'llm_0', name: 'llmAgentflow', label: 'LLM 0' }
            }
        ]
        const setNodes = jest.fn()

        const { container } = render(<ValidationFeedback nodes={nodes} edges={[]} availableNodes={[]} setNodes={setNodes} />)

        const trigger = screen.getByRole('button', { name: 'validation' })
        expect(trigger).toHaveAttribute('aria-expanded', 'false')

        fireEvent.click(trigger)
        expect(trigger).toHaveAttribute('aria-expanded', 'true')
        expect(trigger).toHaveAttribute('aria-controls', 'validation-feedback-panel')

        fireEvent.click(screen.getByRole('button', { name: 'Validate flow' }))

        act(() => {
            jest.advanceTimersByTime(450)
        })

        const liveRegion = screen.getByRole('status')
        expect(liveRegion).toHaveAttribute('aria-live', 'polite')
        expect(liveRegion.textContent).toMatch(/validation/i)

        jest.useRealTimers()
        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })
})
