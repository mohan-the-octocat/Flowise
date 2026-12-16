import { useEffect, useState } from 'react'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/**
 * SSR-safe hook that subscribes to `prefers-reduced-motion: reduce` media query changes.
 */
export function useReducedMotion(): boolean {
    const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            return false
        }
        return window.matchMedia(REDUCED_MOTION_QUERY).matches
    })

    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            return
        }

        const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY)
        setPrefersReducedMotion(mediaQueryList.matches)

        const handleChange = (event: MediaQueryListEvent) => {
            setPrefersReducedMotion(event.matches)
        }

        if (typeof mediaQueryList.addEventListener === 'function') {
            mediaQueryList.addEventListener('change', handleChange)
            return () => mediaQueryList.removeEventListener('change', handleChange)
        }

        // Legacy Safari fallback
        if (typeof mediaQueryList.addListener === 'function') {
            mediaQueryList.addListener(handleChange)
            return () => mediaQueryList.removeListener(handleChange)
        }
    }, [])

    return prefersReducedMotion
}
