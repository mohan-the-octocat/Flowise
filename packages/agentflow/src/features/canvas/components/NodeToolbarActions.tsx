import { memo } from 'react'
import { Position } from 'reactflow'

import { ButtonGroup, IconButton } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconCopy, IconEdit, IconInfoCircle, IconPlugConnected, IconTrash } from '@tabler/icons-react'

import { useAgentflowContext, useConfigContext } from '@/infrastructure/store'

import { useOpenNodeEditor } from '../hooks'
import { StyledNodeToolbar } from '../styled'

export interface NodeToolbarActionsProps {
    nodeId: string
    nodeName: string
    isVisible: boolean
    onInfoClick?: () => void
    onConnectClick?: () => void
}

/**
 * Toolbar with action buttons for a node (duplicate, edit, connect, delete, info)
 */
function NodeToolbarActionsComponent({ nodeId, nodeName, isVisible, onInfoClick, onConnectClick }: NodeToolbarActionsProps) {
    const theme = useTheme()
    const { isDarkMode, readOnly = false } = useConfigContext()
    const { deleteNode, duplicateNode } = useAgentflowContext()
    const { openNodeEditor } = useOpenNodeEditor()

    const handleEditClick = () => {
        openNodeEditor(nodeId)
    }

    if (readOnly && !onInfoClick) {
        return null
    }

    // ReactFlow's NodeToolbar treats `isVisible={false}` differently from `isVisible={undefined}`.
    // When `false`, the toolbar is force-hidden; when `undefined`, it falls back to ReactFlow's
    // internal hover logic. We want force-show (true) or default behavior (undefined), never force-hide.
    return (
        <StyledNodeToolbar position={Position.Top} offset={5} align='center' isVisible={isVisible || undefined}>
            <ButtonGroup sx={{ gap: 1 }} variant='outlined' aria-label='Node actions'>
                {!readOnly && nodeName !== 'startAgentflow' && (
                    <IconButton
                        size='small'
                        title='Duplicate'
                        aria-label='Duplicate'
                        onClick={() => duplicateNode(nodeId)}
                        sx={{
                            color: isDarkMode ? 'white' : 'inherit',
                            '&:hover': { color: theme.palette.primary.main }
                        }}
                    >
                        <IconCopy size={20} aria-hidden='true' />
                    </IconButton>
                )}
                {!readOnly && nodeName !== 'stickyNoteAgentflow' && (
                    <IconButton
                        size='small'
                        title='Edit'
                        aria-label='Edit'
                        onClick={handleEditClick}
                        sx={{
                            color: isDarkMode ? 'white' : 'inherit',
                            '&:hover': { color: theme.palette.primary.main }
                        }}
                    >
                        <IconEdit size={20} aria-hidden='true' />
                    </IconButton>
                )}
                {!readOnly && onConnectClick && nodeName !== 'stickyNoteAgentflow' && (
                    <IconButton
                        size='small'
                        title='Connect output'
                        aria-label='Connect output'
                        onClick={onConnectClick}
                        sx={{
                            color: isDarkMode ? 'white' : 'inherit',
                            '&:hover': { color: theme.palette.primary.main }
                        }}
                    >
                        <IconPlugConnected size={20} aria-hidden='true' />
                    </IconButton>
                )}
                {!readOnly && (
                    <IconButton
                        size='small'
                        title='Delete'
                        aria-label='Delete'
                        onClick={() => deleteNode(nodeId)}
                        sx={{
                            color: isDarkMode ? 'white' : 'inherit',
                            '&:hover': { color: theme.palette.error.main }
                        }}
                    >
                        <IconTrash size={20} aria-hidden='true' />
                    </IconButton>
                )}
                {onInfoClick && (
                    <IconButton
                        size='small'
                        title='Info'
                        aria-label='Info'
                        onClick={onInfoClick}
                        sx={{
                            color: isDarkMode ? 'white' : 'inherit',
                            '&:hover': { color: theme.palette.info.main }
                        }}
                    >
                        <IconInfoCircle size={20} aria-hidden='true' />
                    </IconButton>
                )}
            </ButtonGroup>
        </StyledNodeToolbar>
    )
}

export const NodeToolbarActions = memo(NodeToolbarActionsComponent)
