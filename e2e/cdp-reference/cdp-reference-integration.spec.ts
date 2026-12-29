import { expect, test, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { focusAppearance, goto, navbarActionAppearance, playground, reply, setup, writes } from './evidence'

test.use({ actionTimeout: 9000, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })

async function inspectCards(page: Page) {
    return page.locator('.t-cell:visible').evaluateAll((cells) => cells.flatMap((cell) => {
        const transparent = 'rgba(0, 0, 0, 0)'
        const backdrop = (element: Element | null, x: number, y: number, stop?: Element | null) => {
            for (let node = element; node && node !== stop; node = node.parentElement) {
                const bounds = node.getBoundingClientRect()
                const color = getComputedStyle(node).backgroundColor
                if (x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom && color !== transparent) return color
            }
            return transparent
        }
        const card = cell.closest('.t-cell-group')
        const row = cell.getBoundingClientRect()
        const violations: string[] = []
        if (!card) violations.push('missing native CellGroup')
        else {
            const bounds = card.getBoundingClientRect()
            const css = getComputedStyle(card)
            if (!card.classList.contains('t-cell-group--card')) violations.push('full-width CellGroup')
            if ([css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomLeftRadius, css.borderBottomRightRadius].some((radius) => parseFloat(radius) <= 0)) violations.push('missing Card corners')
            if (row.left < bounds.left - 1 || row.right > bounds.right + 1) violations.push('row exceeds Card')
            if (css.overflowX !== 'hidden' && css.overflowX !== 'clip') violations.push('Card does not clip its children')
            const middle = row.top + row.height / 2
            const cardSurface = backdrop(cell, row.left + row.width / 2, middle, card.parentElement)
            if (cardSurface === transparent) violations.push('missing Card surface')
            const overlay = cell.closest('.t-dialog, .t-popup__content')
            const popup = cell.closest('.cdp-selector--choices, .cdp-upload-editor, .cdp-textarea-sheet__body, .reference-sheet')
            const content = popup ?? (!overlay && cell.closest('.reference-list, .cdp-content, .cdp-page'))
            if (popup?.classList.contains('cdp-textarea-sheet__body')) {
                const textarea = popup.querySelector('textarea')
                if (textarea) {
                    const editor = textarea.getBoundingClientRect()
                    if (editor.left - bounds.left < 15 || bounds.right - editor.right < 15) violations.push('missing editor content inset')
                    if (getComputedStyle(popup.querySelector('.t-textarea')!).backgroundColor !== getComputedStyle(popup).backgroundColor) violations.push('discontinuous Sheet surface')
                }
            } else if (content) {
                const region = content.getBoundingClientRect()
                if (bounds.left - region.left < 15 || region.right - bounds.right < 15) violations.push('missing Card side gutters')
                const left = backdrop(card.parentElement, bounds.left - 2, middle)
                const right = backdrop(card.parentElement, bounds.right + 2, middle)
                if (left === cardSurface || right === cardSurface) violations.push('outer background masks Card gutters')
            }
        }
        return violations.length ? [{ text: cell.textContent?.trim().slice(0, 90), violations }] : []
    }))
}

for (const review of [
    { id: '390-zh-light', locale: '', width: 390, height: 844 },
    { id: '320-en-dark-200', locale: '?lang=en&theme=dark', width: 320, height: 568 },
]) {
    test('B05 audits every directory destination and captures its Cards at ' + review.id, async ({ page }) => {
        test.setTimeout(180_000)
        await page.setViewportSize({ width: review.width, height: review.height })
        const errors = await setup(page)
        if (review.id.endsWith('200')) {
            await page.addInitScript(() => {
                document.addEventListener('DOMContentLoaded', () => {
                    const root = document.documentElement
                    const css = getComputedStyle(root)
                    for (const key of Array.from(css).filter((name) => /^--td-(font-size|line-height)-/.test(name))) {
                        const value = parseFloat(css.getPropertyValue(key))
                        if (Number.isFinite(value)) root.style.setProperty(key, value * 2 + 'px')
                    }
                })
            })
        }
        await goto(page, '', review.locale)
        await page.goto('/setting/debug')
        await page.getByText(/^(控件展示|Widget Gallery)$/i).click({ timeout: 10000 })
        await expect(page).toHaveURL(new RegExp(playground + '$'))
        const directory = resolve(process.env.CDP_REFERENCE_EVIDENCE ?? 'artifacts/cdp-reference/evidence', 'directory', review.id)
        await mkdir(directory, { recursive: true })
        await expect(page.locator('.cdp-list__disclosure')).toHaveCount(10)
        const groups = await page.locator('.cdp-list__disclosure').evaluateAll((items) => items.map((item) => item.closest('[data-cdp-block]')!.getAttribute('data-cdp-block')!))
        const routes = new Set<string>()
        const observations: { id: string; group: string; path: string; cells: number }[] = []
        const issues: Record<string, unknown>[] = []
        for (const group of groups) {
            const block = page.locator('[data-cdp-block="' + group + '"]')
            const disclosure = block.locator('.t-collapse-panel__header').first()
            if ((await disclosure.getAttribute('aria-expanded')) === 'false') await disclosure.press('Space')
            const ids = await block.locator('[data-cdp-widget]').evaluateAll((items) => items.map((item) => item.getAttribute('data-cdp-widget')!))
            expect(ids.length, group).toBeGreaterThan(0)
            for (const id of ids) {
                await page.getByTestId(id).getByRole('button').click({ timeout: 9000 })
                await expect(page).not.toHaveURL(new RegExp(playground + '$'))
                const path = new URL(page.url()).search
                const flow = new URLSearchParams(path).get('section') === 'workflow'
                const sheet = id === 'form-sheet'
                const view = sheet
                    ? page.locator('.cdp-textarea-sheet:visible')
                    : flow
                        ? page.locator('.cdp-page[data-cdp-page="' + id.slice('workflow-'.length) + '"]:not([inert]) :is(.reference-page, .cdp-selection-page)')
                        : page.locator('.cdp-page:not([inert]) main.cdp-content').last()
                await expect(view).toBeVisible()
                await expect(view.locator('.t-cell:visible').first()).toBeVisible()
                await expect(page.locator('.cdp-list__disclosure:visible')).toHaveCount(0)
                await expect(page.locator('.app-window > [inert]')).toHaveCount(0)
                expect(routes.has(path), id + ' duplicate ' + path).toBe(false)
                routes.add(path)
                await expect(page.locator('.page-forward-leave-active')).toHaveCount(0)
                const cells = await view.locator('.t-cell:visible').count()
                observations.push({ id, group, path, cells })
                for (const issue of await inspectCards(page)) issues.push({ id, ...issue })
                if (id === 'segmented') await expect(page.locator('[data-cdp-block="device-members"] .cdp-widget').first()).toBeVisible()
                await page.screenshot({ path: resolve(directory, id + '.png'), animations: 'disabled' })
                const back = page.getByRole('button', { name: sheet ? (review.locale ? 'Cancel' : '取消') : (review.locale ? 'Back' : '返回'), exact: true })
                await back.click()
                await expect(page).toHaveURL(new RegExp(playground + '$'))
            }
        }
        await writeFile(resolve(directory, 'measurements.json'), JSON.stringify({ observations, issues }, null, 2) + '\n')
        expect(observations.filter(({ path }) => path.startsWith('?section=control&'))).toHaveLength(39)
        expect(observations.filter(({ path }) => path.startsWith('?section=control-form&'))).toHaveLength(2)
        expect(issues).toEqual([])
        expect(errors).toEqual([])
    })
}

test('B05 detects an opaque Form masking a correctly inset Card', async ({ page }) => {
    await setup(page)
    await goto(page, 'r03')
    await expect(page.getByRole('textbox', { name: '昵称' })).toBeVisible()
    await expect.poll(() => inspectCards(page)).toEqual([])
    const form = page.locator('main .t-form')
    const card = form.locator('.t-cell-group--card').first()
    const geometry = await card.boundingBox()
    const evidence = resolve(process.env.CDP_REFERENCE_EVIDENCE ?? 'artifacts/cdp-reference/evidence', 'card-gutter')
    await mkdir(evidence, { recursive: true })
    await page.screenshot({ path: resolve(evidence, 'correct.png') })
    await form.evaluate((node) => (node as HTMLElement).style.backgroundColor = 'var(--td-bg-color-container)')
    expect(await card.boundingBox()).toEqual(geometry)
    await expect.poll(() => inspectCards(page)).toContainEqual(expect.objectContaining({ violations: expect.arrayContaining(['outer background masks Card gutters']) }))
    await page.screenshot({ path: resolve(evidence, 'masked.png') })
    await form.evaluate((node) => (node as HTMLElement).style.removeProperty('background-color'))
    await expect.poll(() => inspectCards(page)).toEqual([])
})

test('B02–B04 keep automatic and touch focus borderless, with a keyboard cue in Search and Sheet', async ({ page }) => {
    const errors = await setup(page)
    await goto(page, 'r09?choose=multi')
    const search = page.locator('.cdp-search input')
    await search.tap()
    expect(await focusAppearance(search)).toEqual({ focused: true, editorFrame: false, wrapperFocus: false })
    await search.fill('张')
    const clear = page.locator('.cdp-search .t-search__clear')
    await search.press('Tab')
    await expect(clear).toBeFocused()
    await clear.press('Shift+Tab')
    await expect(search).toBeFocused()
    expect(await focusAppearance(search)).toEqual({ focused: true, editorFrame: false, wrapperFocus: true })
    await search.tap()
    expect(await focusAppearance(search)).toEqual({ focused: true, editorFrame: false, wrapperFocus: false })

    await goto(page, 'r06')
    await page.getByRole('button', { name: /^房间简介/ }).first().click()
    const textarea = page.getByRole('textbox', { name: '房间简介' })
    await expect(textarea).toBeFocused()
    expect(await focusAppearance(textarea)).toEqual({ focused: true, editorFrame: false, wrapperFocus: false })
    expect(await inspectCards(page)).toEqual([])
    await textarea.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(textarea).toBeFocused()
    expect(await focusAppearance(textarea)).toEqual({ focused: true, editorFrame: false, wrapperFocus: true })
    expect(errors).toEqual([])
})

test('B06 detects a full-width row, a pointer focus frame and a missing keyboard cue', async ({ page }) => {
    await setup(page)
    await goto(page, 'r03')
    const field = page.getByRole('textbox', { name: '昵称' })
    await expect(field).toBeVisible()
    expect(await inspectCards(page)).toEqual([])
    const group = page.locator('.t-cell-group--card').first()
    await group.evaluate((node) => node.classList.remove('t-cell-group--card'))
    expect(await inspectCards(page)).toContainEqual(expect.objectContaining({ violations: expect.arrayContaining(['full-width CellGroup', 'missing Card corners']) }))
    await page.locator('.t-cell-group').first().evaluate((node) => node.classList.add('t-cell-group--card'))
    await field.tap()
    const focusFrame = await page.addStyleTag({ content: 'main input:focus { outline: 2px solid blue !important; }' })
    expect((await focusAppearance(field)).editorFrame).toBe(true)
    await focusFrame.evaluate((node) => node.remove())
    await page.getByRole('button', { name: '返回' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: '注册', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(field).toBeFocused()
    expect((await focusAppearance(field)).wrapperFocus).toBe(true)
    await page.addStyleTag({ content: '[data-cdp-keyboard-focus] { outline: none !important; }' })
    expect((await focusAppearance(field)).wrapperFocus).toBe(false)

    await goto(page, 'r05')
    await page.getByRole('textbox', { name: '昵称' }).fill('示例房间')
    const create = page.getByRole('button', { name: '创建', exact: true })
    await create.click()
    await expect.poll(async () => (await writes(page, 'create-room')).length).toBe(1)
    expect((await navbarActionAppearance(create)).labels).toEqual([])
    const duplicate = await page.addStyleTag({ content: '.cdp-navbar-action[aria-busy=true] .t-button__content { visibility: visible !important; }' })
    const invalid = await navbarActionAppearance(create)
    expect(invalid.labels).toEqual(['创建'])
    expect(invalid.spinners).toHaveLength(1)
    await duplicate.evaluate((node) => node.remove())
    await reply(page, 'create-room')
    await expect(page.getByText('房间已创建')).toBeVisible()
    expect(await inspectCards(page)).toEqual([])
})

test('P04 switches member views with isolated queries and retries a paginated Card', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 520 })
    const errors = await setup(page)
    await goto(page, '', '?lang=en')
    await page.goto(playground + '?section=field&control=segmented')
    await expect(page).toHaveURL(/section=control&control=segmented$/)
    const status = page.getByRole('tablist', { name: 'Member status' })
    const online = status.getByRole('tab', { name: 'Available' })
    const away = status.getByRole('tab', { name: 'Away' })
    const restricted = status.getByRole('tab', { name: 'Restricted' })
    const search = page.getByRole('searchbox', { name: 'Search members' })
    const entries = await page.evaluate(() => history.length)
    await search.fill('Ari')
    await online.press('ArrowRight')
    await expect(away).toBeFocused()
    await expect(away).toHaveAttribute('aria-selected', 'true')
    await expect(search).toHaveValue('')
    await expect(page.getByText('Mina', { exact: true })).toBeVisible()
    await search.fill('does not exist')
    await expect(page.getByText('No matching results', { exact: true }).first()).toBeVisible()
    await restricted.click()
    await expect(page.getByText('Member list unavailable', { exact: false })).toBeVisible()
    await online.click()
    await expect(search).toHaveValue('Ari')
    await expect(page.getByText('Ari', { exact: true })).toBeVisible()
    await search.fill('')
    const device = page.locator('[data-cdp-block="device-members"]')
    await expect(device.locator('.t-cell')).toHaveCount(6)
    await device.locator('.t-list__loading--wrapper').evaluate((footer) => {
        const viewport = footer.closest('.cdp-content')
        viewport?.scrollBy(0, footer.getBoundingClientRect().top - viewport.getBoundingClientRect().bottom + 30)
    })
    const retry = device.getByRole('button', { name: /try again/i })
    await expect(retry).toBeVisible()
    await retry.click()
    await expect(device.locator('.t-cell')).toHaveCount(12)
    expect(await inspectCards(page)).toEqual([])
    expect(await page.evaluate(() => history.length)).toBe(entries)
    expect(errors).toEqual([])
})
