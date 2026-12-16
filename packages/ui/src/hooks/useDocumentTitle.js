import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { formatDocumentTitle } from '@/utils/titleSanitizer'

const ROUTE_TITLE_RULES = [
    { pattern: /^\/$/, title: 'Chatflows' },
    { pattern: /^\/chatflows(?:\/|$)/, title: 'Chatflows' },
    { pattern: /^\/agentflows(?:\/|$)/, title: 'Agentflows' },
    { pattern: /^\/v2\/agentcanvas(?:\/|$)/, title: 'Agentflow Canvas' },
    { pattern: /^\/agentcanvas(?:\/|$)/, title: 'Agentflow Canvas' },
    { pattern: /^\/canvas(?:\/|$)/, title: 'Chatflow Canvas' },
    { pattern: /^\/marketplace(?:\/|$)/, title: 'Marketplace Template' },
    { pattern: /^\/marketplaces(?:\/|$)/, title: 'Marketplaces' },
    { pattern: /^\/assistants(?:\/|$)/, title: 'Assistants' },
    { pattern: /^\/tools(?:\/|$)/, title: 'Tools' },
    { pattern: /^\/credentials(?:\/|$)/, title: 'Credentials' },
    { pattern: /^\/variables(?:\/|$)/, title: 'Variables' },
    { pattern: /^\/apikey(?:\/|$)/, title: 'API Keys' },
    { pattern: /^\/document-stores(?:\/|$)/, title: 'Document Stores' },
    { pattern: /^\/executions(?:\/|$)/, title: 'Executions' },
    { pattern: /^\/evaluators(?:\/|$)/, title: 'Evaluators' },
    { pattern: /^\/datasets(?:\/|$)/, title: 'Datasets' },
    { pattern: /^\/evaluations(?:\/|$)/, title: 'Evaluations' },
    { pattern: /^\/signin(?:\/|$)/, title: 'Sign In' },
    { pattern: /^\/login(?:\/|$)/, title: 'Sign In' },
    { pattern: /^\/register(?:\/|$)/, title: 'Register' },
    { pattern: /^\/forgot-password(?:\/|$)/, title: 'Forgot Password' },
    { pattern: /^\/reset-password(?:\/|$)/, title: 'Reset Password' },
    { pattern: /^\/organization-setup(?:\/|$)/, title: 'Account Setup' },
    { pattern: /^\/sso-success(?:\/|$)/, title: 'Signing In' },
    { pattern: /^\/account(?:\/|$)/, title: 'Account Settings' },
    { pattern: /^\/users(?:\/|$)/, title: 'Users' },
    { pattern: /^\/roles(?:\/|$)/, title: 'Roles' },
    { pattern: /^\/workspaces(?:\/|$)/, title: 'Workspaces' },
    { pattern: /^\/login-activity(?:\/|$)/, title: 'Login Activity' },
    { pattern: /^\/unauthorized(?:\/|$)/, title: 'Unauthorized' },
    { pattern: /^\/chatbot(?:\/|$)/, title: 'Chatbot' }
]

/**
 * Resolves a human-readable route title for any Flowise SPA pathname.
 *
 * @param {string} pathname
 * @returns {string}
 */
export function resolveRouteTitle(pathname) {
    const path = pathname || '/'
    const matched = ROUTE_TITLE_RULES.find((rule) => rule.pattern.test(path))
    return matched ? matched.title : 'Flowise'
}

// Monotonic navigation generation counter shared across hooks so late async entity loads
// never overwrite document.title after the user has navigated to a different route.
let activeNavigationGeneration = 0

export function getNavigationGeneration() {
    return activeNavigationGeneration
}

/**
 * Updates document.title on route transitions and increments the monotonic navigation generation.
 */
export function useRouteDocumentTitle() {
    const { pathname } = useLocation()

    useEffect(() => {
        activeNavigationGeneration += 1
        const pageTitle = resolveRouteTitle(pathname)
        document.title = formatDocumentTitle(pageTitle)
    }, [pathname])
}

/**
 * Updates document.title with an optional async entity name, guarding against stale updates
 * after a route transition via a monotonic generation token.
 *
 * @param {string} pageTitle
 * @param {string} [entityName]
 */
export function useDocumentTitle(pageTitle, entityName) {
    const { pathname } = useLocation()
    const mountGenerationRef = useRef(activeNavigationGeneration)

    useEffect(() => {
        mountGenerationRef.current = activeNavigationGeneration
    }, [pathname])

    useEffect(() => {
        if (mountGenerationRef.current !== activeNavigationGeneration) {
            return
        }
        document.title = formatDocumentTitle(pageTitle || resolveRouteTitle(pathname), entityName)
    }, [pageTitle, entityName, pathname])
}

export default useDocumentTitle
