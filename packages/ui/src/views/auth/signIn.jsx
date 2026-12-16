import { useEffect, useId, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'

// material-ui
import { Stack, useTheme, Typography, Box, Alert, Button, Divider, Icon } from '@mui/material'
import { IconExclamationCircle } from '@tabler/icons-react'
import { LoadingButton } from '@mui/lab'

// project imports
import MainCard from '@/ui-component/cards/MainCard'
import { Input } from '@/ui-component/input/Input'

// Hooks
import useApi from '@/hooks/useApi'
import { useConfig } from '@/store/context/ConfigContext'
import { useError } from '@/store/context/ErrorContext'

// API
import authApi from '@/api/auth'
import accountApi from '@/api/account.api'
import loginMethodApi from '@/api/loginmethod'
import ssoApi from '@/api/sso'

// utils
import useNotifier from '@/utils/useNotifier'

// store
import { loginSuccess, logoutSuccess } from '@/store/reducers/authSlice'
import { store } from '@/store'

// icons
import AzureSSOLoginIcon from '@/assets/images/microsoft-azure.svg'
import GoogleSSOLoginIcon from '@/assets/images/google.svg'
import Auth0SSOLoginIcon from '@/assets/images/auth0.svg'
import GithubSSOLoginIcon from '@/assets/images/github.svg'

// ==============================|| SignInPage ||============================== //

const GENERIC_AUTH_ERROR = 'Invalid email or password. Please try again.'

const SignInPage = () => {
    const theme = useTheme()
    useSelector((state) => state.customization)
    useNotifier()
    const { isEnterpriseLicensed, isCloud, isOpenSource } = useConfig()

    const emailId = useId()
    const passwordId = useId()
    const errorAlertId = useId()

    const usernameInput = {
        label: 'Email',
        name: 'username',
        type: 'email',
        placeholder: 'user@company.com'
    }
    const passwordInput = {
        label: 'Password',
        name: 'password',
        type: 'password',
        placeholder: '********',
        enablePasswordToggle: true
    }
    const [usernameVal, setUsernameVal] = useState('')
    const [passwordVal, setPasswordVal] = useState('')
    const [configuredSsoProviders, setConfiguredSsoProviders] = useState([])
    const [authError, setAuthError] = useState(undefined)
    const [loading, setLoading] = useState(false)
    const [showResendButton, setShowResendButton] = useState(false)
    const [successMessage, setSuccessMessage] = useState('')

    const { authRateLimitError, setAuthRateLimitError } = useError()

    const loginApi = useApi(authApi.login)
    const ssoLoginApi = useApi(ssoApi.ssoLogin)
    const getDefaultProvidersApi = useApi(loginMethodApi.getDefaultLoginMethods)
    const navigate = useNavigate()
    const location = useLocation()
    const resendVerificationApi = useApi(accountApi.resendVerificationEmail)

    const doLogin = (event) => {
        event.preventDefault()
        setAuthRateLimitError(null)
        setAuthError(undefined)
        if (!usernameVal.trim() || !passwordVal) {
            setAuthError('Please enter both your email address and password.')
            return
        }
        setLoading(true)
        const body = {
            email: usernameVal,
            password: passwordVal
        }
        loginApi.request(body)
    }

    useEffect(() => {
        if (loginApi.error) {
            setLoading(false)
            if (loginApi.error.response?.status === 401 && loginApi.error.response?.data?.redirectUrl) {
                window.location.href = loginApi.error.response.data.data.redirectUrl
            } else {
                const serverMessage = loginApi.error.response?.data?.message
                if (serverMessage === 'User Email Unverified') {
                    setAuthError(serverMessage)
                } else {
                    setAuthError(GENERIC_AUTH_ERROR)
                }
            }
        }
    }, [loginApi.error])

    useEffect(() => {
        store.dispatch(logoutSuccess())
        setAuthRateLimitError(null)
        if (!isOpenSource) {
            getDefaultProvidersApi.request()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [setAuthRateLimitError, isOpenSource])

    useEffect(() => {
        // Parse the "user" query parameter from the URL
        const queryParams = new URLSearchParams(location.search)
        const errorData = queryParams.get('error')
        if (!errorData) return
        try {
            const parsedErrorData = JSON.parse(decodeURIComponent(errorData))
            setAuthError(parsedErrorData.message || GENERIC_AUTH_ERROR)
        } catch {
            setAuthError(GENERIC_AUTH_ERROR)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.search])

    useEffect(() => {
        if (loginApi.data) {
            setLoading(false)
            store.dispatch(loginSuccess(loginApi.data))
            navigate(location.state?.path || '/')
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loginApi.data])

    useEffect(() => {
        if (ssoLoginApi.data) {
            store.dispatch(loginSuccess(ssoLoginApi.data))
            navigate(location.state?.path || '/')
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ssoLoginApi.data])

    useEffect(() => {
        if (ssoLoginApi.error) {
            if (ssoLoginApi.error?.response?.status === 401 && ssoLoginApi.error?.response?.data.redirectUrl) {
                window.location.href = ssoLoginApi.error.response.data.redirectUrl
            } else {
                setAuthError(GENERIC_AUTH_ERROR)
            }
        }
    }, [ssoLoginApi.error])

    useEffect(() => {
        if (getDefaultProvidersApi.data && getDefaultProvidersApi.data.providers) {
            setConfiguredSsoProviders(getDefaultProvidersApi.data.providers.map((provider) => provider))
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [getDefaultProvidersApi.data])

    useEffect(() => {
        if (authError === 'User Email Unverified') {
            setShowResendButton(true)
        } else {
            setShowResendButton(false)
        }
    }, [authError])

    const signInWithSSO = (ssoProvider) => {
        window.location.href = `/api/v1/${ssoProvider}/login`
    }

    const handleResendVerification = async () => {
        try {
            await resendVerificationApi.request({ email: usernameVal })
            setAuthError(undefined)
            setSuccessMessage('Verification email has been sent successfully.')
            setShowResendButton(false)
        } catch (error) {
            setAuthError(error.response?.data?.message || 'Failed to send verification email.')
        }
    }

    const hasError = Boolean(authError || authRateLimitError)

    return (
        <>
            <MainCard maxWidth='sm' sx={{ width: '100%', maxWidth: '540px' }}>
                <Stack flexDirection='column' sx={{ width: '100%', maxWidth: '480px', gap: 3 }}>
                    {successMessage && (
                        <Alert role='status' variant='filled' severity='success' onClose={() => setSuccessMessage('')}>
                            {successMessage}
                        </Alert>
                    )}
                    {authRateLimitError && (
                        <Alert
                            id={errorAlertId}
                            role='alert'
                            icon={<IconExclamationCircle aria-hidden='true' />}
                            variant='filled'
                            severity='error'
                        >
                            {authRateLimitError}
                        </Alert>
                    )}
                    {authError && (
                        <Alert
                            id={errorAlertId}
                            role='alert'
                            icon={<IconExclamationCircle aria-hidden='true' />}
                            variant='filled'
                            severity='error'
                        >
                            {authError}
                        </Alert>
                    )}
                    {showResendButton && (
                        <Stack sx={{ gap: 1 }}>
                            <Button variant='text' onClick={handleResendVerification}>
                                Resend Verification Email
                            </Button>
                        </Stack>
                    )}
                    <Stack sx={{ gap: 1 }}>
                        <Typography variant='h1'>Sign In</Typography>
                        {isCloud && (
                            <Typography variant='body2' sx={{ color: theme.palette.text.secondary }}>
                                New sign-ups are currently closed.
                            </Typography>
                        )}
                        {isEnterpriseLicensed && (
                            <Typography variant='body2' sx={{ color: theme.palette.text.secondary }}>
                                Have an invite code?{' '}
                                <Link style={{ color: `${theme.palette.primary.main}` }} to='/register'>
                                    Sign up for an account
                                </Link>
                                .
                            </Typography>
                        )}
                    </Stack>
                    <form onSubmit={doLogin} noValidate>
                        <Stack sx={{ width: '100%', flexDirection: 'column', alignItems: 'left', justifyContent: 'center', gap: 2 }}>
                            <Box sx={{ p: 0 }}>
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
                                    ariaInvalid={hasError}
                                    ariaDescribedBy={hasError ? errorAlertId : undefined}
                                    onChange={(newValue) => setUsernameVal(newValue)}
                                    value={usernameVal}
                                    showDialog={false}
                                />
                            </Box>
                            <Box sx={{ p: 0 }}>
                                <div style={{ display: 'flex', flexDirection: 'row' }}>
                                    <Typography component='label' htmlFor={passwordId}>
                                        Password
                                        <span style={{ color: theme.palette.error.main }} aria-hidden='true'>
                                            &nbsp;*
                                        </span>
                                    </Typography>
                                    <div style={{ flexGrow: 1 }}></div>
                                </div>
                                <Input
                                    id={passwordId}
                                    inputParam={passwordInput}
                                    autoComplete='current-password'
                                    required
                                    ariaInvalid={hasError}
                                    ariaDescribedBy={hasError ? errorAlertId : undefined}
                                    onChange={(newValue) => setPasswordVal(newValue)}
                                    value={passwordVal}
                                />
                                <Typography variant='body2' sx={{ color: theme.palette.text.secondary, mt: 1, textAlign: 'right' }}>
                                    <Link style={{ color: theme.palette.primary.main }} to='/forgot-password'>
                                        Forgot password?
                                    </Link>
                                </Typography>
                            </Box>
                            <LoadingButton
                                loading={loading}
                                variant='contained'
                                style={{ borderRadius: 12, height: 40, marginRight: 5 }}
                                type='submit'
                            >
                                Login
                            </LoadingButton>
                            {configuredSsoProviders && configuredSsoProviders.length > 0 && <Divider sx={{ width: '100%' }}>OR</Divider>}
                            {configuredSsoProviders &&
                                configuredSsoProviders.map(
                                    (ssoProvider) =>
                                        ssoProvider === 'azure' && (
                                            <Button
                                                key={ssoProvider}
                                                variant='outlined'
                                                style={{ borderRadius: 12, height: 45, marginRight: 5, lineHeight: 0 }}
                                                onClick={() => signInWithSSO(ssoProvider)}
                                                startIcon={
                                                    <Icon aria-hidden='true'>
                                                        <img src={AzureSSOLoginIcon} alt='' width={20} height={20} />
                                                    </Icon>
                                                }
                                            >
                                                Sign In With Microsoft
                                            </Button>
                                        )
                                )}
                            {configuredSsoProviders &&
                                configuredSsoProviders.map(
                                    (ssoProvider) =>
                                        ssoProvider === 'google' && (
                                            <Button
                                                key={ssoProvider}
                                                variant='outlined'
                                                style={{ borderRadius: 12, height: 45, marginRight: 5, lineHeight: 0 }}
                                                onClick={() => signInWithSSO(ssoProvider)}
                                                startIcon={
                                                    <Icon aria-hidden='true'>
                                                        <img src={GoogleSSOLoginIcon} alt='' width={20} height={20} />
                                                    </Icon>
                                                }
                                            >
                                                Sign In With Google
                                            </Button>
                                        )
                                )}
                            {configuredSsoProviders &&
                                configuredSsoProviders.map(
                                    (ssoProvider) =>
                                        ssoProvider === 'auth0' && (
                                            <Button
                                                key={ssoProvider}
                                                variant='outlined'
                                                style={{ borderRadius: 12, height: 45, marginRight: 5, lineHeight: 0 }}
                                                onClick={() => signInWithSSO(ssoProvider)}
                                                startIcon={
                                                    <Icon aria-hidden='true'>
                                                        <img src={Auth0SSOLoginIcon} alt='' width={20} height={20} />
                                                    </Icon>
                                                }
                                            >
                                                Sign In With Auth0 by Okta
                                            </Button>
                                        )
                                )}
                            {configuredSsoProviders &&
                                configuredSsoProviders.map(
                                    (ssoProvider) =>
                                        ssoProvider === 'github' && (
                                            <Button
                                                key={ssoProvider}
                                                variant='outlined'
                                                style={{ borderRadius: 12, height: 45, marginRight: 5, lineHeight: 0 }}
                                                onClick={() => signInWithSSO(ssoProvider)}
                                                startIcon={
                                                    <Icon aria-hidden='true'>
                                                        <img src={GithubSSOLoginIcon} alt='' width={20} height={20} />
                                                    </Icon>
                                                }
                                            >
                                                Sign In With Github
                                            </Button>
                                        )
                                )}
                        </Stack>
                    </form>
                </Stack>
            </MainCard>
        </>
    )
}

export default SignInPage
