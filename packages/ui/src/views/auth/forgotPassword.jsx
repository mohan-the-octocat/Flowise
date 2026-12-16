import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'

// material-ui
import { Alert, Box, Stack, Typography, useTheme } from '@mui/material'

// project imports
import { StyledButton } from '@/ui-component/button/StyledButton'
import MainCard from '@/ui-component/cards/MainCard'
import { Input } from '@/ui-component/input/Input'
import { BackdropLoader } from '@/ui-component/loading/BackdropLoader'

// API
import accountApi from '@/api/account.api'

// Hooks
import useApi from '@/hooks/useApi'
import { useConfig } from '@/store/context/ConfigContext'
import { useError } from '@/store/context/ErrorContext'

// utils
import useNotifier from '@/utils/useNotifier'

// Icons
import { IconCircleCheck, IconExclamationCircle } from '@tabler/icons-react'

// ==============================|| ForgotPasswordPage ||============================== //

const ForgotPasswordPage = () => {
    const theme = useTheme()
    useNotifier()
    const emailId = useId()
    const helpId = useId()

    const usernameInput = {
        label: 'Email',
        name: 'username',
        type: 'email',
        placeholder: 'user@company.com'
    }
    const [usernameVal, setUsernameVal] = useState('')
    const { isEnterpriseLicensed } = useConfig()

    const [isLoading, setLoading] = useState(false)
    const [responseMsg, setResponseMsg] = useState(undefined)

    const { authRateLimitError, setAuthRateLimitError } = useError()

    const forgotPasswordApi = useApi(accountApi.forgotPassword)

    const sendResetRequest = async (event) => {
        event.preventDefault()
        setAuthRateLimitError(null)
        const body = {
            user: {
                email: usernameVal
            }
        }
        setLoading(true)
        await forgotPasswordApi.request(body)
    }

    useEffect(() => {
        setAuthRateLimitError(null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [setAuthRateLimitError])

    useEffect(() => {
        if (forgotPasswordApi.error) {
            setResponseMsg({
                type: 'error',
                msg: 'Unable to process password reset request. Please try again or contact your administrator.'
            })
            setLoading(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [forgotPasswordApi.error])

    useEffect(() => {
        if (forgotPasswordApi.data) {
            setResponseMsg({
                type: 'success',
                msg: 'If an account matches that email address, password reset instructions have been sent.'
            })
            setLoading(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [forgotPasswordApi.data])

    return (
        <>
            <MainCard sx={{ width: '100%', maxWidth: '540px' }}>
                <Stack flexDirection='column' sx={{ width: '100%', maxWidth: '480px', gap: 3 }}>
                    {responseMsg && responseMsg?.type === 'error' && (
                        <Alert role='alert' icon={<IconExclamationCircle aria-hidden='true' />} variant='filled' severity='error'>
                            {responseMsg.msg}
                        </Alert>
                    )}
                    {authRateLimitError && (
                        <Alert role='alert' icon={<IconExclamationCircle aria-hidden='true' />} variant='filled' severity='error'>
                            {authRateLimitError}
                        </Alert>
                    )}
                    {responseMsg && responseMsg?.type !== 'error' && (
                        <Alert role='status' icon={<IconCircleCheck aria-hidden='true' />} variant='filled' severity='success'>
                            {responseMsg.msg}
                        </Alert>
                    )}
                    <Stack sx={{ gap: 1 }}>
                        <Typography variant='h1'>Forgot Password?</Typography>
                        <Typography variant='body2' sx={{ color: theme.palette.text.secondary }}>
                            Have a reset password code?{' '}
                            <Link style={{ color: theme.palette.primary.main }} to='/reset-password'>
                                Change your password here
                            </Link>
                            .
                        </Typography>
                    </Stack>
                    <form onSubmit={sendResetRequest} noValidate>
                        <Stack sx={{ width: '100%', flexDirection: 'column', alignItems: 'left', justifyContent: 'center', gap: 2 }}>
                            <Box>
                                <div style={{ display: 'flex', flexDirection: 'row' }}>
                                    <Typography component='label' htmlFor={emailId}>
                                        Email
                                        <span style={{ color: theme.palette.error.main }} aria-hidden='true'>
                                            &nbsp;*
                                        </span>
                                    </Typography>
                                    <div style={{ flexGrow: 1 }}></div>
                                </div>
                                <Input
                                    id={emailId}
                                    inputParam={usernameInput}
                                    autoComplete='email'
                                    required
                                    ariaDescribedBy={isEnterpriseLicensed ? helpId : undefined}
                                    onChange={(newValue) => setUsernameVal(newValue)}
                                    value={usernameVal}
                                    showDialog={false}
                                />
                                {isEnterpriseLicensed && (
                                    <Typography id={helpId} variant='caption'>
                                        <i>If you forgot the email you used for signing up, please contact your administrator.</i>
                                    </Typography>
                                )}
                            </Box>
                            <StyledButton
                                variant='contained'
                                style={{ borderRadius: 12, height: 40, marginRight: 5 }}
                                disabled={!usernameVal}
                                type='submit'
                            >
                                Send Reset Password Instructions
                            </StyledButton>
                        </Stack>
                    </form>
                    <BackdropLoader open={isLoading} />
                </Stack>
            </MainCard>
        </>
    )
}

export default ForgotPasswordPage
