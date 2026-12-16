import PropTypes from 'prop-types'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'jest-axe'
import { ThemeProvider } from '@mui/material/styles'
import themes from '@/themes'
import SkipNavLink from '@/ui-component/extended/SkipNavLink'
import { sanitizeTitleSegment, formatDocumentTitle, DEFAULT_DOCUMENT_TITLE } from '@/utils/titleSanitizer'
import useDocumentTitle, { resolveRouteTitle, useRouteDocumentTitle } from '@/hooks/useDocumentTitle'

const TitleHarness = ({ routeTitle, entityName }) => {
    useDocumentTitle(routeTitle, entityName)
    return (
        <div>
            <SkipNavLink />
            <header>
                <nav aria-label='Main navigation'>
                    <a href='/chatflows'>Chatflows</a>
                </nav>
            </header>
            <main id='main-content' tabIndex={-1}>
                <h1>{routeTitle}</h1>
                <p>Workspace content</p>
            </main>
        </div>
    )
}

TitleHarness.propTypes = {
    routeTitle: PropTypes.string,
    entityName: PropTypes.string
}

const RouteTitleHarness = () => {
    useRouteDocumentTitle()
    return <div>Route Active</div>
}

describe('BR-01: Landmarks, SkipNavLink, and sanitized document titles', () => {
    beforeEach(() => {
        document.title = 'Flowise'
    })

    test('SkipNavLink targets #main-content and has accessible label', async () => {
        const { container } = render(
            <MemoryRouter initialEntries={['/chatflows']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <TitleHarness routeTitle='Chatflows' />
                </ThemeProvider>
            </MemoryRouter>
        )

        const skipLink = screen.getByRole('link', { name: 'Skip to main content' })
        expect(skipLink).toHaveAttribute('href', '#main-content')
        expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
        expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })

    test('sanitizeTitleSegment strips control chars, BiDi isolates, collapses whitespace, and caps length', () => {
        const malicious = 'My \u202EFlow\x00\x07  Name   ' + 'A'.repeat(100)
        const sanitized = sanitizeTitleSegment(malicious, 60)
        expect(sanitized).not.toContain('\u202E')
        expect(sanitized).not.toContain('\x00')
        expect(sanitized).not.toContain('\x07')
        expect(sanitized.length).toBeLessThanOrEqual(60)
        expect(sanitized.endsWith('…')).toBe(true)
    })

    test('formatDocumentTitle and resolveRouteTitle handle route and entity segments safely', () => {
        expect(formatDocumentTitle('')).toBe(DEFAULT_DOCUMENT_TITLE)
        expect(formatDocumentTitle('Chatflows')).toBe('Chatflows — Flowise')
        expect(formatDocumentTitle('Canvas', 'Support Bot')).toBe('Support Bot — Canvas — Flowise')
        expect(formatDocumentTitle('Flowise')).toBe('Flowise')
        expect(resolveRouteTitle('/v2/agentcanvas/123')).toBe('Agentflow Canvas')
        expect(resolveRouteTitle('/credentials')).toBe('Credentials')
        expect(resolveRouteTitle('/unknown-path')).toBe('Flowise')
    })

    test('useDocumentTitle and useRouteDocumentTitle update document.title with monotonic generation guard', async () => {
        const { rerender } = render(
            <MemoryRouter initialEntries={['/chatflows']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <TitleHarness routeTitle='Chatflows' />
                </ThemeProvider>
            </MemoryRouter>
        )
        expect(document.title).toBe('Chatflows — Flowise')

        rerender(
            <MemoryRouter initialEntries={['/agentflows']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <TitleHarness routeTitle='Agentflows' entityName='Order Router' />
                </ThemeProvider>
            </MemoryRouter>
        )
        await waitFor(() => {
            expect(document.title).toBe('Order Router — Agentflows — Flowise')
        })

        // Route-level title transition increments generation and sets route title
        render(
            <MemoryRouter initialEntries={['/credentials']}>
                <RouteTitleHarness />
            </MemoryRouter>
        )
        expect(document.title).toBe('Credentials — Flowise')
    })

    test('parent useRouteDocumentTitle preserves child useDocumentTitle for sync and async entity names', async () => {
        const NestedLayout = ({ entityName }) => {
            useRouteDocumentTitle()
            return <TitleHarness routeTitle='Agentflow Canvas' entityName={entityName} />
        }
        NestedLayout.propTypes = { entityName: PropTypes.string }

        const { rerender } = render(
            <MemoryRouter initialEntries={['/v2/agentcanvas/123']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <NestedLayout entityName={undefined} />
                </ThemeProvider>
            </MemoryRouter>
        )
        expect(document.title).toBe('Agentflow Canvas — Flowise')

        // Async flow load updates title dynamically
        rerender(
            <MemoryRouter initialEntries={['/v2/agentcanvas/123']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <NestedLayout entityName='Support Triage Agent' />
                </ThemeProvider>
            </MemoryRouter>
        )
        await waitFor(() => {
            expect(document.title).toBe('Support Triage Agent — Agentflow Canvas — Flowise')
        })

        // Synchronous entity name on initial mount is not clobbered by parent useRouteDocumentTitle
        render(
            <MemoryRouter initialEntries={['/marketplace/tpl-1']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <NestedLayout entityName='SQL Assistant' />
                </ThemeProvider>
            </MemoryRouter>
        )
        expect(document.title).toBe('SQL Assistant — Agentflow Canvas — Flowise')
    })

    test('stale async entityName from an earlier navigation generation never overwrites the active route title', async () => {
        const routeARender = render(
            <MemoryRouter initialEntries={['/canvas/flow-a']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <TitleHarness routeTitle='Chatflow Canvas' entityName={undefined} />
                </ThemeProvider>
            </MemoryRouter>
        )
        expect(document.title).toBe('Chatflow Canvas — Flowise')

        // Simulate navigating to /credentials (advances activeNavigationGeneration)
        render(
            <MemoryRouter initialEntries={['/credentials']}>
                <RouteTitleHarness />
            </MemoryRouter>
        )
        expect(document.title).toBe('Credentials — Flowise')

        // Late async entity resolution arrives for Route A from the stale generation
        routeARender.rerender(
            <MemoryRouter initialEntries={['/canvas/flow-a']}>
                <ThemeProvider theme={themes({ isDarkMode: false })}>
                    <TitleHarness routeTitle='Chatflow Canvas' entityName='Late Stale Flow' />
                </ThemeProvider>
            </MemoryRouter>
        )

        await waitFor(() => {
            expect(document.title).toBe('Credentials — Flowise')
        })
    })
})
