import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.WEMATRIX_PLAYWRIGHT_PORT ?? 5174)
const evidence = process.env.WIDGET_EVIDENCE_DIR ?? 'artifacts/widgets/e2e'
export default defineConfig({
    testDir: './e2e',
    testMatch: 'widgets.spec.ts',
    forbidOnly: true,
    updateSnapshots: 'none',
    snapshotPathTemplate: '{testDir}/widget-gallery-snapshots/{projectName}/{arg}{ext}',
    retries: 0,
    workers: 4,
    timeout: 180_000,
    reporter: [['list'], ['json', { outputFile: evidence + '/e2e-results.json' }]],
    outputDir: evidence + '/browser',
    use: { baseURL: `http://localhost:${port}`, headless: true, actionTimeout: 7_000, navigationTimeout: 15_000, reducedMotion: 'reduce', timezoneId: 'UTC' },
    projects: [
        { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
        { name: 'chromium-mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
        { name: 'webkit-mobile', use: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } },
    ],
    webServer: {
        command: `npm run dev -- --port ${port} --strictPort`,
        url: `http://localhost:${port}`,
        reuseExistingServer: false,
    },
})
