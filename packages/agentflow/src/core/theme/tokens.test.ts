/**
 * Unit tests for design tokens
 */

import { tokens } from './tokens'

describe('Design Tokens', () => {
    describe('Node Colors', () => {
        it('should have all 15 node type colors defined', () => {
            const nodeTypes = [
                'condition',
                'start',
                'llm',
                'agent',
                'humanInput',
                'loop',
                'directReply',
                'customFunction',
                'tool',
                'retriever',
                'conditionAgent',
                'stickyNote',
                'http',
                'iteration',
                'executeFlow'
            ] as const

            nodeTypes.forEach((nodeType) => {
                expect(tokens.colors.nodes[nodeType]).toBeDefined()
                expect(tokens.colors.nodes[nodeType]).toMatch(/^#[0-9a-fA-F]{6}$/)
            })
        })

        it('should have unique colors for each node type', () => {
            const colors = Object.values(tokens.colors.nodes)
            const uniqueColors = new Set(colors)
            expect(uniqueColors.size).toBe(colors.length)
        })
    })

    describe('Background Colors', () => {
        it('should have light and dark variants for all backgrounds', () => {
            const backgrounds = ['canvas', 'palette', 'card', 'cardHover', 'header'] as const

            backgrounds.forEach((bg) => {
                expect(tokens.colors.background[bg].light).toBeDefined()
                expect(tokens.colors.background[bg].dark).toBeDefined()
                expect(tokens.colors.background[bg].light).toMatch(/^#[0-9a-fA-F]{6}$|^#[0-9a-fA-F]{3}$/)
                expect(tokens.colors.background[bg].dark).toMatch(/^#[0-9a-fA-F]{6}$|^#[0-9a-fA-F]{3}$/)
            })
        })

        it('should have different colors for light and dark modes', () => {
            Object.values(tokens.colors.background).forEach((bg) => {
                expect(bg.light).not.toBe(bg.dark)
            })
        })
    })

    describe('Border Colors', () => {
        it('should have default and hover variants for both modes', () => {
            expect(tokens.colors.border.default.light).toBeDefined()
            expect(tokens.colors.border.default.dark).toBeDefined()
            expect(tokens.colors.border.hover.light).toBeDefined()
            expect(tokens.colors.border.hover.dark).toBeDefined()
        })
    })

    describe('Text Colors', () => {
        it('should have primary, secondary, and tertiary text colors', () => {
            const textLevels = ['primary', 'secondary', 'tertiary'] as const

            textLevels.forEach((level) => {
                expect(tokens.colors.text[level].light).toBeDefined()
                expect(tokens.colors.text[level].dark).toBeDefined()
            })
        })
    })

    describe('Semantic Colors', () => {
        it('should have status colors defined', () => {
            const statuses = ['success', 'error', 'warning', 'info'] as const

            statuses.forEach((status) => {
                expect(tokens.colors.semantic[status]).toBeDefined()
                expect(tokens.colors.semantic[status]).toMatch(/^#[0-9a-fA-F]{6}$/)
            })
        })
    })

    describe('ReactFlow Colors', () => {
        it('should have minimap colors for both modes', () => {
            expect(tokens.colors.reactflow.minimap.node.light).toBeDefined()
            expect(tokens.colors.reactflow.minimap.node.dark).toBeDefined()
            expect(tokens.colors.reactflow.minimap.nodeStroke.light).toBeDefined()
            expect(tokens.colors.reactflow.minimap.nodeStroke.dark).toBeDefined()
            expect(tokens.colors.reactflow.minimap.background.light).toBeDefined()
            expect(tokens.colors.reactflow.minimap.background.dark).toBeDefined()
            expect(tokens.colors.reactflow.minimap.mask.light).toBeDefined()
            expect(tokens.colors.reactflow.minimap.mask.dark).toBeDefined()
        })

        it('should have background dots colors for both modes', () => {
            expect(tokens.colors.reactflow.background.dots.light).toBeDefined()
            expect(tokens.colors.reactflow.background.dots.dark).toBeDefined()
        })
    })

    describe('Spacing Scale', () => {
        it('should have consistent spacing scale', () => {
            const spacings = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const

            spacings.forEach((size) => {
                expect(tokens.spacing[size]).toBeDefined()
                expect(typeof tokens.spacing[size]).toBe('number')
                expect(tokens.spacing[size]).toBeGreaterThan(0)
            })
        })

        it('should have ascending spacing values', () => {
            expect(tokens.spacing.xs).toBeLessThan(tokens.spacing.sm)
            expect(tokens.spacing.sm).toBeLessThan(tokens.spacing.md)
            expect(tokens.spacing.md).toBeLessThan(tokens.spacing.lg)
            expect(tokens.spacing.lg).toBeLessThan(tokens.spacing.xl)
            expect(tokens.spacing.xl).toBeLessThan(tokens.spacing.xxl)
        })

        it('should follow 8px base unit (MUI standard)', () => {
            // All spacing values should be multiples of 4 (half of 8px base)
            Object.values(tokens.spacing).forEach((value) => {
                expect(value % 4).toBe(0)
            })
        })
    })

    describe('Shadows', () => {
        it('should have shadow definitions', () => {
            expect(tokens.shadows.card).toBeDefined()
            expect(tokens.shadows.toolbar.light).toBeDefined()
            expect(tokens.shadows.toolbar.dark).toBeDefined()
            expect(tokens.shadows.minimap).toBeDefined()
            expect(tokens.shadows.controls).toBeDefined()
            expect(tokens.shadows.stickyNote).toBeDefined()
        })

        it('should have different toolbar shadows for light and dark modes', () => {
            expect(tokens.shadows.toolbar.light).not.toBe(tokens.shadows.toolbar.dark)
        })
    })

    describe('Border Radius', () => {
        it('should have border radius scale', () => {
            expect(tokens.borderRadius.sm).toBe(4)
            expect(tokens.borderRadius.md).toBe(8)
            expect(tokens.borderRadius.lg).toBe(12)
            expect(tokens.borderRadius.round).toBe('50%')
        })
    })

    describe('Gradients', () => {
        it('should have gradient definitions', () => {
            expect(tokens.colors.gradients.generate.default).toBeDefined()
            expect(tokens.colors.gradients.generate.hover).toBeDefined()
            expect(tokens.colors.gradients.generate.default).toContain('linear-gradient')
            expect(tokens.colors.gradients.generate.hover).toContain('linear-gradient')
        })
    })

    describe('WCAG 2.1 Level AA Contrast Compliance', () => {
        const parseHex = (hex: string): [number, number, number] => {
            const clean = hex.replace('#', '')
            const full =
                clean.length === 3
                    ? clean
                          .split('')
                          .map((c) => c + c)
                          .join('')
                    : clean
            return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
        }

        const relativeLuminance = (hex: string): number => {
            const [r, g, b] = parseHex(hex).map((channel) => {
                const sRGB = channel / 255
                return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4)
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }

        const contrastRatio = (fg: string, bg: string): number => {
            const l1 = relativeLuminance(fg)
            const l2 = relativeLuminance(bg)
            const lighter = Math.max(l1, l2)
            const darker = Math.min(l1, l2)
            return (lighter + 0.05) / (darker + 0.05)
        }

        it('ensures all light mode text tokens meet >= 4.5:1 against light surfaces', () => {
            const lightSurfaces = [
                tokens.colors.background.canvas.light,
                tokens.colors.background.palette.light,
                tokens.colors.background.card.light,
                tokens.colors.background.header.light
            ]
            const lightTexts = [tokens.colors.text.primary.light, tokens.colors.text.secondary.light, tokens.colors.text.tertiary.light]

            lightSurfaces.forEach((surface) => {
                lightTexts.forEach((textColor) => {
                    expect(contrastRatio(textColor, surface)).toBeGreaterThanOrEqual(4.5)
                })
            })
        })

        it('ensures all dark mode text tokens meet >= 4.5:1 against dark surfaces', () => {
            const darkSurfaces = [
                tokens.colors.background.canvas.dark,
                tokens.colors.background.palette.dark,
                tokens.colors.background.card.dark,
                tokens.colors.background.header.dark
            ]
            const darkTexts = [tokens.colors.text.primary.dark, tokens.colors.text.secondary.dark, tokens.colors.text.tertiary.dark]

            darkSurfaces.forEach((surface) => {
                darkTexts.forEach((textColor) => {
                    expect(contrastRatio(textColor, surface)).toBeGreaterThanOrEqual(4.5)
                })
            })
        })

        it('ensures all mode-split semantic colors and contrastText meet >= 4.5:1 in both modes', () => {
            const roles = ['primary', 'success', 'error', 'warning', 'info'] as const

            roles.forEach((role) => {
                const token = tokens.colors.semanticByMode[role]
                // Text/icon against card & canvas surfaces
                expect(contrastRatio(token.light, tokens.colors.background.card.light)).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(token.light, tokens.colors.background.canvas.light)).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(token.dark, tokens.colors.background.card.dark)).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(token.dark, tokens.colors.background.canvas.dark)).toBeGreaterThanOrEqual(4.5)

                // Button contrastText against semantic fill
                expect(contrastRatio(token.contrastLight, token.light)).toBeGreaterThanOrEqual(4.5)
                expect(contrastRatio(token.contrastDark, token.dark)).toBeGreaterThanOrEqual(4.5)
            })

            expect(contrastRatio('#ffffff', tokens.colors.semantic.syncNodesFab)).toBeGreaterThanOrEqual(4.5)
        })

        it('ensures UI borders and dual-ring focus indicators meet >= 3.0:1 contrast in both modes', () => {
            expect(contrastRatio(tokens.colors.border.default.light, tokens.colors.background.card.light)).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(tokens.colors.border.default.light, tokens.colors.background.canvas.light)).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(tokens.colors.border.default.dark, tokens.colors.background.card.dark)).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(tokens.colors.border.default.dark, tokens.colors.background.canvas.dark)).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(tokens.colors.border.input.light, tokens.colors.background.card.light)).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(tokens.colors.border.input.dark, tokens.colors.background.card.dark)).toBeGreaterThanOrEqual(3.0)

            expect(contrastRatio(tokens.colors.focus.outer.light, tokens.colors.focus.inner.light)).toBeGreaterThanOrEqual(3.0)
            expect(contrastRatio(tokens.colors.focus.outer.dark, tokens.colors.focus.inner.dark)).toBeGreaterThanOrEqual(3.0)
        })
    })
})
