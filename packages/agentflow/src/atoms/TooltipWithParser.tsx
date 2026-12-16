import { Info } from '@mui/icons-material'
import { IconButton, type SxProps, Tooltip } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import DOMPurify from 'dompurify'
import parser from 'html-react-parser'

export interface TooltipWithParserProps {
    title: string
    sx?: SxProps
    ariaLabel?: string
}

/**
 * An info-icon tooltip that parses sanitized HTML in the title string.
 * Mirrors the original Flowise TooltipWithParser component.
 */
export function TooltipWithParser({ title, sx, ariaLabel = 'More information' }: TooltipWithParserProps) {
    const theme = useTheme()
    const isDarkMode = theme.palette.mode === 'dark'

    const sanitizedTitle = DOMPurify.sanitize(String(title), {
        USE_PROFILES: { html: true },
        ADD_ATTR: ['target', 'rel']
    })

    return (
        <Tooltip title={parser(sanitizedTitle)} placement='right'>
            <IconButton
                aria-label={ariaLabel}
                sx={{
                    minHeight: 24,
                    minWidth: 24,
                    p: 0.5,
                    ml: 1,
                    mt: -0.5
                }}
            >
                <Info
                    aria-hidden='true'
                    sx={{
                        ...sx,
                        background: 'transparent',
                        color: isDarkMode ? 'white' : 'inherit',
                        height: 15,
                        width: 15
                    }}
                />
            </IconButton>
        </Tooltip>
    )
}
