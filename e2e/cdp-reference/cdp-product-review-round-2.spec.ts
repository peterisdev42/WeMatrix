import { expect, test, type Locator, type Page } from '@playwright/test'
import { evidence, events, geometry, goto, playground, reply, setup, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })

const control = (kind: string) => playground + '?section=control&control=' + kind
const details = (section: string, id: string) => playground + '?section=' + section + '&scenario=' + id
const row = (page: Page, id: string) => page.getByTestId('cdp-' + id)
const opener = (page: Page, id: string) => row(page, id).getByRole('button')
const confirm = (panel: Locator) => panel.getByRole('button', { name: 'Confirm', exact: true })
const position = (page: Page) => page.evaluate(() => ({ position: history.state.position, entry: history.state.wematrixEntry }))

test.beforeEach(async ({ page }) => {
    await setup(page)
    await goto(page, '', '?lang=en')
})

test('R2-01 records forward, back and Forward motion, and replaces old bookmarks in place', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'navigation')
    await page.goto('/me')
    const settings = await position(page)
    await page.getByText('Debug', { exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/debug$/)
    const debug = await position(page)
    expect(debug.position).toBe(settings.position + 1)
    await page.getByText('Widget Gallery', { exact: true }).click()
    await expect(page).toHaveURL(new RegExp(playground + '$'))
    const directory = await position(page)
    expect(directory.position).toBe(debug.position + 1)
    await page.getByRole('button', { name: 'Text editors', exact: true }).click()
    await page.getByTestId('text').getByRole('button').click()
    await expect(page).toHaveURL(/control=text$/)
    const forward = await position(page)
    expect(forward.position).toBe(directory.position + 1)
    expect(forward.entry).not.toBe(directory.entry)

    async function frame(direction: 'forward' | 'back') {
        const incoming = page.locator('.page-' + direction + '-enter-active').last()
        const motion = await incoming.evaluate(async (element) => {
            await new Promise(requestAnimationFrame)
            await new Promise(requestAnimationFrame)
            return { transform: getComputedStyle(element).transform, animation: getComputedStyle(element).transitionDuration }
        })
        expect(motion.animation).toBe('0.3s')
        expect(motion.transform).not.toBe('none')
        await expect(page.locator('.page-' + direction + '-leave-active[inert][aria-hidden=true]').first()).toBeAttached()
        return motion
    }
    const pushFrame = await frame('forward')
    await expect(page.locator('.page-forward-enter-active')).toHaveCount(0)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    const popFrame = await frame('back')
    expect(await position(page)).toEqual(directory)
    await expect(page.locator('.page-back-enter-active')).toHaveCount(0)
    await page.goForward()
    const forwardFrame = await frame('forward')
    expect(await position(page)).toEqual(forward)
    await expect(page.locator('.page-forward-enter-active')).toHaveCount(0)

    await page.goto(details('workflow', 'volume-preset') + '&edit=preset')
    await expect(page).toHaveURL(/control=slider$/)
    await expect(page.locator('.page-forward-enter-active, .page-back-enter-active')).toHaveCount(0)
    await capture.report({ settings, debug, directory, forward, pushFrame, popFrame, forwardFrame, replacement: await position(page) })
})

test('R2-03 reset matches Back and R2-04 textarea has a continuous inset editing surface', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'sheet-and-navbar')
    await page.goto(control('textarea'))
    const reset = page.getByRole('button', { name: 'Reset examples' })
    const back = page.getByRole('button', { name: 'Back' })
    const iconColor = (button: Locator) => button.locator('svg').evaluate((icon) => getComputedStyle(icon).color)
    expect(await iconColor(reset)).toBe(await iconColor(back))
    await capture.image(page, 'neutral-navbar')
    await opener(page, 'textarea-limit').click()
    const sheet = page.getByRole('dialog')
    const textarea = sheet.getByRole('textbox')
    await textarea.fill('Review draft '.repeat(12) + 'End here.     ')
    const measured = await geometry(sheet, { wrapper: '.t-textarea', input: 'textarea', count: '.t-textarea__indicator' })
    expect(measured.input!.x - measured.wrapper!.x).toBeGreaterThanOrEqual(12)
    expect(measured.wrapper!.right - measured.input!.right).toBeGreaterThanOrEqual(12)
    expect(measured.input!.height).toBeGreaterThan(350)
    const surfaces = await sheet.evaluate((element) => ['.cdp-textarea-sheet__body', '.t-textarea'].map((selector) => getComputedStyle(element.querySelector(selector)!).backgroundColor))
    expect(new Set(surfaces).size).toBe(1)
    await capture.image(page, 'inset-editor')
    await capture.report({ measured, surfaces })
})

test('R2-06 and R2-07 password reveal preserves continuous debounced feedback', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'validation')
    await page.goto(control('password'))
    await opener(page, 'password-validation').click()
    const dialog = page.getByRole('dialog')
    const field = dialog.locator('input')
    await expect(field).toHaveAttribute('type', 'password')
    await field.fill('12345')
    const error = dialog.getByText('Enter at least six characters', { exact: true })
    await expect(error).toBeVisible()
    await field.fill('1234')
    await expect(error).toBeVisible()
    await dialog.getByRole('button', { name: 'Show password' }).click()
    await expect(field).toHaveAttribute('type', 'text')
    await expect(field).toHaveValue('1234')
    await expect(error).toBeVisible()
    await capture.image(page, 'error-during-reveal')
    await dialog.getByRole('button', { name: 'Hide password' }).click()
    await field.fill('123456')
    await expect(error).toBeVisible()
    await expect(error).toHaveCount(0)
    await expect(field).toHaveAttribute('type', 'password')
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await opener(page, 'password-validation').click()
    await expect(field).toHaveAttribute('type', 'password')
    await expect(error).toHaveCount(0)
    expect(await writes(page)).toEqual([])
})

test('R2-13 to R2-18 uses native choice semantics, a shared populated height, and a full color picker', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'selectors')
    await page.goto(control('radio-group'))
    const empty = opener(page, 'radio-group-unselected')
    await expect(empty).toContainText('Choose')
    await empty.click()
    let panel = page.getByRole('dialog')
    await expect(confirm(panel)).toBeDisabled()
    await expect(confirm(panel)).toHaveClass(/t-button--base/)
    await expect(panel.locator('input:checked')).toHaveCount(0)
    await panel.getByRole('radio', { name: 'Manual' }).press('Space')
    await expect(confirm(panel)).toBeEnabled()
    await panel.getByRole('button', { name: 'Cancel' }).click()
    await expect(empty).toContainText('Choose')
    await opener(page, 'radio-group-colors').click()
    await expect(panel.locator('.cdp-choice-swatch')).toHaveCount(3)
    await capture.image(page, 'color-radio')
    const heights: Record<string, number> = {}
    for (const kind of ['cascader', 'tree-select']) {
        await page.goto(control(kind))
        const unavailable = row(page, kind + '-no-options').locator('.t-cell')
        await expect(unavailable).toHaveAttribute('aria-disabled', 'true')
        await expect(unavailable.locator('.t-cell__right')).toHaveCount(0)
        await unavailable.dispatchEvent('click')
        await unavailable.dispatchEvent('keydown', { key: 'Enter' })
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await opener(page, kind).click()
        panel = page.getByRole('dialog')
        await expect(panel).toBeVisible()
        await panel.evaluate((element) => Promise.allSettled(element.closest('.t-popup')?.getAnimations().map((animation) => animation.finished) ?? []))
        heights[kind] = (await panel.boundingBox())!.height
        await capture.image(page, kind)
    }
    expect(heights.cascader).toBeCloseTo(heights['tree-select']!, 0)
    await page.goto(control('action-sheet'))
    const action = opener(page, 'action-sheet')
    await action.click()
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(sheet.locator('.t-icon-check')).toHaveCount(0)
    await sheet.getByText('Manual', { exact: true }).click()
    await expect(action).toContainText('Manual')
    await page.goto(control('color-picker'))
    await opener(page, 'color-picker').click()
    panel = page.getByRole('dialog')
    await expect(panel.locator('.t-color-picker__saturation')).toBeVisible()
    await expect(panel.locator('.t-color-picker__slider').first()).toBeVisible()
    await capture.image(page, 'free-color-picker')
    await capture.report({ heights })
})

test('R2-20 standalone choice pages are searchable without losing selection and use Navbar confirm', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'independent-selection')
    await page.goto(playground)
    const selectors = page.getByRole('button', { name: 'Selectors', exact: true })
    if (await selectors.getAttribute('aria-expanded') === 'false') await selectors.click()
    const parent = await position(page)
    await page.getByTestId('workflow-multiple-selection').getByRole('button').click()
    await expect(page).toHaveURL(/scenario=multiple-selection$/)
    expect((await position(page)).position).toBe(parent.position + 1)
    const query = page.getByRole('searchbox', { name: 'Find people' }).or(page.getByRole('textbox', { name: 'Find people' }))
    await query.fill('Lee')
    await page.getByRole('checkbox', { name: /Lee/ }).click()
    await query.fill('no match')
    await expect(page.getByText('No matching members')).toBeVisible()
    await page.getByRole('button', { name: 'Clear search' }).press('Enter')
    await expect(page.getByRole('checkbox', { name: /Lee/ })).toHaveAttribute('aria-checked', 'true')
    await capture.image(page, 'multiple')
    await page.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect.poll(() => writes(page, 'selection.confirm')).toHaveLength(1)
    await reply(page, 'selection.confirm')
    await expect(page).toHaveURL(new RegExp(playground + '$'))
    expect(await position(page)).toEqual(parent)
    expect((await events(page)).find((entry) => entry.event === 'selection.confirm')?.value).toEqual(['alice', 'li'])
    await page.getByTestId('workflow-multiple-selection').getByRole('button').click()
    await expect(page.getByRole('checkbox', { name: /Lee/ })).toHaveAttribute('aria-checked', 'true')
    await page.goto(details('workflow', 'choose-recipients') + '&choose=single')
    await expect(page).toHaveURL(/scenario=single-selection$/)
    await page.getByRole('radio', { name: /Alice/ }).press('ArrowDown')
    await expect(page.getByRole('radio', { name: /Lee/ })).toHaveAttribute('aria-checked', 'true')
    await capture.image(page, 'single')
})

test('R2-21 native month buttons navigate real grids and allow a cross-month range', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'calendar')
    await page.goto(control('calendar'))
    await opener(page, 'calendar').click()
    const panel = page.getByRole('dialog')
    const title = panel.locator('.t-calendar-header__title')
    const prev = panel.getByRole('button', { name: 'Previous month' })
    const next = panel.getByRole('button', { name: 'Next month' })
    await expect(title).toContainText('December')
    await prev.press('Enter')
    await expect(title).toContainText('November')
    await expect(prev).toHaveAttribute('aria-disabled', 'true')
    await expect(panel.locator('.t-calendar__dates-item').filter({ hasText: /^31$/ })).toHaveCount(0)
    await capture.image(page, 'previous-month')
    await next.click()
    await next.click()
    await expect(title).toContainText('January')
    await expect(title).toContainText('2027')
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    await capture.image(page, 'next-month')
    await panel.getByRole('button', { name: '7', exact: true }).click()
    await confirm(panel).click()
    await expect(opener(page, 'calendar')).toContainText('2027/01/07')
    await opener(page, 'calendar-across-years').click()
    await panel.getByRole('button', { name: 'Next year' }).click()
    await expect(title).toContainText('December')
    await expect(title).toContainText('2027')
    await panel.press('Escape')
    await expect(opener(page, 'calendar-across-years')).toContainText('2026/12/11')

    await page.goto(control('date-range'))
    await opener(page, 'date-range').click()
    await panel.getByRole('button', { name: '28', exact: true }).click()
    await expect(confirm(panel)).toBeDisabled()
    await next.click()
    await panel.getByRole('button', { name: '7', exact: true }).click()
    await expect(confirm(panel)).toBeEnabled()
    await capture.image(page, 'cross-month-range')
    await confirm(panel).click()
    await expect(opener(page, 'date-range')).toContainText('2026/12/28 – 2027/01/07')
})

test('R2-05 and R2-08 align the arrow on the first line and make the checkbox indicator part of one press target', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'cell')
    await page.goto(control('textarea'))
    const retry = row(page, 'textarea-retry').locator('.t-cell')
    const parts = await geometry(retry, { label: '.t-cell__title-text', description: '.t-cell__description', note: '.t-cell__note', arrow: '.t-cell__right-icon' })
    const center = ({ y, height }: { y: number; height: number }) => y + height / 2
    expect(Math.abs(center(parts.label!) - center(parts.arrow!))).toBeLessThanOrEqual(2)
    expect(Math.abs(center(parts.label!) - center(parts.note!))).toBeLessThanOrEqual(2)
    expect(parts.description!.y).toBeGreaterThan(parts.label!.y)
    await expect(row(page, 'textarea-disabled').locator('.t-cell__right')).toHaveCount(0)
    await capture.image(page, 'first-line-arrow')
    await page.goto(control('checkbox'))
    const checkbox = row(page, 'checkbox-described').getByRole('checkbox')
    const mark = checkbox.locator('.cdp-cell__check-mark')
    await expect(checkbox.getByRole('checkbox')).toHaveCount(0)
    const target = await checkbox.locator('.t-cell__right').boundingBox()
    await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2)
    await page.mouse.down()
    await expect(checkbox).toHaveClass(/t-cell--hover/)
    expect(await mark.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
    await capture.image(page, 'checkbox-pressed')
    await page.mouse.up()
    await expect(checkbox).toHaveAttribute('aria-checked', 'true')
    await checkbox.press('Space')
    await expect(checkbox).toHaveAttribute('aria-checked', 'false')
    await capture.report({ parts })
})

test('R2-09 and R2-10 use the shared top toolbar and the same star geometry for 0, 2.5 and 5', async ({ page }, info) => {
    const capture = await evidence(info, 'round-2', 'segmented-and-rate')
    await page.goto(control('segmented'))
    const toolbar = page.getByRole('tablist')
    const card = page.locator('.t-cell-group--card').first()
    await expect(card).toBeVisible()
    expect(await toolbar.evaluate((element) => Boolean(element.closest('.t-cell, .t-cell-group')))).toBe(false)
    const barRect = await toolbar.boundingBox()
    const cardRect = await card.boundingBox()
    expect(barRect!.x).toBeCloseTo(cardRect!.x, 0)
    expect(barRect!.width).toBeCloseTo(cardRect!.width, 0)
    const entry = await position(page)
    await page.getByRole('tab', { name: 'Available' }).press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Away' })).toHaveAttribute('aria-selected', 'true')
    expect(await position(page)).toEqual(entry)
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0)
    await page.getByRole('tab', { name: 'Away' }).click()
    await capture.image(page, 'segmented-and-search')

    await page.goto(control('rate'))
    const measurements = []
    for (const [name, value, selected] of [['empty', '0', 0], ['half', '2.5', 2], ['full', '5', 5]] as const) {
        const rate = row(page, 'rate-' + name).getByRole('slider')
        await expect(rate).toHaveAttribute('aria-valuenow', value)
        const stars = rate.locator('.t-rate__icon')
        await expect(stars).toHaveCount(5)
        await expect(rate.locator('.t-rate__icon--selected')).toHaveCount(selected)
        measurements.push(await stars.evaluateAll((elements) => elements.map((element) => {
            const { x, width } = element.getBoundingClientRect()
            return { x, width }
        })))
    }
    for (const group of measurements) {
        for (let i = 1; i < group.length; i++) expect(group[i]!.x - group[i - 1]!.x - group[i - 1]!.width).toBeCloseTo(8, 0)
    }
    await capture.image(page, 'ratings')
    await capture.report({ barRect, cardRect, measurements })
})

test('R2-17 disables dynamic Widget and Form choices at their entry and restores valid selection', async ({ page }, info) => {
    await page.evaluate(async () => {
        const source = '/src/cdp/__tests__/browser-fixtures.ts'
        const { mountBrowserFixture } = await import(source)
        Reflect.set(window, 'availability', mountBrowserFixture('choice-availability'))
    })
    const mock = (mode: string) => page.evaluate((value) => Reflect.get(window, 'availability').setAvailability(value), mode)
    const entries = page.locator('[data-cdp-page="matrix-probe"] .t-cell')
    const history = await position(page)
    await expect(entries).toHaveCount(12)
    for (const mode of ['empty', 'disabled']) {
        await mock(mode)
        for (const entry of await entries.all()) {
            await expect(entry).toHaveAttribute('aria-disabled', 'true')
            await expect(entry.locator('.t-cell__right')).toHaveCount(0)
            await entry.scrollIntoViewIfNeeded()
            const target = await entry.boundingBox()
            await page.mouse.click(target!.x + target!.width / 2, target!.y + target!.height / 2)
            for (const key of ['Enter', ' ']) await entry.dispatchEvent('keydown', { key })
        }
        await expect(page.getByRole('dialog')).toHaveCount(0)
        expect(await position(page)).toEqual(history)
    }
    await mock('ready')
    for (const entry of await entries.all()) {
        await expect(entry).toHaveAttribute('tabindex', '0')
        await expect(entry.locator('.t-cell__right')).toBeVisible()
    }
    const radio = page.getByTestId('availability-radio').getByRole('button')
    await radio.press('Enter')
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('radio', { name: 'Available option' }).press('Space')
    await mock('empty')
    await expect(dialog).toHaveCount(0)
    expect(await page.evaluate(() => Reflect.get(window, 'availability').writes())).toEqual([])
    await mock('ready')
    await radio.press('Enter')
    await dialog.getByRole('radio', { name: 'Available option' }).press('Space')
    await confirm(dialog).click()
    await expect(radio).toContainText('Available option')
    expect(await page.evaluate(() => Reflect.get(window, 'availability').writes())).toEqual([0])
    const capture = await evidence(info, 'round-2', 'availability')
    await capture.report({ entries: 12, unavailableModes: ['empty', 'disabled'], writes: [0], entry: history })
})

for (const viewport of [
    { width: 320, height: 568, enlarged: true },
    { width: 430, height: 932, enlarged: false },
]) {
    test(`R2 narrow viewport selector panel controls stay reachable at ${viewport.width}px`, async ({ page }, info) => {
        await page.setViewportSize(viewport)
        if (viewport.enlarged) {
            await page.emulateMedia({ colorScheme: 'dark' })
            await page.addInitScript(() => {
                document.addEventListener('DOMContentLoaded', () => {
                    const root = document.documentElement
                    const css = getComputedStyle(root)
                    for (const name of Array.from(css).filter((key) => /^--td-(font-size|line-height)-/.test(key))) {
                        const value = Number.parseFloat(css.getPropertyValue(name))
                        if (Number.isFinite(value)) root.style.setProperty(name, value * 2 + 'px')
                    }
                })
            })
        }
        const capture = await evidence(info, 'round-2', viewport.enlarged ? '320-en-dark-200' : '430-en-light')
        const result: Record<string, unknown> = {}
        const dialog = page.getByRole('dialog')
        for (const [kind, example] of [
            ['cascader', 'cascader'],
            ['tree-select', 'tree-select'],
            ['color-picker', 'color-picker-swatches'],
            ['calendar', 'calendar'],
        ]) {
            await page.goto(control(kind!))
            await opener(page, example!).click()
            await expect(dialog).toBeInViewport({ ratio: 0.99 })
            if (kind !== 'cascader') await expect(confirm(dialog)).toBeInViewport({ ratio: 1 })
            if (kind === 'color-picker') await expect(dialog.getByText('System color presets', { exact: true })).toBeAttached()
            if (kind === 'calendar' && viewport.enlarged) {
                const lastDay = dialog.getByRole('button', { name: '31', exact: true })
                await lastDay.scrollIntoViewIfNeeded()
                await expect(lastDay).toBeInViewport({ ratio: 1 })
                await expect(confirm(dialog)).toBeInViewport({ ratio: 1 })
            }
            result[kind!] = await dialog.boundingBox()
            if (kind === 'calendar' || viewport.enlarged) await capture.image(page, kind!)
        }
        await capture.report(result)
    })
}
