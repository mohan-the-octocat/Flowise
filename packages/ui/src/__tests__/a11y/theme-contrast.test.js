import theme from '@/themes'

const parseHex = (hex) => {
    const clean = String(hex).replace('#', '')
    const full =
        clean.length === 3
            ? clean
                  .split('')
                  .map((c) => c + c)
                  .join('')
            : clean
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}

const relativeLuminance = (hex) => {
    const [r, g, b] = parseHex(hex).map((channel) => {
        const sRGB = channel / 255
        return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrastRatio = (fg, bg) => {
    const l1 = relativeLuminance(fg)
    const l2 = relativeLuminance(bg)
    const lighter = Math.max(l1, l2)
    const darker = Math.min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)
}

describe('Flowise UI Theme — WCAG 2.1 Level AA Contrast Compliance', () => {
    const lightTheme = theme({ isDarkMode: false, borderRadius: 12 })
    const darkTheme = theme({ isDarkMode: true, borderRadius: 12 })

    describe('Light Mode Palette', () => {
        const lightSurfaces = ['#ffffff', '#f5f5f5']

        it('achieves >= 4.5:1 contrast for primary, secondary, and hint text on light surfaces', () => {
            const textTokens = [lightTheme.palette.text.primary, lightTheme.palette.text.secondary, lightTheme.palette.text.hint]
            lightSurfaces.forEach((surface) => {
                textTokens.forEach((fg) => {
                    expect(contrastRatio(fg, surface)).toBeGreaterThanOrEqual(4.5)
                })
            })
        })

        it('achieves >= 4.5:1 contrast for semantic main/dark colors and button contrastText', () => {
            const roles = ['primary', 'secondary', 'error', 'success', 'warning']
            roles.forEach((role) => {
                const paletteEntry = lightTheme.palette[role]
                expect(contrastRatio(paletteEntry.main, '#ffffff')).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(paletteEntry.dark, '#ffffff')).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(paletteEntry.contrastText, paletteEntry.main)).toBeGreaterThanOrEqual(4.5)
            })
        })

        it('achieves >= 3.0:1 non-text contrast for light control borders and focus ring', () => {
            expect(contrastRatio(lightTheme.palette.controlBorder, '#ffffff')).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(lightTheme.palette.focus.outer, lightTheme.palette.focus.inner)).toBeGreaterThanOrEqual(3.0)
        })
    })

    describe('Dark Mode Palette', () => {
        const darkSurfaces = ['#191b1f', '#23262c', '#32353b']

        it('achieves >= 4.5:1 contrast for primary, secondary, and hint text on dark surfaces', () => {
            const textTokens = [darkTheme.palette.text.primary, darkTheme.palette.text.secondary, darkTheme.palette.text.hint]
            darkSurfaces.forEach((surface) => {
                textTokens.forEach((fg) => {
                    expect(contrastRatio(fg, surface)).toBeGreaterThanOrEqual(4.5)
                })
            })
        })

        it('achieves >= 4.5:1 contrast for semantic main/dark colors and button contrastText on dark surfaces', () => {
            const roles = ['primary', 'secondary', 'error', 'success', 'warning']
            roles.forEach((role) => {
                const paletteEntry = darkTheme.palette[role]
                expect(contrastRatio(paletteEntry.main, '#23262c')).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(paletteEntry.main, '#32353b')).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(paletteEntry.dark, '#23262c')).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(paletteEntry.contrastText, paletteEntry.main)).toBeGreaterThanOrEqual(4.5)
            })
        })

        it('achieves >= 3.0:1 non-text contrast for dark control borders and focus ring', () => {
            expect(contrastRatio(darkTheme.palette.controlBorder, '#23262c')).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(darkTheme.palette.focus.outer, darkTheme.palette.focus.inner)).toBeGreaterThanOrEqual(3.0)
        })
    })

    describe('Typography & SC 1.4.12 Spacing Readiness', () => {
        it('uses relative rem font sizes and unitless lineHeight >= 1.4 for body text', () => {
            expect(String(lightTheme.typography.body1.fontSize)).toMatch(/rem$/)
            expect(typeof lightTheme.typography.body1.lineHeight).toBe('number')
            expect(lightTheme.typography.body1.lineHeight).toBeGreaterThanOrEqual(1.4)
            expect(typeof lightTheme.typography.body2.lineHeight).toBe('number')
            expect(lightTheme.typography.body2.lineHeight).toBeGreaterThanOrEqual(1.4)
        })
    })
})
