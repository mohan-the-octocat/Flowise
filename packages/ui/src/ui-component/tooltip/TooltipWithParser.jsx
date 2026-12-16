import { useCallback, useEffect, useMemo, useState } from 'react'
import { Info } from '@mui/icons-material'
import { IconButton, Tooltip } from '@mui/material'
import DOMPurify from 'dompurify'
import parser from 'html-react-parser'
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'

export const sanitizeTooltipHtml = (rawTitle) => {
    if (typeof rawTitle !== 'string') {
        return ''
    }

    const enforceRelHook = (node) => {
        if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
            const existingRel = (node.getAttribute('rel') || '').split(/\s+/).filter(Boolean)
            const relSet = new Set(existingRel.map((token) => token.toLowerCase()))
            relSet.add('noopener')
            relSet.add('noreferrer')
            node.setAttribute('rel', Array.from(relSet).join(' '))
        }
    }

    DOMPurify.addHook('afterSanitizeAttributes', enforceRelHook)
    try {
        return DOMPurify.sanitize(rawTitle, {
            USE_PROFILES: { html: true },
            ADD_ATTR: ['target', 'rel']
        })
    } finally {
        DOMPurify.removeHook('afterSanitizeAttributes')
    }
}

export const TooltipWithParser = ({ title, sx, ariaLabel = 'More information' }) => {
    const customization = useSelector((state) => state.customization)
    const [open, setOpen] = useState(false)

    const handleOpen = useCallback(() => setOpen(true), [])
    const handleClose = useCallback(() => setOpen(false), [])

    useEffect(() => {
        if (!open) return undefined
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setOpen(false)
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [open])

    const renderedTitle = useMemo(() => {
        if (typeof title === 'string') {
            return parser(sanitizeTooltipHtml(title))
        }
        return title ?? ''
    }, [title])

    return (
        <Tooltip title={renderedTitle} placement='right' open={open} onOpen={handleOpen} onClose={handleClose} disableInteractive={false}>
            <IconButton
                type='button'
                aria-label={ariaLabel}
                onClick={() => setOpen((prev) => !prev)}
                sx={{
                    minWidth: 24,
                    minHeight: 24,
                    width: 24,
                    height: 24,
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
                        color: customization?.isDarkMode ? 'white' : 'inherit',
                        height: 16,
                        width: 16
                    }}
                />
            </IconButton>
        </Tooltip>
    )
}

TooltipWithParser.propTypes = {
    title: PropTypes.node,
    sx: PropTypes.any,
    ariaLabel: PropTypes.string
}
