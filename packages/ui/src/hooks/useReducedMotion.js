import { useEffect, useState } from 'react'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const getInitialReducedMotion = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false
    }
    return Boolean(window.matchMedia(REDUCED_MOTION_QUERY).matches)
}

export const useReducedMotion = () => {
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(getInitialReducedMotion)

    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            return undefined
        }

        const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY)
        const handleChange = (event) => {
            setPrefersReducedMotion(Boolean(event.matches))
        }

        setPrefersReducedMotion(Boolean(mediaQueryList.matches))

        if (typeof mediaQueryList.addEventListener === 'function') {
            mediaQueryList.addEventListener('change', handleChange)
            return () => mediaQueryList.removeEventListener('change', handleChange)
        }

        if (typeof mediaQueryList.addListener === 'function') {
            mediaQueryList.addListener(handleChange)
            return () => mediaQueryList.removeListener(handleChange)
        }

        return undefined
    }, [])

    return prefersReducedMotion
}

export default useReducedMotion
