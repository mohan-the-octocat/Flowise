/// <reference types="cypress" />
import type { Result } from 'axe-core'

export interface GovernedA11yWaiver {
    ruleId: string
    cssSelector: string
    justification: string
    compensatingControl: string
    approvedBy: string
    createdOn: string
    expiresOn: string
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_WAIVER_SPAN_MS = 90 * 24 * 60 * 60 * 1000 // 7,776,000,000 ms (90 days)
const FORBIDDEN_BROAD_SELECTORS = new Set(['*', 'html', 'body', '#root', 'main'])
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

const DEFAULT_ADMIN_EMAIL = 'a11y-admin@flowise.local'
const DEFAULT_ADMIN_PASSWORD = 'A11yTest!2026#Flowise'

export const validateWaiverRegistry = (rawWaivers: unknown): GovernedA11yWaiver[] => {
    if (!Array.isArray(rawWaivers)) {
        throw new Error('Governed a11y waiver registry must be a JSON array.')
    }

    const nowMs = Date.now()
    return rawWaivers.map((entry, idx) => {
        if (!entry || typeof entry !== 'object') {
            throw new Error(`Invalid a11y waiver at index ${idx}: expected an object.`)
        }
        const waiver = entry as Record<string, unknown>
        const ruleId = typeof waiver.ruleId === 'string' ? waiver.ruleId.trim() : ''
        const cssSelector = typeof waiver.cssSelector === 'string' ? waiver.cssSelector.trim() : ''
        const justification = typeof waiver.justification === 'string' ? waiver.justification.trim() : ''
        const compensatingControl = typeof waiver.compensatingControl === 'string' ? waiver.compensatingControl.trim() : ''
        const approvedBy = typeof waiver.approvedBy === 'string' ? waiver.approvedBy.trim() : ''
        const createdOn = typeof waiver.createdOn === 'string' ? waiver.createdOn.trim() : ''
        const expiresOn = typeof waiver.expiresOn === 'string' ? waiver.expiresOn.trim() : ''

        if (!ruleId || ruleId.includes('*')) {
            throw new Error(`Invalid a11y waiver[${idx}]: ruleId must be a non-empty exact axe-core rule ID (no wildcards).`)
        }
        const normalizedSelector = cssSelector.toLowerCase()
        if (!cssSelector || FORBIDDEN_BROAD_SELECTORS.has(normalizedSelector) || normalizedSelector.startsWith('*')) {
            throw new Error(
                `Invalid a11y waiver[${idx}]: cssSelector "${cssSelector}" is too broad. Target a specific third-party element.`
            )
        }
        if (justification.length < 20) {
            throw new Error(`Invalid a11y waiver[${idx}]: justification must be at least 20 characters.`)
        }
        if (compensatingControl.length < 20) {
            throw new Error(`Invalid a11y waiver[${idx}]: compensatingControl must be at least 20 characters.`)
        }
        if (!approvedBy) {
            throw new Error(`Invalid a11y waiver[${idx}]: approvedBy must be a non-empty string.`)
        }
        if (!ISO_DATE_RE.test(createdOn) || !ISO_DATE_RE.test(expiresOn)) {
            throw new Error(`Invalid a11y waiver[${idx}]: createdOn and expiresOn must use ISO-8601 YYYY-MM-DD format.`)
        }
        const createdMs = Date.parse(`${createdOn}T00:00:00.000Z`)
        const expiresMs = Date.parse(`${expiresOn}T23:59:59.999Z`)
        if (Number.isNaN(createdMs) || Number.isNaN(expiresMs)) {
            throw new Error(`Invalid a11y waiver[${idx}]: invalid calendar date in createdOn/expiresOn.`)
        }
        if (expiresMs <= nowMs) {
            throw new Error(`Expired a11y waiver[${idx}] for rule "${ruleId}" (expired on ${expiresOn}).`)
        }
        if (expiresMs - createdMs > MAX_WAIVER_SPAN_MS + 86400000) {
            throw new Error(`Invalid a11y waiver[${idx}]: waiver duration exceeds maximum 90-day window.`)
        }

        return {
            ruleId,
            cssSelector,
            justification,
            compensatingControl,
            approvedBy,
            createdOn,
            expiresOn
        }
    })
}

const seedAuthStorage = (win: Window, payload: Record<string, unknown>) => {
    const user = {
        id: payload.id,
        email: payload.email,
        name: payload.name,
        status: payload.status,
        role: payload.role,
        isSSO: payload.isSSO ?? false,
        activeOrganizationId: payload.activeOrganizationId,
        activeOrganizationSubscriptionId: payload.activeOrganizationSubscriptionId,
        activeOrganizationCustomerId: payload.activeOrganizationCustomerId,
        activeOrganizationProductId: payload.activeOrganizationProductId,
        activeWorkspaceId: payload.activeWorkspaceId,
        activeWorkspace: payload.activeWorkspace,
        lastLogin: payload.lastLogin,
        isOrganizationAdmin: payload.isOrganizationAdmin ?? true,
        assignedWorkspaces: payload.assignedWorkspaces ?? [],
        permissions: payload.permissions ?? []
    }
    win.localStorage.setItem('isAuthenticated', 'true')
    win.localStorage.setItem('isGlobal', String(Boolean(user.isOrganizationAdmin)))
    win.localStorage.setItem('isSSO', String(Boolean(user.isSSO)))
    win.localStorage.setItem('user', JSON.stringify(user))
    win.localStorage.setItem('permissions', JSON.stringify(payload.permissions ?? []))
    win.localStorage.setItem('features', JSON.stringify(payload.features ?? {}))
}

declare global {
    namespace Cypress {
        interface Chainable {
            loginForA1y(): Chainable<void>
            visitAuthenticatedA11yTarget(targetPath: string, expectedSelector?: string): Chainable<void>
            setThemeMode(mode: 'light' | 'dark'): Chainable<void>
            checkWcagAA(surfaceName: string, themeMode: 'light' | 'dark'): Chainable<void>
        }
    }
}

Cypress.Commands.add('loginForA1y', () => {
    const email = (Cypress.env('A11Y_ADMIN_EMAIL') as string) || DEFAULT_ADMIN_EMAIL
    const password = (Cypress.env('A11Y_ADMIN_PASSWORD') as string) || DEFAULT_ADMIN_PASSWORD

    cy.session(
        ['flowise-a11y-admin', email],
        () => {
            cy.request({
                method: 'POST',
                url: '/api/v1/auth/resolve',
                headers: { 'x-request-from': 'internal' },
                body: {},
                failOnStatusCode: false
            }).then((resolveRes) => {
                const redirectUrl = resolveRes.body?.redirectUrl as string | undefined

                const performLogin = () => {
                    cy.request({
                        method: 'POST',
                        url: '/api/v1/auth/login',
                        headers: { 'x-request-from': 'internal' },
                        body: { email, password }
                    }).then((loginRes) => {
                        expect(loginRes.status).to.be.within(200, 299)
                        cy.visit('/chatflows', {
                            onBeforeLoad(win) {
                                seedAuthStorage(win, loginRes.body as Record<string, unknown>)
                            }
                        })
                        cy.location('pathname').should('not.be.oneOf', ['/signin', '/login', '/organization-setup'])
                    })
                }

                if (redirectUrl === '/organization-setup') {
                    cy.request({
                        method: 'POST',
                        url: '/api/v1/account/register',
                        headers: { 'x-request-from': 'internal' },
                        body: {
                            user: {
                                name: 'A11y Test Admin',
                                email,
                                credential: password
                            }
                        },
                        failOnStatusCode: false
                    }).then((registerRes) => {
                        expect(registerRes.status).to.be.within(200, 409)
                        performLogin()
                    })
                } else {
                    performLogin()
                }
            })
        },
        {
            validate() {
                cy.window().then((win) => {
                    expect(win.localStorage.getItem('isAuthenticated')).to.eq('true')
                })
            }
        }
    )
})

Cypress.Commands.add('visitAuthenticatedA11yTarget', (targetPath: string, expectedSelector?: string) => {
    cy.visit(targetPath)
    cy.location('pathname').should('not.be.oneOf', ['/signin', '/login', '/organization-setup'])
    cy.get('#main-content', { timeout: 15000 }).should('be.visible')
    if (expectedSelector) {
        cy.get(expectedSelector, { timeout: 15000 }).should('exist')
    }
    cy.injectAxe()
})

Cypress.Commands.add('setThemeMode', (mode: 'light' | 'dark') => {
    cy.window().then((win) => {
        win.localStorage.setItem('isDarkMode', mode === 'dark' ? 'true' : 'false')
    })
    cy.reload()
    cy.get('#main-content', { timeout: 15000 }).should('be.visible')
    cy.injectAxe()
})

Cypress.Commands.add('checkWcagAA', (surfaceName: string, themeMode: 'light' | 'dark') => {
    cy.fixture('a11y/a11y-waivers.json').then((rawWaivers) => {
        const waivers = validateWaiverRegistry(rawWaivers)

        cy.location('pathname').then((pathname) => {
            let capturedViolations: Result[] = []

            cy.checkA11y(
                undefined,
                {
                    runOnly: {
                        type: 'tag',
                        values: WCAG_AA_TAGS
                    }
                },
                (violations) => {
                    capturedViolations = violations
                },
                true
            )

            cy.then(() => {
                let criticalViolations = 0
                let seriousViolations = 0
                let moderateViolations = 0
                let minorViolations = 0
                let activeWaiversApplied = 0
                const blockingDetails: string[] = []

                for (const violation of capturedViolations) {
                    const unwaivedNodes = violation.nodes.filter((node) => {
                        const targetSelectors = node.target.map((t) => String(t))
                        const matchedWaiver = waivers.find(
                            (w) => w.ruleId === violation.id && targetSelectors.some((sel) => sel.includes(w.cssSelector))
                        )
                        if (matchedWaiver) {
                            activeWaiversApplied += 1
                            return false
                        }
                        return true
                    })

                    if (unwaivedNodes.length === 0) {
                        continue
                    }

                    const impact = violation.impact || 'minor'
                    if (impact === 'critical') criticalViolations += unwaivedNodes.length
                    else if (impact === 'serious') seriousViolations += unwaivedNodes.length
                    else if (impact === 'moderate') moderateViolations += unwaivedNodes.length
                    else minorViolations += unwaivedNodes.length

                    if (impact === 'critical' || impact === 'serious') {
                        const selectors = unwaivedNodes.map((n) => n.target.join(' ')).join(', ')
                        blockingDetails.push(
                            `[${impact.toUpperCase()}] ${violation.id} (${violation.help}) -> ${selectors} (${violation.helpUrl})`
                        )
                    }
                }

                cy.task('recordA11yResult', {
                    surface: surfaceName,
                    mode: themeMode,
                    url: pathname,
                    criticalViolations,
                    seriousViolations,
                    moderateViolations,
                    minorViolations,
                    activeWaiversApplied
                })
                cy.task('writeA11ySummary')

                if (blockingDetails.length > 0) {
                    throw new Error(
                        `WCAG 2.1 AA gate failed on surface "${surfaceName}" (${themeMode} mode, ${pathname}) with ${criticalViolations} critical and ${seriousViolations} serious violations:\n${blockingDetails.join(
                            '\n'
                        )}`
                    )
                }
            })
        })
    })
})

export {}
