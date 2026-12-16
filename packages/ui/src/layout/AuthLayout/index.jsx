import { Outlet } from 'react-router-dom'
import { Box, useTheme } from '@mui/material'
import SkipNavLink from '@/ui-component/extended/SkipNavLink'
import { useRouteDocumentTitle } from '@/hooks/useDocumentTitle'

// ==============================|| AUTH LAYOUT ||============================== //

const AuthLayout = () => {
    const theme = useTheme()
    useRouteDocumentTitle()

    return (
        <>
            <SkipNavLink />
            <Box
                component='main'
                id='main-content'
                tabIndex={-1}
                sx={{
                    width: '100vw',
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    [theme.breakpoints.down(1367)]: {
                        alignItems: 'start',
                        overflowY: 'auto',
                        py: '64px'
                    }
                }}
            >
                <Outlet />
            </Box>
        </>
    )
}

export default AuthLayout
