import { expect, test } from '@playwright/test'
import { events, evidence, geometry, goto, reply, setup, showcase, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, actionTimeout: 5000 })

const sizes = [
    { width: 320, height: 568 },
    { width: 430, height: 932 },
]

for (const size of sizes) {
    test(`R02, R04, R05 and R06 geometry at ${size.width}px`, async ({ page, browser }, info) => {
        await page.setViewportSize(size)
        const errors = await setup(page)
        const variant = size.width + '-zh-light'
        const dialog = await evidence(info, 'R02', variant)
        await goto(page, 'r02')
        await page.getByTestId('cdp-text-retry').getByRole('button').click()
        await expect(page.getByRole('heading', { name: '昵称' })).toHaveCount(1)
        const input = page.getByRole('textbox', { name: '昵称', exact: true })
        await input.fill('很长的昵称'.repeat(10))
        await input.press('Enter')
        const alert = page.locator('.t-form__item-extra')
        await expect(alert).toContainText('昵称不能超过 32 个字符')
        await dialog.image(page, 'target')
        const editor = await geometry(page.getByRole('dialog', { name: '昵称' }), { dialog: ':self', input: 'input', error: '.t-form__item-extra' })
        expect(editor.dialog!.width).toBeLessThanOrEqual(size.width - 32)
        expect(editor.error!.x).toBeCloseTo(editor.input!.x, 0)
        expect(editor.error!.y).toBeGreaterThan(editor.input!.y + editor.input!.height)
        const dialogLog = await events(page)
        await goto(page, 'native/r02')
        await page.getByRole('button', { name: '修改昵称' }).click()
        await dialog.image(page, 'native')
        await dialog.report({ browser: browser.version(), editor, log: dialogLog })

        const slider = await evidence(info, 'R04', variant)
        await goto(page, 'r04')
        const sliderRow = page.getByTestId('cdp-slider-retry').locator('.cdp-cell')
        const thumb = sliderRow.getByRole('slider')
        const metrics = { cell: ':self', rail: '.t-slider', bar: '.t-slider__bar' }
        const original = await geometry(sliderRow, metrics)
        await thumb.press('Home')
        await expect.poll(async () => (await writes(page, 'volume')).length).toBe(1)
        await reply(page, 'volume')
        for (let i = 1; i <= 9; i++) {
            await thumb.press('ArrowRight')
            await expect.poll(async () => (await writes(page, 'volume')).length).toBe(i + 1)
            await reply(page, 'volume')
        }
        await expect(thumb).toHaveAttribute('aria-valuenow', '9')
        await slider.image(page, 'target-9')
        const short = await geometry(sliderRow, metrics)
        await thumb.press('End')
        await expect.poll(async () => (await writes(page, 'volume')).length).toBe(11)
        await reply(page, 'volume')
        await expect(thumb).toHaveAttribute('aria-valuenow', '100')
        await slider.image(page, 'target-100')
        const long = await geometry(sliderRow, metrics)
        await showcase(page, 'range-slider')
        const rangeRow = page.getByTestId('cdp-range-slider-retry').locator('.cdp-cell')
        const lower = rangeRow.getByRole('slider').first()
        const upper = rangeRow.getByRole('slider').last()
        const range = await geometry(rangeRow, metrics)
        await upper.press('End')
        await expect.poll(async () => (await writes(page, 'range')).length).toBe(1)
        await reply(page, 'range')
        await lower.press('Home')
        await expect.poll(async () => (await writes(page, 'range')).length).toBe(2)
        await reply(page, 'range')
        await expect(lower).toHaveAttribute('aria-valuenow', '0')
        const wideRange = await geometry(rangeRow, metrics)
        for (const result of [original, short, long, range, wideRange]) {
            expect(Math.abs(result.rail!.x - result.cell!.x - result.cell!.leftPadding)).toBeLessThanOrEqual(1)
            expect(Math.abs(result.rail!.right - result.cell!.right + result.cell!.rightPadding)).toBeLessThanOrEqual(1)
            expect(result.rail!.width).toBe(original.rail!.width)
        }
        const sliderLog = await events(page)
        await goto(page, 'native/r04')
        const native = await geometry(page.locator('.native-slider').first(), metrics)
        await slider.image(page, 'native')
        for (const key of ['x', 'right'] as const) expect(Math.abs(native.bar![key] - original.bar![key])).toBeLessThanOrEqual(1)
        await slider.report({ original, short, long, range, wideRange, native, log: sliderLog })

        const form = await evidence(info, 'R05', variant)
        await goto(page, 'r05')
        await page.getByRole('button', { name: '创建' }).click()
        await expect(alert).toHaveText('昵称不能为空')
        await expect(input).toBeFocused()
        await form.image(page, 'target')
        const formDimensions = await geometry(page.locator('.t-form'), { error: '.t-form__item-extra', input: 'input', cell: '.t-cell' })
        expect(formDimensions.error!.x + formDimensions.error!.leftPadding).toBeCloseTo(formDimensions.cell!.x + formDimensions.cell!.leftPadding, 0)
        expect(formDimensions.error!.width).toBeGreaterThan(formDimensions.input!.width)
        await goto(page, 'native/r05')
        await page.getByRole('button', { name: '创建' }).click()
        await expect(alert).toHaveText('昵称不能为空')
        await form.image(page, 'native')
        const formNative = await geometry(page.locator('.t-form'), { error: '.t-form__item-extra', input: 'input' })
        expect(editor.error!.font).toBe(formNative.error!.font)
        expect(editor.error!.color).toBe(formNative.error!.color)
        expect(editor.error!.lineHeight).toBe(formNative.error!.lineHeight)
        await form.report({ formDimensions, formNative })

        const sheet = await evidence(info, 'R06', variant)
        await goto(page, 'r06')
        await page.getByTestId('cdp-textarea-retry').getByRole('button').click()
        const textarea = page.getByRole('textbox', { name: '房间简介' })
        await textarea.fill('')
        await page.getByRole('button', { name: '确认', exact: true }).click()
        await expect(alert).toHaveText('请输入房间简介')
        const sheetDimensions = await geometry(page.locator('.cdp-textarea-sheet'), { editor: 'textarea', error: '.t-form__item-extra' })
        expect(sheetDimensions.editor!.x).toBeCloseTo(sheetDimensions.error!.x + sheetDimensions.error!.leftPadding, 0)
        await sheet.image(page, 'target')
        await sheet.report({ sheetDimensions })
        expect(errors).toEqual([])
    })
}

test('English and dark theme with 200% text tokens', async ({ page }, info) => {
    const errors = await setup(page)
    await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
            const root = document.documentElement
            const styles = getComputedStyle(root)
            const keys = Array.from(styles).filter((key) => /^--td-(font-size|line-height)-/.test(key))
            const values = keys.map((key) => [key, Number.parseFloat(styles.getPropertyValue(key))] as const)
            for (const [key, value] of values) {
                if (Number.isFinite(value)) root.style.setProperty(key, value * 2 + 'px')
            }
        })
    })
    for (const sample of ['r01', 'r02', 'r03', 'r04', 'r05', 'r06', 'r07', 'r08', 'r09', 'r10']) {
        await goto(page, sample, '?lang=en&theme=dark')
        const list = page.locator(['r02', 'r04', 'r06', 'r07', 'r08'].includes(sample) ? '.cdp-list' : sample === 'r09' ? '.cdp-selection-content' : '.reference-list:visible')
        await expect(list).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
        await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')
        await expect.poll(() => list.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
        if (!['r01', 'r02', 'r04', 'r05'].includes(sample)) continue
        if (sample === 'r02')
            await page.getByTestId('cdp-text').getByRole('button').click()
        if (sample === 'r05') await page.getByRole('button', { name: 'Create' }).click()
        if (sample === 'r05') {
            const nav = await geometry(page.locator('.t-navbar__content'), { title: '.t-navbar__center-title', action: '.t-navbar__right button' })
            expect(nav.title!.right).toBeLessThanOrEqual(nav.action!.x)
        }
        const images = await evidence(info, sample.toUpperCase(), '390-en-dark-200')
        await images.image(page, 'target')
        await images.report({ geometry: await geometry(page.locator('main'), { main: ':self', list: '.reference-list, .cdp-list', title: '.t-cell__title-text', nav: '.reference-nav' }) })
    }
    expect(errors).toEqual([])
})
