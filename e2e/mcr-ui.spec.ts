import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { back, expectSection, openCapability, openSection } from './support/mcr-ia'

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' })

const guarded = new WeakMap<Page, string[]>()
function loopback(url: string) {
    return ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname)
}

test.beforeEach(async ({ page, context }) => {
    const denied: string[] = []
    guarded.set(page, denied)
    await context.route(/^https?:/, async (route) => {
        if (loopback(route.request().url())) await route.continue()
        else {
            denied.push(route.request().url())
            await route.abort('blockedbyclient')
        }
    })
    await context.routeWebSocket(/^wss?:/, (route) => {
        if (loopback(route.url())) route.connectToServer()
        else {
            denied.push(route.url())
            route.close()
        }
    })
})

test.afterEach(({ page }, info) => {
    const denied = guarded.get(page)
    expect(denied).toEqual(info.title.startsWith('UX-10') ? ['https://network-probe.invalid/mcr'] : [])
})

async function login(page: Page) {
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('输入演示密码').fill('sample')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
}

function field(page: Page, capability: string) {
    return page.locator(`[data-capability="${capability}"]:not([inert] *)`)
}

async function startCreation(page: Page, kind: 'room' | 'space') {
    if (kind === 'space') await page.getByRole('tab', { name: '空间' }).click()
    const label = kind === 'space' ? '创建空间' : '创建房间'
    await page.getByRole('banner').getByRole('button', { name: label }).click()
    await expect(page.locator(`[data-mcr-surface="${kind}.create"]`)).toBeVisible()
    return page.getByRole('banner').getByRole('button', { name: label })
}

async function details(page: Page, kind: 'room' | 'space') {
    await page
        .getByRole('banner')
        .getByRole('button', { name: kind === 'space' ? '空间设置' : '房间设置' })
        .click()
    await expect(page.locator(`[data-mcr-surface="${kind}.detail"]`)).toBeVisible()
}

async function fillDraft(page: Page, id: string, value: string) {
    await openCapability(page, id)
    await field(page, id).getByRole('button').click()
    const editor = page.getByRole('dialog')
    await editor.getByRole('textbox').fill(value)
    await editor.getByRole('button', { name: '保存' }).click()
}

async function saveFormScreenshot(page: Page, info: TestInfo, name: string) {
    const path = info.outputPath(`${name}.png`)
    await page.screenshot({ path, animations: 'disabled' })
    await info.attach(name, { path, contentType: 'image/png' })
}

for (const kind of ['room', 'space'] as const) {
    test(`CR-01 DT-01 DT-02 ${kind} Home entry, validation, creation, detail edit and readback`, async ({ page }, info) => {
        await login(page)
        const submit = await startCreation(page, kind)
        await submit.click()
        await expectSection(page, 'profile')
        await expect(page.getByRole('dialog').getByRole('textbox')).toBeFocused()
        const nameField = field(page, 'room.name')
        await expect(nameField.locator('.t-cell__title-text')).toHaveText(kind === 'space' ? '空间名称' : '房间名称')
        await expect(nameField.getByRole('textbox')).toHaveCount(0)
        const draftEditor = page.getByRole('dialog')
        const input = draftEditor.getByRole('textbox')
        await input.fill('x'.repeat(65))
        await expect(input).toHaveValue('x'.repeat(64))
        await input.fill('浏览器新建')
        await draftEditor.getByRole('button', { name: '保存' }).click()
        await field(page, 'room.topic').getByRole('button').click()
        const topic = draftEditor.getByRole('textbox')
        await topic.fill('x'.repeat(257))
        await expect(topic).toHaveValue('x'.repeat(256))
        await topic.fill('浏览器简介')
        await draftEditor.getByRole('button', { name: '保存' }).click()
        await expect(page.getByRole('alert')).toHaveCount(0)
        await openSection(page, 'root')
        await saveFormScreenshot(page, info, `${kind}-create`)
        await submit.click()
        await expect(page.getByRole('heading', { name: '浏览器新建' })).toBeVisible()
        await details(page, kind)
        await openSection(page, 'profile')
        const name = field(page, 'room.name')
        await expect(name.locator('.t-cell')).toBeVisible()
        await expect(name).toContainText('浏览器新建')
        await name.scrollIntoViewIfNeeded()
        await saveFormScreenshot(page, info, `${kind}-detail`)
        await expect(field(page, 'room.topic')).toContainText('浏览器简介')
        await name.getByRole('button').click()
        const edit = page.getByRole('dialog')
        await edit.getByRole('textbox').fill('取消更新')
        await edit.getByRole('button', { name: '取消' }).click()
        await expect(name).toContainText('浏览器新建')
        await name.getByRole('button').click()
        await edit.getByRole('textbox').fill('已更新名称')
        await edit.getByRole('button', { name: '保存' }).click()
        await expect(name).toContainText('已更新名称')
        await expect(field(page, 'room.topic')).toContainText('浏览器简介')
        await openSection(page, 'advanced')
        await expect(field(page, 'room.version')).toHaveText(/12/)
        await expect(field(page, 'room.version').getByRole('button')).toHaveCount(0)
        await openSection(page, 'root')
        await back(page)
        await expect(page.getByRole('heading', { name: '已更新名称' })).toBeVisible()
    })

    test(`CR-02 DT-11 ${kind} advanced visibility and delayed operations`, async ({ page }) => {
        await login(page)
        const submit = await startCreation(page, kind)
        await expect(field(page, 'room.version')).toHaveCount(0)
        const advanced = page.getByRole('link', { name: '高级设置' })
        await advanced.press('Enter')
        await expectSection(page, 'advanced')
        await expect(advanced).toHaveCount(0)
        await expect(field(page, 'room.version').getByRole('button')).toBeVisible()
        await expect(field(page, 'room.rawStateEditor')).toHaveCount(0)
        if (kind === 'space') {
            for (const id of ['room.encryption', 'room.historyVisibility', 'room.directMarker']) await expect(field(page, id)).toHaveCount(0)
        }
        for (const id of ['room.avatar.upload', 'membership.inviteThirdParty']) {
            await openCapability(page, id)
            await expect(field(page, id)).toContainText('此操作在演示中暂未提供。')
            await expect(field(page, id).getByRole('button')).toHaveCount(0)
        }
        await fillDraft(page, 'room.name', '延期检查')
        await openSection(page, 'root')
        await submit.click()
        await details(page, kind)
        await openSection(page, 'advanced')
        await expect(field(page, 'room.report')).toContainText('此操作在演示中暂未提供。')
        if (kind === 'room') {
            await expect(field(page, 'room.pinnedEvents')).toContainText('此操作在演示中暂未提供。')
            await openSection(page, 'security')
            await expect(field(page, 'room.retention')).toContainText('此操作在演示中暂未提供。')
        }
    })
}

test('DT-01 unknown and mismatched detail links never fall through to general settings', async ({ page }) => {
    await login(page)
    await page.goto('/setting/room?id=!missing:matrix.example')
    await expect(page.getByRole('alert')).toContainText('这些设置当前不可用。')
    await expect(field(page, 'room.name')).toHaveCount(0)
    await page.goto('/setting/room?id=!workspace:matrix.example')
    await expect(page.getByRole('alert')).toContainText('这些设置当前不可用。')
    await expect(field(page, 'room.name')).toHaveCount(0)
})

test('AD-11 UX-05 detail confirmation cancel, accept, and wire read back', async ({ page }) => {
    await login(page)
    const submit = await startCreation(page, 'room')
    await fillDraft(page, 'room.name', '加密演示')
    await openSection(page, 'root')
    await submit.click()
    await details(page, 'room')
    await openSection(page, 'security')
    const encryption = field(page, 'room.encryption')
    await encryption.getByRole('button').click()
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    const confirm = page.getByRole('dialog', { name: '确认更改' })
    await expect(confirm).toBeVisible()
    await confirm.getByRole('button', { name: '取消' }).click()
    await expect(encryption).toContainText('已禁用')
    await encryption.getByRole('button').click()
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    await confirm.getByRole('button', { name: '确定' }).click()
    await expect(encryption).toContainText('已启用')
    await expect(encryption.getByRole('button')).toHaveCount(0)
})

test('DT-07 mute updates personal settings and reads back in the same session', async ({ page }) => {
    await login(page)
    await page.getByRole('button', { name: /消息样例/ }).click()
    await details(page, 'room')
    const mute = field(page, 'notification.roomPreferences').getByRole('switch', { name: '消息免打扰' })
    await expect(mute).toHaveAttribute('aria-checked', 'false')
    await mute.press('Space')
    await expect(mute).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('banner').getByRole('button', { name: '返回' }).click()
    await details(page, 'room')
    await expect(mute).toHaveAttribute('aria-checked', 'true')
    await mute.click()
    await expect(mute).toHaveAttribute('aria-checked', 'false')
})

for (const [width, height] of [
    [375, 812],
    [390, 844],
    [1366, 900],
] as const) {
    test(`UX-07 ${width}×${height} uses scrollable controls without horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width, height })
        await login(page)
        await startCreation(page, 'space')
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme })
            await fillDraft(page, 'room.name', '布局检查')
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        }
        await openSection(page, 'advanced')
        await expect(field(page, 'room.version').getByRole('button')).toBeVisible()
    })
}

test('UX-10 browser blocks an external request and the Mock application stays on loopback', async ({ page }, testInfo) => {
    const observed: string[] = []
    page.on('request', (request) => observed.push(request.url()))
    await login(page)
    await startCreation(page, 'room')
    expect(
        await page.evaluate(async () => {
            try {
                await fetch('https://network-probe.invalid/mcr')
                return 'connected'
            } catch {
                return 'blocked'
            }
        }),
    ).toBe('blocked')
    expect(observed.filter((url) => /^https?:/.test(url) && !loopback(url))).toEqual(['https://network-probe.invalid/mcr'])
    await testInfo.attach('browser-network.json', { body: JSON.stringify({ requests: observed, denied: guarded.get(page) }), contentType: 'application/json' })
})

for (const [testId, mutation] of [
    ['MU-01', 'hide-topic'],
    ['MU-02', 'advance-topic'],
    ['MU-03', 'options'],
] as const) {
    test(`${testId} real route renders a modified production Registry and restores the baseline`, async ({ page }, testInfo) => {
        await login(page)
        await startCreation(page, 'room')
        await openSection(page, 'profile')
        await expect(field(page, 'room.topic')).toBeVisible()
        await openSection(page, 'access')
        const visibility = field(page, 'room.directory.visibility').getByRole('button')
        const option = page.locator('.t-action-sheet:visible .t-action-sheet__list-item').filter({ has: page.getByText('公开', { exact: true }) })
        await visibility.click()
        await expect(option).not.toHaveClass(/disabled/)
        await page.locator('.t-action-sheet:visible').getByText('取消', { exact: true }).click()
        await page.addInitScript((name) => {
            if (window.name !== 'mcr-restored') window.mcrBrowserMutation = name
        }, mutation)
        await openSection(page, 'root')
        await page.reload()
        if (mutation === 'hide-topic') await openSection(page, 'profile')
        if (mutation === 'hide-topic') await expect(field(page, 'room.topic')).toHaveCount(0)
        if (mutation === 'advance-topic') {
            await expect(field(page, 'room.topic')).toHaveCount(0)
            await openSection(page, 'advanced')
            await expect(field(page, 'room.topic')).toHaveCount(0)
            await openSection(page, 'profile')
            await expect(field(page, 'room.topic')).toBeVisible()
        }
        if (mutation === 'options') {
            await openSection(page, 'access')
            await visibility.click()
            await expect(option).toHaveClass(/disabled/)
            await expect(option).toBeDisabled()
            await expect(option).toBeInViewport({ ratio: 1 })
            await option.click({ force: true })
            const sheet = page.locator('.t-action-sheet:visible')
            await expect(sheet).toBeVisible()
            await sheet.getByText('取消', { exact: true }).click()
            await expect(sheet).toBeHidden()
        }
        await page.evaluate(() => {
            window.name = 'mcr-restored'
        })
        await openSection(page, 'root')
        await page.reload()
        await openSection(page, 'profile')
        await expect(field(page, 'room.topic')).toBeVisible()
        await openSection(page, 'access')
        await visibility.click()
        await expect(option).toBeVisible()
        await expect(option).not.toHaveClass(/disabled/)
        await testInfo.attach('mcr-mutation.json', { body: JSON.stringify({ testId, mutation, surface: 'room.create' }), contentType: 'application/json' })
    })
}

test('UX-08 pressing Escape restores focus to the detail edit trigger', async ({ page }) => {
    await login(page)
    const submit = await startCreation(page, 'room')
    await fillDraft(page, 'room.name', '键盘检查')
    await openSection(page, 'root')
    await submit.click()
    await details(page, 'room')
    await openSection(page, 'profile')
    const trigger = field(page, 'room.name').getByRole('button')
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: '房间名称' })
    const input = dialog.getByRole('textbox')
    await expect(input).toBeFocused()
    await input.fill('取消草稿')
    await input.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(trigger).toContainText('键盘检查')
})

test('UX-01 known low permissions leave current room details readable', async ({ page }) => {
    await login(page)
    await page.getByRole('button', { name: /周末计划/ }).click()
    await details(page, 'room')
    await openSection(page, 'profile')
    const name = field(page, 'room.name')
    await expect(name).toContainText('周末计划')
    await expect(name).toContainText('当前权限或成员状态不允许此操作')
    await expect(name.getByRole('button')).toHaveCount(0)
})

test('UX-06 locale changes the mounted labels while retaining unsaved input', async ({ page }) => {
    await login(page)
    await startCreation(page, 'room')
    await openSection(page, 'profile')
    await field(page, 'room.name').getByRole('button').click()
    const draft = page.getByRole('dialog').getByRole('textbox')
    await draft.fill('未保存文本')
    await expect(field(page, 'room.avatar.upload')).toContainText('此操作在演示中暂未提供')
    await page.evaluate(async () => {
        // Use the already-loaded browser module from the real route, without a second Vue app.
        const source = '/src/i18n/index.ts'
        const appI18n = await import(source)
        appI18n.setLocale('en-US')
    })
    await expect(draft).toHaveValue('未保存文本')
    await expect(field(page, 'room.avatar.upload')).toContainText('This operation is deferred in the demo.')
})

test('DT-09 DT-10 a room upgrade opens the replacement and leave returns to Home', async ({ page }) => {
    await login(page)
    const submit = await startCreation(page, 'room')
    await fillDraft(page, 'room.name', '迁移端到端')
    await openSection(page, 'root')
    await submit.click()
    await expect(page).toHaveURL(/\/room\//)
    const older = page.url()
    await details(page, 'room')
    await openSection(page, 'advanced')
    await field(page, 'room.upgrade').getByRole('button').click()
    const edit = page.getByRole('dialog')
    const picker = page.locator('.t-picker:visible')
    await expect(picker.locator('.t-picker-item__item').getByText('11', { exact: true })).toBeVisible()
    await picker.locator('.t-picker-item__item').getByText('11', { exact: true }).click()
    await picker.getByText('确定', { exact: true }).click()
    const confirm = page.getByRole('dialog', { name: '确认更改' })
    await confirm.getByRole('button', { name: '确定' }).click()
    await expect(page).toHaveURL(/\/room\//)
    expect(page.url()).not.toBe(older)
    await details(page, 'room')
    await openSection(page, 'advanced')
    await expect(field(page, 'room.version')).toContainText('11')
    await openSection(page, 'root')
    await field(page, 'membership.leave').getByRole('button').click()
    await edit.getByRole('button', { name: '保存' }).click()
    await confirm.getByRole('button', { name: '确定' }).click()
    await expect(page).toHaveURL(/\/message$/)
})

test('settings widgets share selection, editing and cancellation across MCR forms', async ({ page }, testInfo) => {
    const runtimeErrors: Error[] = []
    page.on('pageerror', (error) => runtimeErrors.push(error))
    await login(page)
    const submit = await startCreation(page, 'room')
    await openSection(page, 'profile')
    await field(page, 'room.name').getByRole('button').click()
    const editor = page.getByRole('dialog')
    const input = editor.getByRole('textbox')
    await expect(input).toBeFocused()
    await input.fill('控件对齐')
    await testInfo.attach('input', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    await input.press('Enter')

    await openSection(page, 'access')
    const visibility = field(page, 'room.directory.visibility')
    await visibility.getByRole('button').press('Enter')
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(sheet.locator('.t-action-sheet__list-item-icon--suffix')).toBeVisible()
    await testInfo.attach('action-sheet', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    await sheet.getByRole('button', { name: '公开', exact: true }).press('Enter')
    await expect(visibility).toContainText('公开')

    await openSection(page, 'advanced')
    const version = field(page, 'room.version')
    const versionTrigger = version.getByRole('button')
    await versionTrigger.press('Enter')
    const wheel = page.getByRole('dialog').getByRole('group')
    await expect(wheel).toBeFocused()
    await expect(wheel).toHaveAccessibleName(/12$/)
    await wheel.press('ArrowUp')
    await expect(wheel).toHaveAccessibleName(/11$/)
    await testInfo.attach('picker', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    await wheel.press('Escape')
    await expect(versionTrigger).toBeFocused()
    await expect(version).toContainText('12')
    await versionTrigger.press('Enter')
    await wheel.press('ArrowUp')
    await wheel.press('Enter')
    await expect(version).toContainText('11')

    await openSection(page, 'access')
    const rule = field(page, 'room.joinRules')
    await rule.getByRole('button').click()
    const radio = editor.getByRole('radiogroup')
    await expect(radio).toBeVisible()
    await expect(radio.getByRole('radio', { checked: true })).toBeFocused()
    await testInfo.attach('radio', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    await radio.getByText('公开', { exact: true }).click()
    await editor.getByRole('button', { name: '保存' }).click()
    await expect(rule).toContainText('公开')
    await openSection(page, 'root')
    await submit.click()
    await details(page, 'room')
    await openSection(page, 'access')
    await expect(visibility).toContainText('公开')
    await expect(rule).toContainText('公开')
    await openSection(page, 'advanced')
    await expect(field(page, 'room.version')).toContainText('11')
    await openSection(page, 'access')
    await visibility.getByRole('button').click()
    await sheet.getByText('私有', { exact: true }).click()
    await expect(visibility).toContainText('私有')
    await openSection(page, 'root')
    await back(page)
    await details(page, 'room')
    await openSection(page, 'access')
    await expect(visibility).toContainText('私有')
    expect(runtimeErrors).toEqual([])
})
