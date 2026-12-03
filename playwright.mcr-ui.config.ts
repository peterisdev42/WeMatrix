import { defineConfig } from '@playwright/test'
import base from './playwright.config.ts'
import ports from './scripts/mcr-ui/ports.json' with { type: 'json' }

const mode = process.env.MCR_UI_BROWSER_MODE ?? 'integration'
const integration = mode === 'integration'
const pwa = mode === 'pwa'
const port = pwa ? ports.pwa : integration ? ports.integration : ports.regression
const url = `http://127.0.0.1:${port}`
const firefoxData = process.env.MCR_UI_FIREFOX_DATA
const regressionProjects = base.projects?.map((project) => {
    if (project.name !== 'firefox' || !firefoxData || process.platform !== 'darwin') return project
    return {
        ...project,
        use: {
            ...project.use,
            launchOptions: {
                ...project.use?.launchOptions,
                env: { ...process.env, CFFIXED_USER_HOME: firefoxData },
            },
        },
    }
})

export default defineConfig({
    ...base,
    testMatch: integration ? '**/mcr-ui.spec.ts' : pwa ? '**/mcr-pwa.spec.ts' : ['**/vue.spec.ts', '**/licensing.spec.ts'],
    projects: pwa ? base.projects?.filter(({ name }) => name === 'chromium') : integration ? base.projects?.filter(({ name }) => name === 'chromium' || name === 'webkit') : regressionProjects,
    workers: 3,
    forbidOnly: true,
    retries: 0,
    reporter: [['json', { outputFile: process.env.MCR_UI_PLAYWRIGHT_REPORT ?? 'artifacts/mcr-ui/browser.json' }]],
    outputDir: process.env.MCR_UI_PLAYWRIGHT_OUTPUT ?? 'test-results/mcr-ui',
    use: {
        ...base.use,
        baseURL: url,
        headless: true,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    webServer: {
        command: `node node_modules/vite/bin/vite.js${pwa ? ' preview' : ''} --host 127.0.0.1 --port ${port} --strictPort${integration ? ' --config vite.mcr-ui.config.ts' : ''}`,
        url,
        reuseExistingServer: false,
        timeout: 30_000,
    },
})
