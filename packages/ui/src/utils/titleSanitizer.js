// Control characters (C0, DEL, C1) and Unicode BiDi override/embedding/isolate/mark characters
// eslint-disable-next-line no-control-regex
const CONTROL_AND_BIDI_REGEX = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/g

export const DEFAULT_DOCUMENT_TITLE = 'Flowise - Build AI Agents, Visually'

/**
 * Strips control & BiDi characters, collapses whitespace, and caps length to maxLength characters.
 *
 * @param {unknown} value
 * @param {number} [maxLength=80]
 * @returns {string}
 */
export function sanitizeTitleSegment(value, maxLength = 80) {
    if (value === null || value === undefined) return ''
    const cleaned = String(value).replace(CONTROL_AND_BIDI_REGEX, ' ').replace(/\s+/g, ' ').trim()
    if (!cleaned) return ''
    if (cleaned.length <= maxLength) return cleaned
    return `${cleaned.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`
}

/**
 * Formats a WCAG 2.4.2 compliant document title using sanitized segments.
 *
 * @param {string} [pageTitle]
 * @param {string} [entityName]
 * @returns {string}
 */
export function formatDocumentTitle(pageTitle, entityName) {
    const safePage = sanitizeTitleSegment(pageTitle, 80)
    const safeEntity = sanitizeTitleSegment(entityName, 80)

    if (safeEntity && safePage) {
        return `${safeEntity} — ${safePage} — Flowise`
    }
    if (safePage) {
        return safePage === 'Flowise' ? 'Flowise' : `${safePage} — Flowise`
    }
    if (safeEntity) {
        return `${safeEntity} — Flowise`
    }
    return DEFAULT_DOCUMENT_TITLE
}
