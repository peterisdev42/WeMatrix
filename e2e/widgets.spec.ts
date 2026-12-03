import { expect, test, type Page } from '@playwright/test'
import inventory from '../scripts/widgets/baseline/tdesign-reviewed.json' with { type: 'json' }
import requirements from '../scripts/widgets/baseline/requirements.json' with { type: 'json' }

const path = '/setting/debug/widgets'
const surface = (page: Page) => page.locator('[data-widget-gallery]')
const widget = (page: Page, id: string, editor?: string, variant?: string) => surface(page).locator(`[data-widget-id="${id}"]${editor ? `[data-widget-editor="${editor}"]` : ''}${variant ? `[data-widget-variant="${variant}"]` : ''}`)
async function login(page: Page) {
    await page.goto('/login')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('输入演示密码').fill('sample')
    await page.getByRole('banner').getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
}
async function show(page: Page) {
    await login(page)
    await page.goto(path)
    await expect(surface(page)).toBeVisible()
}
async function trigger(page: Page, id: string, editor: string, variant?: string) {
    await widget(page, id, editor, variant).getByRole('button').first().click()
}
function getTuple(id: string, layout: string | null, editor: string | null, variant: string | null) {
    return [id, layout, editor, variant].filter(Boolean).join('/')
}

test('G01 installed native component export inventory', async ({ page }, info) => {
    await page.goto('/login')
    const actual = await page.evaluate(async () => {
        const probe = '/src/widgets/gallery/runtime-probe.ts'
        const { runtimeExports, runtimeApi } = await import(probe)
        return { exports: runtimeExports(), api: runtimeApi() }
    })
    expect(actual.exports).toEqual(Object.keys(inventory.exports).sort())
    expect(actual.api.version).toBe('1.17.2')
    await info.attach('installed-exports', { body: JSON.stringify(actual), contentType: 'application/json' })
})

test('G12 native ActionSheet, Cascader, TreeSelect and Picker commit real choices', async ({ page }) => {
    await show(page)
    await trigger(page, 'single-select', 'sheet', 'action-sheet')
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: 'B', exact: true }).click()
    await expect(widget(page, 'single-select', 'sheet', 'action-sheet')).toContainText('B')
    await trigger(page, 'action-menu', 'sheet')
    await expect(sheet.getByRole('button', { name: '执行' })).toBeVisible()
    await sheet.getByRole('button', { name: '取消' }).click()
    await trigger(page, 'single-select', 'sheet', 'wheel')
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('.t-picker')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'B', exact: true })).toHaveCount(1)
    await dialog.getByRole('button', { name: 'B', exact: true }).click()
    await dialog.getByRole('button', { name: '确定', exact: true }).click()
    await expect(widget(page, 'single-select', 'sheet', 'wheel')).toContainText('B')
    await trigger(page, 'cascade-select', 'sheet')
    const cascade = page.locator('.t-cascader:visible')
    await expect(cascade).toBeVisible()
    await cascade.getByText('South', { exact: true }).click()
    await cascade.getByText('D', { exact: true }).click()
    await expect(widget(page, 'cascade-select', 'sheet')).toContainText('South · D')
    await trigger(page, 'tree-select', 'sheet')
    const tree = dialog.locator('.t-tree-select')
    await expect(tree).toBeVisible()
    await tree.getByText('B', { exact: true }).click()
    await dialog.getByRole('button', { name: '确定', exact: true }).click()
    await expect(widget(page, 'tree-select', 'sheet')).toContainText('B')
})

test('G12 native Dialog, Calendar, DateTimePicker, Slider and Upload are the actual interactive surfaces', async ({ page }) => {
    await show(page)
    await trigger(page, 'text', 'dialog')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveClass(/t-dialog/)
    await dialog.getByRole('textbox').fill('Native Dialog confirmed')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expect(widget(page, 'text', 'dialog')).toContainText('Native Dialog confirmed')
    await trigger(page, 'date', 'sheet', 'calendar')
    const calendar = page.locator('.t-calendar:visible')
    await expect(calendar).toBeVisible()
    await calendar.getByText('20', { exact: true }).click()
    await calendar.getByRole('button', { name: '确认' }).click()
    await expect(widget(page, 'date', 'sheet', 'calendar')).toContainText('2028-02-20')
    await trigger(page, 'datetime', 'sheet')
    await expect(dialog.locator('.t-picker li').first()).toBeVisible()
    await expect(dialog.getByRole('textbox')).toHaveCount(0)
    await expect(dialog.getByRole('button', { name: '确定', exact: true })).toHaveCount(1)
    await dialog.locator('.t-picker-item').last().getByText('31', { exact: true }).click()
    await dialog.getByRole('button', { name: '确定', exact: true }).click()
    await expect(widget(page, 'datetime', 'sheet')).toContainText('09:31')
    const slider = widget(page, 'range-slider', 'inline')
    const thumbs = slider.getByRole('slider')
    await expect(thumbs).toHaveCount(2)
    await expect(slider.locator('input[type=range]')).toHaveCount(0)
    const value = Number(await thumbs.first().getAttribute('aria-valuenow'))
    await thumbs.first().press('ArrowRight')
    await expect(thumbs.first()).toHaveAttribute('aria-valuenow', String(value + 1))
    const upload = widget(page, 'file-upload', 'inline')
    await expect(upload.locator('.t-upload')).toBeVisible()
    const chooser = page.waitForEvent('filechooser')
    await upload.getByRole('button', { name: '选择文件' }).press('Enter')
    await (await chooser).setFiles({ name: 'gallery-example.txt', mimeType: 'text/plain', buffer: Buffer.from('example') })
    await expect(upload).toContainText('gallery-example.txt')
})

test('G13 single scrollable gallery directly mounts every fixed example', async ({ page }, info) => {
    await login(page)
    await page.goto('/setting/debug')
    await page.getByRole('link', { name: '控件展示' }).click()
    await expect(page).toHaveURL(new RegExp(path + '$'))
    const gallery = surface(page)
    await expect(gallery).toHaveCount(1)
    const expected = requirements.gallery.examples
    await expect(gallery.locator('[data-widget-id]')).toHaveCount(expected.length)
    await expect(gallery.locator('[data-widget-category]')).toHaveCount(7)
    await expect(gallery.locator('select,[data-widget-inspector],[data-widget-events],a[href*="/widgets/"]')).toHaveCount(0)
    await expect(gallery.getByPlaceholder('搜索控件')).toHaveCount(0)
    expect(await gallery.evaluate((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === 'auto')).toBe(true)
    const actual = await gallery.locator('[data-widget-id]').evaluateAll((rows) => rows.map((el) => ['id', 'layout', 'editor', 'variant'].map((key) => el.getAttribute('data-widget-' + key))))
    const actualKeys = actual.map(([id, layout, editor, variant]) => getTuple(id ?? '', layout, editor, variant))
    expect(actualKeys).toEqual(expected)
    await info.attach('gallery-examples', { body: JSON.stringify(actualKeys), contentType: 'application/json' })
    await page.getByRole('button', { name: '返回' }).click()
    await expect(page).toHaveURL(/\/setting\/debug$/)
})

test('G14 shared Cell structure, theme tokens, spacing and narrow layout', async ({ page }) => {
    await show(page)
    await page.setViewportSize({ width: 320, height: 780 })
    const gallery = surface(page)
    const rows = widget(page, 'display-text', 'none')
    const card = rows.locator('..')
    const applicationCell = rows.locator('.app-cell')
    await expect(applicationCell).toHaveCount(1)
    const details = await applicationCell.evaluate((el) => {
        const style = getComputedStyle(el)
        const svg = el.querySelector('svg')
        return { height: el.getBoundingClientRect().height, paddingInline: style.paddingInlineStart, icon: svg?.getBoundingClientRect().width }
    })
    await expect(card).toHaveCSS('border-top-left-radius', '15px')
    expect(details.icon).toBe(20)
    expect(details.paddingInline).toBe('16px')
    expect(details.height).toBeGreaterThanOrEqual(44)
    expect(await gallery.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(rows.getByRole('button')).toHaveCount(0)
    const toggle = widget(page, 'switch', 'inline')
    await expect(toggle.getByRole('switch')).toBeVisible()
    await expect(toggle.locator('button button, [role=button] [role=switch]')).toHaveCount(0)
})

test('G05 normal confirmation, Escape, focus restoration and page back preserve values', async ({ page }) => {
    await show(page)
    const row = widget(page, 'text', 'dialog').getByRole('button')
    await row.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeFocused()
    await dialog.getByRole('textbox').fill('discarded text')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(row).toBeFocused()
    await expect(row).not.toContainText('discarded text')
    await trigger(page, 'json-editor', 'page')
    await expect(page).toHaveURL(/editor=json-editor/)
    await dialog.getByRole('textbox').fill('{"claim":true}')
    await page.goBack()
    await expect(dialog).toHaveCount(0)
    await trigger(page, 'json-editor', 'page')
    await expect(dialog.getByRole('textbox')).toHaveValue(/"sample": true/)
    await expect(dialog.getByRole('textbox')).not.toHaveValue(/claim/)
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
})

test('G06 keyboard and native mobile pointer interaction', async ({ page }, info) => {
    await show(page)
    const toggle = widget(page, 'switch', 'inline').getByRole('switch')
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    if (info.project.name.endsWith('mobile')) await toggle.tap()
    else await toggle.press('Space')
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await expect(toggle).toHaveAccessibleName('开关')
})

test('G08 real upload selection, validation and same-file reselection', async ({ page }) => {
    await show(page)
    const filePicker = widget(page, 'file-picker', 'native')
    const button = filePicker.getByRole('button', { name: '选择文件' })
    for (const name of ['sample.txt', 'sample.txt']) {
        const chooser = page.waitForEvent('filechooser')
        await button.click()
        await (await chooser).setFiles({ name, mimeType: 'text/plain', buffer: Buffer.from('sample') })
        await expect(filePicker).toContainText(name)
    }
    const chooser = page.waitForEvent('filechooser')
    await button.click()
    await (await chooser).setFiles({ name: 'oversized.txt', mimeType: 'text/plain', buffer: Buffer.alloc(1100000) })
    await expect(filePicker.getByRole('alert')).toBeVisible()
})

test('G09 gallery language, light and dark visuals', async ({ page }, info) => {
    await show(page)
    for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
        await expect(page.locator('html')).toHaveAttribute('theme-mode', theme)
        await surface(page).evaluate((el) => {
            el.scrollTop = 0
        })
        const name = 'gallery-' + theme + '.png'
        await expect(page).toHaveScreenshot(name, { animations: 'disabled', caret: 'hide', scale: 'css' })
        const file = info.outputPath(name)
        await page.screenshot({ path: file, animations: 'disabled', caret: 'hide', scale: 'css' })
        await info.attach(name, { path: file, contentType: 'image/png' })
        for (const key of ['input', 'selection', 'temporal', 'media', 'action', 'composite']) {
            const group = surface(page).locator('[data-widget-category="' + key + '"]')
            await group.getByRole('heading').scrollIntoViewIfNeeded()
            const section = info.outputPath(theme + '-' + key + '.png')
            await page.screenshot({ path: section, animations: 'disabled', caret: 'hide', scale: 'css' })
            await info.attach(theme + '-' + key, { path: section, contentType: 'image/png' })
        }
    }
    await page.goto('/setting/general')
    await page.getByRole('button', { name: /语言/ }).click()
    await page.getByRole('button', { name: 'English', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Widget Gallery' })).toBeVisible()
})
