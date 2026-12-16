import { createPortal } from 'react-dom'
import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'

import { Button, Dialog, DialogActions, DialogContent, OutlinedInput, DialogTitle, InputLabel } from '@mui/material'
import { StyledButton } from '@/ui-component/button/StyledButton'

const SaveChatflowDialog = ({ show, dialogProps, onCancel, onConfirm }) => {
    const portalElement = typeof document !== 'undefined' ? document.getElementById('portal') : null
    const inputRef = useRef(null)

    const [chatflowName, setChatflowName] = useState('')
    const [isReadyToSave, setIsReadyToSave] = useState(false)

    useEffect(() => {
        if (chatflowName) setIsReadyToSave(true)
        else setIsReadyToSave(false)
    }, [chatflowName])

    const handleDialogKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation()
        }
    }

    const component = show ? (
        <Dialog
            open={show}
            fullWidth
            maxWidth='xs'
            onClose={onCancel}
            onKeyDown={handleDialogKeyDown}
            aria-labelledby='save-chatflow-dialog-title'
            TransitionProps={{
                onEntered: () => {
                    inputRef.current?.focus()
                }
            }}
            PaperProps={{
                sx: {
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: 'calc(100vh - 32px)'
                }
            }}
        >
            <DialogTitle sx={{ fontSize: '1rem' }} id='save-chatflow-dialog-title'>
                {dialogProps.title}
            </DialogTitle>
            <DialogContent>
                <InputLabel htmlFor='chatflow-name' sx={{ mt: 0.5, mb: 0.5, fontSize: '0.875rem' }}>
                    Name
                </InputLabel>
                <OutlinedInput
                    inputRef={inputRef}
                    id='chatflow-name'
                    type='text'
                    fullWidth
                    placeholder='My New Chatflow'
                    value={chatflowName}
                    onChange={(e) => setChatflowName(e.target.value)}
                    onKeyDown={(e) => {
                        if (isReadyToSave && e.key === 'Enter') onConfirm(e.target.value)
                    }}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onCancel}>{dialogProps.cancelButtonName}</Button>
                <StyledButton disabled={!isReadyToSave} variant='contained' onClick={() => onConfirm(chatflowName)}>
                    {dialogProps.confirmButtonName}
                </StyledButton>
            </DialogActions>
        </Dialog>
    ) : null

    return portalElement ? createPortal(component, portalElement) : component
}

SaveChatflowDialog.propTypes = {
    show: PropTypes.bool,
    dialogProps: PropTypes.object,
    onCancel: PropTypes.func,
    onConfirm: PropTypes.func
}

export default SaveChatflowDialog
