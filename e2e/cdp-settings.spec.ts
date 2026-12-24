import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.locator('input[type=password]').fill('sample')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
})

test('keeps Home avatar, account fields, nickname writes and confirmed sign-out', async ({ page }) => {
    await page.goto('/me')
    const account = page.getByTestId('account')
    await expect(account.locator('.t-avatar')).toBeVisible()
    await expect(account).toContainText('@demo:matrix.example')
    await account.getByRole('button').click()
    await expect(page).toHaveURL(/\/setting\/account$/)
    await expect(page.getByTestId('matrix-id')).toContainText('@demo:matrix.example')
    await expect(page.getByTestId('homeserver')).toContainText('https://matrix.example')
    await page.getByTestId('nickname').getByRole('button').click()
    const dialog = page.locator('.t-dialog:visible')
    await expect(dialog.locator('.t-dialog__header')).toHaveText('昵称')
    await expect(dialog.locator('form .t-cell-group--card .t-cell__title')).toHaveCount(0)
    await expect(dialog.locator('form label:not(:empty), form .t-input__label:not(:empty)')).toHaveCount(0)
    await dialog.getByRole('textbox', { name: '昵称' }).fill('CDP demo nickname')
    await dialog.getByRole('button', { name: '确认', exact: true }).click()
    await expect(page.getByTestId('nickname')).toContainText('CDP demo nickname')
    await page.getByTestId('logout').getByRole('button').click()
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/account$/)
    await page.getByTestId('logout').getByRole('button').click()
    await dialog.getByRole('button', { name: /退出/ }).click()
    await expect(page).toHaveURL(/\/login$/)
})

test('replaces the history entry between Home tabs and keeps their headers free of back arrows', async ({ page }) => {
    const length = await page.evaluate(() => history.length)
    for (const [label, path] of [
        ['空间', 'space'],
        ['发现', 'discover'],
        ['我的', 'me'],
        ['消息', 'message'],
    ]) {
        await page.locator('.app-tabs').getByText(label, { exact: true }).click()
        await expect(page).toHaveURL(new RegExp('/' + path + '$'))
        await expect(page.locator('.t-navbar__left-arrow')).toHaveCount(0)
        expect(await page.evaluate(() => history.length)).toBe(length)
    }
})

test('only saves language after Picker confirmation and preserves a theme from ActionSheet', async ({ page }) => {
    await page.goto('/setting')
    const row = page.getByTestId('language')
    const picker = page.locator('.t-picker:visible')
    await row.getByRole('button').click()
    await picker.getByRole('button', { name: 'English', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await picker.getByRole('button', { name: '取消', exact: true }).click()
    await expect(row).toContainText('简体中文')
    await row.getByRole('button').click()
    await picker.getByRole('button', { name: 'English', exact: true }).click()
    await picker.getByRole('button', { name: '确认', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await page.getByTestId('theme').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByText('Dark', { exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
})

test('keeps privacy toggles, About licensing links, unknown category and debug entry', async ({ page }) => {
    await page.goto('/setting/privacy')
    const receipts = page.getByRole('switch', { name: /已读/ })
    await expect(receipts).toHaveAttribute('aria-checked', 'true')
    await receipts.press('Space')
    await expect(receipts).toHaveAttribute('aria-checked', 'false')
    const presence = page.getByTestId('presence').getByRole('switch')
    await expect(presence).toHaveAttribute('aria-checked', 'false')
    await presence.click()
    await expect(presence).toHaveAttribute('aria-checked', 'true')
    await page.goto('/setting/about')
    await expect(page.getByTestId('licensing-source')).toContainText('此预览构建未提供源代码链接。')
    await expect(page.getByTestId('licensing-source').getByRole('link')).toHaveCount(0)
    for (const id of ['licensing-open-source', 'licensing-notices', 'licensing-commercial']) {
        await expect(page.getByTestId(id).getByRole('link')).toHaveAttribute('target', '_blank')
    }
    await page.goto('/setting/unrecognized')
    await expect(page.getByText('暂无内容')).toBeVisible()
    await page.goto('/setting/debug')
    await page.getByRole('link', { name: '控件展示' }).click()
    await expect(page.locator('[data-cdp-page="cdp-playground"]')).toBeVisible()
})

test('reaches the complete ordinary settings inventory through the named routes', async ({ page }) => {
    const widgets = (host = page.locator('[data-cdp-page]')) => host.locator('[data-cdp-widget]')
    await page.goto('/me')
    await expect(widgets()).toHaveCount(6)
    const sections = [
        ['account', ['nickname', 'matrix-id', 'homeserver', 'logout']],
        ['general', ['language', 'theme']],
        ['notifications', ['message-notifications', 'notification-sound', 'notification-content', 'notification-permission', 'web-push-subscription']],
        ['privacy', ['read-receipts', 'presence']],
        ['about', ['app-name', 'version', 'protocol', 'licensing-summary', 'licensing-source', 'licensing-open-source', 'licensing-notices', 'licensing-commercial']],
        ['debug', ['notice-account', 'notice-direct', 'notice-open-direct', 'notice-group', 'notice-open-group', 'widget-gallery']],
    ] as const
    for (const [section, ids] of sections) {
        await page.getByTestId(section).getByRole('button').click()
        const settings = page.locator('[data-cdp-page="settings-' + section + '"]')
        await expect(settings).toBeVisible()
        await expect(widgets(settings)).toHaveCount(ids.length)
        for (const id of ids) await expect(settings.getByTestId(id)).toBeVisible()
        await settings.getByRole('button', { name: '返回', exact: true }).click()
        await expect(page).toHaveURL(/\/me$/)
    }
})

test('changes the notification sound binding independently of notification delivery', async ({ page }) => {
    await page.goto('/me')
    await page.getByTestId('notifications').getByRole('button').click()
    const delivery = page.getByTestId('message-notifications').getByRole('switch')
    const sound = page.getByTestId('notification-sound').getByRole('switch')
    const before = await sound.getAttribute('aria-checked')
    const deliveryBefore = await delivery.getAttribute('aria-checked')
    await sound.press('Space')
    expect(before).toMatch(/^(true|false)$/)
    const changed = String(before === 'false')
    await expect(sound).toHaveAttribute('aria-checked', changed)
    await expect(delivery).toHaveAttribute('aria-checked', deliveryBefore ?? '')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await page.getByTestId('notifications').getByRole('button').click()
    await expect(sound).toHaveAttribute('aria-checked', changed)
})

test('blocks direct access to settings and Playground after sign-out', async ({ page }) => {
    await page.goto('/setting/account')
    await page.getByTestId('logout').getByRole('button').click()
    await page.locator('.t-dialog:visible').getByRole('button', { name: '退出', exact: true }).click()
    await expect(page).toHaveURL(/\/login$/)
    for (const path of ['/setting', '/setting/notifications', '/setting/announcement', '/setting/debug/widgets']) {
        await page.goto(path)
        await expect(page).toHaveURL(/\/login$/)
        await expect(page.locator('[data-cdp-page]')).toHaveCount(0)
    }
})
