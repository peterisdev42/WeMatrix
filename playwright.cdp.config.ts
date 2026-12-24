import { defineConfig } from '@playwright/test'
import base from './playwright.config'

const port = Number(process.env.WEMATRIX_E2E_PORT ?? 5176)

export default defineConfig({
    ...base,
    testIgnore: [],
    testMatch: '**/cdp-*.spec.ts',
    retries: 0,
    fullyParallel: true,
    forbidOnly: true,
    reporter: 'line',
    outputDir: 'artifacts/cdp/e2e',
    use: { ...base.use, baseURL: `http://127.0.0.1:${port}`, headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
    webServer: {
        command: `node node_modules/vite/bin/vite.js --mode cdp-test --host 127.0.0.1 --port ${port} --strictPort`,
        port,
        reuseExistingServer: false,
    },
})
