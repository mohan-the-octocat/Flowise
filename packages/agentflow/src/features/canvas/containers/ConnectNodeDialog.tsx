import { useEffect, useId, useMemo, useState } from 'react'
import type { Connection } from 'reactflow'

import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Typography
} from '@mui/material'

import { isValidConnectionAgentflowV2 } from '@/core'
import type { FlowEdge, FlowNode } from '@/core/types'

export interface ConnectNodeDialogProps {
    open: boolean
    sourceNodeId: string | null
    nodes: FlowNode[]
    edges: FlowEdge[]
    onConnect: (connection: Connection) => void
    onClose: () => void
}

export function ConnectNodeDialog({ open, sourceNodeId, nodes, edges, onConnect, onClose }: ConnectNodeDialogProps) {
    const titleId = useId()
    const outputLabelId = useId()
    const targetLabelId = useId()

    const sourceNode = useMemo(() => nodes.find((n) => n.id === sourceNodeId) ?? null, [nodes, sourceNodeId])

    const outputOptions = useMemo(() => {
        if (!sourceNode) return []
        if (Array.isArray(sourceNode.data.outputAnchors) && sourceNode.data.outputAnchors.length > 0) {
            return sourceNode.data.outputAnchors.map((anchor, index) => ({
                id: anchor.id || `${sourceNode.id}-output-${index}`,
                label: anchor.label || anchor.name || `Output ${index + 1}`
            }))
        }
        return [{ id: `${sourceNode.id}-output-0`, label: 'Output' }]
    }, [sourceNode])

    const targetOptions = useMemo(() => {
        if (!sourceNode) return []
        return nodes.filter((n) => n.id !== sourceNode.id && n.data.name !== 'stickyNoteAgentflow')
    }, [nodes, sourceNode])

    const [selectedOutput, setSelectedOutput] = useState('')
    const [selectedTarget, setSelectedTarget] = useState('')
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    useEffect(() => {
        if (open) {
            setSelectedOutput(outputOptions[0]?.id ?? '')
            setSelectedTarget(targetOptions[0]?.id ?? '')
            setErrorMessage(null)
        }
    }, [open, sourceNodeId, outputOptions, targetOptions])

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault()
        if (!sourceNode || !selectedTarget) {
            setErrorMessage('Please select a target node.')
            return
        }

        const alreadyConnected = edges.some(
            (edge) =>
                edge.source === sourceNode.id && (edge.sourceHandle || '') === (selectedOutput || '') && edge.target === selectedTarget
        )
        if (alreadyConnected) {
            setErrorMessage('These nodes are already connected on this output.')
            return
        }

        if (!isValidConnectionAgentflowV2({ source: sourceNode.id, target: selectedTarget }, nodes, edges)) {
            setErrorMessage('Cannot connect these nodes: connection would create a cycle or violates flow rules.')
            return
        }

        onConnect({
            source: sourceNode.id,
            sourceHandle: selectedOutput || null,
            target: selectedTarget,
            targetHandle: selectedTarget
        })
        onClose()
    }

    const handleDialogKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.stopPropagation()
            onClose()
        }
    }

    return (
        <Dialog
            open={open && Boolean(sourceNode)}
            onClose={onClose}
            onKeyDown={handleDialogKeyDown}
            aria-labelledby={titleId}
            fullWidth
            maxWidth='xs'
            PaperProps={{ sx: { maxWidth: 'calc(100vw - 24px)' } }}
        >
            <form onSubmit={handleSubmit}>
                <DialogTitle id={titleId}>Connect {sourceNode?.data.label || 'Node'}</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        {targetOptions.length === 0 ? (
                            <Typography variant='body2' color='text.secondary'>
                                Add another node to the canvas before creating a connection.
                            </Typography>
                        ) : (
                            <>
                                <FormControl fullWidth size='small'>
                                    <InputLabel id={outputLabelId}>Output port</InputLabel>
                                    <Select
                                        labelId={outputLabelId}
                                        label='Output port'
                                        value={selectedOutput}
                                        onChange={(e) => {
                                            setSelectedOutput(e.target.value)
                                            setErrorMessage(null)
                                        }}
                                        inputProps={{ 'aria-label': 'Output port' }}
                                    >
                                        {outputOptions.map((option) => (
                                            <MenuItem key={option.id} value={option.id}>
                                                {option.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>

                                <FormControl fullWidth size='small'>
                                    <InputLabel id={targetLabelId}>Target node</InputLabel>
                                    <Select
                                        labelId={targetLabelId}
                                        label='Target node'
                                        value={selectedTarget}
                                        onChange={(e) => {
                                            setSelectedTarget(e.target.value)
                                            setErrorMessage(null)
                                        }}
                                        inputProps={{ 'aria-label': 'Target node' }}
                                    >
                                        {targetOptions.map((node) => (
                                            <MenuItem key={node.id} value={node.id}>
                                                {node.data.label || node.id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </>
                        )}

                        {errorMessage && (
                            <Alert severity='error' role='alert'>
                                {errorMessage}
                            </Alert>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button type='button' onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type='submit' variant='contained' disabled={targetOptions.length === 0}>
                        Connect
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    )
}

export default ConnectNodeDialog
