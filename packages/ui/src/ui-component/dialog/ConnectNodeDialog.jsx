import { useEffect, useId, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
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
import { extractNodeInputHandles, extractNodeOutputHandles } from '@/utils/keyboardCanvas'

const ConnectNodeDialog = ({ open, sourceNode, nodes = [], isAgentflowV2 = false, isValidConnection, onConnect, onClose }) => {
    const titleId = useId()
    const sourceHandleLabelId = useId()
    const targetNodeLabelId = useId()
    const targetHandleLabelId = useId()

    const sourceHandles = useMemo(() => extractNodeOutputHandles(sourceNode, isAgentflowV2), [sourceNode, isAgentflowV2])

    const candidateTargets = useMemo(() => {
        if (!sourceNode) return []
        return nodes.filter((node) => {
            if (!node || node.id === sourceNode.id) return false
            return extractNodeInputHandles(node, isAgentflowV2).length > 0
        })
    }, [nodes, sourceNode, isAgentflowV2])

    const [sourceHandleId, setSourceHandleId] = useState('')
    const [targetNodeId, setTargetNodeId] = useState('')
    const [targetHandleId, setTargetHandleId] = useState('')
    const [errorMessage, setErrorMessage] = useState('')

    const selectedTargetNode = useMemo(
        () => candidateTargets.find((node) => node.id === targetNodeId) || null,
        [candidateTargets, targetNodeId]
    )

    const targetHandles = useMemo(() => extractNodeInputHandles(selectedTargetNode, isAgentflowV2), [selectedTargetNode, isAgentflowV2])

    useEffect(() => {
        if (open) {
            setErrorMessage('')
            setSourceHandleId(sourceHandles[0]?.id || '')
            const firstTarget = candidateTargets[0] || null
            setTargetNodeId(firstTarget?.id || '')
            const firstTargetHandles = extractNodeInputHandles(firstTarget, isAgentflowV2)
            setTargetHandleId(firstTargetHandles[0]?.id || '')
        }
    }, [open, sourceHandles, candidateTargets, isAgentflowV2])

    useEffect(() => {
        if (selectedTargetNode) {
            const handles = extractNodeInputHandles(selectedTargetNode, isAgentflowV2)
            setTargetHandleId(handles[0]?.id || '')
        } else {
            setTargetHandleId('')
        }
    }, [selectedTargetNode, isAgentflowV2])

    const handleSubmit = (event) => {
        event.preventDefault()
        setErrorMessage('')

        if (!sourceNode || !sourceHandleId || !targetNodeId || !targetHandleId) {
            setErrorMessage('Select a source output handle, target node, and target input handle before connecting.')
            return
        }

        const connection = {
            source: sourceNode.id,
            sourceHandle: sourceHandleId,
            target: targetNodeId,
            targetHandle: targetHandleId
        }

        if (typeof isValidConnection === 'function' && !isValidConnection(connection)) {
            setErrorMessage('Connection rejected: incompatible port types, duplicate link, or cycle detected.')
            return
        }

        onConnect(connection, selectedTargetNode)
    }

    const handleDialogKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation()
        }
    }

    return (
        <Dialog
            open={open}
            onClose={onClose}
            onKeyDown={handleDialogKeyDown}
            aria-labelledby={titleId}
            fullWidth
            maxWidth='sm'
            PaperProps={{
                sx: {
                    maxWidth: 'min(480px, calc(100vw - 24px))',
                    margin: '12px'
                }
            }}
        >
            <form onSubmit={handleSubmit}>
                <DialogTitle id={titleId}>Connect output from {sourceNode?.data?.label || sourceNode?.id || 'selected node'}</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 0.5 }}>
                        {errorMessage && (
                            <Alert severity='error' role='alert'>
                                {errorMessage}
                            </Alert>
                        )}

                        {sourceHandles.length === 0 ? (
                            <Typography variant='body2'>The selected node has no output handles available to connect.</Typography>
                        ) : candidateTargets.length === 0 ? (
                            <Typography variant='body2'>Add another node with an input handle to create a connection.</Typography>
                        ) : (
                            <>
                                <FormControl fullWidth size='small'>
                                    <InputLabel id={sourceHandleLabelId}>Source output handle</InputLabel>
                                    <Select
                                        labelId={sourceHandleLabelId}
                                        value={sourceHandleId}
                                        label='Source output handle'
                                        onChange={(e) => {
                                            setSourceHandleId(e.target.value)
                                            setErrorMessage('')
                                        }}
                                    >
                                        {sourceHandles.map((handle) => (
                                            <MenuItem key={handle.id} value={handle.id}>
                                                {handle.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>

                                <FormControl fullWidth size='small'>
                                    <InputLabel id={targetNodeLabelId}>Target node</InputLabel>
                                    <Select
                                        labelId={targetNodeLabelId}
                                        value={targetNodeId}
                                        label='Target node'
                                        onChange={(e) => {
                                            setTargetNodeId(e.target.value)
                                            setErrorMessage('')
                                        }}
                                    >
                                        {candidateTargets.map((node) => (
                                            <MenuItem key={node.id} value={node.id}>
                                                {node.data?.label || node.id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>

                                <FormControl fullWidth size='small'>
                                    <InputLabel id={targetHandleLabelId}>Target input handle</InputLabel>
                                    <Select
                                        labelId={targetHandleLabelId}
                                        value={targetHandleId}
                                        label='Target input handle'
                                        onChange={(e) => {
                                            setTargetHandleId(e.target.value)
                                            setErrorMessage('')
                                        }}
                                    >
                                        {targetHandles.map((handle) => (
                                            <MenuItem key={handle.id} value={handle.id}>
                                                {handle.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button type='button' onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type='submit' variant='contained' disabled={sourceHandles.length === 0 || candidateTargets.length === 0}>
                        Connect
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    )
}

ConnectNodeDialog.propTypes = {
    open: PropTypes.bool.isRequired,
    sourceNode: PropTypes.object,
    nodes: PropTypes.array,
    isAgentflowV2: PropTypes.bool,
    isValidConnection: PropTypes.func,
    onConnect: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired
}

export default ConnectNodeDialog
