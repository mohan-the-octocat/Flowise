import PropTypes from 'prop-types'
import { Box, IconButton, Popover, Stack, Typography } from '@mui/material'
import { IconX } from '@tabler/icons-react'

const SHORTCUT_ITEMS = [
    { keys: 'Tab / Shift + Tab', description: 'Move focus between nodes, controls, and toolbar buttons' },
    { keys: 'Enter / Space (in Add Nodes)', description: 'Insert the focused node onto the canvas' },
    { keys: 'Arrow keys', description: 'Nudge selected node by 16px (hold Shift for 64px)' },
    { keys: 'C', description: 'Open Connect output dialog for the selected node' },
    { keys: 'Delete', description: 'Remove selected node(s) or edge(s) with Undo option (Backspace disabled)' },
    { keys: 'Ctrl + Z / Cmd + Z', description: 'Undo recent keyboard node or edge deletion' },
    { keys: '?', description: 'Toggle this keyboard shortcuts reference' },
    { keys: 'Escape', description: 'Close open dialogs, drawers, or popovers' }
]

const CanvasShortcutsPopover = ({ anchorEl, open, onClose }) => {
    const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation()
            onClose()
        }
    }

    return (
        <Popover
            open={open}
            anchorEl={anchorEl}
            onClose={onClose}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            PaperProps={{
                role: 'dialog',
                'aria-label': 'Canvas keyboard shortcuts',
                onKeyDown: handleKeyDown,
                sx: {
                    p: 2,
                    width: 'min(380px, calc(100vw - 24px))',
                    maxHeight: 'calc(100vh - 48px)',
                    overflowY: 'auto'
                }
            }}
        >
            <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1.5 }}>
                <Typography variant='h5' component='h2'>
                    Canvas Keyboard Shortcuts
                </Typography>
                <IconButton size='small' onClick={onClose} aria-label='Close keyboard shortcuts'>
                    <IconX size={16} aria-hidden='true' />
                </IconButton>
            </Stack>
            <Box component='dl' sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 1 }}>
                {SHORTCUT_ITEMS.map((item) => (
                    <Box key={item.keys} sx={{ display: 'contents' }}>
                        <Typography
                            component='dt'
                            variant='caption'
                            sx={{
                                fontWeight: 700,
                                fontFamily: 'monospace',
                                px: 0.75,
                                py: 0.25,
                                borderRadius: 1,
                                border: '1px solid',
                                borderColor: 'divider',
                                alignSelf: 'start',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {item.keys}
                        </Typography>
                        <Typography component='dd' variant='body2' sx={{ m: 0 }}>
                            {item.description}
                        </Typography>
                    </Box>
                ))}
            </Box>
        </Popover>
    )
}

CanvasShortcutsPopover.propTypes = {
    anchorEl: PropTypes.any,
    open: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired
}

export default CanvasShortcutsPopover
