import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material'
import useConfirm from '@/hooks/useConfirm'
import { StyledButton } from '@/ui-component/button/StyledButton'

const ConfirmDialog = () => {
    const { onConfirm, onCancel, confirmState } = useConfirm()
    const cancelButtonRef = useRef(null)
    const portalElement = typeof document !== 'undefined' ? document.getElementById('portal') : null

    const component = confirmState.show ? (
        <Dialog
            fullWidth
            maxWidth='xs'
            open={confirmState.show}
            onClose={onCancel}
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
            PaperProps={{
                role: 'alertdialog',
                sx: {
                    maxWidth: 'calc(100vw - 24px)',
                    m: { xs: 1.5, sm: 4 }
                }
            }}
            TransitionProps={{
                onEntered: () => {
                    cancelButtonRef.current?.focus()
                }
            }}
            onKeyDown={(e) => {
                if (e.key === 'Escape') {
                    e.stopPropagation()
                }
            }}
        >
            <DialogTitle sx={{ fontSize: '1rem' }} id='alert-dialog-title'>
                {confirmState.title}
            </DialogTitle>
            <DialogContent>
                <span id='alert-dialog-description'>{confirmState.description}</span>
            </DialogContent>
            <DialogActions>
                <Button ref={cancelButtonRef} onClick={onCancel}>
                    {confirmState.cancelButtonName || 'Cancel'}
                </Button>
                <StyledButton variant='contained' onClick={onConfirm}>
                    {confirmState.confirmButtonName || 'Confirm'}
                </StyledButton>
            </DialogActions>
        </Dialog>
    ) : null

    return portalElement ? createPortal(component, portalElement) : component
}

export default ConfirmDialog
