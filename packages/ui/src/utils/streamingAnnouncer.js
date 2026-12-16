import { useCallback, useEffect, useRef, useState } from 'react'

export const STREAM_STATES = {
    IDLE: 'IDLE',
    STREAMING: 'STREAMING',
    COMPLETED: 'COMPLETED',
    ABORTED: 'ABORTED',
    ERROR: 'ERROR'
}

export const HEARTBEAT_INTERVAL_MS = 15000
export const MAX_COMPLETION_CHARS = 800
export const MAX_DEDUP_IDS = 32
const TRUNCATION_SUFFIX = '... Response complete. Navigate to message history to read full output.'

// Unicode BiDi override/embedding/isolate/mark characters
const BIDI_CONTROL_REGEX = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]/g
// C0, DEL, and C1 control characters
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F-\u009F]+/g

function stripHtmlAndControlChars(text) {
    return (
        text
            // Strip script and style elements including their contents
            .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
            // Strip remaining HTML tags
            .replace(/<[^>]*>/g, '')
            // Strip Unicode BiDi controls without introducing stray spaces
            .replace(BIDI_CONTROL_REGEX, '')
            // Replace ASCII/C1 control characters with spaces
            .replace(CONTROL_CHAR_REGEX, ' ')
    )
}

/**
 * Strip HTML tags, Markdown syntax, Unicode BiDi controls, and control characters
 * from a completion message and cap at 800 characters.
 */
export function sanitizeCompletionSummary(rawText) {
    if (typeof rawText !== 'string') {
        return 'Response complete.'
    }

    const cleaned = stripHtmlAndControlChars(rawText)
        // Strip code fences and inline backticks
        .replace(/```[\s\S]*?```/g, (match) => match.replace(/```[a-zA-Z0-9_-]*\n?/g, '').replace(/```/g, ''))
        .replace(/`([^`]+)`/g, '$1')
        // Strip Markdown links/images -> keep alt/link text
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        // Strip headings, blockquotes, emphasis markers, horizontal rules
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s*>\s?/gm, '')
        .replace(/[*_~]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()

    if (!cleaned) {
        return 'Response complete.'
    }

    if (cleaned.length <= MAX_COMPLETION_CHARS) {
        return cleaned
    }

    const sliceBudget = Math.max(0, MAX_COMPLETION_CHARS - TRUNCATION_SUFFIX.length)
    return `${cleaned.slice(0, sliceBudget).trimEnd()}${TRUNCATION_SUFFIX}`
}

/**
 * Pure state-machine controller for accessible SSE chat streaming announcements (BR-08 / MAJ-07).
 * - Deduplicates stream starts across SSE reconnect retries (bounded 32-ID ring buffer).
 * - Emits at most 1 polite progress heartbeat every 15,000 ms while STREAMING.
 * - Sanitizes and caps completion summaries to <= 800 characters.
 * - Cancels pending heartbeats and immediately emits role="alert" on error or abort.
 */
export function createStreamingAnnouncer({ onPolite, onAlert, heartbeatMs = HEARTBEAT_INTERVAL_MS, maxDedupIds = MAX_DEDUP_IDS } = {}) {
    let state = STREAM_STATES.IDLE
    let activeTurnId = null
    let heartbeatTimer = null
    const announcedIds = []
    const announcedSet = new Set()

    const clearHeartbeat = () => {
        if (heartbeatTimer !== null) {
            clearInterval(heartbeatTimer)
            heartbeatTimer = null
        }
    }

    const rememberTurnId = (turnId) => {
        if (announcedSet.has(turnId)) {
            return false
        }
        announcedIds.push(turnId)
        announcedSet.add(turnId)
        while (announcedIds.length > maxDedupIds) {
            const evicted = announcedIds.shift()
            if (evicted !== undefined) {
                announcedSet.delete(evicted)
            }
        }
        return true
    }

    const startStream = (turnId) => {
        const resolvedId = String(turnId || `turn-${Date.now()}`)
        const isFirstAnnouncement = rememberTurnId(resolvedId)
        state = STREAM_STATES.STREAMING
        activeTurnId = resolvedId

        if (isFirstAnnouncement) {
            onPolite?.('Assistant is generating a response')
        }

        if (heartbeatTimer === null) {
            heartbeatTimer = setInterval(() => {
                if (state === STREAM_STATES.STREAMING) {
                    onPolite?.('Assistant is still generating a response')
                }
            }, heartbeatMs)
        }
    }

    const completeStream = (fullResponseText) => {
        clearHeartbeat()
        state = STREAM_STATES.COMPLETED
        activeTurnId = null
        onPolite?.(sanitizeCompletionSummary(fullResponseText))
    }

    const abortStream = () => {
        clearHeartbeat()
        state = STREAM_STATES.ABORTED
        activeTurnId = null
        onAlert?.('Response generation stopped')
    }

    const errorStream = (errorMessage) => {
        clearHeartbeat()
        state = STREAM_STATES.ERROR
        activeTurnId = null
        const sanitizedDetail = typeof errorMessage === 'string' ? stripHtmlAndControlChars(errorMessage).replace(/\s+/g, ' ').trim() : ''
        const detail = sanitizedDetail || 'Unexpected error'
        onAlert?.(`Response generation failed: ${detail}`)
    }

    const reset = () => {
        clearHeartbeat()
        state = STREAM_STATES.IDLE
        activeTurnId = null
    }

    return {
        startStream,
        completeStream,
        abortStream,
        errorStream,
        reset,
        getState: () => state,
        getActiveTurnId: () => activeTurnId,
        getAnnouncedCount: () => announcedSet.size,
        destroy: clearHeartbeat
    }
}

/**
 * React hook wrapping createStreamingAnnouncer to drive visually hidden polite/alert live regions.
 */
export function useStreamingAnnouncer({ heartbeatMs = HEARTBEAT_INTERVAL_MS } = {}) {
    const [politeMessage, setPoliteMessage] = useState('')
    const [alertMessage, setAlertMessage] = useState('')
    const [streamState, setStreamState] = useState(STREAM_STATES.IDLE)

    const controllerRef = useRef(null)
    if (!controllerRef.current) {
        controllerRef.current = createStreamingAnnouncer({
            heartbeatMs,
            onPolite: (msg) => setPoliteMessage(msg),
            onAlert: (msg) => setAlertMessage(msg)
        })
    }

    useEffect(() => {
        const controller = controllerRef.current
        return () => {
            controller?.destroy()
        }
    }, [])

    const startStream = useCallback((turnId) => {
        setAlertMessage('')
        controllerRef.current.startStream(turnId)
        setStreamState(controllerRef.current.getState())
    }, [])

    const completeStream = useCallback((fullResponseText) => {
        controllerRef.current.completeStream(fullResponseText)
        setStreamState(controllerRef.current.getState())
    }, [])

    const abortStream = useCallback(() => {
        controllerRef.current.abortStream()
        setStreamState(controllerRef.current.getState())
    }, [])

    const errorStream = useCallback((errorMessage) => {
        controllerRef.current.errorStream(errorMessage)
        setStreamState(controllerRef.current.getState())
    }, [])

    const reset = useCallback(() => {
        controllerRef.current.reset()
        setStreamState(STREAM_STATES.IDLE)
    }, [])

    return {
        streamState,
        politeMessage,
        alertMessage,
        startStream,
        completeStream,
        abortStream,
        errorStream,
        reset
    }
}

export default useStreamingAnnouncer
