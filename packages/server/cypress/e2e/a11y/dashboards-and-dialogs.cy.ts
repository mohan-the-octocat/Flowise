describe('Flowise UI Dashboards, Dialogs & 320px Reflow — WCAG 2.1 AA E2E Gate', () => {
    beforeEach(() => {
        cy.viewport(1440, 900)
        cy.loginForA1y()
    })

    const dashboardRoutes = [
        { surface: 'dashboard-chatflows', path: '/chatflows' },
        { surface: 'dashboard-agentflows', path: '/agentflows' },
        { surface: 'dashboard-credentials', path: '/credentials' },
        { surface: 'dashboard-apikeys', path: '/apikey' },
        { surface: 'dashboard-marketplaces', path: '/marketplaces' }
    ]

    for (const route of dashboardRoutes) {
        it(`passes WCAG 2.1 AA on ${route.path} in Light & Dark modes`, () => {
            cy.visitAuthenticatedA11yTarget(route.path, '#main-content')
            cy.setThemeMode('light')
            cy.checkWcagAA(route.surface, 'light')

            cy.setThemeMode('dark')
            cy.checkWcagAA(route.surface, 'dark')
        })
    }

    it('supports 320px viewport reflow without horizontal document overflow on dashboard shell', () => {
        cy.viewport(320, 720)
        cy.visitAuthenticatedA11yTarget('/chatflows', '#main-content')
        cy.window().then((win) => {
            const overflowPx = win.document.documentElement.scrollWidth - win.innerWidth
            expect(overflowPx, 'Horizontal overflow at 320px viewport width').to.be.at.most(2)
        })
    })
})
