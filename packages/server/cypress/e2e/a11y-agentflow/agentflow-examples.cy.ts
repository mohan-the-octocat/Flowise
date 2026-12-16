describe('@flowiseai/agentflow Examples — WCAG 2.1 AA E2E Gate', () => {
    beforeEach(() => {
        cy.viewport(1440, 900)
    })

    it('renders accessible landmarks, skip link, and passes WCAG 2.1 AA in Light mode (Multi-Node Flow)', () => {
        cy.visit('/')
        cy.get('a.agentflow-skip-link', { timeout: 15000 }).should('exist')
        cy.get('header').should('be.visible')
        cy.get('main#main-content').should('be.visible')

        // Verify skip link moves focus to #main-content
        cy.get('a.agentflow-skip-link').click({ force: true })
        cy.focused().should('have.id', 'main-content')

        // Select multi-node flow in Light mode
        cy.get('#example-select', { timeout: 15000 }).select('multi-node')
        cy.get('.react-flow__node', { timeout: 15000 }).should('have.length.greaterThan', 0)

        cy.injectAxe()
        cy.checkWcagAA('agentflow-multi-node', 'light')
    })

    it('supports keyboard canvas authoring (arrow nudge, Backspace no-op, Delete + Undo)', () => {
        cy.visit('/')
        cy.get('#example-select', { timeout: 15000 }).select('multi-node')
        cy.get('.react-flow__node', { timeout: 15000 }).should('have.length.greaterThan', 1)

        cy.get('.react-flow__node').then(($nodes) => {
            const initialCount = $nodes.length
            const targetNode = $nodes.eq(1)

            // Focus second node and press Backspace — must NOT delete
            cy.wrap(targetNode).click({ force: true })
            cy.wrap(targetNode).trigger('keydown', { key: 'Backspace', bubbles: true })
            cy.get('.react-flow__node').should('have.length', initialCount)

            // Nudge with ArrowRight
            cy.wrap(targetNode).trigger('keydown', { key: 'ArrowRight', bubbles: true })
            cy.wrap(targetNode).trigger('keyup', { key: 'ArrowRight', bubbles: true })

            // Press Delete to remove node and verify Undo restores it
            cy.wrap(targetNode).trigger('keydown', { key: 'Delete', bubbles: true })
            cy.get('.react-flow__node').should('have.length', initialCount - 1)

            cy.contains('button', /undo/i, { timeout: 5000 }).click()
            cy.get('.react-flow__node').should('have.length', initialCount)
        })
    })

    it('passes WCAG 2.1 AA in Dark mode (DarkModeExample)', () => {
        cy.visit('/')
        cy.get('#example-select', { timeout: 15000 }).select('dark-mode')
        cy.get('.react-flow__node', { timeout: 15000 }).should('have.length.greaterThan', 0)

        cy.injectAxe()
        cy.checkWcagAA('agentflow-dark-mode', 'dark')
    })
})
