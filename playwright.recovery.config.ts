import { defineConfig } from '@playwright/test'

export default defineConfig({
    testDir: './tests/recovery',
    testMatch: '*.browser.spec.ts',
    outputDir: './test-results/recovery',
    reporter: 'list',
    timeout: 20_000,
    forbidOnly: true,
    retries: 0,
    workers: 1,
    use: {
        browserName: 'chromium',
        headless: true,
        serviceWorkers: 'block',
        launchOptions: {
            args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--no-proxy-server'],
        },
    },
})
