import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { FormControl, OutlinedInput, InputBase, Popover, InputAdornment, IconButton } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconEye, IconEyeOff } from '@tabler/icons-react'
import SelectVariable from '@/ui-component/json/SelectVariable'
import { getAvailableNodesForVariable } from '@/utils/genericHelper'

export const Input = ({
    inputParam,
    value,
    nodes,
    edges,
    nodeId,
    onChange,
    onBlur,
    disabled = false,
    id,
    autoComplete,
    required,
    ariaInvalid,
    ariaDescribedBy,
    ariaLabel
}) => {
    const theme = useTheme()
    const [myValue, setMyValue] = useState(value ?? '')
    const [anchorEl, setAnchorEl] = useState(null)
    const [availableNodesForVariable, setAvailableNodesForVariable] = useState([])
    const [isPasswordVisible, setIsPasswordVisible] = useState(false)
    const ref = useRef(null)
    const inputElementRef = useRef(null)
    const selectionRangeRef = useRef({ start: null, end: null })

    const openPopOver = Boolean(anchorEl)
    const hasPasswordToggle = (inputParam?.type === 'password' || inputParam?.type === 'url') && !!inputParam?.enablePasswordToggle
    const resolvedId = id || inputParam?.id || inputParam?.name
    const resolvedAutoComplete = autoComplete ?? inputParam?.autoComplete
    const resolvedRequired = required ?? inputParam?.required
    const resolvedAriaLabel = ariaLabel ?? inputParam?.ariaLabel ?? (!id ? inputParam?.label || inputParam?.name : undefined)

    const handleClosePopOver = () => {
        setAnchorEl(null)
    }

    const setNewVal = (val) => {
        const newVal = myValue + val.substring(2)
        onChange(newVal)
        setMyValue(newVal)
    }

    const getInputType = (type) => {
        switch (type) {
            case 'string':
                return 'text'
            case 'password':
            case 'url':
                return 'password'
            case 'number':
                return 'number'
            case 'email':
                return 'email'
            default:
                return 'text'
        }
    }

    const handleTogglePasswordVisibility = () => {
        const inputElement = inputElementRef.current
        if (inputElement) {
            selectionRangeRef.current = {
                start: inputElement.selectionStart,
                end: inputElement.selectionEnd
            }
        }
        setIsPasswordVisible((prev) => !prev)
    }

    useEffect(() => {
        if (!hasPasswordToggle) return
        const { start, end } = selectionRangeRef.current
        if (start === null || end === null || !inputElementRef.current) return
        requestAnimationFrame(() => {
            inputElementRef.current?.focus()
            inputElementRef.current?.setSelectionRange(start, end)
        })
    }, [hasPasswordToggle, isPasswordVisible])

    useEffect(() => {
        if (!disabled && nodes && edges && nodeId && inputParam) {
            const nodesForVariable = inputParam?.acceptVariable ? getAvailableNodesForVariable(nodes, edges, nodeId, inputParam.id) : []
            setAvailableNodesForVariable(nodesForVariable)
        }
    }, [disabled, inputParam, nodes, edges, nodeId])

    useEffect(() => {
        if (typeof myValue === 'string' && myValue && myValue.endsWith('{{')) {
            setAnchorEl(ref.current)
        }
    }, [myValue])

    return (
        <>
            {inputParam.name === 'note' ? (
                <FormControl sx={{ width: '100%', height: 'auto' }} size='small'>
                    <InputBase
                        id={id || nodeId}
                        size='small'
                        disabled={disabled}
                        type={getInputType(inputParam.type)}
                        placeholder={inputParam.placeholder}
                        multiline={!!inputParam.rows}
                        minRows={inputParam.rows ?? 1}
                        value={myValue}
                        name={inputParam.name}
                        onChange={(e) => {
                            setMyValue(e.target.value)
                            onChange(e.target.value)
                        }}
                        onBlur={(e) => {
                            if (onBlur) onBlur(e.target.value)
                        }}
                        inputProps={{
                            step: inputParam.step ?? 1,
                            'aria-label': resolvedAriaLabel || 'Sticky note text',
                            style: {
                                border: 'none',
                                background: 'none',
                                color: 'inherit'
                            }
                        }}
                        sx={{
                            border: 'none',
                            background: 'none',
                            padding: '10px 14px',
                            textarea: {
                                '&::placeholder': {
                                    color: '#616161'
                                }
                            }
                        }}
                    />
                </FormControl>
            ) : (
                <FormControl sx={{ mt: 1, width: '100%' }} size='small' error={Boolean(ariaInvalid)}>
                    <OutlinedInput
                        id={resolvedId}
                        size='small'
                        disabled={disabled}
                        required={Boolean(resolvedRequired)}
                        error={Boolean(ariaInvalid)}
                        autoComplete={resolvedAutoComplete}
                        type={hasPasswordToggle ? (isPasswordVisible ? 'text' : 'password') : getInputType(inputParam.type)}
                        placeholder={inputParam.placeholder}
                        multiline={!!inputParam.rows}
                        rows={inputParam.rows ?? 1}
                        value={myValue}
                        name={inputParam.name}
                        inputRef={inputElementRef}
                        onChange={(e) => {
                            setMyValue(e.target.value)
                            onChange(e.target.value)
                        }}
                        onBlur={(e) => {
                            if (onBlur) onBlur(e.target.value)
                        }}
                        inputProps={{
                            step: inputParam.step ?? 1,
                            'aria-label': resolvedAriaLabel,
                            'aria-required': resolvedRequired ? 'true' : undefined,
                            'aria-invalid': ariaInvalid ? 'true' : undefined,
                            'aria-describedby': ariaDescribedBy || undefined,
                            style: {
                                height: inputParam.rows ? '90px' : 'inherit'
                            }
                        }}
                        endAdornment={
                            hasPasswordToggle ? (
                                <InputAdornment position='end'>
                                    <IconButton
                                        type='button'
                                        edge='end'
                                        onClick={handleTogglePasswordVisibility}
                                        onMouseDown={(e) => e.preventDefault()}
                                        aria-pressed={isPasswordVisible}
                                        aria-label={
                                            isPasswordVisible
                                                ? `Hide ${inputParam.label || 'password'}`
                                                : `Show ${inputParam.label || 'password'}`
                                        }
                                    >
                                        {isPasswordVisible ? (
                                            <IconEyeOff size={18} aria-hidden='true' />
                                        ) : (
                                            <IconEye size={18} aria-hidden='true' />
                                        )}
                                    </IconButton>
                                </InputAdornment>
                            ) : undefined
                        }
                        sx={{
                            '& .MuiOutlinedInput-notchedOutline': {
                                borderColor: theme.palette.grey[900] + 25
                            }
                        }}
                    />
                </FormControl>
            )}
            <div ref={ref}></div>
            {inputParam?.acceptVariable && (
                <Popover
                    open={openPopOver}
                    anchorEl={anchorEl}
                    onClose={handleClosePopOver}
                    anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'left'
                    }}
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'left'
                    }}
                >
                    <SelectVariable
                        disabled={disabled}
                        availableNodesForVariable={availableNodesForVariable}
                        onSelectAndReturnVal={(val) => {
                            setNewVal(val)
                            handleClosePopOver()
                        }}
                    />
                </Popover>
            )}
        </>
    )
}

Input.propTypes = {
    inputParam: PropTypes.object,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onChange: PropTypes.func,
    onBlur: PropTypes.func,
    disabled: PropTypes.bool,
    nodes: PropTypes.array,
    edges: PropTypes.array,
    nodeId: PropTypes.string,
    id: PropTypes.string,
    autoComplete: PropTypes.string,
    required: PropTypes.bool,
    ariaInvalid: PropTypes.bool,
    ariaDescribedBy: PropTypes.string,
    ariaLabel: PropTypes.string
}
