import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
    ...base,
    testIgnore: [],
    testMatch: '**/cdp-*.spec.ts',
    retries: 0,
    forbidOnly: true,
    reporter: 'line',
    outputDir: 'artifacts/cdp/e2e',
    use: { ...base.use, headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
})
