import { defineConfig } from 'cypress'
import fs from 'fs'
import path from 'path'

export interface A11ySurfaceSummary {
    surface: string
    mode: 'light' | 'dark'
    url: string
    criticalViolations: number
    seriousViolations: number
    moderateViolations: number
    minorViolations: number
    activeWaiversApplied: number
}

interface A11yComplianceReport {
    generatedAt: string
    axeCoreVersion: string
    standard: string
    tags: string[]
    surfaces: A11ySurfaceSummary[]
    passed: boolean
}

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const REPORT_DIR = path.resolve(__dirname, 'cypress', 'reports')
const REPORT_PATH = path.join(REPORT_DIR, 'a11y-compliance-summary.json')
const MERGE_WINDOW_MS = 15 * 60 * 1000

const resolveAxeCoreVersion = (): string => {
    try {
        const pkg = require('axe-core/package.json') as { version?: string }
        return pkg.version || '4.11.2'
    } catch {
        return '4.11.2'
    }
}

const loadRecentSurfaces = (): Map<string, A11ySurfaceSummary> => {
    const map = new Map<string, A11ySurfaceSummary>()
    if (!fs.existsSync(REPORT_PATH)) {
        return map
    }
    try {
        const raw = fs.readFileSync(REPORT_PATH, 'utf8')
        const parsed = JSON.parse(raw) as Partial<A11yComplianceReport>
        const generatedMs = parsed.generatedAt ? Date.parse(parsed.generatedAt) : NaN
        if (!Number.isNaN(generatedMs) && Date.now() - generatedMs <= MERGE_WINDOW_MS && Array.isArray(parsed.surfaces)) {
            for (const item of parsed.surfaces) {
                if (item && typeof item.surface === 'string' && (item.mode === 'light' || item.mode === 'dark')) {
                    map.set(`${item.surface}::${item.mode}`, item)
                }
            }
        }
    } catch {
        // Start with an empty map if existing file is unreadable
    }
    return map
}

export default defineConfig({
    video: false,
    screenshotOnRunFailure: false,
    e2e: {
        excludeSpecPattern: ['cypress/e2e/a11y-agentflow/**'],
        setupNodeEvents(on, config) {
            let resultsMap = loadRecentSurfaces()

            if (typeof config.baseUrl === 'string' && config.baseUrl.includes('5174')) {
                config.excludeSpecPattern = []
            }

            on('task', {
                resetA11yResults() {
                    resultsMap = new Map<string, A11ySurfaceSummary>()
                    return null
                },
                recordA11yResult(entry: A11ySurfaceSummary) {
                    const key = `${entry.surface}::${entry.mode}`
                    resultsMap.set(key, entry)
                    return entry
                },
                writeA11ySummary() {
                    fs.mkdirSync(REPORT_DIR, { recursive: true })
                    const surfaces = Array.from(resultsMap.values())
                    const passed = surfaces.every((item) => item.criticalViolations === 0 && item.seriousViolations === 0)
                    const report: A11yComplianceReport = {
                        generatedAt: new Date().toISOString(),
                        axeCoreVersion: resolveAxeCoreVersion(),
                        standard: 'WCAG 2.1 Level A & AA',
                        tags: WCAG_TAGS,
                        surfaces,
                        passed
                    }
                    fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
                    return report
                }
            })

            return config
        }
    }
})
