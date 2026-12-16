describe('Flowise UI Canvases, Keyboard Authoring & Stubbed SSE Chat — WCAG 2.1 AA E2E Gate', () => {
    beforeEach(() => {
        cy.viewport(1440, 900)
        cy.loginForA1y()
    })

    it('passes WCAG 2.1 AA on Chatflow v1 Canvas (/canvas) in Light & Dark modes and opens keyboard shortcuts popover', () => {
        cy.visitAuthenticatedA11yTarget('/canvas', '.reactflow-wrapper')

        cy.setThemeMode('light')
        cy.get('.reactflow-wrapper', { timeout: 15000 }).should('be.visible')
        cy.checkWcagAA('canvas-v1', 'light')

        // Open keyboard shortcuts dialog via button
        cy.get('button[aria-label*="Keyboard shortcuts" i]').first().click()
        cy.get('[role="dialog"]', { timeout: 5000 })
            .should('be.visible')
            .contains(/Delete/i)
            .should('be.visible')
        cy.get('body').type('{esc}')

        cy.setThemeMode('dark')
        cy.get('.reactflow-wrapper', { timeout: 15000 }).should('be.visible')
        cy.checkWcagAA('canvas-v1', 'dark')
    })

    it('passes WCAG 2.1 AA on Agentflow v2 Canvas (/v2/agentcanvas) in Light & Dark modes', () => {
        cy.visitAuthenticatedA11yTarget('/v2/agentcanvas', '.reactflow-wrapper')

        cy.setThemeMode('light')
        cy.get('.reactflow-wrapper', { timeout: 15000 }).should('be.visible')
        cy.checkWcagAA('agentcanvas-v2', 'light')

        cy.setThemeMode('dark')
        cy.get('.reactflow-wrapper', { timeout: 15000 }).should('be.visible')
        cy.checkWcagAA('agentcanvas-v2', 'dark')
    })

    it('streams deterministic offline SSE responses with polite/assertive live regions without external LLM calls', () => {
        const mockFlowId = 'a11y-sse-mock-flow'
        const mockFlowPayload = {
            id: mockFlowId,
            name: 'A11y Stubbed SSE Flow',
            flowData: JSON.stringify({ nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } }),
            deployed: false,
            isPublic: false,
            type: 'CHATFLOW'
        }

        cy.intercept('GET', `**/api/v1/chatflows/${mockFlowId}`, {
            statusCode: 200,
            body: mockFlowPayload
        }).as('getMockFlow')

        cy.intercept('GET', `**/api/v1/chatflows-streaming/${mockFlowId}`, {
            statusCode: 200,
            body: { isStreaming: true }
        }).as('getStreamingFlag')

        cy.intercept('GET', `**/api/v1/internal-chatmessage/${mockFlowId}*`, {
            statusCode: 200,
            body: []
        }).as('getChatHistory')

        cy.fixture('a11y/sse-prediction-success.txt').then((sseSuccessBody: string) => {
            cy.intercept('POST', `**/api/v1/internal-prediction/${mockFlowId}`, {
                statusCode: 200,
                headers: { 'content-type': 'text/event-stream' },
                body: sseSuccessBody
            }).as('streamSuccess')

            cy.visitAuthenticatedA11yTarget(`/canvas/${mockFlowId}`, '.reactflow-wrapper')
            cy.wait('@getMockFlow')

            // Open the chat popup trigger FAB
            cy.get('button[aria-label="chat"]', { timeout: 10000 }).should('be.visible').click()
            cy.get('textarea[placeholder*="Type your question" i]', { timeout: 10000 })
                .first()
                .should('be.visible')
                .type('Test WCAG live region{enter}')

            cy.wait('@streamSuccess')
            cy.contains('Flowise WCAG 2.1 AA accessible assistant.', { timeout: 10000 }).should('be.visible')
            cy.get('[role="status"][aria-live="polite"]').should('exist')
            cy.checkWcagAA('chat-popup-sse', 'light')
        })

        cy.fixture('a11y/sse-prediction-error.txt').then((sseErrorBody: string) => {
            cy.intercept('POST', `**/api/v1/internal-prediction/${mockFlowId}`, {
                statusCode: 200,
                headers: { 'content-type': 'text/event-stream' },
                body: sseErrorBody
            }).as('streamError')

            cy.get('textarea[placeholder*="Type your question" i]', { timeout: 10000 })
                .first()
                .should('be.visible')
                .type('Trigger error{enter}')

            cy.wait('@streamError')
            cy.get('[role="alert"][aria-live="assertive"]').should('exist')
        })
    })
})
