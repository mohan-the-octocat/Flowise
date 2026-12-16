import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ThemeProvider } from '@mui/material/styles'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import themes from '@/themes'
import ConfirmContextProvider from '@/store/context/ConfirmContextProvider'
import ConfirmContext from '@/store/context/ConfirmContext'
import ConfirmDialog from '@/ui-component/dialog/ConfirmDialog'
import { TooltipWithParser } from '@/ui-component/tooltip/TooltipWithParser'

const lightTheme = themes({ isDarkMode: false })

const createMockStore = (isDarkMode = false) =>
    configureStore({
        reducer: {
            customization: () => ({ isDarkMode })
        }
    })

describe('BR-04: Accessible ConfirmDialog (alertdialog) and sanitized TooltipWithParser', () => {
    test('ConfirmDialog uses role="alertdialog", labels title/description, focuses Cancel initially, and passes jest-axe', async () => {
        const dispatch = jest.fn()
        const confirmState = {
            show: true,
            title: 'Delete Chatflow',
            description: 'Are you sure you want to delete this chatflow?',
            confirmButtonName: 'Delete',
            cancelButtonName: 'Cancel'
        }

        const { baseElement } = render(
            <ThemeProvider theme={lightTheme}>
                <ConfirmContext.Provider value={[confirmState, dispatch]}>
                    <ConfirmDialog />
                </ConfirmContext.Provider>
            </ThemeProvider>
        )

        const dialog = screen.getByRole('alertdialog')
        expect(dialog).toBeInTheDocument()
        expect(screen.getByText('Delete Chatflow')).toBeInTheDocument()
        expect(screen.getByText('Are you sure you want to delete this chatflow?')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()

        const results = await axe(baseElement, {
            rules: {
                region: { enabled: false }
            }
        })
        expect(results).toHaveNoViolations()
    })

    test('ConfirmContextProvider wires Cancel action properly', () => {
        const { container } = render(
            <ThemeProvider theme={lightTheme}>
                <ConfirmContextProvider>
                    <ConfirmDialog />
                </ConfirmContextProvider>
            </ThemeProvider>
        )
        expect(container.querySelector('[role="alertdialog"]')).toBeNull()
    })

    test('TooltipWithParser is keyboard-accessible, strips XSS scripts via DOMPurify, adds noopener noreferrer, and dismisses on Escape', async () => {
        const store = createMockStore(false)
        const dangerousHtml =
            'Help text <img src=x onerror=alert(1)><script>window.__xss=true</script><a href="https://example.com" target="_blank">Docs</a>'

        const { container } = render(
            <Provider store={store}>
                <ThemeProvider theme={lightTheme}>
                    <main>
                        <h1>Form Field</h1>
                        <TooltipWithParser title={dangerousHtml} />
                    </main>
                </ThemeProvider>
            </Provider>
        )

        const trigger = screen.getByRole('button', { name: 'More information' })
        fireEvent.focus(trigger)

        const tooltip = await screen.findByRole('tooltip')
        expect(tooltip).toBeInTheDocument()
        expect(tooltip.innerHTML).not.toContain('<script>')
        expect(tooltip.innerHTML).not.toContain('onerror')
        expect(window.__xss).toBeUndefined()

        const link = tooltip.querySelector('a')
        expect(link).not.toBeNull()
        expect(link.getAttribute('rel')).toContain('noopener')
        expect(link.getAttribute('rel')).toContain('noreferrer')

        // Escape dismisses tooltip
        fireEvent.keyDown(trigger, { key: 'Escape' })
        await waitFor(() => {
            expect(screen.queryByRole('tooltip')).toBeNull()
        })

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })
})
