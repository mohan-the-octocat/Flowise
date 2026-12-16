import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ThemeProvider } from '@mui/material/styles'
import themes from '@/themes'
import { buildSafeWebVttTrack, resolveTrackLang } from '@/utils/webVtt'
import AccessibleAudioPlayer from '@/ui-component/extended/AccessibleAudioPlayer'

const lightTheme = themes({ isDarkMode: false })

describe('BR-11: Sanitized WebVTT builder and AccessibleAudioPlayer', () => {
    const originalCreateObjectURL = URL.createObjectURL
    const originalRevokeObjectURL = URL.revokeObjectURL

    beforeEach(() => {
        URL.createObjectURL = jest.fn(() => 'blob:http://localhost/vtt-track-1')
        URL.revokeObjectURL = jest.fn()
    })

    afterEach(() => {
        URL.createObjectURL = originalCreateObjectURL
        URL.revokeObjectURL = originalRevokeObjectURL
    })

    test('buildSafeWebVttTrack neutralizes CRLF, blank-line cue breakouts, STYLE/NOTE/REGION directives, --> arrows, and HTML tags', () => {
        const adversarial =
            'Hello world\r\n\r\nSTYLE\r\n::cue { color: red }\r\n00:00:01.000 --> 00:00:02.000\r\n<b>Injected</b> & NOTE hack'
        const vtt = buildSafeWebVttTrack(adversarial)

        expect(vtt).toMatch(/^WEBVTT\n\n00:00:00\.000 --> 99:59:59\.999\n/)
        const cueBody = vtt.split('\n\n')[1].split('\n').slice(1).join('\n')
        expect(cueBody).not.toContain('-->')
        expect(cueBody).not.toContain('--&gt;')
        expect(cueBody).toContain('00:00:01.000 -&gt; 00:00:02.000')
        expect(cueBody).not.toContain('<b>')
        expect(cueBody).toContain('&lt;b&gt;Injected&lt;/b&gt;')
        expect(cueBody).toContain('&amp;')
        // Must stay a single cue block (no double newlines inside cue text)
        expect(cueBody).not.toContain('\n\n')
    })

    test('buildSafeWebVttTrack neutralizes leading STYLE/NOTE/REGION directives and caps cue text at 16,384 UTF-8 bytes', () => {
        const directiveStart = 'STYLE\nNOTE test\nREGION r1\nWEBVTT'
        const vtt = buildSafeWebVttTrack(directiveStart)
        const cueLines = vtt.split('\n').slice(3).filter(Boolean)
        cueLines.forEach((line) => {
            expect(line).toMatch(/^Transcript: /)
        })

        const huge = '😀'.repeat(10000) // 40,000 UTF-8 bytes
        const cappedVtt = buildSafeWebVttTrack(huge)
        const cappedCue = cappedVtt.split('\n')[3]
        const byteLength = new TextEncoder().encode(cappedCue).length
        expect(byteLength).toBeLessThanOrEqual(16384)
        expect(cappedCue.endsWith('…')).toBe(true)

        expect(buildSafeWebVttTrack('')).toBeNull()
        expect(buildSafeWebVttTrack('   ')).toBeNull()
    })

    test('resolveTrackLang reads documentElement.lang with und fallback', () => {
        document.documentElement.lang = 'en'
        expect(resolveTrackLang()).toBe('en')
        document.documentElement.lang = ''
        expect(resolveTrackLang()).toBe('und')
        document.documentElement.lang = 'en'
    })

    test('AccessibleAudioPlayer renders sanitized WebVTT <track kind="captions">, revokes blob URL on unmount, and passes jest-axe', async () => {
        const { container, unmount } = render(
            <ThemeProvider theme={lightTheme}>
                <main>
                    <h1>Voice Message</h1>
                    <AccessibleAudioPlayer
                        src='https://example.com/response.wav'
                        transcript='Welcome to Flowise audio response.'
                        ariaLabel='Assistant audio response'
                    />
                </main>
            </ThemeProvider>
        )

        const audio = container.querySelector('audio')
        expect(audio).toBeInTheDocument()
        expect(audio).toHaveAttribute('aria-label', 'Assistant audio response')

        const track = container.querySelector('track[kind="captions"]')
        expect(track).toBeInTheDocument()
        expect(track).toHaveAttribute('src', 'blob:http://localhost/vtt-track-1')
        expect(URL.createObjectURL).toHaveBeenCalledTimes(1)

        const results = await axe(container, { preload: false })
        expect(results).toHaveNoViolations()

        unmount()
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/vtt-track-1')
    }, 15000)

    test('AccessibleAudioPlayer renders honest uncaptioned fallback notice when no transcript exists', async () => {
        const { container } = render(
            <ThemeProvider theme={lightTheme}>
                <main>
                    <h1>Audio Attachment</h1>
                    <AccessibleAudioPlayer src='https://example.com/clip.mp3' transcript='' ariaLabel='Uploaded audio clip' />
                </main>
            </ThemeProvider>
        )

        expect(screen.getByText(/No transcript available/i)).toBeInTheDocument()
        expect(container.querySelector('track[kind="captions"]')).toBeInTheDocument()

        const results = await axe(container, { preload: false })
        expect(results).toHaveNoViolations()
    }, 15000)
})
