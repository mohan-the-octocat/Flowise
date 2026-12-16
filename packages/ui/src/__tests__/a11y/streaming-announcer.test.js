import {
    createStreamingAnnouncer,
    sanitizeCompletionSummary,
    HEARTBEAT_INTERVAL_MS,
    MAX_COMPLETION_CHARS
} from '@/utils/streamingAnnouncer'

describe('BR-08: Accessible SSE streaming announcer (dedup, 15s heartbeat, 800-char summary, error/abort alert)', () => {
    beforeEach(() => {
        jest.useFakeTimers()
    })

    afterEach(() => {
        jest.useRealTimers()
    })

    test('deduplicates repeated startStream calls for the same turnId across SSE reconnects', () => {
        const polite = []
        const alerts = []
        const announcer = createStreamingAnnouncer({
            onPolite: (msg) => polite.push(msg),
            onAlert: (msg) => alerts.push(msg)
        })

        announcer.startStream('turn-42')
        announcer.startStream('turn-42')
        announcer.startStream('turn-42')

        expect(polite).toEqual(['Assistant is generating a response'])
        expect(alerts).toEqual([])
        announcer.destroy()
    })

    test('emits at most one polite progress heartbeat every 15,000 ms while streaming', () => {
        const polite = []
        const announcer = createStreamingAnnouncer({
            onPolite: (msg) => polite.push(msg),
            onAlert: jest.fn()
        })

        announcer.startStream('turn-1')
        expect(polite).toHaveLength(1)

        jest.advanceTimersByTime(HEARTBEAT_INTERVAL_MS - 1)
        expect(polite).toHaveLength(1)

        jest.advanceTimersByTime(1)
        expect(polite).toHaveLength(2)
        expect(polite[1]).toBe('Assistant is still generating a response')

        jest.advanceTimersByTime(HEARTBEAT_INTERVAL_MS)
        expect(polite).toHaveLength(3)

        announcer.completeStream('Done!')
        jest.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3)
        expect(polite).toHaveLength(4)
        expect(polite[3]).toBe('Done!')
    })

    test('sanitizeCompletionSummary strips Markdown and control characters and caps output at 800 characters', () => {
        const md = '# Heading\n\n**Bold** and `inline` with [Link](https://example.com) and \x00control\x07 chars.'
        const cleaned = sanitizeCompletionSummary(md)
        expect(cleaned).toBe('Heading Bold and inline with Link and control chars.')

        const huge = 'word '.repeat(500)
        const capped = sanitizeCompletionSummary(huge)
        expect(capped.length).toBeLessThanOrEqual(MAX_COMPLETION_CHARS)
        expect(capped).toContain('Response complete. Navigate to message history to read full output.')
    })

    test('cancels pending heartbeat and immediately emits assertive alert on error or abort', () => {
        const polite = []
        const alerts = []
        const announcer = createStreamingAnnouncer({
            onPolite: (msg) => polite.push(msg),
            onAlert: (msg) => alerts.push(msg)
        })

        announcer.startStream('turn-err')
        announcer.errorStream('Network disconnected')
        expect(alerts).toEqual(['Response generation failed: Network disconnected'])

        jest.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 2)
        expect(polite).toHaveLength(1)

        announcer.startStream('turn-abort')
        announcer.abortStream()
        expect(alerts[1]).toMatch(/stopped/i)
        announcer.destroy()
    })

    test('QA boundary (PRD BR-12): sanitizeCompletionSummary strips HTML tags and Unicode BiDi controls', () => {
        const dirty = '<b>Hello</b>\u202E <script>alert(1)</script>world\u2066!'
        const cleaned = sanitizeCompletionSummary(dirty)
        expect(cleaned).not.toContain('<b>')
        expect(cleaned).not.toContain('<script>')
        expect(cleaned).not.toContain('\u202E')
        expect(cleaned).not.toContain('\u2066')
        expect(cleaned).toBe('Hello world!')
    })

    test('QA boundary (PRD BR-12): errorStream strips ASCII control and Unicode BiDi characters', () => {
        const alerts = []
        const announcer = createStreamingAnnouncer({
            onPolite: jest.fn(),
            onAlert: (msg) => alerts.push(msg)
        })

        announcer.startStream('turn-bidi-err')
        announcer.errorStream('Bad\x07 \u202Etoken')
        expect(alerts[0]).not.toContain('\x07')
        expect(alerts[0]).not.toContain('\u202E')
        announcer.destroy()
    })
})
