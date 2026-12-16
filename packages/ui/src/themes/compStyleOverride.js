export default function componentStyleOverrides(theme) {
    const isDarkMode = Boolean(theme?.customization?.isDarkMode)
    const bgColor = theme.colors?.grey50
    const focusOuter = isDarkMode ? theme.colors?.focusRingOuterDark || '#64b5f6' : theme.colors?.focusRingOuterLight || '#1565c0'
    const focusInner = isDarkMode ? theme.colors?.focusRingInnerDark || '#191b1f' : theme.colors?.focusRingInnerLight || '#ffffff'
    const controlBorder = isDarkMode ? theme.colors?.darkControlBorder || '#8b93a1' : theme.colors?.lightControlBorder || '#757575'

    const dualFocusRing = {
        outline: `2px solid ${focusOuter}`,
        outlineOffset: '2px',
        boxShadow: `0 0 0 4px ${focusInner}`
    }

    return {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    scrollbarWidth: 'thin',
                    scrollbarColor: isDarkMode
                        ? `${theme.colors?.darkControlBorder} ${theme.colors?.darkPrimaryMain}`
                        : `${theme.colors?.grey400} ${theme.paper}`,
                    '&::-webkit-scrollbar, & *::-webkit-scrollbar': {
                        width: 12,
                        height: 12,
                        backgroundColor: isDarkMode ? theme.colors?.darkPrimaryMain : theme.paper
                    },
                    '&::-webkit-scrollbar-thumb, & *::-webkit-scrollbar-thumb': {
                        borderRadius: 8,
                        backgroundColor: isDarkMode ? theme.colors?.darkControlBorder : theme.colors?.grey400,
                        minHeight: 24,
                        border: `3px solid ${isDarkMode ? theme.colors?.darkPrimaryMain : theme.paper}`
                    },
                    '&::-webkit-scrollbar-thumb:focus, & *::-webkit-scrollbar-thumb:focus': {
                        backgroundColor: isDarkMode ? theme.colors?.darkPrimary200 : theme.colors?.grey600
                    },
                    '&::-webkit-scrollbar-thumb:active, & *::-webkit-scrollbar-thumb:active': {
                        backgroundColor: isDarkMode ? theme.colors?.darkPrimary200 : theme.colors?.grey600
                    },
                    '&::-webkit-scrollbar-thumb:hover, & *::-webkit-scrollbar-thumb:hover': {
                        backgroundColor: isDarkMode ? theme.colors?.darkPrimary200 : theme.colors?.grey600
                    },
                    '&::-webkit-scrollbar-corner, & *::-webkit-scrollbar-corner': {
                        backgroundColor: isDarkMode ? theme.colors?.darkPrimaryMain : theme.paper
                    }
                }
            }
        },
        MuiButtonBase: {
            styleOverrides: {
                root: {
                    '&:focus-visible': dualFocusRing
                }
            }
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    fontWeight: 500,
                    borderRadius: '4px',
                    '&:focus-visible': dualFocusRing
                }
            }
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    '&:focus-visible': dualFocusRing
                }
            }
        },
        MuiTab: {
            styleOverrides: {
                root: {
                    '&:focus-visible': dualFocusRing
                }
            }
        },
        MuiSwitch: {
            styleOverrides: {
                switchBase: {
                    '&.Mui-focusVisible .MuiSwitch-thumb': dualFocusRing
                }
            }
        },
        MuiSvgIcon: {
            styleOverrides: {
                root: {
                    color: isDarkMode ? theme.colors?.darkTextPrimary : 'inherit'
                }
            }
        },
        MuiPaper: {
            defaultProps: {
                elevation: 0
            },
            styleOverrides: {
                root: {
                    backgroundImage: 'none'
                },
                rounded: {
                    borderRadius: `${theme?.customization?.borderRadius}px`
                }
            }
        },
        MuiCardHeader: {
            styleOverrides: {
                root: {
                    color: theme.textDark,
                    padding: '24px'
                },
                title: {
                    fontSize: '1.125rem'
                }
            }
        },
        MuiCardContent: {
            styleOverrides: {
                root: {
                    padding: '24px'
                }
            }
        },
        MuiCardActions: {
            styleOverrides: {
                root: {
                    padding: '24px'
                }
            }
        },
        MuiListItemButton: {
            styleOverrides: {
                root: {
                    color: theme.darkTextPrimary,
                    paddingTop: '10px',
                    paddingBottom: '10px',
                    '&:focus-visible': dualFocusRing,
                    '&.Mui-selected': {
                        color: theme.menuSelected,
                        backgroundColor: theme.menuSelectedBack,
                        '&:hover': {
                            backgroundColor: theme.menuSelectedBack
                        },
                        '& .MuiListItemIcon-root': {
                            color: theme.menuSelected
                        }
                    },
                    '&:hover': {
                        backgroundColor: theme.menuSelectedBack,
                        color: theme.menuSelected,
                        '& .MuiListItemIcon-root': {
                            color: theme.menuSelected
                        }
                    }
                }
            }
        },
        MuiListItemIcon: {
            styleOverrides: {
                root: {
                    color: theme.darkTextPrimary,
                    minWidth: '36px'
                }
            }
        },
        MuiListItemText: {
            styleOverrides: {
                primary: {
                    color: theme.textDark
                }
            }
        },
        MuiInputBase: {
            styleOverrides: {
                input: {
                    color: theme.textDark,
                    '&::placeholder': {
                        color: theme.darkTextSecondary,
                        opacity: 1,
                        fontSize: '0.875rem'
                    },
                    '&.Mui-disabled': {
                        WebkitTextFillColor: isDarkMode ? theme.colors?.darkTextHint : theme.colors?.lightTextHint
                    }
                }
            }
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    background: isDarkMode ? theme.colors?.darkPrimary800 : bgColor,
                    borderRadius: `${theme?.customization?.borderRadius}px`,
                    '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: controlBorder
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: focusOuter
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                        borderColor: focusOuter,
                        borderWidth: '2px'
                    },
                    '&.MuiInputBase-multiline': {
                        padding: 1
                    }
                },
                input: {
                    fontWeight: 500,
                    background: isDarkMode ? theme.colors?.darkPrimary800 : bgColor,
                    padding: '15.5px 14px',
                    borderRadius: `${theme?.customization?.borderRadius}px`,
                    '&.MuiInputBase-inputSizeSmall': {
                        padding: '10px 14px',
                        '&.MuiInputBase-inputAdornedStart': {
                            paddingLeft: 0
                        }
                    }
                },
                inputAdornedStart: {
                    paddingLeft: 4
                },
                notchedOutline: {
                    borderRadius: `${theme?.customization?.borderRadius}px`
                }
            }
        },
        MuiSlider: {
            styleOverrides: {
                root: {
                    '&.Mui-disabled': {
                        color: theme.colors?.grey300
                    }
                },
                mark: {
                    backgroundColor: theme.paper,
                    width: '4px'
                },
                valueLabel: {
                    color: theme?.colors?.primaryLight
                }
            }
        },
        MuiDivider: {
            styleOverrides: {
                root: {
                    borderColor: theme.divider,
                    opacity: 1
                }
            }
        },
        MuiAvatar: {
            styleOverrides: {
                root: {
                    color: theme.colors?.primaryDark,
                    background: theme.colors?.primary200
                }
            }
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    '&.MuiChip-deletable .MuiChip-deleteIcon': {
                        color: 'inherit'
                    }
                }
            }
        },
        MuiTooltip: {
            styleOverrides: {
                tooltip: {
                    color: '#ffffff',
                    background: '#1f2937'
                }
            }
        },
        MuiAutocomplete: {
            styleOverrides: {
                option: {
                    '&:hover': {
                        background: isDarkMode ? '#233345 !important' : ''
                    }
                }
            }
        }
    }
}
