import { render, screen, fireEvent } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ThemeProvider } from '@mui/material/styles'
import themes from '@/themes'
import CanvasShortcutsPopover from '@/ui-component/dialog/CanvasShortcutsPopover'

describe('BR-02: Semantic controls and accessible keyboard popovers', () => {
    test('CanvasShortcutsPopover renders accessible dialog role, shortcut table, and passes jest-axe', async () => {
        const anchor = document.createElement('button')
        anchor.textContent = 'Shortcuts'
        document.body.appendChild(anchor)

        const onClose = jest.fn()
        const { baseElement } = render(
            <ThemeProvider theme={themes({ isDarkMode: false })}>
                <CanvasShortcutsPopover anchorEl={anchor} open={true} onClose={onClose} />
            </ThemeProvider>
        )

        const dialog = screen.getByRole('dialog', { name: 'Canvas keyboard shortcuts' })
        expect(dialog).toBeInTheDocument()
        expect(screen.getByText(/Remove selected node/i)).toBeInTheDocument()
        expect(screen.getByText(/Nudge selected node by 16px/i)).toBeInTheDocument()

        const closeBtn = screen.getByRole('button', { name: 'Close keyboard shortcuts' })
        fireEvent.click(closeBtn)
        expect(onClose).toHaveBeenCalledTimes(1)

        const results = await axe(baseElement, {
            rules: {
                region: { enabled: false }
            }
        })
        expect(results).toHaveNoViolations()

        document.body.removeChild(anchor)
    })

    test('Semantic icon-only buttons provide accessible names and pass jest-axe', async () => {
        const onAction = jest.fn()
        const { container } = render(
            <ThemeProvider theme={themes({ isDarkMode: false })}>
                <main>
                    <h1>Canvas Actions</h1>
                    <button type='button' aria-label='Toggle snapping' aria-pressed='false' onClick={onAction}>
                        <svg aria-hidden='true' width='16' height='16' />
                    </button>
                    <button type='button' aria-label='Keyboard shortcuts' aria-expanded='false' onClick={onAction}>
                        <svg aria-hidden='true' width='16' height='16' />
                    </button>
                </main>
            </ThemeProvider>
        )

        const snapBtn = screen.getByRole('button', { name: 'Toggle snapping' })
        fireEvent.click(snapBtn)
        expect(onAction).toHaveBeenCalledTimes(1)

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })
})
