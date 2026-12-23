import { defineConfig } from '@playwright/test'

export default defineConfig({
    testDir: '.',
    workers: 4,
    fullyParallel: true,
    reporter: 'line',
    timeout: 35_000,
    outputDir: '../../artifacts/cdp-reference/tests',
    use: {
        baseURL: 'http://127.0.0.1:5186',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        actionTimeout: 5000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    webServer: {
        command: 'node node_modules/vite/bin/vite.js --config vite.cdp-reference.config.ts',
        cwd: new URL('../..', import.meta.url).pathname,
        url: 'http://127.0.0.1:5186/cdp-reference/',
        reuseExistingServer: true,
    },
})
