jest.mock('@/store/constant', () => ({
    REDACTED_CREDENTIAL_VALUE: '_FLOWISE_BLANK_07167752-1a71-43b1-bf8f-4f32252165db'
}))

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { axe } from 'jest-axe'
import { ThemeProvider } from '@mui/material/styles'
import themes from '@/themes'
import { SensitiveInput } from '@/ui-component/input/SensitiveInput'
import { SwitchInput } from '@/ui-component/switch/Switch'
import { Dropdown } from '@/ui-component/dropdown/Dropdown'

const lightTheme = themes({ isDarkMode: false })
const darkTheme = themes({ isDarkMode: true })

const createMockStore = (isDarkMode = false) => {
    const state = { customization: { isDarkMode } }
    return {
        getState: () => state,
        subscribe: () => () => {},
        dispatch: jest.fn()
    }
}

describe('BR-03 & BLK-04: Accessible form inputs, secret hygiene, switches, and dropdowns', () => {
    test('SensitiveInput never leaks secret values into aria-label, aria-describedby, or live regions', async () => {
        const secretValue = 'sk-super-secret-token-987654'
        const onChange = jest.fn()
        const onReveal = jest.fn().mockResolvedValue(secretValue)

        const { container } = render(
            <ThemeProvider theme={lightTheme}>
                <main>
                    <h1>API Credential</h1>
                    <label htmlFor='db-url'>Database URL</label>
                    <SensitiveInput
                        id='db-url'
                        inputParam={{ name: 'dbUrl', label: 'Database URL', type: 'url' }}
                        value='postgres://user:••••••@db.internal:5432/app'
                        onChange={onChange}
                        onReveal={onReveal}
                        required={true}
                    />
                </main>
            </ThemeProvider>
        )

        const input = screen.getByLabelText('Database URL')
        expect(input).toHaveAttribute('aria-describedby', 'db-url-masked-hint')
        expect(document.getElementById('db-url-masked-hint')).toHaveTextContent('Masked secret value')
        expect(input.getAttribute('aria-label')).not.toContain(secretValue)

        const revealBtn = screen.getByRole('button', { name: 'Reveal Database URL' })
        expect(revealBtn).toHaveAttribute('aria-pressed', 'false')

        fireEvent.click(revealBtn)
        await waitFor(() => {
            expect(onReveal).toHaveBeenCalledTimes(1)
            expect(screen.getByRole('button', { name: 'Hide Database URL' })).toHaveAttribute('aria-pressed', 'true')
        })

        // Verify live status announces visibility state change without ever containing the secret
        const liveRegions = container.querySelectorAll('[aria-live], [role="status"]')
        liveRegions.forEach((region) => {
            expect(region.textContent).not.toContain(secretValue)
        })
        expect(input.getAttribute('aria-label')).not.toContain(secretValue)
        expect(input.getAttribute('aria-describedby')).toBeNull()

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })

    test('SensitiveInput password field masks value with aria-describedby hint and passes jest-axe in dark mode', async () => {
        const { container } = render(
            <ThemeProvider theme={darkTheme}>
                <main>
                    <h1>Secret</h1>
                    <SensitiveInput
                        id='api-key-input'
                        inputParam={{ name: 'apiKey', label: 'OpenAI API Key', type: 'password' }}
                        value='sk-hidden-value'
                        onChange={jest.fn()}
                    />
                </main>
            </ThemeProvider>
        )

        const input = screen.getByLabelText('OpenAI API Key')
        expect(input).toHaveAttribute('type', 'password')
        expect(input).toHaveAttribute('aria-describedby', 'api-key-input-masked-hint')
        expect(document.getElementById('api-key-input-masked-hint')).toHaveTextContent('Masked secret value')

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })

    test('SwitchInput exposes accessible label and passes jest-axe', async () => {
        const onChange = jest.fn()
        const { container } = render(
            <ThemeProvider theme={lightTheme}>
                <main>
                    <h1>Settings</h1>
                    <SwitchInput value={false} onChange={onChange} ariaLabel='Enable streaming' />
                </main>
            </ThemeProvider>
        )

        const toggle = screen.getByRole('checkbox', { name: 'Enable streaming' })
        expect(toggle).not.toBeChecked()
        fireEvent.click(toggle)
        expect(onChange).toHaveBeenCalledWith(true)

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })

    test('Dropdown renders accessible combobox with label and passes jest-axe', async () => {
        const onSelect = jest.fn()
        const { container } = render(
            <Provider store={createMockStore(false)}>
                <ThemeProvider theme={lightTheme}>
                    <main>
                        <h1>Model Selection</h1>
                        <Dropdown
                            name='modelName'
                            ariaLabel='Model Name'
                            options={[
                                { label: 'GPT-4o', name: 'gpt-4o' },
                                { label: 'Claude 3.5 Sonnet', name: 'claude-3-5-sonnet' }
                            ]}
                            value='gpt-4o'
                            onSelect={onSelect}
                        />
                    </main>
                </ThemeProvider>
            </Provider>
        )

        const combo = screen.getByRole('combobox', { name: 'Model Name' })
        expect(combo).toBeInTheDocument()

        const results = await axe(container)
        expect(results).toHaveNoViolations()
    })
})
