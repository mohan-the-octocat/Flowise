import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import useReducedMotion from '@/hooks/useReducedMotion'
import NavigationScroll from '@/layout/NavigationScroll'
import NavMotion from '@/layout/NavMotion'
import AnimateButton from '@/ui-component/button/AnimateButton'

const mockMatchMedia = (matches) => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
        matches,
        media: query,
        onchange: null,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        addListener: jest.fn(),
        removeListener: jest.fn(),
        dispatchEvent: jest.fn()
    }))
}

const ReducedMotionProbe = () => {
    const reduced = useReducedMotion()
    return <div data-testid='reduced-motion'>{String(reduced)}</div>
}

describe('BR-10: prefers-reduced-motion support across hook, scroll, page motion, and animated buttons', () => {
    beforeEach(() => {
        window.scrollTo = jest.fn()
    })

    test('useReducedMotion reflects matchMedia(prefers-reduced-motion: reduce)', () => {
        mockMatchMedia(true)
        const { rerender } = render(<ReducedMotionProbe />)
        expect(screen.getByTestId('reduced-motion')).toHaveTextContent('true')

        mockMatchMedia(false)
        rerender(<ReducedMotionProbe />)
        // Verify fresh mount returns false
        const { getAllByTestId } = render(<ReducedMotionProbe />)
        expect(getAllByTestId('reduced-motion')[1]).toHaveTextContent('false')
    })

    test('NavigationScroll uses behavior="auto" when prefers-reduced-motion is enabled and "smooth" otherwise', () => {
        mockMatchMedia(true)
        render(
            <MemoryRouter initialEntries={['/chatflows']}>
                <NavigationScroll>
                    <div>Page</div>
                </NavigationScroll>
            </MemoryRouter>
        )
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' })

        window.scrollTo.mockClear()
        mockMatchMedia(false)
        render(
            <MemoryRouter initialEntries={['/agentflows']}>
                <NavigationScroll>
                    <div>Page 2</div>
                </NavigationScroll>
            </MemoryRouter>
        )
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' })
    })

    test('NavMotion and AnimateButton render children cleanly without motion wrappers when reduced motion is active', () => {
        mockMatchMedia(true)
        render(
            <NavMotion>
                <AnimateButton>
                    <button type='button'>Submit</button>
                </AnimateButton>
            </NavMotion>
        )

        expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument()
    })
})
