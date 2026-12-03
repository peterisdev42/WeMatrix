import { expect, test, type Page } from '@playwright/test'
import installReview from '../scripts/widgets/baseline/tdesign-reviewed.json' with { type: 'json' }
import { primary } from './widget-drivers'
import requirements from '../scripts/widgets/baseline/requirements.json' with { type: 'json' }

const gallery = '/setting/debug/widgets'
const play = (id: string, combo = 0) => `${gallery}/play/${id}?combo=${combo}`
const values = (page: Page) => page.locator('[data-widget-values]')
const events = (page: Page, type: string) => page.locator(`[data-widget-events] [data-event="${type}"]`)
const widget = (page: Page, id: string) => page.locator(`[data-widget-id="${id}"]`)

async function login(page: Page) {
    await page.goto('/login')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('输入演示密码').fill('sample')
    await page.getByRole('banner').getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
}
async function show(page: Page, id: string, combo = 0) {
    await page.goto(play(id, combo))
    await expect(widget(page, id)).toBeVisible()
}

test('G07 signed-in debug entry, multilingual search, category and return', async ({ page }) => {
    await page.goto(play('text'))
    await expect(page).toHaveURL(/\/login$/)
    await login(page)
    await page.goto('/setting/debug')
    await page.getByRole('link', { name: '控件展示', exact: true }).click()
    const search = page.getByPlaceholder('搜索控件')
    await search.fill('calendar')
    await page.getByRole('button', { name: /日期 date/ }).click()
    await expect(widget(page, 'date')).toBeVisible()
    await page.getByRole('button', { name: '返回' }).click()
    await page.getByRole('button', { name: /输入/ }).first().click()
    await expect(page.getByRole('button', { name: /文本输入 text/ })).toBeVisible()
})

for (const category of ['input', 'selection', 'temporal', 'media', 'information', 'action', 'composite']) {
    test(`G04 mounts registered implementations and editor tuples for ${category}`, async ({ page }, info) => {
        await login(page)
        const mounted = []
        for (const [id, requirement] of Object.entries(requirements.widgets)) {
            if (requirement.category !== category) continue
            await show(page, id)
            for (const [index, tuple] of requirement.combos.entries()) {
                if (index) await page.getByLabel('布局与编辑器').selectOption(String(index))
                const row = widget(page, id)
                await expect(row).toHaveAttribute('data-widget-layout', tuple.layout)
                await expect(row).toHaveAttribute('data-widget-editor', tuple.editor)
                if ('variant' in tuple) await expect(row).toHaveAttribute('data-widget-variant', tuple.variant)
                if (['dialog', 'sheet', 'page'].includes(tuple.editor)) {
                    await row.getByRole('button').first().click()
                    const modal = page.getByRole('dialog')
                    await expect(modal).toBeVisible()
                    if (id !== 'action-menu') await expect(modal.locator(`[data-widget-implementation="${id}"]`)).toBeVisible()
                    await modal.getByRole('button', { name: '取消', exact: true }).click()
                    await expect(modal).toHaveCount(0)
                    await expect(events(page, 'commit')).toHaveCount(0)
                } else if (tuple.editor === 'inline') {
                    await expect(row.locator(`[data-widget-implementation="${id}"]`)).toBeVisible()
                } else if (tuple.editor === 'native') {
                    await expect(row.getByRole('button', { name: '选择文件' })).toBeEnabled()
                }
                await expect(page.locator('[data-widget-inspector]')).toContainText('"widget": "' + id + '"')
                mounted.push({ id, ...tuple })
            }
        }
        await info.attach('mounted-tuples', { body: JSON.stringify(mounted), contentType: 'application/json' })
    })
}

test('G05 confirmation, escape, focus, retry, conflict and page navigation', async ({ page }) => {
    await login(page)
    await show(page, 'text')
    const row = widget(page, 'text').getByRole('button')
    await row.focus()
    await page.keyboard.press('Enter')
    let dialog = page.getByRole('dialog')
    await expect(dialog).toBeFocused()
    await dialog.getByRole('textbox').fill('cancel me')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(row).toBeFocused()
    await expect(events(page, 'commit')).toHaveCount(0)
    await page.getByLabel('模拟响应').selectOption('error')
    await row.click()
    dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('keep my draft')
    await dialog.getByRole('button', { name: '确定', exact: true }).click()
    await expect(widget(page, 'text').getByRole('alert')).toContainText('保存失败')
    await expect(values(page)).toContainText('keep my draft')
    await expect(events(page, 'commit')).toHaveCount(1)
    await page.getByLabel('模拟响应').selectOption('success')
    await widget(page, 'text').getByRole('button', { name: '重试' }).click()
    await expect(widget(page, 'text')).toContainText('keep my draft')
    await expect(events(page, 'resolve')).toHaveCount(1)
    await page.getByRole('button', { name: '模拟外部更新' }).click()
    await expect(widget(page, 'text').getByRole('alert')).toContainText('发生变化')
    await page.getByLabel('布局与编辑器').selectOption('4')
    await row.click()
    await expect(page).toHaveURL(/editor=text-/)
    await page.goBack()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(events(page, 'commit')).toHaveCount(0)
})

test('G05/G06 touch or keyboard toggle and access guards', async ({ page }, info) => {
    await login(page)
    await show(page, 'switch')
    const toggle = widget(page, 'switch').getByRole('switch')
    if (info.project.name.includes('mobile')) await toggle.tap()
    else {
        await toggle.focus()
        await page.keyboard.press('Space')
    }
    await expect(values(page)).toContainText('"value": true')
    await expect(events(page, 'commit')).toHaveCount(1)
    await page.getByLabel('状态', { exact: true }).selectOption('disabled')
    await expect(widget(page, 'switch').getByRole('switch')).toHaveCount(0)
    await page.getByLabel('状态', { exact: true }).selectOption('readonly')
    await expect(widget(page, 'switch').getByRole('switch')).toHaveCount(0)
    await page.getByLabel('状态', { exact: true }).selectOption('hidden')
    await expect(widget(page, 'switch')).toHaveCount(0)
    await expect(events(page, 'commit')).toHaveCount(1)
    await page.getByRole('button', { name: '重置' }).click()
    await expect(values(page)).toContainText('"value": false')
    await expect(events(page, 'commit')).toHaveCount(0)
})

test('G05 actual wheel selection by desktop click and confirmation', async ({ page }) => {
    await login(page)
    await show(page, 'single-select', 1)
    const row = widget(page, 'single-select')
    await row.getByRole('button').click()
    const modal = page.getByRole('dialog')
    await modal.getByRole('button', { name: 'B', exact: true }).click()
    await modal.getByRole('button', { name: '确定', exact: true }).click()
    await expect(values(page)).toContainText('"value": "b"')
    await expect(events(page, 'commit')).toHaveCount(1)
})

test('G08 native files, validation and repeated selection', async ({ page }) => {
    await login(page)
    await show(page, 'file-picker')
    const row = widget(page, 'file-picker')
    for (let i = 0; i < 2; i++) {
        const chooser = page.waitForEvent('filechooser')
        await row.getByRole('button', { name: '选择文件' }).click()
        await (await chooser).setFiles({ name: 'synthetic.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') })
        await expect(events(page, 'resolve')).toHaveCount(i + 1)
        await expect(events(page, 'commit')).toHaveCount(i + 1)
        await expect(values(page)).toContainText('synthetic.txt')
    }
    await page.getByRole('button', { name: '重置' }).click()
    await expect(events(page, 'commit')).toHaveCount(0)
    const chooser = page.waitForEvent('filechooser')
    await row.getByRole('button', { name: '选择文件' }).click()
    await (await chooser).setFiles({ name: 'oversize.txt', mimeType: 'text/plain', buffer: Buffer.alloc(1_048_577) })
    await expect(events(page, 'commit')).toHaveCount(0)
})

test('G08 isolated host and redacted password evidence', async ({ page }) => {
    await login(page)
    await show(page, 'password')
    const stores = () => page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }))
    const original = await stores()
    const requests: string[] = []
    page.on('request', (request) => {
        if (!request.url().startsWith('http://localhost:')) requests.push(request.url())
    })
    await widget(page, 'password').getByRole('button').click()
    const modal = page.getByRole('dialog')
    const input = modal.locator('input[type=password]')
    await input.fill('synthetic-private-proof-17')
    await modal.getByRole('button', { name: '确定', exact: true }).click()
    await expect(events(page, 'resolve')).toHaveCount(1)
    await expect(page.locator('[data-widget-inspector]')).toContainText('[redacted]')
    await expect(page.locator('[data-widget-events]')).not.toContainText('synthetic-private-proof-17')
    await expect(values(page)).not.toContainText('synthetic-private-proof-17')
    expect(await stores()).toEqual(original)
    expect(requests).toEqual([])
})

test('G03/G09 narrow card, long text and system theme screenshots', async ({ page }, info) => {
    await login(page)
    await page.setViewportSize({ width: 320, height: 780 })
    await show(page, 'display-text')
    await page.getByRole('textbox', { name: '标题' }).fill('窄屏上可以换行阅读的超长标题'.repeat(8))
    const row = widget(page, 'display-text')
    for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await expect(page.locator('html')).toHaveAttribute('theme-mode', colorScheme)
        await expect(row.getByRole('button')).toHaveCount(0)
        expect(await row.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
        const path = info.outputPath(colorScheme + '-narrow.png')
        await page.screenshot({ path, animations: 'disabled' })
        await info.attach(colorScheme + '-narrow', { path, contentType: 'image/png' })
    }
})

test('G01 runtime API probe agrees with the independently reviewed package exports', async ({ page }, info) => {
    await page.goto('/login')
    const result = await page.evaluate(async () => {
        const modulePath = '/src/widgets/gallery/runtime-probe.ts'
        const { runtimeExports, runtimeApi } = await import(modulePath)
        return { exports: runtimeExports(), api: runtimeApi() }
    })
    expect(result.api).toEqual({ cell: 'object', picker: 'object', toast: 'function', message: 'function', dialog: 'function', actionSheet: 'function', checkTag: 'object', version: '1.17.2' })
    expect(result.exports).toEqual(Object.keys(installReview.exports).sort())
    await info.attach('published-runtime-api', { body: JSON.stringify(result), contentType: 'application/json' })
})

test('G03 card semantics, indicator exclusivity and basic interaction targets', async ({ page }) => {
    await login(page)
    await show(page, 'switch')
    const toggle = widget(page, 'switch').getByRole('switch')
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    const box = await toggle.boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
    await expect(widget(page, 'switch').locator('[data-indicator]')).toHaveCount(0)
    await show(page, 'text')
    const row = widget(page, 'text').getByRole('button')
    await expect(row.locator('[data-indicator="arrow"]')).toHaveCount(1)
    await expect(row.locator('button,input,select,textarea,a[href],[role=button]')).toHaveCount(0)
    const radius = await row.evaluate((el) => {
        const card = el.closest('[data-widget-id]')?.parentElement
        return card ? getComputedStyle(card).borderTopLeftRadius : undefined
    })
    expect(radius).toBe('15px')
    await show(page, 'external-link')
    await expect(widget(page, 'external-link').locator('[data-indicator="link"]')).toHaveCount(1)
    await show(page, 'download-action')
    await expect(widget(page, 'download-action').locator('[data-indicator="download"]')).toHaveCount(1)
})

test('G05 all commit intents including a real submit host and timer teardown', async ({ page }) => {
    await login(page)
    await show(page, 'text', 1)
    const intent = page.getByLabel('提交时机', { exact: true })
    const edit = widget(page, 'text').getByRole('textbox')
    await intent.selectOption('none')
    await edit.fill('ignore this')
    await expect(events(page, 'commit')).toHaveCount(0)
    await intent.selectOption('manual')
    await edit.fill('manual')
    await expect(events(page, 'commit')).toHaveCount(0)
    await widget(page, 'text').getByRole('button', { name: '保存', exact: true }).click()
    await expect(events(page, 'resolve')).toHaveCount(1)
    await intent.selectOption('on-blur')
    await edit.fill('blur change')
    await expect(events(page, 'commit')).toHaveCount(1)
    await edit.press('Tab')
    await expect(events(page, 'resolve')).toHaveCount(2)
    await intent.selectOption('debounced')
    await edit.fill('debounce change')
    await expect(events(page, 'commit')).toHaveCount(2)
    await expect(events(page, 'resolve')).toHaveCount(3)
    await intent.selectOption('on-submit')
    await edit.fill('submit change')
    await expect(events(page, 'commit')).toHaveCount(4)
    await expect(events(page, 'resolve')).toHaveCount(3)
    await page.getByRole('button', { name: '提交草稿', exact: true }).click()
    await expect(events(page, 'resolve')).toHaveCount(4)
    await intent.selectOption('debounced')
    await edit.fill('canceled debounce')
    await page.getByRole('button', { name: '重置', exact: true }).click()
    await expect(events(page, 'commit')).toHaveCount(0)
    await expect(values(page)).toContainText('"value": ""')
    await show(page, 'switch')
    await widget(page, 'switch').getByRole('switch').click()
    await expect(events(page, 'resolve')).toHaveCount(1)
    await show(page, 'text')
    await widget(page, 'text').getByRole('button').click()
    await page.getByRole('dialog').getByRole('textbox').fill('confirm change')
    await expect(events(page, 'commit')).toHaveCount(0)
    await page.getByRole('dialog').getByRole('button', { name: '确定', exact: true }).click()
    await expect(events(page, 'resolve')).toHaveCount(1)
})

test('G05 pending and in-flight conflict prevent duplicate writes and stale response', async ({ page }) => {
    await login(page)
    await show(page, 'text')
    const row = widget(page, 'text')
    await page.getByLabel('模拟响应').selectOption('delay')
    await row.getByRole('button').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('pending commit')
    await dialog.getByRole('button', { name: '确定', exact: true }).click()
    await expect(row).toHaveAttribute('aria-busy', 'true')
    await expect(row.getByRole('button')).toHaveCount(0)
    await expect(events(page, 'commit')).toHaveCount(1)
    await page.getByRole('button', { name: '模拟外部更新' }).click()
    await expect(row.getByRole('alert')).toHaveText(/发生变化/)
    await expect(values(page)).toContainText('pending commit')
    await expect(values(page)).toContainText('外部已更新')
    await expect(events(page, 'resolve')).toHaveCount(0)
    await page.getByRole('button', { name: '重置', exact: true }).click()
    await expect(events(page, 'commit')).toHaveCount(0)
})

test('G05 confirmation policies guard actions and host extensions fail closed', async ({ page }) => {
    await login(page)
    await show(page, 'action')
    const row = widget(page, 'action')
    const policy = page.getByLabel('确认策略')
    const modal = page.getByRole('dialog')
    const confirm = modal.getByRole('button', { name: '确定', exact: true })
    await policy.selectOption('none')
    await row.getByRole('button').click()
    await expect(events(page, 'action')).toHaveCount(1)
    await policy.selectOption('confirm')
    await row.getByRole('button').click()
    await modal.getByRole('button', { name: '取消', exact: true }).click()
    await expect(events(page, 'action')).toHaveCount(1)
    await policy.selectOption('destructive')
    await row.getByRole('button').click()
    await expect(modal).toContainText('这是一项演示操作。')
    await confirm.click()
    await expect(events(page, 'action')).toHaveCount(2)
    await policy.selectOption('typed-confirm')
    await row.getByRole('button').click()
    await modal.getByRole('textbox').fill('wrong')
    await expect(confirm).toBeDisabled()
    await modal.getByRole('textbox').fill('DEMO')
    await confirm.click()
    await expect(events(page, 'action')).toHaveCount(3)
    await page.getByLabel('模拟响应').selectOption('error')
    await policy.selectOption('reauthenticate')
    await row.getByRole('button').click()
    await confirm.click()
    await expect(modal).toHaveCount(0)
    await expect(events(page, 'action')).toHaveCount(3)
    await page.getByLabel('模拟响应').selectOption('success')
    await policy.selectOption('custom')
    await row.getByRole('button').click()
    await confirm.click()
    await expect(events(page, 'action')).toHaveCount(4)
})

test('G05 stale async result and unmount keep options isolated', async ({ page }) => {
    await login(page)
    await show(page, 'autocomplete')
    const preview = widget(page, 'autocomplete')
    const input = preview.getByPlaceholder('自动补全')
    await page.getByLabel('模拟响应').selectOption('delay')
    await input.fill('A')
    await expect(preview).toContainText('加载中')
    await input.fill('B')
    await expect(preview.getByRole('button', { name: 'B', exact: true })).toBeVisible()
    await expect(preview.getByRole('button', { name: 'A', exact: true })).toHaveCount(0)
    await page.getByLabel('模拟响应').selectOption('error')
    await input.fill('C')
    await expect(preview.getByRole('button', { name: '重试', exact: true })).toBeVisible()
    await page.getByLabel('模拟响应').selectOption('success')
    await preview.getByRole('button', { name: '重试', exact: true }).click()
    await expect(preview.getByRole('button', { name: 'C', exact: true })).toBeDisabled()
    await input.fill('initially no option')
    await show(page, 'text')
    await expect(events(page, 'commit')).toHaveCount(0)
})

test('G07 deferred catalog uses descriptions and no interactive entries', async ({ page }) => {
    await login(page)
    for (const category of ['selection', 'media', 'composite']) {
        await page.goto(gallery + '/category/' + category)
        await expect(page.getByRole('heading', { name: '延后实现' })).toBeVisible()
    }
    await expect(page.getByText('member-picker', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /member-picker/ })).toHaveCount(0)
    await page.goto(gallery)
    await page.getByPlaceholder('搜索控件').fill('camera')
    await expect(page.getByText('camera-capture', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /camera-capture/ })).toHaveCount(0)
})

test('G08 upload lifecycle and resources release previews on reset', async ({ page }) => {
    await login(page)
    await page.addInitScript(() => {
        const created = new Set<string>()
        const create = URL.createObjectURL.bind(URL)
        const revoke = URL.revokeObjectURL.bind(URL)
        URL.createObjectURL = (file) => {
            const url = create(file)
            created.add(url)
            return url
        }
        URL.revokeObjectURL = (url) => {
            created.delete(url)
            revoke(url)
        }
        Object.defineProperty(window, 'widgetPreviewCount', { get: () => created.size })
    })
    await show(page, 'image-upload')
    await page.getByLabel('模拟响应').selectOption('error')
    const row = widget(page, 'image-upload')
    const chooser = page.waitForEvent('filechooser')
    await row.getByRole('button', { name: '选择文件' }).click()
    await (await chooser).setFiles({ name: 'sample.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP5oAAAAASUVORK5CYII=', 'base64') })
    await expect(row).toContainText('上传失败')
    await page.getByLabel('模拟响应').selectOption('delay')
    await row.getByRole('button', { name: '重试', exact: true }).click()
    await expect(row).toContainText('上传中')
    await row.getByRole('button', { name: '取消', exact: true }).click()
    await expect(row).toContainText('已取消')
    await page.getByLabel('模拟响应').selectOption('success')
    await row.getByRole('button', { name: '重试', exact: true }).click()
    await expect(row).toContainText('已上传')
    await expect(values(page)).not.toContainText('blob:')
    expect(await page.evaluate(() => Reflect.get(window, 'widgetPreviewCount'))).toBe(1)
    await page.getByRole('button', { name: '重置', exact: true }).click()
    await expect(row.getByText('sample.png', { exact: false })).toHaveCount(0)
    expect(await page.evaluate(() => Reflect.get(window, 'widgetPreviewCount'))).toBe(0)
})

test('G09 locale and theme follow the application controls', async ({ page }) => {
    await login(page)
    await page.goto('/setting/general')
    await page.getByRole('button', { name: /语言/ }).click()
    await page.getByRole('button', { name: 'English' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await show(page, 'date')
    await expect(page.getByRole('heading', { name: 'Date', exact: true })).toBeVisible()
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')
    await widget(page, 'date').getByRole('button').click()
    await expect(page.getByRole('dialog').getByText('Sun', { exact: true })).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click()
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'light')
})

for (const category of ['input', 'selection', 'temporal', 'media', 'information', 'action', 'composite']) {
    test(`G04 all primary outputs for ${category} tuples`, async ({ page }, info) => {
        await login(page)
        const exercised = []
        for (const [id, requirement] of Object.entries(requirements.widgets).filter(([, requirement]) => requirement.category === category)) {
            for (const [index, tuple] of requirement.combos.entries()) {
                await show(page, id, index)
                const row = widget(page, id)
                const modal = page.getByRole('dialog')
                const opens = ['dialog', 'sheet', 'page'].includes(tuple.editor)
                if (opens) await row.getByRole('button').first().click()
                const scope = opens ? modal : row
                const output = await primary(page, scope, id)
                if (output.kind === 'field') {
                    if (opens) await modal.getByRole('button', { name: '确定', exact: true }).click()
                    else if (tuple.editor === 'inline' && ['checkbox', 'file-upload', 'avatar-upload', 'image-upload'].includes(id)) {
                        await row.getByRole('button', { name: '保存', exact: true }).click()
                    }
                    await expect(events(page, 'commit')).toHaveCount(1)
                    await expect(events(page, 'resolve')).toHaveCount(1)
                    await expect(values(page)).toContainText(output.changed)
                } else if (output.kind === 'action') {
                    await expect(events(page, output.event)).toHaveCount(1)
                    await expect(events(page, 'commit')).toHaveCount(0)
                } else {
                    await expect(events(page, 'commit')).toHaveCount(0)
                }
                exercised.push({ id, ...tuple })
            }
        }
        await info.attach('primary-tuples', { body: JSON.stringify(exercised), contentType: 'application/json' })
    })
}

test('G07 audited scenarios use actual widgets and isolated per-example state', async ({ page }, info) => {
    await login(page)
    const scenarios = {
        mixed: ['display-text', 'switch', 'single-select', 'progress', 'navigation'],
        draft: ['text', 'textarea', 'checkbox', 'action'],
        async: ['autocomplete', 'entity-picker', 'file-upload'],
        conflict: ['text', 'multi-select'],
        permissions: ['switch', 'number', 'external-link'],
        language: ['display-text', 'textarea', 'table'],
        composite: ['editable-list', 'key-value-editor', 'repeater', 'sortable-list', 'entity-picker', 'json-editor', 'custom'],
        media: ['file-picker', 'avatar-upload', 'image-upload', 'media-picker'],
        invalid: ['switch', 'external-link', 'custom'],
    }
    for (const [scenario, ids] of Object.entries(scenarios)) {
        await page.goto(gallery + '/scenario/' + scenario)
        if (scenario === 'invalid') {
            await expect(page.locator('[data-widget-invalid]')).toHaveCount(ids.length)
            await expect(page.locator('[data-widget-id]')).toHaveCount(0)
        } else {
            await expect(page.locator('[data-widget-id]')).toHaveCount(ids.length)
            expect(await page.locator('[data-widget-id]').evaluateAll((items) => items.map((item) => item.getAttribute('data-widget-id')))).toEqual(ids)
        }
    }
    await page.goto(gallery + '/scenario/mixed')
    const groupRows = page.locator('[data-widget-group-row]')
    await expect(groupRows).toHaveCount(5)
    const borders = await groupRows.evaluateAll((items) => items.map((item) => getComputedStyle(item).borderBottomWidth))
    expect(borders).toEqual(['1px', '1px', '1px', '1px', '0px'])
    await page.goto(gallery + '/scenario/permissions')
    await expect(widget(page, 'switch').getByRole('switch')).toHaveCount(0)
    await expect(widget(page, 'switch')).toContainText('编辑已禁用')
    await expect(widget(page, 'number')).toContainText('只读')
    await expect(widget(page, 'external-link')).toContainText('可用性未知')
    await info.attach('scenario-coverage', { body: JSON.stringify(Object.keys(scenarios)), contentType: 'application/json' })
})

test('G04 all value boundaries fail safely through the Gallery', async ({ page }) => {
    await login(page)
    for (const id of Object.keys(requirements.widgets)) {
        await show(page, id)
        const fixture = page.getByLabel('测试样例')
        await fixture.selectOption('empty')
        await expect(widget(page, id)).toBeVisible()
        const parsed: unknown = JSON.parse(await page.locator('[data-widget-inspector]').innerText())
        expect(parsed).not.toHaveProperty('value')
        await fixture.selectOption('invalid')
        await expect(page.locator('[data-widget-invalid]')).toBeVisible()
        await expect(page.locator('[data-widget-invalid] button')).toHaveCount(0)
        await expect(events(page, 'commit')).toHaveCount(0)
    }
})

test('G04 infrastructure catalog mounts its public presentation and feedback examples', async ({ page }) => {
    await login(page)
    const examples = ['shell', 'cells', 'form', 'list', 'virtual-list', 'collapse', 'divider', 'grid', 'stack', 'tabs', 'sidebar', 'steps', 'sticky', 'footer', 'inline', 'cell', 'expanded', 'dialog', 'sheet', 'action-sheet', 'wheel', 'popover', 'dropdown', 'page', 'native', 'inline-feedback', 'notice', 'message', 'toast', 'loading', 'skeleton', 'empty', 'result', 'progress', 'confirmation', 'explanation', 'overlay']
    for (const id of examples) {
        await page.goto(gallery + '/demo/' + id)
        const galleryContent = page.locator('[data-widget-gallery]')
        await expect(galleryContent).toBeVisible()
        expect(await galleryContent.evaluate((el) => el.children.length)).toBeGreaterThan(0)
        await expect(page.locator('[data-widget-invalid]')).toHaveCount(0)
    }
    await page.goto(gallery + '/demo/form')
    await page.getByRole('textbox').fill('widget form result')
    await page.getByRole('button', { name: '提交草稿', exact: true }).click()
    await expect(page.locator('output')).toHaveText('widget form result')
})

test('G06 automated accessibility checks names, roles and modal tab containment', async ({ page }) => {
    await login(page)
    for (const id of ['switch', 'checkbox', 'navigation', 'action', 'external-link', 'download-action', 'share-action', 'text']) {
        await show(page, id)
        const audit = await widget(page, id).evaluate((root) => {
            const controls = root.querySelectorAll<HTMLElement>('button,[role="button"],[role="switch"],[role="checkbox"],a[href],input:not([hidden])')
            const violations: string[] = []
            for (const item of controls) {
                if (!item.getAttribute('aria-label') && !item.getAttribute('aria-labelledby') && !item.getAttribute('placeholder') && !item.textContent?.trim() && !item.closest('label')) violations.push('missing control name')
                if (item.matches('[role=switch],[role=checkbox]') && !['true', 'false', 'mixed'].includes(item.getAttribute('aria-checked') ?? '')) violations.push('missing check state')
                if (item.parentElement?.closest('button,[role=button],a[href]')) violations.push('nested interactive element')
            }
            return { checks: controls.length, violations }
        })
        expect(audit.checks).toBeGreaterThan(0)
        expect(audit.violations).toEqual([])
    }
    const trigger = widget(page, 'text').getByRole('button')
    await trigger.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog.getByRole('button', { name: '确定', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
})

test('G06 contrast and target sizes for primary controls in both themes', async ({ page }) => {
    await login(page)
    for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme })
        await show(page, 'text')
        const trigger = widget(page, 'text').getByRole('button')
        const measure = await trigger.evaluate((element) => {
            const rgb = (color: string) => color.match(/\d+(\.\d+)?/g)?.map(Number) ?? []
            const luminance = (channels: number[]) =>
                channels.slice(0, 3).reduce((sum, value, index) => {
                    const normalized = value / 255
                    return sum + [0.2126, 0.7152, 0.0722][index] * (normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4)
                }, 0)
            const text = getComputedStyle(element).color
            let surface: Element | null = element
            let bg: number[] = []
            while (surface && (!bg.length || bg[3] === 0)) {
                bg = rgb(getComputedStyle(surface).backgroundColor)
                surface = surface.parentElement
            }
            const [low, high] = [luminance(rgb(text)), luminance(bg)].sort((a, b) => a - b)
            const { width, height } = element.getBoundingClientRect()
            return { contrast: (high + 0.05) / (low + 0.05), width, height }
        })
        expect(measure.width).toBeGreaterThanOrEqual(44)
        expect(measure.height).toBeGreaterThanOrEqual(44)
        expect(measure.contrast).toBeGreaterThanOrEqual(4.5)
    }
})

test('G11 negative interaction matrix rejects unsafe configuration, preserves cancellation and isolates errors', async ({ page }) => {
    await login(page)
    await show(page, 'custom')
    await page.getByLabel('测试样例').selectOption('invalid')
    await expect(page.locator('[data-widget-invalid]')).toHaveText('控件配置无效')
    await expect(widget(page, 'custom')).toHaveCount(0)
    await expect(events(page, 'commit')).toHaveCount(0)
    await show(page, 'checkbox')
    await page.getByLabel('状态', { exact: true }).selectOption('disabled')
    await expect(widget(page, 'checkbox').getByRole('checkbox')).toHaveCount(0)
    await expect(events(page, 'draft')).toHaveCount(0)
    await show(page, 'text')
    await widget(page, 'text').getByRole('button').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('discarded')
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    await expect(events(page, 'cancel')).toHaveCount(1)
    await expect(events(page, 'commit')).toHaveCount(0)
    await show(page, 'display-text')
    await page.getByRole('textbox', { name: '标题' }).fill('<img src=/should-not-exist onerror=alert(1)>')
    await expect(widget(page, 'display-text')).toContainText('<img src=/should-not-exist onerror=alert(1)>')
    await expect(widget(page, 'display-text').locator('img')).toHaveCount(0)
})

test('G09 reviewed visual diff for Cell, layouts and editor families', async ({ page }, info) => {
    await login(page)
    const subjects = [
        ['information-cell', 'display-text', 0, false],
        ['input-dialog', 'text', 0, true],
        ['selection-sheet', 'single-select', 1, true],
        ['temporal-sheet', 'date', 0, true],
        ['native-media', 'file-picker', 0, false],
        ['action-cell', 'action', 0, false],
        ['composite-page', 'key-value-editor', 0, true],
        ['expanded-inline', 'textarea', 0, false],
        ['standalone-inline', 'search', 1, false],
    ] as const
    for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
        for (const [name, id, combo, modal] of subjects) {
            await show(page, id, combo)
            await expect(page.locator('html')).toHaveAttribute('theme-mode', scheme)
            const row = widget(page, id)
            if (modal) await row.getByRole('button').first().click()
            const subject = modal ? page.getByRole('dialog') : row
            await expect(subject).toBeVisible()
            expect(await subject.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
            const filename = scheme + '-' + name + '.png'
            await expect(subject).toHaveScreenshot(filename, { animations: 'disabled', caret: 'hide', scale: 'css' })
            const path = info.outputPath(filename)
            await subject.screenshot({ path, animations: 'disabled', caret: 'hide', scale: 'css' })
            await info.attach(scheme + '-' + name, { path, contentType: 'image/png' })
        }
    }
})

test('G09 reviewed visual diff for narrow long text, errors and disabled controls', async ({ page }, info) => {
    await login(page)
    await page.setViewportSize({ width: 320, height: 780 })
    async function capture(name: string, subject: ReturnType<typeof widget>) {
        await expect(subject).toBeVisible()
        expect(await subject.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
        await expect(subject).toHaveScreenshot(name, { animations: 'disabled', caret: 'hide', scale: 'css' })
        const path = info.outputPath(name)
        await subject.screenshot({ path, animations: 'disabled', caret: 'hide', scale: 'css' })
        await info.attach(name, { path, contentType: 'image/png' })
    }
    for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
        await show(page, 'display-text')
        const title = '窄屏上的长标题，在卡片内自然折行。'.repeat(5)
        await page.getByRole('textbox', { name: '标题', exact: true }).fill(title)
        await expect(widget(page, 'display-text')).toContainText(title)
        await capture(scheme + '-narrow-long-text.png', widget(page, 'display-text'))
        await show(page, 'number', 2)
        const number = widget(page, 'number')
        await number.getByRole('textbox').fill('3x')
        await expect(number.getByRole('alert')).toContainText('请检查输入值')
        await capture(scheme + '-narrow-error.png', number)
        await show(page, 'switch')
        await page.getByLabel('状态', { exact: true }).selectOption('disabled')
        const toggle = widget(page, 'switch')
        await expect(toggle).toContainText('编辑已禁用')
        await expect(toggle.getByRole('switch')).toHaveCount(0)
        await capture(scheme + '-narrow-disabled.png', toggle)
    }
})

async function verifyState(row: ReturnType<typeof widget>, name: string) {
    const notices: Record<string, string> = {
        readonly: '只读',
        disabled: '编辑已禁用',
        unsupported: '不支持',
        unknown: '可用性未知',
        invalid: '请检查输入值',
        warning: '请检查该值',
        failed: '保存失败',
        saved: '已保存',
        dirty: '已修改',
        conflict: '发生变化',
    }
    if (name === 'hidden') {
        await expect(row).toHaveCount(0)
        return
    }
    await expect(row).toBeVisible()
    const notice = notices[name]
    if (notice) await expect(row).toContainText(notice)
    if (name === 'loading' || name === 'pending') await expect(row).toHaveAttribute('aria-busy', 'true')
    if (name === 'focused' || name === 'required' || name === 'dirty') await expect(row).toHaveAttribute('data-widget-' + name, 'true')
}

for (const category of ['input', 'selection', 'temporal', 'media', 'information', 'action', 'composite']) {
    test(`G07 all applicable states for ${category}`, async ({ page }, info) => {
        await login(page)
        const stateCoverage = []
        for (const [id, item] of Object.entries(requirements.widgets).filter(([, item]) => item.category === category)) {
            await show(page, id)
            const applicable = item.category === 'information' || item.category === 'action' ? requirements.states.display : requirements.states.field
            const state = page.getByLabel('状态', { exact: true })
            expect(await state.locator('option').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value))).toEqual(applicable)
            for (const name of applicable) {
                await state.selectOption(name)
                await verifyState(widget(page, id), name)
                await expect(events(page, 'commit')).toHaveCount(0)
                stateCoverage.push({ id, state: name })
            }
        }
        await info.attach('widget-states', { body: JSON.stringify(stateCoverage), contentType: 'application/json' })
    })
}

test('G08 synthetic download uses the local adapter and supports cancellation and failure', async ({ page }) => {
    await login(page)
    await show(page, 'download-action')
    const row = widget(page, 'download-action')
    await page.getByLabel('模拟响应').selectOption('delay')
    await row.getByRole('button').click()
    await page.getByRole('button', { name: '取消操作', exact: true }).click()
    await expect(page.getByRole('status', { name: '' }).filter({ hasText: '已取消模拟操作。' })).toBeVisible()
    await expect(events(page, 'action-cancel')).toHaveCount(1)
    await page.getByLabel('模拟响应').selectOption('error')
    await row.getByRole('button').click()
    await expect(page.getByRole('alert')).toHaveText('模拟操作无法完成。')
    await expect(events(page, 'reject')).toHaveCount(1)
    await page.getByLabel('模拟响应').selectOption('success')
    const pending = page.waitForEvent('download')
    await row.getByRole('button').click()
    const download = await pending
    expect(download.suggestedFilename()).toBe('sample.txt')
    expect(await download.failure()).toBeNull()
    await expect(events(page, 'resolve')).toHaveCount(1)
})

test('G07 legal fixture editing supports scalar and multiple choices in the same Playground', async ({ page }) => {
    await login(page)
    await show(page, 'tag-select')
    await page.getByLabel('示例值').fill('"b"')
    const row = widget(page, 'tag-select')
    await expect(row.getByRole('button', { name: 'B', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.getByLabel('选择模式').selectOption({ label: '多项模式' })
    await expect(page.locator('[data-widget-inspector]')).toContainText('"multiple": true')
    await row.getByRole('button', { name: 'A', exact: true }).click()
    await expect(events(page, 'commit')).toHaveCount(1)
    await expect(row.getByRole('button', { name: 'A', exact: true })).toHaveAttribute('aria-pressed', 'true')
})
