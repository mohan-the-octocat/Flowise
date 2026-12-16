const MAX_VTT_BYTES = 16384
const VTT_DIRECTIVE_PATTERN = /^(WEBVTT|STYLE|NOTE|REGION)\b/i

/**
 * Truncate a UTF-8 string to at most `maxBytes` bytes without splitting multi-byte codepoints.
 * Appends an ellipsis ('…') when truncated.
 */
function truncateUtf8Bytes(input, maxBytes) {
    if (typeof TextEncoder === 'undefined') {
        if (input.length <= maxBytes) return input
        return `${input.slice(0, Math.max(0, maxBytes - 1))}…`
    }

    const encoder = new TextEncoder()
    const encoded = encoder.encode(input)
    if (encoded.length <= maxBytes) {
        return input
    }

    const ellipsisBytes = encoder.encode('…').length
    const budget = Math.max(0, maxBytes - ellipsisBytes)
    let result = ''
    let usedBytes = 0

    for (const char of input) {
        const charBytes = encoder.encode(char).length
        if (usedBytes + charBytes > budget) {
            break
        }
        result += char
        usedBytes += charBytes
    }

    return `${result}…`
}

/**
 * Resolve track language from document root lang attribute with ISO 639-2 'und' fallback.
 */
export function resolveTrackLang() {
    if (typeof document !== 'undefined' && typeof document.documentElement?.lang === 'string') {
        const lang = document.documentElement.lang.trim()
        if (lang.length > 0) {
            return lang
        }
    }
    return 'und'
}

/**
 * Build a sanitized single-cue WebVTT string safe from cue-breakout, STYLE/NOTE/REGION injection,
 * timing-arrow injection, HTML entity injection, and oversized payloads (<= 16,384 UTF-8 bytes).
 * Returns `null` when rawTranscript is empty or not a string.
 */
export function buildSafeWebVttTrack(rawTranscript) {
    if (typeof rawTranscript !== 'string' || rawTranscript.trim().length === 0) {
        return null
    }

    // 1. Normalize line endings
    let sanitized = rawTranscript.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

    // 2. Collapse blank lines so user/LLM text can never break out into a new cue or directive block
    sanitized = sanitized.replace(/\n{2,}/g, ' ')

    // 3. Neutralize cue timing arrows before HTML entity escaping so `-->` never survives as `--&gt;`
    sanitized = sanitized.replace(/-{2,}>/g, '->')

    // 4. Escape HTML/VTT entities
    sanitized = sanitized.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

    // 5. Neutralize leading WebVTT directives
    sanitized = sanitized
        .split('\n')
        .map((line) => (VTT_DIRECTIVE_PATTERN.test(line.trimStart()) ? `Transcript: ${line}` : line))
        .join('\n')
        .trim()

    if (!sanitized) {
        return null
    }

    // 5. Enforce 16,384-byte UTF-8 cap on cue text
    const boundedText = truncateUtf8Bytes(sanitized, MAX_VTT_BYTES)

    return `WEBVTT\n\n00:00:00.000 --> 99:59:59.999\n${boundedText}\n`
}

export const EMPTY_WEBVTT_TRACK = 'WEBVTT\n\n'
