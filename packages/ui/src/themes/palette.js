/**
 * Color intention that you want to use in your theme
 * @param {JsonObject} theme Theme customization object
 */

export default function themePalette(theme) {
    const isDarkMode = Boolean(theme?.customization?.isDarkMode)

    return {
        mode: isDarkMode ? 'dark' : 'light',
        transparent: theme.colors?.transparent,
        common: {
            black: theme.colors?.darkPaper,
            dark: theme.colors?.darkPrimaryMain
        },
        primary: {
            light: isDarkMode ? theme.colors?.darkPrimaryLight : theme.colors?.primaryLight,
            main: isDarkMode ? theme.colors?.darkPrimaryAccentMain : theme.colors?.primaryMain,
            dark: isDarkMode ? theme.colors?.darkPrimaryAccentDark : theme.colors?.primaryDark,
            contrastText: isDarkMode ? theme.colors?.darkPrimaryContrastText : '#ffffff',
            200: isDarkMode ? theme.colors?.darkPrimary200 : theme.colors?.primary200,
            800: isDarkMode ? theme.colors?.darkPrimary800 : theme.colors?.primary800
        },
        secondary: {
            light: isDarkMode ? theme.colors?.darkSecondaryLight : theme.colors?.secondaryLight,
            main: isDarkMode ? theme.colors?.darkSecondaryMain : theme.colors?.secondaryMain,
            dark: isDarkMode ? theme.colors?.darkSecondaryDark : theme.colors?.secondaryDark,
            contrastText: isDarkMode ? theme.colors?.darkSecondaryContrastText : '#ffffff',
            200: theme.colors?.secondary200,
            800: theme.colors?.secondary800
        },
        error: {
            light: theme.colors?.errorLight,
            main: isDarkMode ? theme.colors?.darkErrorMain : theme.colors?.errorMain,
            dark: isDarkMode ? theme.colors?.darkErrorDark : theme.colors?.errorDark,
            contrastText: isDarkMode ? theme.colors?.darkErrorContrastText : '#ffffff'
        },
        orange: {
            light: theme.colors?.orangeLight,
            main: theme.colors?.orangeMain,
            dark: theme.colors?.orangeDark
        },
        teal: {
            light: theme.colors?.tealLight,
            main: theme.colors?.tealMain,
            dark: theme.colors?.tealDark
        },
        warning: {
            light: theme.colors?.warningLight,
            main: isDarkMode ? theme.colors?.darkWarningMain : theme.colors?.warningMain,
            dark: isDarkMode ? theme.colors?.darkWarningDark : theme.colors?.warningDark,
            contrastText: isDarkMode ? theme.colors?.darkWarningContrastText : '#ffffff'
        },
        success: {
            light: theme.colors?.successLight,
            200: theme.colors?.success200,
            main: isDarkMode ? theme.colors?.darkSuccessMain : theme.colors?.successMain,
            dark: isDarkMode ? theme.colors?.darkSuccessDark : theme.colors?.successDark,
            contrastText: isDarkMode ? theme.colors?.darkSuccessContrastText : '#ffffff'
        },
        grey: {
            50: theme.colors?.grey50,
            100: theme.colors?.grey100,
            200: theme.colors?.grey200,
            300: theme.colors?.grey300,
            400: theme.colors?.grey400,
            500: theme.darkTextSecondary,
            600: theme.heading,
            700: theme.darkTextPrimary,
            900: theme.textDark
        },
        dark: {
            light: theme.colors?.darkTextPrimary,
            main: theme.colors?.darkLevel1,
            dark: theme.colors?.darkLevel2,
            800: theme.colors?.darkBackground,
            900: theme.colors?.darkPaper
        },
        text: {
            primary: theme.darkTextPrimary,
            secondary: theme.darkTextSecondary,
            dark: theme.textDark,
            hint: isDarkMode ? theme.colors?.darkTextHint : theme.colors?.lightTextHint,
            disabled: isDarkMode ? theme.colors?.darkTextHint : theme.colors?.lightTextHint
        },
        background: {
            paper: theme.paper,
            default: theme.backgroundDefault
        },
        focus: {
            outer: isDarkMode ? theme.colors?.focusRingOuterDark : theme.colors?.focusRingOuterLight,
            inner: isDarkMode ? theme.colors?.focusRingInnerDark : theme.colors?.focusRingInnerLight
        },
        controlBorder: isDarkMode ? theme.colors?.darkControlBorder : theme.colors?.lightControlBorder,
        textBackground: {
            main: isDarkMode ? theme.colors?.darkPrimary800 : theme.colors?.grey50,
            border: isDarkMode ? theme.colors?.darkControlBorder : theme.colors?.lightControlBorder
        },
        card: {
            main: isDarkMode ? theme.colors?.darkPrimaryMain : theme.colors?.paper,
            light: isDarkMode ? theme.colors?.darkPrimary200 : theme.colors?.paper,
            hover: isDarkMode ? theme.colors?.darkPrimary800 : theme.colors?.paper
        },
        asyncSelect: {
            main: isDarkMode ? theme.colors?.darkPrimary800 : theme.colors?.grey50
        },
        timeMessage: {
            main: isDarkMode ? theme.colors?.darkLevel2 : theme.colors?.grey200
        },
        canvasHeader: {
            deployLight: theme.colors?.primaryLight,
            deployDark: theme.colors?.primaryDark,
            saveLight: theme.colors?.secondaryLight,
            saveDark: theme.colors?.secondaryDark,
            settingsLight: theme.colors?.grey300,
            settingsDark: theme.colors?.grey700
        },
        codeEditor: {
            main: isDarkMode ? theme.colors?.darkPrimary800 : theme.colors?.primaryLight
        },
        nodeToolTip: {
            background: isDarkMode ? theme.colors?.darkPrimary800 : theme.colors?.paper,
            color: isDarkMode ? theme.colors?.darkTextPrimary : theme.colors?.lightTextPrimary
        }
    }
}
