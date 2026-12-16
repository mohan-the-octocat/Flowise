describe('Flowise UI Auth & Shell — WCAG 2.1 AA E2E Gate', () => {
    beforeEach(() => {
        cy.viewport(1440, 900)
    })

    it('passes WCAG 2.1 AA on the unauthenticated Sign In page (Light & Dark)', () => {
        cy.visit('/signin', {
            onBeforeLoad(win) {
                win.localStorage.setItem('isDarkMode', 'false')
            }
        })
        cy.get('main#main-content', { timeout: 15000 }).should('be.visible')
        cy.get('form').should('be.visible')
        cy.title().should('include', 'Flowise')

        cy.injectAxe()
        cy.checkWcagAA('auth-signin', 'light')

        cy.setThemeMode('dark')
        cy.checkWcagAA('auth-signin', 'dark')
    })

    it('provides skip link, semantic landmarks, sanitized titles, and passes WCAG 2.1 AA in Light & Dark modes', () => {
        cy.loginForA1y()
        cy.visitAuthenticatedA11yTarget('/chatflows', 'h1, h2')

        // Semantic landmarks
        cy.get('header').should('exist')
        cy.get('nav').should('exist')
        cy.get('main#main-content').should('be.visible')

        // Skip navigation link transfers focus to #main-content
        cy.get('a[href="#main-content"]').first().click({ force: true })
        cy.focused().should('have.id', 'main-content')

        // Sanitized non-empty document title
        cy.title().should('include', 'Flowise')
        cy.title().should('not.match', /[\u0000-\u001F<>]/)

        // Light mode audit
        cy.setThemeMode('light')
        cy.checkWcagAA('shell-chatflows', 'light')

        // Dark mode audit
        cy.setThemeMode('dark')
        cy.checkWcagAA('shell-chatflows', 'dark')
    })
})
