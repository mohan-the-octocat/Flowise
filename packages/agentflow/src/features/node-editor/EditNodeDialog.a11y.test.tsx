import { fireEvent, render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'

import type { InputParam, NodeData } from '@/core/types'

import { EditNodeDialog } from './EditNodeDialog'

expect.extend(toHaveNoViolations)

jest.mock('reactflow', () => ({
    ...jest.requireActual('reactflow'),
    useUpdateNodeInternals: () => jest.fn()
}))

jest.mock('@/infrastructure/store', () => ({
    useAgentflowContext: () => ({
        state: { nodes: [], edges: [] },
        updateNodeData: jest.fn()
    }),
    useConfigContext: () => ({
        isDarkMode: false
    })
}))

jest.mock('./useDynamicOutputPorts', () => ({
    useDynamicOutputPorts: () => ({
        cleanupOrphanedEdges: jest.fn()
    })
}))

describe('EditNodeDialog accessibility', () => {
    const inputParams: InputParam[] = [
        {
            id: 'llm_0-input-prompt-string',
            name: 'prompt',
            label: 'System Prompt',
            type: 'string',
            placeholder: 'Enter instructions'
        }
    ]

    const data: NodeData = {
        id: 'llm_0',
        name: 'llmAgentflow',
        label: 'LLM Node',
        hint: 'Configure model instructions',
        inputs: { prompt: 'Hello' },
        inputParams
    }

    it('has accessible dialog ARIA linkage, accessible rename buttons, Escape handling, and zero axe violations', async () => {
        const onCancel = jest.fn()
        const { baseElement } = render(<EditNodeDialog show={true} dialogProps={{ data, inputParams }} onCancel={onCancel} />)

        const dialog = screen.getByRole('dialog')
        expect(dialog).toHaveAttribute('aria-labelledby', 'edit-node-dialog-title')
        expect(dialog).toHaveAttribute('aria-describedby', 'edit-node-dialog-description')

        const editNameButton = screen.getByRole('button', { name: 'Edit Name' })
        fireEvent.click(editNameButton)
        expect(screen.getByLabelText('Node name')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Save Name' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()

        const results = await axe(baseElement)
        expect(results).toHaveNoViolations()

        fireEvent.keyDown(dialog, { key: 'Escape' })
        expect(onCancel).toHaveBeenCalled()
    })
})
