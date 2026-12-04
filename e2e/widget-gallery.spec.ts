import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'

const groups = [
    ['information', ['readonly', 'copy-text', 'secret', 'status', 'tag', 'avatar']],
    ['input', ['text', 'textarea', 'textarea-limited', 'password', 'number', 'stepper']],
    ['selection', ['switch', 'checkbox', 'action-sheet', 'picker', 'radio', 'multi', 'cascade', 'tree', 'color']],
    ['date-time', ['calendar', 'date-range', 'time', 'datetime', 'duration']],
    ['files', ['file-picker', 'file-upload', 'image-upload', 'avatar-upload']],
    ['actions', ['navigation', 'external-link', 'action-menu', 'confirm-action', 'download', 'share', 'danger-action']],
    ['extended', ['slider', 'range-slider', 'segmented']],
] as const

const editors = [
    ['textarea', '.widget-textarea-sheet .t-textarea'],
    ['textarea-limited', '.widget-textarea-sheet .t-textarea'],
    ['action-sheet', '.t-action-sheet'],
    ['picker', '.t-picker'],
    ['radio', '.widget-popup .t-radio-group'],
    ['multi', '.widget-popup .t-checkbox-group'],
    ['cascade', '.t-cascader'],
    ['tree', '.t-tree-select'],
    ['color', '.t-color-picker__saturation'],
    ['calendar', '.t-calendar'],
    ['date-range', '.t-calendar'],
    ['time', '.t-date-time-picker'],
    ['datetime', '.t-date-time-picker'],
    ['duration', '.t-picker'],
    ['file-upload', '.t-upload--list'],
    ['image-upload', '.t-upload--grid'],
    ['avatar-upload', '.t-upload--grid'],
    ['action-menu', '.t-action-sheet'],
    ['confirm-action', '.t-dialog'],
    ['danger-action', '.t-dialog'],
] as const

const arrowIds = new Set([...editors.map(([id]) => id), 'navigation', 'file-picker'])
const nativeRows = [
    ['status', '.t-tag--success.t-tag--light'],
    ['tag', '.t-tag--default.t-tag--dark'],
    ['avatar', '.t-avatar'],
    ['text', 'input[type="text"]'],
    ['number', 'input[inputmode="decimal"]'],
    ['password', 'input[type="password"]'],
    ['stepper', '.t-stepper--large'],
    ['switch', '.t-switch'],
    ['checkbox', '.t-checkbox'],
    ['slider', '.t-slider'],
    ['range-slider', '.t-slider'],
    ['segmented', '.t-segmented'],
] as const

test.describe.configure({ mode: 'parallel' })
test.use({ viewport: { width: 390, height: 744 }, reducedMotion: 'reduce', timezoneId: 'Asia/Shanghai', acceptDownloads: true })

function row(page: Page, id: string) {
    return page.locator(`[data-widget-id="${id}"]`)
}

function region(page: Page) {
    return page.locator('.virtual-list')
}

async function reveal(page: Page, id: string) {
    const item = row(page, id)
    if (!(await item.count())) {
        await region(page).evaluate((element) => {
            element.scrollTop = element.scrollHeight
        })
    }
    await item.scrollIntoViewIfNeeded()
    return item
}

async function open(page: Page, id: string) {
    const item = await reveal(page, id)
    await item.click()
    return item
}

const panel = (page: Page, selector: string) => page.locator(selector + ':visible')
const confirm = (page: Page) => page.getByRole('button', { name: '确定', exact: true })
const cancel = (page: Page) => page.getByText('取消', { exact: true })
const note = (page: Page, id: string) => row(page, id).locator('.app-cell__note')

async function enterGallery(page: Page, locale = 'zh-CN', theme = 'light') {
    await page.addInitScript(
        ({ locale, theme }) => {
            localStorage.setItem('wematrix.locale', locale)
            localStorage.setItem('wematrix.theme', theme)
        },
        { locale, theme },
    )
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder(locale === 'zh-CN' ? '输入演示密码' : 'Enter a demo password').fill('sample')
    await page.getByRole('button', { name: locale === 'zh-CN' ? '登录演示' : 'Sign in to demo' }).click()
    await expect(page).toHaveURL(/\/message$/)
    await page.getByRole('tab', { name: locale === 'zh-CN' ? '我的' : 'Me', exact: true }).click()
    await page.getByRole('button', { name: locale === 'zh-CN' ? '调试' : 'Debug', exact: true }).click()
    await page.getByRole('link', { name: locale === 'zh-CN' ? '控件展示' : 'Widget Gallery', exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
    await expect(page.locator('html')).toHaveAttribute('theme-mode', theme)
}

function evidence(testInfo: TestInfo, name: string) {
    const root = process.env.WIDGET_EVIDENCE ?? testInfo.outputDir
    return join(root, testInfo.project.name, name)
}

test('keeps the fixed seven groups and a single native Cell per row', async ({ page }) => {
    await enterGallery(page)
    for (const [group, ids] of groups) {
        await reveal(page, ids[0])
        const section = page.locator(`[data-widget-group="${group}"]`)
        await expect(section.locator('h2')).toHaveCount(1)
        await expect(section.locator('.t-cell-group')).toHaveCount(group === 'extended' ? 3 : 1)
        await expect(section.locator('[data-widget-id]')).toHaveCount(ids.length)
        expect(await section.locator('[data-widget-id]').evaluateAll((cells) => cells.map((cell) => cell.getAttribute('data-widget-id')))).toEqual(ids)
        for (const id of ids) {
            const item = row(page, id)
            await expect(item).toHaveClass(/t-cell .*app-cell--single/)
            await expect(item.locator('.t-cell, .t-cell__description')).toHaveCount(0)
            await expect(item.locator('.t-cell__left-icon svg')).toHaveCount(1)
            await expect(item.locator('.t-icon-chevron-right')).toHaveCount(arrowIds.has(id) ? 1 : 0)
            await expect(item.and(page.locator('[tabindex="0"]'))).toHaveCount(arrowIds.has(id) || id === 'checkbox' ? 1 : 0)
        }
    }
    for (const [id, selector] of nativeRows) {
        await reveal(page, id)
        const anchor = `[data-widget-id="${id}"]`
        await expect(page.locator(`${anchor} ${selector}, ${anchor} + .widget-extended ${selector}`)).toHaveCount(1)
    }
    await expect(row(page, 'avatar').locator('.t-avatar')).toHaveCSS('width', '32px')
    await expect(row(page, 'avatar').locator('.t-avatar')).toHaveText('W')
    await expect(row(page, 'tag').locator('.t-cell__title .t-badge')).toHaveText('标签3')
    await expect(row(page, 'tag').locator('.t-cell__right .t-badge')).toHaveCount(0)
    await expect(page.locator('[data-widget-id="status"] [tabindex], [data-widget-id="tag"] [tabindex]')).toHaveCount(0)
})

test('edits numbers inline with a decimal keyboard and rejects values outside the accepted format', async ({ page }) => {
    await enterGallery(page)
    const field = row(page, 'number').getByRole('textbox', { name: '数字', exact: true })
    await expect(field).toHaveAttribute('inputmode', 'decimal')
    await expect(field).toHaveValue('100')
    for (const invalid of ['-1', '1000.01', '0.001', '1e2', 'Infinity']) {
        await field.fill(invalid)
        await expect(field).toHaveAttribute('aria-invalid', 'true')
        await field.press('Enter')
        await expect(field).toHaveValue('100')
    }
    await field.fill('999.25')
    await field.blur()
    await expect(field).toHaveValue('999.25')
    await field.fill('1000')
    await field.blur()
    await expect(field).toHaveValue('1000')
    await field.fill('0')
    await field.blur()
    await expect(field).toHaveValue('0')
    await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('edits text and password inline and submits multiline drafts from the sheet header', async ({ page }) => {
    await enterGallery(page)
    const singleLine = row(page, 'text').getByRole('textbox', { name: '文本输入' })
    const password = row(page, 'password')
    const input = password.locator('input[name="password"]')
    await singleLine.fill('行内文本')
    await input.fill('Demo password')
    await expect(input).toHaveAttribute('type', 'password')
    await password.getByRole('button', { name: /显示.*密码/ }).press('Enter')
    await expect(input).toHaveAttribute('type', 'text')
    await password.getByRole('button', { name: /隐藏.*密码/ }).click()
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveValue('Demo password')
    await expect(singleLine).toHaveValue('行内文本')
    const labelSize = await row(page, 'text')
        .locator('.t-cell__title-text')
        .evaluate((title) => getComputedStyle(title).fontSize)
    await expect(singleLine).toHaveCSS('font-size', labelSize)
    await expect(input).toHaveCSS('font-size', labelSize)
    for (const field of [singleLine, input, row(page, 'number').locator('input')]) {
        await expect(field).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
        await expect(field).toHaveCSS('border-top-width', '0px')
    }
    for (const field of [singleLine, input, row(page, 'number').locator('input'), row(page, 'stepper').locator('input')]) {
        await field.focus()
        await expect(field).toBeFocused()
        await expect(field).toHaveCSS('outline-style', 'none')
        await expect(field).toHaveCSS('box-shadow', 'none')
    }
    await expect(page.getByRole('dialog')).toHaveCount(0)

    const multiline = await open(page, 'textarea')
    const sheet = page.getByRole('dialog', { name: '多行文本' })
    const sheetHeight = await sheet.evaluate((element) => element.getBoundingClientRect().height / window.innerHeight)
    expect(sheetHeight).toBeCloseTo(1, 2)
    const header = sheet.getByRole('banner')
    const back = header.getByRole('button', { name: '返回' })
    const title = header.getByRole('heading', { name: '多行文本' })
    const submit = header.getByRole('button', { name: '确定' })
    expect(await back.boundingBox()).not.toBeNull()
    expect((await back.boundingBox())!.x).toBeLessThan((await title.boundingBox())!.x)
    expect((await title.boundingBox())!.x).toBeLessThan((await submit.boundingBox())!.x)
    const text = sheet.getByRole('textbox', { name: '多行文本' })
    await text.fill('丢弃的草稿')
    await back.click()
    await expect(multiline).toBeFocused()
    await multiline.press('Enter')
    await expect(text).toHaveValue('')
    const long = '长文本'.repeat(180)
    await text.fill(long)
    await expect(text).toHaveValue(long)
    await expect(text).toHaveCSS('outline-style', 'none')
    await expect(text).toHaveCSS('border-top-width', '0px')
    await expect(sheet.locator('.t-textarea--border, .t-textarea__indicator')).toHaveCount(0)
    const expandedHeight = (await text.boundingBox())!.height
    await page.evaluate(() => {
        const visual = window.visualViewport!
        Object.defineProperties(visual, {
            height: { configurable: true, value: 430 },
            offsetTop: { configurable: true, value: 16 },
        })
        visual.dispatchEvent(new Event('resize'))
    })
    await expect.poll(async () => (await sheet.boundingBox())?.height).toBe(430)
    await expect.poll(async () => (await sheet.boundingBox())?.y).toBe(16)
    expect((await text.boundingBox())!.height).toBeLessThan(expandedHeight - 200)
    await expect(text).toHaveValue(long)
    await page.evaluate(() => {
        const visual = window.visualViewport!
        Reflect.deleteProperty(visual, 'height')
        Reflect.deleteProperty(visual, 'offsetTop')
        visual.dispatchEvent(new Event('resize'))
    })
    await expect.poll(async () => (await text.boundingBox())?.height).toBeCloseTo(expandedHeight, 0)
    await submit.click()
    await expect(note(page, 'textarea')).toHaveText(long)
    await expect(multiline).toHaveCSS('height', '56px')
    await multiline.press('Enter')
    await expect(text).toHaveValue(long)
    await text.fill('不会提交')
    await page.keyboard.press('Escape')
    await expect(note(page, 'textarea')).toHaveText(long)
})

test('limits the separate multiline example to 200 characters and preserves independent values', async ({ page }) => {
    await enterGallery(page)
    await open(page, 'textarea-limited')
    const sheet = page.getByRole('dialog', { name: '多行文本（限 200 字）' })
    const text = sheet.getByRole('textbox', { name: '多行文本（限 200 字）' })
    await expect(sheet.getByText('0/200', { exact: true })).toBeVisible()
    await text.fill('字'.repeat(125))
    await expect(sheet.getByText('125/200', { exact: true })).toBeVisible()
    const limit = '字'.repeat(200)
    await text.fill(limit + '超出')
    await expect(text).toHaveValue(limit)
    await expect(sheet.getByText('200/200', { exact: true })).toBeVisible()
    await sheet.getByRole('button', { name: '确定' }).click()
    await expect(note(page, 'textarea-limited')).toHaveText(limit)
    await expect(note(page, 'textarea')).toHaveCount(0)

    await open(page, 'textarea')
    const unlimited = page.getByRole('dialog', { name: '多行文本', exact: true })
    await expect(unlimited.getByRole('textbox')).toHaveValue('')
    await expect(unlimited.locator('.t-textarea__indicator')).toHaveCount(0)
})

test('reopens the cascader after dismissing it with the overlay or close button', async ({ page }) => {
    await enterGallery(page)
    const cascade = panel(page, '.t-cascader')

    await open(page, 'cascade')
    await expect(cascade).toBeVisible()
    await panel(page, '.t-overlay').click({ position: { x: 10, y: 10 } })
    await expect(cascade).toBeHidden()
    await expect(note(page, 'cascade')).toHaveText('A / 1')

    await open(page, 'cascade')
    await expect(cascade).toBeVisible()
    await cascade.getByRole('button', { name: '取消' }).click()
    await expect(cascade).toBeHidden()

    await open(page, 'cascade')
    await expect(cascade).toBeVisible()
})

test('changes only the selected field through native choice editors', async ({ page }) => {
    await enterGallery(page)
    await open(page, 'radio')
    await expect(panel(page, '.widget-popup').locator('.t-radio__icon-circle')).toHaveCount(5)
    await expect(panel(page, '.widget-popup').locator('.t-radio__border:visible')).toHaveCount(4)
    await panel(page, '.widget-popup').getByText('选项 4', { exact: true }).click()
    await cancel(page).click()
    await expect(note(page, 'radio')).toHaveText('选项 1')
    await open(page, 'radio')
    await panel(page, '.widget-popup').getByText('选项 4', { exact: true }).click()
    await confirm(page).click()
    await expect(note(page, 'radio')).toHaveText('选项 4')

    await open(page, 'multi')
    await expect(panel(page, '.widget-popup').locator('.t-checkbox__icon-rectangle')).toHaveCount(5)
    await expect(panel(page, '.widget-popup').locator('.t-checkbox__border:visible')).toHaveCount(4)
    await panel(page, '.widget-popup').getByText('选项 3', { exact: true }).click()
    await confirm(page).click()
    await expect(note(page, 'multi')).toHaveText('已选择 3 项')
    await expect(note(page, 'radio')).toHaveText('选项 4')

    await open(page, 'cascade')
    let cascade = panel(page, '.t-cascader')
    await cascade.locator('.t-cascader__step-label').first().click()
    await cascade.getByText('B', { exact: true }).last().click()
    await page.keyboard.press('Escape')
    await expect(note(page, 'cascade')).toHaveText('A / 1')
    await open(page, 'cascade')
    cascade = panel(page, '.t-cascader')
    await cascade.locator('.t-cascader__step-label').first().click()
    await cascade.getByText('B', { exact: true }).last().click()
    await cascade.getByText('2', { exact: true }).last().click()
    await expect(note(page, 'cascade')).toHaveText('B / 2')

    await open(page, 'tree')
    const tree = panel(page, '.t-tree-select')
    await tree.getByText('B', { exact: true }).click()
    await tree.getByText('2', { exact: true }).click()
    await confirm(page).click()
    await expect(note(page, 'tree')).toHaveText('B / 2')

    const colorRow = await open(page, 'color')
    const preview = colorRow.locator('.t-cell__note .widget-color-preview')
    const saturation = panel(page, '.t-color-picker__saturation')
    await expect(preview).toHaveCSS('background-color', 'rgb(0, 82, 217)')
    const followsValue = await preview.evaluate((element) => element.previousSibling?.textContent?.trim() === '#0052D9')
    expect(followsValue).toBe(true)
    await expect(page.locator('.t-color-picker__swatches-items')).toHaveCount(0)
    await saturation.click({ position: { x: 18, y: 18 } })
    await cancel(page).click()
    await expect(note(page, 'color')).toHaveText('#0052D9')
    await expect(preview).toHaveCSS('background-color', 'rgb(0, 82, 217)')
    await open(page, 'color')
    const palette = panel(page, '.widget-popup').getByRole('group', { name: '色板' })
    await palette.press('ArrowLeft')
    await confirm(page).click()
    await expect(note(page, 'color')).toHaveText(/^#[0-9A-F]{6}$/)
    await expect(note(page, 'color')).not.toHaveText('#0052D9')
    await expect(preview).not.toHaveCSS('background-color', 'rgb(0, 82, 217)')
})

test('commits two local dates and the minute-only and duration wheels', async ({ page }) => {
    await enterGallery(page)
    await page.clock.setFixedTime(new Date('2027-08-01T12:00:00+08:00'))
    await open(page, 'date-range')
    const calendar = panel(page, '.t-calendar')
    await expect(calendar).toContainText(/2026\s*年\s*12/)
    await calendar.locator('.t-calendar__dates-item').filter({ hasText: /^17$/ }).click()
    await calendar.getByText('确定', { exact: true }).click()
    await expect(note(page, 'date-range')).toHaveText('12/15 – 12/20')
    await calendar.locator('.t-calendar__dates-item').filter({ hasText: /^23$/ }).click()
    await calendar.getByText('确定', { exact: true }).click()
    await expect(note(page, 'date-range')).toHaveText('12/17 – 12/23')

    await open(page, 'time')
    const clock = panel(page, '.t-date-time-picker')
    await expect(clock.locator('.t-picker-item')).toHaveCount(2)
    await clock.locator('.t-picker-item').last().locator('.t-picker-item__item').nth(31).click()
    await clock.getByText('确定', { exact: true }).click()
    await expect(note(page, 'time')).toHaveText('09:31')

    await open(page, 'duration')
    const wheel = panel(page, '.t-picker')
    await wheel.getByRole('button', { name: '永久', exact: true }).press('Space')
    await wheel.getByRole('button', { name: '确定', exact: true }).press('Enter')
    await expect(note(page, 'duration')).toHaveText('永久')
    await expect(note(page, 'datetime')).toHaveText('2026/12/15 09:30')
})

const txt = { name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('unit test') }
const png = { name: 'demo.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64') }

test('selects and previews files locally and releases preview URLs on exit', async ({ page }) => {
    await page.addInitScript(() => {
        const create = URL.createObjectURL.bind(URL)
        const revoke = URL.revokeObjectURL.bind(URL)
        const current = new Set<string>()
        URL.createObjectURL = (file) => {
            const url = create(file)
            current.add(url)
            document.documentElement.dataset.objectUrls = String(current.size)
            return url
        }
        URL.revokeObjectURL = (url) => {
            revoke(url)
            current.delete(url)
            document.documentElement.dataset.objectUrls = String(current.size)
        }
    })
    await enterGallery(page)
    const writes: string[] = []
    page.on('request', (request) => {
        if (!['GET', 'HEAD'].includes(request.method()) || request.url().includes('/_matrix/')) writes.push(request.url())
    })
    for (const file of [txt, txt, { ...txt, name: 'large.txt', buffer: Buffer.alloc(10 * 1024 ** 2 + 1) }]) {
        const chooser = page.waitForEvent('filechooser')
        await open(page, 'file-picker')
        await (await chooser).setFiles(file)
        await expect(note(page, 'file-picker')).toHaveText('demo.txt')
    }
    await expect(page.getByRole('alert')).toContainText('10 MiB')
    await open(page, 'file-upload')
    const upload = panel(page, '.t-upload')
    await upload.locator('input[type="file"]').setInputFiles(txt)
    await expect(upload.locator('.t-upload__list-item-name')).toHaveText('demo.txt')
    await confirm(page).click()
    await expect(note(page, 'file-upload')).toHaveText('demo.txt')

    const html = page.locator('html')
    await open(page, 'image-upload')
    await upload.locator('input[type="file"]').setInputFiles(txt)
    await expect(page.locator('.widget-popup').getByRole('alert')).toContainText('PNG')
    await upload.locator('input[type="file"]').setInputFiles([png, { ...png, name: 'second.png' }])
    await expect(upload.locator('img')).toHaveCount(2)
    await expect(html).toHaveAttribute('data-object-urls', '2')
    await cancel(page).click()
    await expect(note(page, 'image-upload')).toHaveCount(0)
    await expect(html).toHaveAttribute('data-object-urls', '0')

    await open(page, 'image-upload')
    await upload.locator('input[type="file"]').setInputFiles(png)
    await expect(upload.locator('img')).toHaveCount(1)
    await confirm(page).click()
    await expect(note(page, 'image-upload')).toHaveText('已选择 1 张')
    await open(page, 'avatar-upload')
    await upload.locator('input[type="file"]').setInputFiles(png)
    await expect(upload.locator('img')).toHaveCount(1)
    await confirm(page).click()
    await expect(note(page, 'avatar-upload')).toHaveText('demo.png')
    await open(page, 'avatar-upload')
    await expect(upload.locator('img')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(html).toHaveAttribute('data-object-urls', '0')
    expect(writes).toEqual([])
})

test('uses local actions and restores Gallery values after visiting About', async ({ page, context }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
                writeText: async (text: string) => {
                    document.documentElement.dataset.copied = text
                },
            },
        })
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined, writable: true })
    })
    await context.route('https://tdesign.tencent.com/mobile-vue/overview', (route) => route.fulfill({ body: 'TDesign documentation target' }))
    await enterGallery(page)
    const html = page.locator('html')
    await row(page, 'copy-text').getByRole('button').click()
    await expect(html).toHaveAttribute('data-copied', '@demo:example.org')
    const secret = row(page, 'secret')
    await expect(note(page, 'secret')).toHaveText('••••••')
    await secret.getByRole('button', { name: /显示/ }).press('Enter')
    await expect(note(page, 'secret')).toHaveText('DEMO-1234')
    await secret.getByRole('button', { name: /隐藏/ }).click()
    await expect(note(page, 'secret')).toHaveText('••••••')

    await (await reveal(page, 'switch')).getByRole('switch').press('Space')
    await open(page, 'navigation')
    await expect(page).toHaveURL(/\/setting\/about$/)
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
    await expect(row(page, 'switch').getByRole('switch')).toHaveAttribute('aria-checked', 'true')

    const popupEvent = context.waitForEvent('page')
    await (await reveal(page, 'external-link')).getByRole('button').click()
    const external = await popupEvent
    await expect(external).toHaveURL('https://tdesign.tencent.com/mobile-vue/overview')
    expect(await external.evaluate(() => window.opener === null)).toBe(true)
    await external.close()

    await open(page, 'action-menu')
    await panel(page, '.t-action-sheet').getByText('操作 2', { exact: true }).click()
    await expect(page.locator('.t-toast').getByText('已执行模拟操作 2')).toBeVisible()

    const downloadEvent = page.waitForEvent('download')
    await (await reveal(page, 'download')).getByRole('button').click()
    const download = await downloadEvent
    expect(download.suggestedFilename()).toBe('wematrix-demo.txt')
    const filepath = await download.path()
    expect(await readFile(filepath, 'utf8')).toBe('WeMatrix demo\n')

    await (await reveal(page, 'share')).getByRole('button').click()
    await expect(html).toHaveAttribute('data-copied', 'WeMatrix demo')
    await page.evaluate(() =>
        Object.defineProperty(navigator, 'share', {
            value: async () => {
                throw new DOMException('Cancelled', 'AbortError')
            },
        }),
    )
    await html.evaluate((element) => element.removeAttribute('data-copied'))
    await row(page, 'share').getByRole('button').click()
    await expect(html).not.toHaveAttribute('data-copied')

    await open(page, 'danger-action')
    await expect(panel(page, '.t-dialog')).toContainText('仅为演示，不会删除数据')
    await expect(confirm(page)).toHaveClass(/t-button--danger/)
    await confirm(page).click()
    await expect(page.locator('.t-toast').getByText('已确认演示危险操作')).toBeVisible()
})

test('keeps native stepper and extended controls independent from app theme', async ({ page }) => {
    await enterGallery(page)
    const stepper = row(page, 'stepper').locator('.t-stepper')
    await stepper.getByRole('button', { name: '增加' }).press('Enter')
    await expect(stepper.locator('input')).toHaveValue('11')
    await stepper.getByRole('button', { name: '增加' }).click()
    await expect(stepper.locator('input')).toHaveValue('12')
    const slider = await reveal(page, 'slider')
    const single = slider.locator('..').getByRole('slider', { name: '滑块' })
    await single.press('End')
    await expect(note(page, 'slider')).toHaveText('100%')
    await single.press('ArrowLeft')
    await expect(note(page, 'slider')).toHaveText('99%')
    const range = row(page, 'range-slider').locator('..').getByRole('slider', { name: /起点/ })
    await range.press('End')
    await expect(note(page, 'range-slider')).toHaveText('75–75')
    await expect(note(page, 'slider')).toHaveText('99%')
    await dragWithoutLabel(page, 'slider', single, '99%', -30)
    await range.press('Home')
    await dragWithoutLabel(page, 'range-slider', range, '0–75', 30)

    const segmented = row(page, 'segmented').locator('..').locator('.t-segmented')
    await expect(segmented.locator('.t-segmented__item--active')).toHaveText('跟随系统')
    await segmented.getByRole('button', { name: '深色', exact: true }).press('Space')
    await expect(segmented.locator('.t-segmented__item--active')).toHaveText('深色')
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'light')
})

async function dragWithoutLabel(page: Page, id: string, thumb: ReturnType<Page['getByRole']>, initial: string, offset: number) {
    await thumb.scrollIntoViewIfNeeded()
    const bounds = await thumb.boundingBox()
    if (!bounds) throw new Error('Slider thumb is not visible')
    const { x, y, width, height } = bounds
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    try {
        await page.mouse.move(x + width / 2 + offset, y + height / 2, { steps: 5 })
        await expect(note(page, id)).not.toHaveText(initial)
        await expect(row(page, id).locator('..').locator('.t-slider__dot-value')).toHaveCount(0)
    } finally {
        await page.mouse.up()
    }
}

const baselineIds = [
    ['readonly', 'readonly'],
    ['link', 'navigation'],
    ['switch', 'switch'],
    ['action-sheet', 'action-sheet'],
    ['picker', 'picker'],
    ['calendar', 'calendar'],
    ['datetime', 'datetime'],
    ['checkbox', 'checkbox'],
    ['input', 'text'],
    ['textarea', 'textarea'],
    ['file', 'file-picker'],
    ['confirm', 'confirm-action'],
] as const

const baselineVariants = new Set(['390-zh-CN-light', '390-zh-CN-dark', '320-zh-CN-light', '768-en-US-light', '1280-en-US-dark'])

async function geometry(page: Page, id: string) {
    return row(page, id).evaluate((el) => {
        const root = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        function part(selector: string) {
            const element = el.querySelector(selector)
            if (!element) return null
            const { x, y, width, height } = element.getBoundingClientRect()
            const { color, fontSize } = getComputedStyle(element)
            return { x: x - root.x, y: y - root.y, width, height, color, fontSize }
        }
        return {
            width: root.width,
            height: root.height,
            padding: style.padding,
            background: style.backgroundColor,
            icon: part('.t-cell__left-icon svg'),
            title: part('.t-cell__title-text'),
            note: part('.app-cell__note'),
            arrow: part('.t-cell__right .t-icon-chevron-right'),
            control: part('.t-cell__right'),
            text: el.textContent,
        }
    })
}

type Geometry = Awaited<ReturnType<typeof geometry>>

function compareRow(before: Geometry, after: Geometry, id: string) {
    expect(Math.abs(before.height - after.height), id + ' height').toBeLessThanOrEqual(2)
    expect(after.padding, id + ' padding').toBe(before.padding)
    expect(after.background, id + ' background').toBe(before.background)
    expect(after.icon, id + ' icon').toEqual(before.icon)
    expect(after.title?.x, id + ' title start').toBe(before.title?.x)
    expect(after.title?.fontSize, id + ' title size').toBe(before.title?.fontSize)
    expect(after.title?.color, id + ' title color').toBe(before.title?.color)
    expect(after.note?.fontSize, id + ' note size').toBe(before.note?.fontSize)
    expect(after.note?.color, id + ' note color').toBe(before.note?.color)
    if (before.note && after.note) {
        expect(Math.abs(before.note.x + before.note.width - after.note.x - after.note.width), id + ' note alignment').toBeLessThanOrEqual(2)
    }
    // The revised text row keeps the baseline geometry with a new inline field.
    expect(Boolean(after.arrow), id + ' arrow').toBe(id === 'input' ? false : Boolean(before.arrow))
    if (before.arrow && after.arrow) {
        expect(Math.abs(before.arrow.x - after.arrow.x), id + ' arrow position').toBeLessThanOrEqual(2)
        expect(after.arrow.color, id + ' arrow color').toBe(before.arrow.color)
    }
    if (before.control && !before.arrow) expect(after.control, id + ' inline control').toEqual(before.control)
}

async function captureVariant(page: Page, browser: string, path: string, variant: string, locale: string) {
    for (const [group, ids] of groups) {
        await reveal(page, ids[0])
        const section = page.locator(`[data-widget-group="${group}"]`)
        await expect(section).toBeVisible()
        const overflow = await section.evaluate((element) => element.scrollWidth > element.clientWidth)
        expect(overflow, group + ' horizontal overflow').toBe(false)
        await section.screenshot({ path: join(path, `group-${group}.png`), animations: 'disabled' })
        if (group === 'extended') continue
        for (const id of ids) {
            const actual = await geometry(page, id)
            expect.soft(Math.abs(actual.height - (id === 'switch' ? 60 : 56)), id).toBeLessThanOrEqual(2)
        }
    }
    await reveal(page, 'text')
    const textTitleFits = await row(page, 'text')
        .locator('.t-cell__title-text')
        .evaluate((title) => title.scrollWidth <= title.clientWidth)
    expect(textTitleFits, 'inline text title fits beside the field').toBe(true)
    const inputWidths = await row(page, 'text').evaluate((cell) => {
        const input = cell.querySelector('input')!.getBoundingClientRect()
        const title = cell.querySelector('.t-cell__title')!.getBoundingClientRect()
        return { gap: input.x - title.right, field: input.width }
    })
    expect(inputWidths.gap, 'space between the title and input').toBeGreaterThanOrEqual(12)
    expect(inputWidths.field, 'usable input width').toBeGreaterThan(100)
    const scroll = region(page)
    const { max, step } = await scroll.evaluate((el) => ({ max: el.scrollHeight - el.clientHeight, step: el.clientHeight - 115 }))
    for (let index = 0; index <= Math.ceil(max / step); index++) {
        await scroll.evaluate(async (el, y) => {
            el.scrollTop = y
            await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        }, index * step)
        await page.screenshot({ path: join(path, `page-${index + 1}.png`), animations: 'disabled' })
    }

    if (browser === 'chromium' && baselineVariants.has(variant)) {
        const metrics: Record<string, Geometry> = {}
        for (const [original, id] of baselineIds) {
            await reveal(page, id)
            metrics[original] = await geometry(page, id)
            await row(page, id).screenshot({ path: join(path, `row-${original}.png`), animations: 'disabled' })
        }
        await writeFile(join(path, 'geometry.json'), JSON.stringify(metrics, null, 2) + '\n')
        if (process.env.WIDGET_BASELINE) {
            const baseline = JSON.parse(await readFile(join(process.env.WIDGET_BASELINE, variant, 'geometry.json'), 'utf8')) as Record<string, Geometry>
            for (const [original] of baselineIds) {
                const before = baseline[original]
                const after = metrics[original]
                expect(before, original + ' baseline').toBeDefined()
                if (before && after) compareRow(before, after, original)
            }
        }

        await page.getByRole('button', { name: locale === 'zh-CN' ? '返回' : 'Back', exact: true }).click()
        await page.getByRole('button', { name: locale === 'zh-CN' ? '返回' : 'Back', exact: true }).click()
        await page.getByRole('button', { name: locale === 'zh-CN' ? '通用' : 'General', exact: true }).click()
        await page.locator('[data-setting-id]').first().waitFor()
        await page.screenshot({ path: join(path, 'general.png'), animations: 'disabled' })
    }
}

for (const [width, height] of [
    [320, 744],
    [390, 744],
    [768, 900],
    [1280, 900],
] as const) {
    for (const locale of ['zh-CN', 'en-US']) {
        for (const theme of ['light', 'dark']) {
            const variant = [width, locale, theme].join('-')

            test(`captures all Gallery groups at ${variant}`, async ({ page }, info) => {
                await page.setViewportSize({ width, height })
                await enterGallery(page, locale, theme)
                await expect(page.locator('html')).toHaveAttribute('lang', locale)
                const path = evidence(info, variant)
                await mkdir(path, { recursive: true })
                await captureVariant(page, info.project.name, path, variant, locale)
            })
        }
    }
}

test('opens every specified native editor and saves its visual evidence', async ({ page }, info) => {
    await enterGallery(page)
    const path = evidence(info, 'editors')
    await mkdir(path, { recursive: true })
    for (const [id, selector] of editors) {
        const item = await open(page, id)
        const editor = panel(page, selector)
        await expect(editor).toBeVisible()
        await page.screenshot({ path: join(path, id + '.png'), animations: 'disabled' })
        await page.keyboard.press('Escape')
        await expect(editor).toBeHidden()
        await expect(item).toBeFocused()
    }
})

test.describe('touch input', () => {
    test.use({ hasTouch: true })

    test('changes the Switch and Checkbox once per tap', async ({ page }) => {
        await enterGallery(page)
        const toggle = (await reveal(page, 'switch')).getByRole('switch')
        await toggle.tap()
        await expect(toggle).toHaveAttribute('aria-checked', 'true')
        await toggle.tap()
        await expect(toggle).toHaveAttribute('aria-checked', 'false')
        const checkbox = await reveal(page, 'checkbox')
        await checkbox.locator('.t-checkbox').tap()
        await expect(checkbox).toHaveAttribute('aria-checked', 'true')
        await checkbox.getByText('复选框', { exact: true }).tap()
        await expect(checkbox).toHaveAttribute('aria-checked', 'false')
    })
})
