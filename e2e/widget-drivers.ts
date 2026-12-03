import { expect, type Locator, type Page } from '@playwright/test'

type Editable = { kind: 'field'; changed: string }
type ActionOutput = { kind: 'action'; event: 'action' | 'external-link' | 'navigate' }
type Display = { kind: 'information' }
type Output = Editable | ActionOutput | Display
type Edit = (scope: Locator, page: Page) => Promise<Editable>

const field = (changed: string): Editable => ({ kind: 'field', changed })
const fill =
    (selector: string, input: string, changed = JSON.stringify(input)): Edit =>
    async (scope) => {
        await scope.locator(selector).first().fill(input)
        return field(changed)
    }
const clickText =
    (label: string, changed: string): Edit =>
    async (scope) => {
        await scope.getByText(label, { exact: true }).last().click()
        return field(changed)
    }
const choose =
    (name: string, changed: string): Edit =>
    async (scope) => {
        await scope.getByRole('button', { name, exact: true }).click()
        return field(changed)
    }
const toggle =
    (role: 'switch' | 'checkbox', changed: string): Edit =>
    async (scope) => {
        await scope.getByRole(role).click()
        return field(changed)
    }
async function chooseFile(scope: Locator, page: Page, kind: 'text' | 'image') {
    const pending = page.waitForEvent('filechooser')
    await scope.getByRole('button', { name: '选择文件', exact: true }).click()
    const chooser = await pending
    const file = kind === 'text' ? { name: 'tuple.txt', mimeType: 'text/plain', buffer: Buffer.from('synthetic widget input') } : { name: 'tuple.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP5oAAAAASUVORK5CYII=', 'base64') }
    await chooser.setFiles(file)
    return file.name
}
const upload =
    (kind: 'text' | 'image'): Edit =>
    async (scope, page) => {
        const name = await chooseFile(scope, page, kind)
        await expect(scope).toContainText('已上传')
        return field(name)
    }
const shiftSlider: Edit = async (scope) => {
    const slider = scope.getByRole('slider').first()
    await slider.focus()
    await slider.press('ArrowRight')
    const value = await slider.inputValue()
    return field(JSON.stringify(Number(value)))
}
const cascade: Edit = async (scope) => {
    await scope.getByText('South', { exact: true }).click()
    await scope.getByText('D', { exact: true }).click()
    return field('"d"')
}
const step: Edit = async (scope) => {
    const input = scope.locator('input').first()
    await input.fill('42')
    await input.press('Tab')
    return field('42')
}
const editors: Record<string, Edit> = {
    text: fill('input', 'changed text'),
    textarea: fill('textarea', 'line one\nline two', 'line two'),
    password: fill('input[type=password]', 'synthetic-tuple-secret', '[redacted]'),
    number: fill('input', '3', '3'),
    stepper: step,
    slider: shiftSlider,
    'range-slider': shiftSlider,
    search: fill('input', 'changed search'),
    otp: fill('input', '0016'),
    autocomplete: fill('input', 'new autocomplete'),
    'tag-input': async (scope, page) => {
        await fill('input', 'newtag')(scope, page)
        return choose('添加', '"newtag"')(scope, page)
    },
    switch: toggle('switch', 'true'),
    checkbox: toggle('checkbox', 'true'),
    'radio-group': clickText('B', '"b"'),
    'checkbox-group': clickText('B', '"b"'),
    'single-select': clickText('B', '"b"'),
    'multi-select': clickText('B', '"b"'),
    segmented: clickText('B', '"b"'),
    'cascade-select': cascade,
    'tree-select': clickText('B', '"b"'),
    'tag-select': clickText('B', '"b"'),
    'color-picker': fill('input[name=color-picker]', '#123456'),
    date: fill('input', '2028-02-27'),
    time: fill('input', '11:00'),
    datetime: fill('input', '2028-02-29T10:45:00Z'),
    'date-range': fill('input', '2028-02-27'),
    'time-range': fill('input', '07:30'),
    'datetime-range': fill('input', '2028-02-29T07:30:00Z'),
    month: fill('input', '2028-03'),
    year: fill('input', '2026'),
    duration: async (scope) => {
        await scope.getByText('不限', { exact: true }).click()
        return field('"unlimited": true')
    },
    'file-picker': async (scope, page) => field(await chooseFile(scope, page, 'text')),
    'file-upload': upload('text'),
    'avatar-upload': upload('image'),
    'image-upload': upload('image'),
    'media-picker': async (scope, page) => field(await chooseFile(scope, page, 'image')),
    'editable-list': choose('添加', 'item-1'),
    'key-value-editor': choose('添加', 'item-1'),
    repeater: choose('添加', 'item-1'),
    'sortable-list': choose('向下移动 a', '"b",'),
    'entity-picker': choose('B', '"b"'),
    'json-editor': fill('textarea', '{"changed":true}', '"changed": true'),
    custom: choose('增加', '1'),
}

const informationText = new Map([
    ['display-text', 'WeMatrix'],
    ['copyable-text', 'DEMO-014'],
    ['secret-text', '••••••'],
    ['status', 'Ready'],
    ['tag', 'Alpha'],
    ['badge', '3'],
    ['avatar', 'WM'],
    ['avatar-group', 'A'],
    ['profile', 'Alex'],
    ['progress', '45'],
    ['countdown', '00:'],
    ['key-value-list', 'North'],
    ['table', 'South'],
    ['result', 'Ready'],
])
export async function primary(page: Page, scope: Locator, id: string): Promise<Output> {
    const edit = editors[id]
    if (edit) return edit(scope, page)
    const text = informationText.get(id)
    if (text !== undefined) {
        await expect(scope).toContainText(text)
        if (id === 'copyable-text') {
            await scope.getByRole('button', { name: '复制', exact: true }).click()
            return { kind: 'action', event: 'action' }
        }
        if (id === 'secret-text') {
            await scope.getByRole('button', { name: '显示', exact: true }).click()
            await expect(scope.getByRole('button', { name: '隐藏', exact: true })).toHaveAttribute('aria-pressed', 'true')
            await scope.getByRole('button', { name: '隐藏', exact: true }).click()
        }
        return { kind: 'information' }
    }
    if (id === 'image-gallery') {
        await scope.getByRole('button', { name: 'WeMatrix' }).first().click()
        await expect(page.getByText('1/2', { exact: false })).toBeVisible()
        return { kind: 'information' }
    }
    if (id === 'qrcode' || id === 'image') {
        await expect(scope.getByRole('img').first()).toBeVisible()
        return { kind: 'information' }
    }
    if (id === 'action-menu') {
        await scope.getByRole('button', { name: '执行', exact: true }).click()
        return { kind: 'action', event: 'action' }
    }
    await scope.getByRole('button').first().click()
    if (id === 'action') await page.getByRole('dialog').getByRole('button', { name: '确定', exact: true }).click()
    return { kind: 'action', event: id === 'navigation' ? 'navigate' : id === 'external-link' ? 'external-link' : 'action' }
}
