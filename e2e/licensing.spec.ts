import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 744 } })

test('publishes license files before login and from About', async ({ page, request }) => {
    await page.goto('/')
    const license = page.getByRole('link', { name: '开源许可证' })
    const notices = page.getByRole('link', { name: '第三方许可声明' })
    const commercial = page.getByRole('link', { name: '商业授权' })
    await expect(license).toBeVisible()
    await expect(page.getByText('此预览构建未提供源代码链接。')).toBeVisible()

    for (const [link, title] of [
        [license, 'GNU AFFERO GENERAL PUBLIC LICENSE'],
        [notices, 'WeMatrix Third-Party Notices'],
        [commercial, 'WeMatrix Commercial Licensing'],
    ] as const) {
        const href = await link.getAttribute('href')
        expect(href).toMatch(/\/licensing\/preview\//)
        const response = await request.get(new URL(href!, page.url()).href)
        expect(response.ok()).toBeTruthy()
        expect(await response.text()).toContain(title)
    }

    await page.getByRole('button', { name: 'English' }).click()
    await expect(page.getByRole('link', { name: 'Open Source Licenses' })).toBeVisible()
    await page.getByRole('button', { name: '简体中文' }).click()
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('输入演示密码').fill('sample')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
    await page.goto('/setting/about')
    await expect(page.getByRole('heading', { name: '关于' })).toBeVisible()

    const applicationRows = page
        .locator('.t-cell-group')
        .filter({ has: page.locator('[data-setting-id="version"]') })
        .locator(':scope > .t-cell')
    await expect(applicationRows.filter({ hasText: 'AGPL-3.0-only' })).toBeVisible()
    await expect(applicationRows.filter({ hasText: '此预览构建未提供源代码链接。' })).toBeVisible()
    for (const link of [license, notices, commercial]) {
        const rowLink = applicationRows.getByRole('link').and(link)
        await expect(rowLink).toBeVisible()
        await expect(rowLink).toHaveAttribute('target', '_blank')
    }
})
