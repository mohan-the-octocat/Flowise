/**
 * MUI Theme Factory for Agentflow
 *
 * Creates a Material-UI theme with custom design tokens.
 * Supports both light and dark modes.
 */

import './types' // Import type extensions

import { createTheme, type Theme } from '@mui/material/styles'

import { tokens } from './tokens'

export function createAgentflowTheme(isDarkMode: boolean): Theme {
    const mode = isDarkMode ? 'dark' : 'light'
    const contrastKey = isDarkMode ? 'contrastDark' : 'contrastLight'
    const focusRingStyle = {
        '&:focus-visible': {
            outline: `2px solid ${tokens.colors.focus.outer[mode]}`,
            outlineOffset: '2px',
            boxShadow: `0 0 0 4px ${tokens.colors.focus.inner[mode]}`
        }
    }

    return createTheme({
        palette: {
            mode,
            primary: {
                light: tokens.colors.palette.primary.light,
                main: tokens.colors.semanticByMode.primary[mode],
                dark: tokens.colors.palette.primary.dark,
                contrastText: tokens.colors.semanticByMode.primary[contrastKey]
            },
            secondary: {
                light: tokens.colors.palette.secondary.light[mode],
                main: tokens.colors.palette.secondary.main[mode],
                dark: tokens.colors.palette.secondary.dark[mode],
                contrastText: isDarkMode ? '#160c2e' : '#ffffff'
            },
            success: {
                light: tokens.colors.palette.success.light,
                main: tokens.colors.semanticByMode.success[mode],
                dark: tokens.colors.palette.success.dark,
                contrastText: tokens.colors.semanticByMode.success[contrastKey]
            },
            error: {
                light: tokens.colors.palette.error.light,
                main: tokens.colors.semanticByMode.error[mode],
                dark: tokens.colors.palette.error.dark,
                contrastText: tokens.colors.semanticByMode.error[contrastKey]
            },
            warning: {
                light: tokens.colors.palette.warning.light,
                main: tokens.colors.semanticByMode.warning[mode],
                dark: tokens.colors.palette.warning.dark,
                contrastText: tokens.colors.semanticByMode.warning[contrastKey]
            },
            info: {
                main: tokens.colors.semanticByMode.info[mode],
                contrastText: tokens.colors.semanticByMode.info[contrastKey]
            },
            background: {
                default: tokens.colors.background.canvas[mode],
                paper: tokens.colors.background.card[mode]
            },
            divider: tokens.colors.border.default[mode],
            text: {
                primary: tokens.colors.text.primary[mode],
                secondary: tokens.colors.text.secondary[mode]
            },
            // Custom card color (now type-safe thanks to types.ts)
            card: {
                main: tokens.colors.background.card[mode]
            },
            warningBanner: {
                background: tokens.colors.semantic.warningBg,
                text: tokens.colors.semantic.warningText
            }
        },
        typography: {
            h4: { fontSize: tokens.typography.fontSize.lg, fontWeight: tokens.typography.fontWeight.semibold },
            h5: { fontSize: tokens.typography.fontSize.md, fontWeight: tokens.typography.fontWeight.medium },
            h6: { fontSize: tokens.typography.fontSize.sm, fontWeight: tokens.typography.fontWeight.medium },
            subtitle1: { fontSize: tokens.typography.fontSize.md, fontWeight: tokens.typography.fontWeight.medium },
            body1: { fontSize: tokens.typography.fontSize.md, fontWeight: tokens.typography.fontWeight.regular },
            body2: { fontSize: tokens.typography.fontSize.sm, fontWeight: tokens.typography.fontWeight.regular }
        },
        components: {
            MuiButtonBase: {
                styleOverrides: {
                    root: focusRingStyle
                }
            },
            MuiIconButton: {
                styleOverrides: {
                    root: focusRingStyle
                }
            },
            MuiTab: {
                styleOverrides: {
                    root: focusRingStyle
                }
            },
            MuiPaper: {
                defaultProps: {
                    elevation: 0
                },
                styleOverrides: {
                    root: {
                        backgroundImage: 'none'
                    }
                }
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        backgroundColor: tokens.colors.background.input[mode],
                        '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: tokens.colors.border.input[mode]
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: tokens.colors.border.hover[mode]
                        }
                    },
                    input: {
                        fontWeight: tokens.typography.fontWeight.medium
                    }
                }
            },
            MuiListItemButton: {
                styleOverrides: {
                    root: {
                        ...focusRingStyle,
                        '&.Mui-selected': {
                            color: tokens.colors.palette.secondary.dark[mode],
                            backgroundColor: tokens.colors.background.listItemSelected[mode] || tokens.colors.palette.secondary.light[mode],
                            '&:hover': {
                                backgroundColor:
                                    tokens.colors.background.listItemSelected[mode] || tokens.colors.palette.secondary.light[mode]
                            }
                        },
                        '&:hover': {
                            color: tokens.colors.palette.secondary.dark[mode],
                            backgroundColor: tokens.colors.background.listItemSelected[mode] || tokens.colors.palette.secondary.light[mode]
                        }
                    }
                }
            },
            MuiAutocomplete: {
                styleOverrides: {
                    paper: {
                        boxShadow:
                            '0px 8px 10px -5px rgb(0 0 0 / 20%), 0px 16px 24px 2px rgb(0 0 0 / 14%), 0px 6px 30px 5px rgb(0 0 0 / 12%)',
                        borderRadius: '10px'
                    },
                    option: {
                        '&:hover': {
                            background: isDarkMode
                                ? `${tokens.colors.background.optionHover.dark} !important`
                                : `${tokens.colors.background.optionHover.light} !important`
                        }
                    }
                }
            }
        },
        spacing: 8, // MUI's default base unit
        shape: {
            borderRadius: tokens.borderRadius.md
        }
    })
}
