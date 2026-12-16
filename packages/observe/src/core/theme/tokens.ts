/**
 * Design Tokens for @flowiseai/observe.
 *
 * Base palette and node type colors below are duplicated in
 * packages/agentflow/src/core/theme/tokens.ts — keep in sync until
 * extracted to packages/shared-ui in FLOWISE-628. Each package
 * extends the shared base with its own specifics (agentflow: ReactFlow,
 * syntax highlight; observe: observe-specific semantics).
 */

// Raw palette: each entry is named after the COLOR it represents, not the
// function it serves. Functional mappings live in the `tokens.colors.*`
// groups below (semantic, palette, nodes, metrics, jsonViewer, ...).
const baseColors = {
    amber: '#ffe57f',
    aqua: '#4DDBBB',
    black: '#000',
    blue: '#2196f3',
    brightGreen: '#00e676',
    brightYellow: '#fee440',
    coral: '#FF7F7F',
    cornflowerBlue: '#569cd6',
    cream: '#fefcbf',
    cyan: '#4DD0E1',
    darkBrown: '#744210',
    darkGray100: '#1a1a1a',
    darkGray200: '#1a1a2e',
    darkGray300: '#252525',
    darkGray400: '#2d2d2d',
    darkGray500: '#404040',
    darkGray600: '#94a3b8',
    darkGray700: '#555',
    darkGray800: '#aaa',
    darkBorderDefault: '#7c85ab',
    darkTextPrimary: '#f8fafc',
    darkTextSecondary: '#cbd5e1',
    darkTextTertiary: '#a8b5c8',
    darkGreen: '#008000',
    darkOrange: '#ff8c00',
    darkPurple: '#4527a0',
    darkRed: '#991b1b',
    gold: '#c49331',
    goldAmber: '#854d0e',
    goldenYellow: '#FFB938',
    gray50: '#fafafa',
    gray75: '#f5f5f5',
    gray100: '#f8f9fa',
    gray200: '#e2e2e2',
    gray300: '#6e7785',
    gray400: '#4b5563',
    gray500: '#6e7785',
    gray600: '#596273',
    gray700: '#4b5563',
    gray800: '#111827',
    green: '#15803d',
    iceBlue: '#9cdcfe',
    keyOrange: '#ff5733',
    lavender: '#E4B7FF',
    lightSalmon: '#FFA07A',
    lilac: '#b8bedd',
    magenta: '#ff00ff',
    mauve: '#9C89B8',
    mediumBlue: '#1e40af',
    mintGreen: '#7EE787',
    mistGray: '#d4d4d4',
    mossGreen: '#b5cea8',
    orange: '#a16207',
    paleAmber: '#fff8e1',
    paleBlue: '#e3f2fd',
    paleGreen: '#cdf5d8',
    palePurple: '#ede7f6',
    paleRed: '#f3d2d2',
    periwinkle: '#6E6EFD',
    pink: '#ff8fab',
    purple: '#5e35b1',
    red: '#f44336',
    sage: '#a3b18a',
    semanticRed: '#b91c1c',
    skyBlue: '#64B5F6',
    tan: '#d4a373',
    vividBlue: '#0000ff',
    vividGreen: '#146c3b',
    white: '#fff'
} as const

export const tokens = {
    borderRadius: { lg: 12, md: 8, round: '50%', sm: 4 },
    colors: {
        background: {
            canvas: { dark: baseColors.darkGray100, light: baseColors.gray100 },
            card: { dark: baseColors.darkGray400, light: baseColors.white },
            cardHover: { dark: baseColors.darkGray500, light: baseColors.gray75 },
            sidebar: { dark: baseColors.darkGray300, light: baseColors.gray50 }
        },
        border: {
            default: { dark: baseColors.darkBorderDefault, light: baseColors.gray300 },
            hover: { dark: baseColors.darkGray600, light: baseColors.gray400 }
        },
        // Light = CSS named colors, dark = VS Code Dark+.
        jsonViewer: {
            boolean: { dark: baseColors.cornflowerBlue, light: baseColors.vividBlue },
            key: { dark: baseColors.keyOrange, light: baseColors.keyOrange },
            null: { dark: baseColors.mistGray, light: baseColors.magenta },
            number: { dark: baseColors.mossGreen, light: baseColors.darkOrange },
            string: { dark: baseColors.iceBlue, light: baseColors.darkGreen }
        },
        // Cost chip background. Time + tokens chips use MUI's secondary/primary
        // palette directly via `color='secondary'` / `color='primary'`, no token
        // needed. Cost gold isn't in the standard MUI palette so it lives here.
        metrics: {
            cost: baseColors.gold
        },
        nodes: {
            agent: baseColors.cyan,
            condition: baseColors.goldenYellow,
            conditionAgent: baseColors.pink,
            customFunction: baseColors.lavender,
            directReply: baseColors.aqua,
            executeFlow: baseColors.sage,
            http: baseColors.coral,
            humanInput: baseColors.periwinkle,
            iteration: baseColors.mauve,
            llm: baseColors.skyBlue,
            loop: baseColors.lightSalmon,
            retriever: baseColors.lilac,
            start: baseColors.mintGreen,
            stickyNote: baseColors.brightYellow,
            tool: baseColors.tan
        },
        palette: {
            error: { dark: baseColors.darkRed, light: baseColors.paleRed, main: baseColors.red },
            primary: { dark: baseColors.mediumBlue, light: baseColors.paleBlue, main: baseColors.blue },
            secondary: { dark: baseColors.darkPurple, light: baseColors.palePurple, main: baseColors.purple },
            success: { dark: baseColors.vividGreen, light: baseColors.paleGreen, main: baseColors.green },
            warning: { dark: baseColors.goldAmber, light: baseColors.paleAmber, main: baseColors.orange }
        },
        semantic: {
            error: baseColors.semanticRed,
            info: '#0369a1',
            success: baseColors.green,
            warning: baseColors.orange,
            warningBg: baseColors.cream,
            warningText: baseColors.darkBrown
        },
        text: {
            primary: { dark: baseColors.darkTextPrimary, light: baseColors.gray800 },
            secondary: { dark: baseColors.darkTextSecondary, light: baseColors.gray700 },
            tertiary: { dark: baseColors.darkTextTertiary, light: baseColors.gray600 }
        }
    },
    shadows: {
        card: '0 2px 8px rgba(0, 0, 0, 0.1)',
        toolbar: {
            dark: '0 2px 14px 0 rgb(0 0 0 / 20%)',
            light: '0 2px 14px 0 rgb(32 40 45 / 8%)'
        }
    },
    spacing: { lg: 16, md: 12, sm: 8, xl: 20, xs: 4, xxl: 24 }
} as const

export type Tokens = typeof tokens
