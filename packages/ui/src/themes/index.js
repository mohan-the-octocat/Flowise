import { createTheme } from '@mui/material/styles'

// assets
import colors from '@/assets/scss/_themes-vars.module.scss'

// project imports
import componentStyleOverrides from './compStyleOverride'
import themePalette from './palette'
import themeTypography from './typography'

export const defaultThemeColors = {
    paper: '#ffffff',
    primaryLight: '#e3f2fd',
    primary200: '#90caf9',
    primaryMain: '#1565c0',
    primaryDark: '#0d47a1',
    primary800: '#1565c0',
    secondaryLight: '#ede7f6',
    secondary200: '#b39ddb',
    secondaryMain: '#5e35b1',
    secondaryDark: '#4527a0',
    secondary800: '#4527a0',
    successLight: '#cdf5d8',
    success200: '#69f0ae',
    successMain: '#1b8048',
    successDark: '#146c3b',
    errorLight: '#f3d2d2',
    errorMain: '#c62828',
    errorDark: '#991b1b',
    orangeLight: '#fbe9e7',
    orangeMain: '#b45309',
    orangeDark: '#9a3412',
    tealLight: '#76c893',
    tealMain: '#0f766e',
    tealDark: '#115e59',
    warningLight: '#fff8e1',
    warningMain: '#9c5700',
    warningDark: '#804500',
    grey50: '#fafafa',
    grey100: '#f5f5f5',
    grey200: '#eeeeee',
    grey300: '#e0e0e0',
    grey400: '#757575',
    grey500: '#596579',
    grey600: '#4b5565',
    grey700: '#4b5565',
    grey900: '#121926',
    lightTextPrimary: '#121926',
    lightTextSecondary: '#4b5565',
    lightTextHint: '#596579',
    lightControlBorder: '#757575',
    focusRingOuterLight: '#1565c0',
    focusRingInnerLight: '#ffffff',
    focusRingOuterDark: '#64b5f6',
    focusRingInnerDark: '#191b1f',
    darkPaper: '#191b1f',
    darkBackground: '#191b1f',
    darkLevel1: '#252525',
    darkLevel2: '#242424',
    darkTextTitle: '#f3f4f6',
    darkTextPrimary: '#f3f4f6',
    darkTextSecondary: '#b8c0cc',
    darkTextHint: '#a6b0bf',
    darkControlBorder: '#8b93a1',
    darkPrimaryLight: '#23262c',
    darkPrimaryMain: '#23262c',
    darkPrimaryDark: '#191b1f',
    darkPrimary200: '#c9d4e9',
    darkPrimary800: '#32353b',
    darkPrimaryAccentMain: '#64b5f6',
    darkPrimaryAccentDark: '#42a5f5',
    darkPrimaryContrastText: '#0b1320',
    darkSecondaryLight: '#454c59',
    darkSecondaryMain: '#b39ddb',
    darkSecondaryDark: '#a78bfa',
    darkSecondary200: '#32353b',
    darkSecondary800: '#6200ea',
    darkSecondaryContrastText: '#160c2e',
    darkMenuSelectedText: '#ffffff',
    darkErrorMain: '#fca5a5',
    darkErrorDark: '#f87171',
    darkErrorContrastText: '#1f0a0a',
    darkSuccessMain: '#4ade80',
    darkSuccessDark: '#22c55e',
    darkSuccessContrastText: '#062112',
    darkWarningMain: '#fbbf24',
    darkWarningDark: '#f59e0b',
    darkWarningContrastText: '#1f1300',
    transparent: '#ffffff00'
}

const isCssColorValue = (value) => typeof value === 'string' && (/^#[0-9a-fA-F]{3,8}$/.test(value) || value.startsWith('rgb'))

const resolveThemeColors = (scssColors) => {
    const resolved = {}
    Object.keys(defaultThemeColors).forEach((key) => {
        const candidate = scssColors?.[key]
        resolved[key] = isCssColorValue(candidate) ? candidate : defaultThemeColors[key]
    })
    return resolved
}

/**
 * Represent theme style and structure as per Material-UI
 * @param {JsonObject} customization customization parameter object
 */

export const theme = (customization = {}) => {
    const color = resolveThemeColors(colors)
    const isDarkMode = Boolean(customization?.isDarkMode)
    const safeCustomization = {
        borderRadius: 12,
        fontFamily: `'Inter', 'Roboto', 'Arial', sans-serif`,
        ...customization,
        isDarkMode
    }

    const themeOption = isDarkMode
        ? {
              colors: color,
              heading: color.darkTextTitle,
              paper: color.darkPrimaryLight,
              backgroundDefault: color.darkPaper,
              background: color.darkPrimaryLight,
              darkTextPrimary: color.darkTextPrimary,
              darkTextSecondary: color.darkTextSecondary,
              textDark: color.darkTextPrimary,
              menuSelected: color.darkMenuSelectedText,
              menuSelectedBack: color.darkSecondaryLight,
              divider: color.darkControlBorder,
              customization: safeCustomization
          }
        : {
              colors: color,
              heading: color.lightTextPrimary,
              paper: color.paper,
              backgroundDefault: color.paper,
              background: color.primaryLight,
              darkTextPrimary: color.lightTextPrimary,
              darkTextSecondary: color.lightTextSecondary,
              textDark: color.lightTextPrimary,
              menuSelected: color.secondaryDark,
              menuSelectedBack: color.secondaryLight,
              divider: color.grey200,
              customization: safeCustomization
          }

    const themeOptions = {
        direction: 'ltr',
        palette: themePalette(themeOption),
        mixins: {
            toolbar: {
                minHeight: '48px',
                padding: '16px',
                '@media (min-width: 600px)': {
                    minHeight: '48px'
                }
            }
        },
        typography: themeTypography(themeOption)
    }

    const themes = createTheme(themeOptions)
    themes.components = componentStyleOverrides(themeOption)

    return themes
}

export default theme
