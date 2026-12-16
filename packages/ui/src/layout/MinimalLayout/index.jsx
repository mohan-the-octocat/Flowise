import { Outlet } from 'react-router-dom'
import { Box } from '@mui/material'
import SkipNavLink from '@/ui-component/extended/SkipNavLink'
import { useRouteDocumentTitle } from '@/hooks/useDocumentTitle'

// ==============================|| MINIMAL LAYOUT ||============================== //

const MinimalLayout = () => {
    useRouteDocumentTitle()

    return (
        <>
            <SkipNavLink />
            <Box component='main' id='main-content' tabIndex={-1} sx={{ outline: 'none' }}>
                <Outlet />
            </Box>
        </>
    )
}

export default MinimalLayout
