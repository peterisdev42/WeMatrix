import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } })
try {
    await server.listen()
    const browser = await chromium.launch({ headless: true })
    try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
        const url = (path) => new URL(path, server.resolvedUrls.local[0]).href
        await page.goto(url('/setting/general'))
        await page.waitForURL('**/login')
        await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
        await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
        await page.getByPlaceholder('输入演示密码').fill('sample')
        await page.getByRole('button', { name: '登录演示' }).click()
        await page.waitForURL('**/message')

        await page.goto(url('/me'))
        const profile = page.getByRole('button').filter({ hasText: '@demo:matrix.example' })
        await profile.waitFor()
        assert.equal(await profile.locator('.t-avatar').count(), 1)
        await profile.click()
        await page.waitForURL('**/setting/account')

        await page.goto(url('/setting'))
        await page.locator('[data-setting-id="language"]').click()
        const language = page.locator('.t-action-sheet:visible').getByRole('button', { name: 'English', exact: true })
        await language.click()
        await page.waitForFunction(() => document.documentElement.lang === 'en-US')
        assert.equal(await page.evaluate(() => localStorage.getItem('wematrix.locale')), 'en-US')
        assert.equal(await page.locator('.t-picker').count(), 0)
        console.log('Language on the default settings route changes and persists on ActionSheet selection')

        await page.goto(url('/setting/general'))
        await page.locator('[data-setting-id="theme"]').click()
        await page.locator('.t-action-sheet:visible').getByRole('button', { name: 'Dark', exact: true }).click()
        await page.waitForFunction(() => document.documentElement.getAttribute('theme-mode') === 'dark')
        console.log('Theme on the explicit general route uses ActionSheet and applies immediately')

        await page.goto(url('/setting/about'))
        const source = page.locator('.t-cell').filter({ hasText: 'Source link unavailable for this preview build.' })
        await source.waitFor()
        assert.equal(await source.count(), 1)
        assert.equal(await source.getByRole('link').count(), 0)
        for (const name of ['Open Source Licenses', 'Third-Party Notices', 'Commercial Licensing']) {
            const link = page.getByRole('link', { name, exact: true })
            assert.equal(await link.getAttribute('target'), '_blank')
            const href = await link.getAttribute('href')
            assert.ok(href)
            assert.equal((await page.request.get(url(href))).ok(), true)
        }
        console.log('Preview About shows a source notice without a link and serves three licensing links')
    } finally {
        await browser.close()
    }
} finally {
    await server.close()
}
