import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import { buildSafeWebVttTrack, EMPTY_WEBVTT_TRACK, resolveTrackLang } from '@/utils/webVtt'

export function useWebVttTrackUrl(transcript) {
    const [trackState, setTrackState] = useState({ url: null, hasTranscript: false })

    useEffect(() => {
        if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') {
            setTrackState({ url: null, hasTranscript: Boolean(buildSafeWebVttTrack(transcript)) })
            return undefined
        }

        const safeVtt = buildSafeWebVttTrack(transcript)
        const hasTranscript = safeVtt !== null
        const blob = new Blob([safeVtt ?? EMPTY_WEBVTT_TRACK], { type: 'text/vtt;charset=utf-8' })
        const blobUrl = URL.createObjectURL(blob)

        setTrackState({ url: blobUrl, hasTranscript })

        return () => {
            if (typeof URL.revokeObjectURL === 'function') {
                URL.revokeObjectURL(blobUrl)
            }
        }
    }, [transcript])

    return trackState
}

const AccessibleAudioPlayer = ({ src, transcript, ariaLabel, style, className, children, ...audioProps }) => {
    const { url: trackUrl, hasTranscript } = useWebVttTrackUrl(transcript)
    const srcLang = resolveTrackLang()

    const resolvedAriaLabel = hasTranscript
        ? ariaLabel || 'Audio recording'
        : ariaLabel || 'Audio recording (captions unavailable — no transcript provided)'

    return (
        <Box sx={{ display: 'inline-flex', flexDirection: 'column', gap: 0.5, maxWidth: '100%' }}>
            <audio controls src={src} aria-label={resolvedAriaLabel} style={style} className={className} {...audioProps}>
                {children}
                <track
                    kind='captions'
                    src={trackUrl || undefined}
                    srcLang={srcLang}
                    label={hasTranscript ? 'Transcript' : 'Captions unavailable'}
                    default={Boolean(trackUrl && hasTranscript)}
                />
            </audio>
            {!hasTranscript && (
                <Typography variant='caption' color='text.secondary' sx={{ fontSize: '0.75rem' }}>
                    No transcript available
                </Typography>
            )}
        </Box>
    )
}

AccessibleAudioPlayer.propTypes = {
    src: PropTypes.string,
    transcript: PropTypes.string,
    ariaLabel: PropTypes.string,
    style: PropTypes.object,
    className: PropTypes.string,
    children: PropTypes.node
}

export default AccessibleAudioPlayer
