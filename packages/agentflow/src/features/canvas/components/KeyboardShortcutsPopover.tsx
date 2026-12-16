import { useRef } from 'react'

import { Box, IconButton, Popover, Typography } from '@mui/material'
import { IconKeyboard } from '@tabler/icons-react'

export interface KeyboardShortcutsPopoverProps {
    open: boolean
    onToggle: () => void
    onClose: () => void
}

const SHORTCUTS = [
    { keys: 'Tab / Shift+Tab', description: 'Navigate canvas controls and nodes' },
    { keys: 'Arrow keys', description: 'Nudge selected node by 16px' },
    { keys: 'Shift + Arrow', description: 'Nudge selected node by 64px' },
    { keys: 'Enter', description: 'Edit selected node' },
    { keys: 'C', description: 'Connect selected node to another node' },
    { keys: 'Delete', description: 'Delete selected node or edge' },
    { keys: 'Ctrl/Cmd + Z', description: 'Undo last canvas deletion' },
    { keys: 'Ctrl/Cmd + S', description: 'Validate and save flow' },
    { keys: '?', description: 'Toggle keyboard shortcuts help' },
    { keys: 'Escape', description: 'Close active dialog or popover' }
]

export function KeyboardShortcutsPopover({ open, onToggle, onClose }: KeyboardShortcutsPopoverProps) {
    const buttonRef = useRef<HTMLButtonElement>(null)

    const handlePopoverKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.stopPropagation()
            onClose()
        }
    }

    return (
        <>
            <IconButton
                ref={buttonRef}
                size='small'
                aria-label='Keyboard shortcuts'
                title='Keyboard shortcuts'
                aria-expanded={open}
                aria-controls={open ? 'canvas-shortcuts-popover' : undefined}
                onClick={onToggle}
                sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    boxShadow: 2,
                    '&:hover': {
                        bgcolor: 'action.hover'
                    }
                }}
            >
                <IconKeyboard size={20} aria-hidden='true' />
            </IconButton>

            <Popover
                id='canvas-shortcuts-popover'
                open={open}
                anchorEl={buttonRef.current}
                onClose={onClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                PaperProps={{
                    role: 'dialog',
                    'aria-label': 'Canvas keyboard shortcuts',
                    sx: {
                        mt: 1,
                        p: 2,
                        width: 'min(340px, calc(100vw - 24px))'
                    }
                }}
            >
                <Box onKeyDown={handlePopoverKeyDown}>
                    <Typography variant='subtitle2' component='h2' sx={{ mb: 1.5, fontWeight: 600 }}>
                        Canvas Keyboard Shortcuts
                    </Typography>
                    <Box
                        component='dl'
                        sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 12px', alignItems: 'baseline' }}
                    >
                        {SHORTCUTS.map((item) => (
                            <Box key={item.keys} sx={{ display: 'contents' }}>
                                <Box
                                    component='dt'
                                    sx={{
                                        fontFamily: 'monospace',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        px: 0.75,
                                        py: 0.25,
                                        borderRadius: 0.75,
                                        bgcolor: 'action.hover',
                                        color: 'text.primary',
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    {item.keys}
                                </Box>
                                <Box component='dd' sx={{ m: 0, fontSize: '0.8125rem', color: 'text.secondary' }}>
                                    {item.description}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Box>
            </Popover>
        </>
    )
}

export default KeyboardShortcutsPopover
