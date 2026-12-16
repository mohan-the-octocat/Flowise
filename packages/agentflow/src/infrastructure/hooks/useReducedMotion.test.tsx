import { act, renderHook } from '@testing-library/react'

import { useReducedMotion } from './useReducedMotion'

describe('useReducedMotion', () => {
    const originalMatchMedia = window.matchMedia

    afterEach(() => {
        window.matchMedia = originalMatchMedia
    })

    it('returns false when matchMedia is unavailable', () => {
        // @ts-expect-error testing missing matchMedia
        window.matchMedia = undefined
        const { result } = renderHook(() => useReducedMotion())
        expect(result.current).toBe(false)
    })

    it('returns initial match state and updates via addEventListener', () => {
        let listener: ((event: MediaQueryListEvent) => void) | null = null
        const removeEventListener = jest.fn()

        window.matchMedia = jest.fn().mockReturnValue({
            matches: true,
            addEventListener: jest.fn((_type, fn) => {
                listener = fn
            }),
            removeEventListener
        })

        const { result, unmount } = renderHook(() => useReducedMotion())
        expect(result.current).toBe(true)

        act(() => {
            listener?.({ matches: false } as MediaQueryListEvent)
        })
        expect(result.current).toBe(false)

        unmount()
        expect(removeEventListener).toHaveBeenCalledTimes(1)
    })

    it('supports legacy addListener / removeListener fallback', () => {
        let listener: ((event: MediaQueryListEvent) => void) | null = null
        const removeListener = jest.fn()

        window.matchMedia = jest.fn().mockReturnValue({
            matches: false,
            addListener: jest.fn((fn) => {
                listener = fn
            }),
            removeListener
        })

        const { result, unmount } = renderHook(() => useReducedMotion())
        expect(result.current).toBe(false)

        act(() => {
            listener?.({ matches: true } as MediaQueryListEvent)
        })
        expect(result.current).toBe(true)

        unmount()
        expect(removeListener).toHaveBeenCalledTimes(1)
    })
})
