import { expect, test } from '@playwright/test'

test('production preview loads with an active local service worker', async ({ page, context }) => {
    const external: string[] = []
    await context.route(/^https?:/, async (route) => {
        const url = new URL(route.request().url())
        if (url.hostname === '127.0.0.1') await route.continue()
        else {
            external.push(url.href)
            await route.abort('blockedbyclient')
        }
    })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '登录 Matrix' })).toBeVisible()
    await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.scriptURL)).toBe(new URL('/sw.js', page.url()).href)
    expect(external).toEqual([])
})
