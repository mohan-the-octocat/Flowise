import { useEffect, useId, useState } from 'react'
import PropTypes from 'prop-types'
import { FormControl, Switch, Typography } from '@mui/material'

export const SwitchInput = ({ label, value, onChange, disabled = false, ariaLabel }) => {
    const [myValue, setMyValue] = useState(value !== undefined ? !!value : false)
    const switchId = useId()

    useEffect(() => {
        setMyValue(value !== undefined ? !!value : false)
    }, [value])

    return (
        <>
            <FormControl
                sx={{ mt: 1, width: '100%', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                size='small'
            >
                {label && (
                    <Typography component='label' htmlFor={switchId}>
                        {label}
                    </Typography>
                )}
                <Switch
                    id={switchId}
                    disabled={disabled}
                    checked={myValue}
                    inputProps={{ 'aria-label': ariaLabel || label || 'Toggle option' }}
                    onChange={(event) => {
                        setMyValue(event.target.checked)
                        onChange(event.target.checked)
                    }}
                />
            </FormControl>
        </>
    )
}

SwitchInput.propTypes = {
    label: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
    onChange: PropTypes.func,
    disabled: PropTypes.bool,
    ariaLabel: PropTypes.string
}
