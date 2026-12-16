import { expect, test, type Locator, type Page } from '@playwright/test'

import { specPlaygroundFamilies } from '../src/cdp/__tests__/playground-oracle'

const url = '/setting/debug/widgets'
const open = (page: Page, section: string, scenario?: string) => page.goto(`${url}?section=${section}${scenario ? '&scenario=' + scenario : ''}`)

async function mountProbe(page: Page, name: string, kind?: string) {
    await page.goto(url)
    await page.evaluate(
        async ({ name, kind }) => {
            const modulePath = '/src/cdp/__tests__/browser-fixtures.ts'
            const { mountBrowserFixture } = await import(modulePath)
            Object.assign(window, { cdpProbe: mountBrowserFixture(name, kind) })
        },
        { name, kind },
    )
}

function finishProbe(page: Page) {
    return page.evaluate(() => Reflect.get(window, 'cdpProbe').finish())
}

async function scrollToBlockEnd(block: Locator) {
    await block.locator('.t-list__loading--wrapper').evaluate((footer) => {
        const viewport = footer.closest('.cdp-content')
        if (!(viewport instanceof HTMLElement)) throw new Error('Missing scroll container')
        viewport.scrollBy({ top: footer.getBoundingClientRect().top - viewport.getBoundingClientRect().bottom + 24 })
    })
}

async function swipeLeft(cell: Locator, ending: 'touchend' | 'touchcancel') {
    await cell.evaluate((target, end) => {
        const { x, y, width, height } = target.getBoundingClientRect()
        const touches = (type: string, clientX: number) => {
            const touch = new Touch({ identifier: 1, target, clientX, clientY: y + height / 2 })
            target.dispatchEvent(
                new TouchEvent(type, {
                    bubbles: true,
                    cancelable: true,
                    touches: type === 'touchstart' || type === 'touchmove' ? [touch] : [],
                    changedTouches: [touch],
                }),
            )
        }
        touches('touchstart', x + width - 10)
        touches('touchmove', x + 10)
        touches(end, x + 10)
    }, ending)
}

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        if (!localStorage.getItem('wematrix.locale')) localStorage.setItem('wematrix.locale', 'en-US')
    })
    await page.goto('/login')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.locator('input[type=password]').fill('sample')
    await page.getByRole('button', { name: /sign in|log in/i }).click()
    await expect(page).toHaveURL(/\/message$/)
})

test('retains the debug entry, seven categories, canonical links and multilevel Back', async ({ page }) => {
    await page.goto('/setting/debug')
    await page.getByText(/widget gallery|widget showcase|control gallery/i).click()
    await expect(page).toHaveURL(new RegExp(url + '$'))
    await page.getByRole('button', { name: 'Widget Catalog' }).click()
    await expect(page.locator('[data-cdp-block="widget-categories"] [data-cdp-widget]')).toHaveCount(7)
    await page.getByRole('button', { name: 'Information', exact: true }).click()
    await expect(page).toHaveURL(/section=category&scenario=information$/)
    await page.getByRole('button', { name: 'Tags', exact: true }).click()
    await expect(page).toHaveURL(/section=family&scenario=tag$/)
    await expect(page.getByRole('button', { name: 'Reset example' })).toHaveCount(0)
    for (const target of [/section=category&scenario=information$/, /section=widgets$/, /widgets$/, /setting\/debug$/]) {
        await page.getByRole('button', { name: 'Back', exact: true }).click()
        await expect(page).toHaveURL(target)
    }
    await open(page, 'information')
    await expect(page).toHaveURL(/section=category&scenario=information$/)
    for (const obsolete of ['input-selection', 'file-action-form']) {
        await open(page, obsolete)
        await expect(page).toHaveURL(/section=widgets$/)
    }
    await open(page, 'widget', 'unknown-widget')
    await expect(page).toHaveURL(/section=widgets$/)
})
test('scrolls to load independent native lists', async ({ page }) => {
    await open(page, 'list', 'mixed')
    const left = page.locator('[data-cdp-block="Remote A"]')
    const right = page.locator('[data-cdp-block="Remote B"]')
    await expect(page.getByText('Available while loading').first()).toBeVisible()
    await expect(left.getByText('Remote A first a')).toBeVisible()
    await expect(right.getByText('Remote B first a')).toBeVisible()
    await expect(left.getByRole('button', { name: 'Load more' })).toHaveCount(0)
    await expect(left.locator('[data-cdp-widget]')).toHaveCount(20)
    await scrollToBlockEnd(left)
    const loadIcon = left.locator('.t-list__loading--wrapper .t-loading__gradient')
    await expect(loadIcon).toBeVisible()
    await expect(loadIcon).toHaveCSS('animation-name', 't-spin')
    expect(await loadIcon.evaluate((node) => getComputedStyle(node).maskImage)).toContain('data:image/svg+xml')
    await expect(left.getByText('Remote A first a')).toBeVisible()
    await expect(left.getByText('Remote A second a')).toBeVisible()
    await expect(right.getByText('Remote B second a')).toHaveCount(0)
    await scrollToBlockEnd(right)
    await expect(right.getByText('Remote B second a')).toBeVisible()
})

test('pulls down with native resistance and refreshes all remote blocks from the first page', async ({ page }) => {
    await open(page, 'list', 'refresh')
    const left = page.locator('[data-cdp-block="Remote A"]')
    const right = page.locator('[data-cdp-block="Remote B"]')
    await expect(left.getByText('Remote A first a')).toBeVisible()
    await expect(right.getByText('Remote B first a')).toBeVisible()
    await scrollToBlockEnd(left)
    await expect(left.getByText('Remote A second a')).toBeVisible()
    await page.locator('.cdp-content').evaluate((element) => {
        element.scrollTop = 0
    })
    const track = page.locator('.t-pull-down-refresh__track')
    const gesture = (type: string, y: number) =>
        track.evaluate(
            (target, { type, y }) => {
                const touch = new Touch({ target, identifier: 1, clientX: 110, clientY: y })
                target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }))
            },
            { type, y },
        )
    await gesture('touchstart', 100)
    await gesture('touchmove', 275)
    await expect(track.getByText('Release to refresh')).toBeInViewport()
    const shift = await track.evaluate((node) => new DOMMatrixReadOnly(getComputedStyle(node).transform).m42)
    expect(shift).toBeGreaterThan(0)
    expect(shift).toBeLessThan(175)
    await gesture('touchend', 275)
    await expect(track.getByText('Refreshing')).toBeInViewport()
    await expect(left.getByText('Remote A second a')).toBeVisible()
    await expect(left.getByText('Remote A second a')).toHaveCount(0)
    await expect(left.getByText('Remote A refreshed a')).toBeVisible()
    await expect(right.getByText('Remote B refreshed a')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Refresh' })).toHaveCount(0)
})

test('returns from List examples to the List menu and demonstrates native manual pagination separately', async ({ page }) => {
    await page.goto(url)
    await page.getByRole('button', { name: 'List', exact: true }).click()
    await page.getByRole('button', { name: 'Grouped', exact: true }).click()
    await expect(page.locator('.t-cell-group--card')).toHaveCount(3)
    await expect(page.locator('[data-cdp-widget]')).toHaveCount(24)
    await page.goBack()
    await expect(page).toHaveURL(/section=list$/)
    await page.getByRole('button', { name: 'Manual pagination', exact: true }).click()
    const block = page.locator('[data-cdp-block="Remote A"]')
    const load = block.getByRole('button', { name: 'Load more' })
    await load.focus()
    await expect(block.locator('[data-cdp-widget]')).toHaveCount(20)
    await load.press('Enter')
    await expect(block.locator('[data-cdp-widget]')).toHaveCount(40)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/section=list$/)
})

test('loads another automatic page when the first page cannot scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1600 })
    await open(page, 'list', 'paginated')
    const block = page.locator('[data-cdp-block="Remote A"]')
    await expect(block.locator('[data-cdp-widget]')).toHaveCount(40)
    await expect(block.getByRole('button', { name: 'Load more' })).toHaveCount(0)
})

test('shows initial and pagination errors, retries, and resolves an empty source', async ({ page }) => {
    await open(page, 'list', 'initial-error')
    const initialMessage = page.getByText('Could not load content')
    const retry = page.getByRole('button', { name: 'Try again' })
    const rect = (element: Element) => element.getBoundingClientRect().toJSON() as { x: number; y: number; width: number; height: number }
    await expect(initialMessage).toBeVisible()
    const initialText = await initialMessage.evaluate(rect)
    const initialButton = await retry.evaluate(rect)
    expect(initialButton.y - initialText.y - initialText.height).toBeGreaterThanOrEqual(8)
    expect(initialButton.x + initialButton.width / 2).toBeCloseTo(initialText.x + initialText.width / 2, 0)
    await retry.click()
    await expect(page.getByText('Remote A first a')).toBeVisible()
    await open(page, 'list', 'pagination-error')
    const block = page.locator('[data-cdp-block="Remote A"]')
    await expect(block.getByText('Remote A first a')).toBeVisible()
    await scrollToBlockEnd(block)
    const footer = block.locator('.t-list__loading--wrapper')
    const footerRetry = footer.getByRole('button', { name: 'Could not load more. Try again' })
    await expect(footerRetry).toHaveClass(/t-button--text/)
    await expect(block.locator('.t-empty')).toHaveCount(0)
    await expect(page.getByText('Remote A first a')).toBeVisible()
    await footerRetry.click()
    await expect(page.getByText('Remote A second a')).toBeVisible()
    await open(page, 'list', 'empty')
    await expect(page.locator('.t-empty')).toContainText('Nothing to show')
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0)
    await open(page, 'list', 'retry')
    await expect(page.locator('.t-empty[role=alert]')).toContainText('Could not load content')
    await retry.click()
    await expect(page.locator('.cdp-skeleton')).toBeVisible()
    await expect(page.locator('.t-empty[role=alert]')).toContainText('Could not load content')
    await retry.click()
    await expect(page.getByText('Remote A first a')).toBeVisible()
})

test('uses a native Input Dialog and only saves a confirmed draft', async ({ page }) => {
    await open(page, 'widget', 'text')
    const row = page.getByTestId('cdp-text')
    await row.getByRole('button').click()
    const dialog = page.locator('.t-dialog:visible')
    await expect(dialog.locator('.t-input')).toBeVisible()
    await dialog.locator('input').fill('Canceled edit')
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(row).toContainText('Example')
    await row.getByRole('button').click()
    await dialog.locator('input').fill('Saved edit')
    await dialog.getByRole('button', { name: 'Confirm' }).click()
    await expect(row).toContainText('Saved edit')
    await page.getByTestId('cdp-text-with-editor-description').getByRole('button').click()
    await expect(dialog.getByText('Editor description')).toBeVisible()
})

test('demonstrates Input cancel, invalid numbers and shared write failure with preserved drafts', async ({ page }) => {
    await open(page, 'family', 'input')
    const dialog = page.locator('.t-dialog:visible')
    const input = dialog.locator('input')
    const confirm = dialog.getByRole('button', { name: 'Confirm', exact: true })
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
    const password = page.getByTestId('cdp-password')
    await expect(password).not.toContainText('demo-password')
    await password.getByRole('button').click()
    await expect(input).toHaveAttribute('type', 'password')
    await input.fill('Discarded')
    await cancel.click()
    await password.getByRole('button').click()
    await expect(input).toHaveValue('demo-password')
    await cancel.click()

    const number = page.getByTestId('cdp-number')
    await number.getByRole('button').click()
    await expect(input).toHaveAttribute('type', 'number')
    await input.fill('11')
    await confirm.click()
    await expect(dialog.getByRole('alert')).toBeVisible()
    await expect(dialog.locator('[role=alert] + .t-input')).toBeVisible()
    await expect(input).toBeFocused()
    await input.fill('9')
    await confirm.click()
    await expect(number.locator('.t-cell__note')).toHaveText('9')

    await open(page, 'shared', 'editing-binding')
    await expect(page.getByTestId('runtime-disabled').locator('.t-cell__right .t-icon-chevron-right')).toHaveCount(0)
    await expect(page.getByTestId('runtime-readonly').locator('.t-cell__right .t-icon-chevron-right')).toHaveCount(0)
    await page.getByTestId('reject-next-write').getByRole('switch').click()
    const failed = page.getByTestId('runtime-text')
    await failed.getByRole('button').click()
    await input.fill('Unsaved draft')
    await confirm.click()
    await expect(dialog.getByRole('alert')).toHaveText('Example write failed')
    await expect(input).toHaveValue('Unsaved draft')
    await expect(dialog.locator('[role=alert] + .t-input')).toBeVisible()
    await confirm.click()
    await expect(failed.locator('.t-cell__note')).toHaveText('Unsaved draft')
    await expect(page.getByTestId('binding-write-count').locator('.t-cell__note')).toHaveText('1')
})
function nativeDialogStructure(dialog: Element) {
    const input = dialog.querySelector('.t-input')
    const field = input?.querySelector('input')
    if (!input || !field) throw new Error('Missing native input')
    const styles = getComputedStyle(input)
    return {
        inputs: dialog.querySelectorAll('.t-input input').length,
        type: field.type,
        description: input.previousElementSibling?.textContent?.trim() ?? '',
        buttons: [...dialog.querySelectorAll('button')].map((button) => button.textContent?.trim()),
        top: styles.marginTop,
        rounding: styles.borderRadius,
        verticalPadding: styles.getPropertyValue('--td-input-vertical-padding').trim(),
    }
}

test('matches the native input Dialog example with and without a description', async ({ page, context }) => {
    const reference = await context.newPage()
    try {
        await open(page, 'widget', 'text')
        for (const [row, query] of [
            ['cdp-text', ''],
            ['cdp-text-with-editor-description', '?description'],
        ]) {
            await page.getByTestId(row).getByRole('button').click()
            await reference.goto('/docs/cdp/evidence/native-dialog.html' + query)
            const app = page.locator('.t-dialog:visible')
            const example = reference.locator('.t-dialog:visible')
            await expect(example.locator('.t-input')).toBeVisible()
            await expect(app.locator('.t-input')).toBeVisible()
            expect(await app.evaluate(nativeDialogStructure)).toEqual(await example.evaluate(nativeDialogStructure))
            await app.getByRole('button', { name: 'Cancel', exact: true }).click()
            await expect(app).toHaveCount(0)
        }
    } finally {
        await reference.close()
    }
})

test('navigates accessible Navbar actions and validates a compact native form', async ({ page }) => {
    await open(page, 'navbar', 'icon-action')
    await expect(page.locator('.cdp-navbar .t-safe-area-top')).toHaveCount(1)
    const icon = page.getByRole('button', { name: 'Example icon action' })
    await icon.press('Enter')
    await expect(page.locator('.t-toast').getByRole('status')).toContainText('Done')
    await expect(page.getByText('Last action', { exact: true })).toHaveCount(0)
    await open(page, 'navbar', 'disabled')
    await expect(page.getByRole('button', { name: 'Run' })).toBeDisabled()
    await open(page, 'form', 'server-error')
    await expect(page.locator('.t-cell-group--card .t-form .t-form__item')).toHaveCount(1)
    const name = page.locator('input[name=text]')
    await name.fill('Retryable sample')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('This example name is unavailable')).toBeVisible()
    await expect(name).toHaveValue('Retryable sample')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page).toHaveURL(/section=form&scenario=validation-submit$/)
})

test('uses native single and multicolumn pickers and three time modes', async ({ page }) => {
    await open(page, 'widget', 'picker')
    const picker = page.locator('.t-picker:visible')
    await page.getByTestId('cdp-picker').getByRole('button').click()
    await expect(picker.locator('.t-picker-item__group')).toHaveCount(1)
    await picker.getByRole('button', { name: 'Cancel', exact: true }).click()
    await page.getByTestId('cdp-picker-multiple').getByRole('button').click()
    await expect(picker.locator('.t-picker-item__group')).toHaveCount(2)
    await picker.getByRole('button', { name: 'Cancel', exact: true }).click()
    for (const [kind, count] of [
        ['date-picker', 3],
        ['time-picker', 2],
        ['datetime-picker', 5],
    ] as const) {
        await open(page, 'widget', kind)
        await page
            .getByTestId('cdp-' + kind)
            .getByRole('button')
            .click()
        await expect(picker.locator('.t-picker-item__group')).toHaveCount(count)
        await picker.getByRole('button', { name: 'Confirm', exact: true }).click()
        await expect(page.locator('.t-picker:visible')).toHaveCount(0)
    }
})

test('uses native Calendar and group options with the keyboard and restores row focus on dismiss', async ({ page }) => {
    await open(page, 'widget', 'calendar')
    const calendarRow = page.getByTestId('cdp-calendar').getByRole('button')
    await calendarRow.press('Enter')
    const calendar = page.getByRole('dialog', { name: 'Calendar', exact: true })
    await expect(calendar).toBeVisible()
    await expect(calendar).toBeFocused()
    const day = calendar.getByRole('button', { name: '15', exact: true }).first()
    await day.press('Enter')
    await calendar.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(calendar).toHaveCount(0)
    await expect(calendarRow).toBeFocused()
    await expect(calendarRow).toContainText('2026/12/15')

    await open(page, 'widget', 'checkbox-group')
    const row = page.getByTestId('cdp-checkbox-group').getByRole('button')
    await row.press('Enter')
    const group = page.getByRole('dialog', { name: 'Checkbox group' })
    const choice = group.getByRole('checkbox', { name: 'Automatic', exact: true })
    await expect(choice).toHaveAttribute('aria-checked', 'false')
    await choice.press('Space')
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await choice.press('Escape')
    await expect(group).toHaveCount(0)
    await expect(row).toBeFocused()
    await expect(row).not.toContainText('Manual')
    await expect(row).not.toContainText('Automatic')
    const multi = page.getByTestId('cdp-checkbox-group-multiple')
    await expect(multi).toContainText('Automatic, Manual')
})

test('commits each native Slider and both RangeSlider handles once per release', async ({ page }) => {
    await open(page, 'widget', 'range-slider')
    await expect(page).toHaveURL(/section=family&scenario=slider$/)
    const drag = async (handle: Locator, by: number, count: Locator, before: number, after: number, enabled = true) => {
        await handle.scrollIntoViewIfNeeded()
        const previous = await handle.getAttribute('aria-valuenow')
        const { x, y } = await handle.evaluate((element) => {
            const bounds = element.getBoundingClientRect()
            return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
        })
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + by, y, { steps: 6 })
        await expect(count).toHaveText(String(before))
        await page.mouse.up()
        await expect(count).toHaveText(String(after))
        if (enabled) await expect(handle).not.toHaveAttribute('aria-valuenow', previous ?? '')
        else await expect(handle).toHaveAttribute('aria-valuenow', previous ?? '')
    }
    const count = (id: string) => page.getByTestId(id + '-drag-writes').locator('.t-cell__note')
    const slider = (id: string) => page.getByTestId('cdp-' + id).getByRole('slider')
    await expect(slider('slider')).toHaveAttribute('aria-valuenow', '40')
    await expect(slider('range-slider').first()).toHaveAttribute('aria-valuenow', '20')
    await expect(slider('range-slider').last()).toHaveAttribute('aria-valuenow', '60')
    await drag(slider('slider'), 65, count('slider'), 0, 1)
    await drag(slider('range-slider').first(), 40, count('range-slider'), 0, 1)
    await drag(slider('range-slider').last(), 65, count('range-slider'), 1, 2)
    await drag(slider('slider-step'), 65, count('slider-step'), 0, 1)
    expect(Number(await slider('slider-step').getAttribute('aria-valuenow')) % 10).toBe(0)
    await drag(slider('slider-disabled'), 65, count('slider-disabled'), 0, 0, false)
    await page.getByRole('button', { name: 'Reset example' }).click()
    await expect(slider('slider')).toHaveAttribute('aria-valuenow', '40')
    await expect(count('slider')).toHaveText('0')
    await expect(count('range-slider')).toHaveText('0')
})

function nativeCellGeometry(element: Element) {
    const { x, width, height } = element.getBoundingClientRect()
    const row = getComputedStyle(element)
    const title = element.querySelector('.t-cell__title-text')
    if (!title) throw new Error('Missing native Cell title')
    const caption = getComputedStyle(title)
    return {
        x,
        width,
        height,
        styles: {
            horizontal: row.paddingInline,
            vertical: row.paddingBlock,
            background: row.backgroundColor,
            border: row.borderBottom,
            divider: getComputedStyle(element, '::after').borderTop,
            rounding: row.borderRadius,
            fontFamily: caption.fontFamily,
            fontSize: caption.fontSize,
            lineHeight: caption.lineHeight,
            color: caption.color,
        },
    }
}

test('keeps the SwipeCell closed geometry and supports a keyboard action menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, 'runtime', 'swipe-gesture')
    const normal = page.getByTestId('cell-alignment').locator('.t-cell')
    const swipe = page.getByTestId('cdp-swipe-navigation').locator('.t-cell')
    for (const width of [375, 390, 768]) {
        await page.setViewportSize({ width, height: 844 })
        for (const theme of ['light', 'dark']) {
            await page.evaluate((mode) => document.documentElement.setAttribute('theme-mode', mode), theme)
            const [a, b] = await Promise.all([normal.evaluate(nativeCellGeometry), swipe.evaluate(nativeCellGeometry)])
            expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1)
            expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1)
            expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1)
            expect(a.styles).toEqual(b.styles)
        }
    }

    const target = page.getByTestId('cdp-swipe-navigation')
    await target.getByRole('group', { name: 'Row actions' }).press('Shift+F10')
    await expect(page).toHaveURL(/section=actions/)
    await page.getByTestId('equivalent-actions').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByRole('button', { name: 'Run example action', exact: true }).click()
    await expect(page.locator('.t-toast').getByRole('status')).toContainText('Done')
})

test('shows localized long content without horizontal overflow on mobile or tablet', async ({ page }, testInfo) => {
    test.setTimeout(90_000)
    for (const width of [375, 390, 768]) {
        await page.setViewportSize({ width, height: 844 })
        for (const theme of ['light', 'dark']) {
            for (const language of ['en-US', 'zh-CN']) {
                await page.evaluate((locale) => localStorage.setItem('wematrix.locale', locale), language)
                await open(page, 'shared', 'theme-locale')
                await expect(page.locator('html')).toHaveAttribute('lang', language)
                await page.getByTestId('preview-theme').getByRole('button').click()
                const caption = language === 'zh-CN' ? (theme === 'light' ? '浅色' : '深色') : theme === 'light' ? 'Light' : 'Dark'
                await page.locator('.t-action-sheet:visible').getByRole('button', { name: caption, exact: true }).click()
                await page.getByRole('button', { name: language === 'zh-CN' ? '返回' : 'Back', exact: true }).click()
                await page.getByRole('button', { name: language === 'zh-CN' ? 'Cell 公共布局' : 'Cell Layout', exact: true }).click()
                await expect(page.locator('html')).toHaveAttribute('theme-mode', theme)
                await expect(page.getByTestId('layout-long')).toContainText(language === 'zh-CN' ? '换行' : 'wrapping')
                const overflow = await page.locator('.cdp-content').evaluate((element) => element.scrollWidth - element.clientWidth)
                expect(overflow).toBeLessThanOrEqual(1)
                const name = `${width}-${theme}-${language}`
                const path = testInfo.outputPath(name + '.png')
                await page.screenshot({ path })
                await testInfo.attach(name, { path, contentType: 'image/png' })
            }
        }
    }
})

test('matches six native Skeleton layouts to the loaded Cells without replacing the Navbar', async ({ page }) => {
    const start = performance.now()
    await open(page, 'runtime', 'skeleton-layout')
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible()
    await expect(page.locator('.cdp-skeleton')).toHaveCount(6)
    await expect(page.locator('.cdp-skeleton [tabindex]')).toHaveCount(0)

    const measure = (cells: Locator) =>
        cells.evaluateAll((elements) =>
            elements.map((cell) => {
                const { width, height } = cell.getBoundingClientRect()
                const styles = getComputedStyle(cell)
                return { width, height, padding: styles.padding, divider: getComputedStyle(cell, '::after').borderBottom }
            }),
        )
    const placeholders = await measure(page.locator('.cdp-remote .cdp-skeleton .t-cell'))
    expect(placeholders).toHaveLength(12)
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0, { timeout: 10_000 })
    expect(performance.now() - start).toBeGreaterThanOrEqual(5000)
    await expect(page.locator('.cdp-remote .cdp-widget .t-cell')).toHaveCount(12)
    expect(await measure(page.locator('.cdp-remote .cdp-widget .t-cell'))).toEqual(placeholders)
})

test('uses known List row icon and avatar positions while loading and after loading', async ({ page }) => {
    await open(page, 'list', 'skeleton')
    const combinations = [
        ['Text rows', 0, 0, 0],
        ['Rows with icons', 1, 0, 0],
        ['Rows with avatars', 0, 1, 0],
        ['Rows with icons and avatars', 1, 0, 1],
    ] as const
    for (const [id, icons, leading, trailing] of combinations) {
        const row = page.locator(`[data-cdp-block="${id}"] .cdp-skeleton .t-cell`).first()
        await expect(row.locator('.t-cell__left-icon .t-skeleton')).toHaveCount(icons)
        await expect(row.locator('.t-cell__left .t-skeleton--type-circle')).toHaveCount(leading)
        await expect(row.locator('.t-cell__note .t-skeleton--type-circle')).toHaveCount(trailing)
    }
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0, { timeout: 10_000 })
    for (const [id, icons, leading, trailing] of combinations) {
        const row = page.locator(`[data-cdp-block="${id}"] .cdp-widget .t-cell`).first()
        await expect(row.locator('.t-cell__left-icon .t-icon')).toHaveCount(icons)
        await expect(row.locator('.t-cell__left .t-avatar')).toHaveCount(leading)
        await expect(row.locator('.t-cell__note .t-avatar')).toHaveCount(trailing)
    }
})

test('keeps the registered control and Collapse Skeleton heights equal to their loaded rows', async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 390, height: 844 })
    const measure = (row: Element) => {
        const { width, height } = row.getBoundingClientRect()
        return { width, height }
    }
    for (const [kind, noteParts, trackKnobs] of [
        ['stepper', 3, 0],
        ['switch', 1, 0],
        ['checkbox', 1, 0],
        ['segmented', 0, 0],
        ['slider', 1, 1],
        ['range-slider', 1, 2],
        ['rate', 5, 0],
        ['readonly-collapse', 0, 0],
    ] as const) {
        await mountProbe(page, 'skeleton', kind)
        const waiting = page.locator('.cdp-remote .cdp-skeleton .t-cell').first()
        const loaded = page.locator('.cdp-remote .cdp-widget .t-cell').first()
        await expect(waiting).toBeInViewport()
        await expect(waiting.locator('.t-cell__note .t-skeleton__col')).toHaveCount(noteParts)
        await expect(waiting.locator('.cdp-skeleton__track .t-skeleton--type-circle')).toHaveCount(trackKnobs)
        const before = await waiting.evaluate(measure)
        await finishProbe(page)
        const after = await loaded.evaluate(measure, undefined, { timeout: 10_000 })
        expect(after, kind).toEqual(before)
    }
})

test('operates each native selector from its FormItem before saving the standalone draft', async ({ page }) => {
    await open(page, 'form', 'fields-direct')
    const form = page.locator('.t-form')
    await expect(form.locator('.t-form__item')).toHaveCount(9)
    const slider = form.getByRole('slider', { name: 'Slider', exact: true })
    await slider.press('End')
    await expect(slider).toHaveAttribute('aria-valuenow', '100')
    const range = form.getByRole('slider', { name: 'Range slider 2', exact: true })
    await range.press('End')
    await expect(range).toHaveAttribute('aria-valuenow', '100')
    const rating = form.getByRole('slider', { name: 'Rating', exact: true })
    await rating.press('ArrowUp')
    await expect(rating).toHaveAttribute('aria-valuenow', '4')

    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
    await open(page, 'form', 'fields-selectors')
    await expect(form.locator('.t-form__item')).toHaveCount(10)
    const cases = [
        ['Picker', '.t-picker:visible', 'Confirm'],
        ['Tree select', '.cdp-selector:visible', 'Confirm'],
        ['Calendar', '.t-calendar:visible', 'Confirm'],
        ['Date range', '.t-calendar:visible', 'Confirm'],
        ['Date picker', '.t-picker:visible', 'Confirm'],
        ['Time picker', '.t-picker:visible', 'Confirm'],
        ['Date and time', '.t-picker:visible', 'Confirm'],
        ['Color', '.cdp-selector:visible', 'Confirm'],
    ] as const
    for (const [field, selector, confirm] of cases) {
        const opener = form.getByRole('button', { name: new RegExp('^' + field + ' ') })
        await opener.press('Enter')
        const overlay = page.locator(selector)
        await expect(overlay).toBeVisible()
        await overlay.getByRole('button', { name: confirm, exact: true }).click()
        await expect(overlay).toHaveCount(0)
    }
    const cascader = form.getByRole('button', { name: /^Cascader / })
    await cascader.press('Enter')
    const overlay = page.locator('.t-cascader:visible')
    await overlay.locator('.t-cascader__step').getByText('Team', { exact: true }).click()
    await overlay.getByText('Operations', { exact: true }).first().click()
    await expect(cascader).toContainText('Operations')
    await expect(overlay).toHaveCount(0)
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('validates a cross-field rule in native Form before leaving the page', async ({ page }) => {
    await open(page, 'form', 'cross-field')
    await page.locator('input[name=text]').fill('Example display name')
    await page.locator('input[name=number]').fill('1')
    const save = page.getByRole('button', { name: 'Save', exact: true })
    await save.click()
    await expect(page.getByText('Budget must be at least the length of the name')).toBeVisible()
    await expect(page).toHaveURL(/scenario=cross-field$/)
    await page.locator('input[name=number]').fill('30')
    await save.click()
    await expect(page).toHaveURL(/scenario=validation-submit$/)
})

test('prompts before leaving dirty Form data and retains drafts on cancel', async ({ page }) => {
    await open(page, 'form', 'dirty-back')
    const name = page.locator('input[name=text]')
    await name.fill('Unsaved name')
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByText('Discard changes?')).toBeVisible()
    await page.getByRole('button', { name: 'Keep editing' }).click()
    await expect(name).toHaveValue('Unsaved name')
    await page.getByRole('button', { name: 'Back' }).click()
    await page.getByRole('button', { name: 'Discard' }).click()
    await expect(page).toHaveURL(/scenario=validation-submit$/)
})

test('stages an Upload file locally and commits only after confirmation', async ({ page }) => {
    await open(page, 'widget', 'file-upload')
    const row = page.getByTestId('cdp-file-upload')
    await row.getByRole('button').click()
    await page.locator('.t-upload input[type=file]').setInputFiles({ name: 'local-example.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') })
    await expect(row).not.toContainText('local-example.txt')
    await page.getByRole('button', { name: 'Confirm' }).click()
    await expect(row).toContainText('local-example.txt')
})

test('previews a chosen image with ImageViewer and revokes its local URL on cancel', async ({ page }) => {
    await open(page, 'widget', 'image-upload')
    const row = page.getByTestId('cdp-image-upload')
    await row.getByRole('button').click()
    await page.locator('.t-upload input[type=file]').setInputFiles({
        name: 'pixel.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64'),
    })
    const thumbnail = page.locator('.t-upload__image img')
    await expect(thumbnail).toHaveAttribute('src', /^blob:/)
    const url = await thumbnail.getAttribute('src')
    await thumbnail.click()
    const viewer = page.locator('.t-image-viewer:visible')
    await expect(viewer).toBeVisible()
    await expect(viewer.locator('img').first()).toHaveAttribute('src', /^blob:/)
    await viewer.locator('.t-image-viewer__nav-close').click()
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(row).not.toContainText('pixel.png')
    expect(
        await page.evaluate(
            async (blob) =>
                blob &&
                fetch(blob).then(
                    () => false,
                    () => true,
                ),
            url,
        ),
    ).toBe(true)
})

test('displays real waiting, failed, and successful operations with explicit mock release', async ({ page }) => {
    await open(page, 'family', 'copy-text')
    await page.getByTestId('cdp-copy-text').getByRole('button').click()
    await expect(page.locator('.t-toast').getByRole('status')).toContainText('Copied')
    await mountProbe(page, 'copy')
    await expect(page.getByTestId('cdp-copy-text-disabled').locator('.t-cell__right-icon')).toHaveCount(0)
    await page.getByTestId('cdp-copy-text-error').getByRole('button').click()
    await expect(page.locator('.t-toast').getByRole('alert')).toContainText('Could not copy')
    await open(page, 'family', 'navigation')
    await page.getByTestId('cdp-navigation').getByRole('button').click()
    await expect(page.getByTestId('navigation-complete')).toContainText('Navigation completed')
    await open(page, 'shared', 'operation-feedback')
    const pending = page.getByRole('button', { name: 'Start mock operation', exact: true })
    await pending.click()
    await expect(pending).toHaveAttribute('aria-busy', 'true')
    await pending.dispatchEvent('click')
    await expect(page.getByTestId('operations-started').locator('.t-cell__note')).toHaveText('1')
    await page.getByRole('button', { name: 'Reject operation', exact: true }).click()
    await expect(page.locator('.t-toast').getByRole('alert')).toContainText('Example action failed')
    await expect(page.getByTestId('operations-completed').locator('.t-cell__note')).toHaveText('0')
    await pending.click()
    await page.getByRole('button', { name: 'Resolve operation', exact: true }).click()
    await expect(page.getByTestId('operations-completed').locator('.t-cell__note')).toHaveText('1')
})
test('opens registered SwipeCell actions with touch and closes a canceled gesture', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 })
    await open(page, 'runtime', 'swipe-gesture')
    const kinds = ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page']
    for (const kind of kinds) {
        const row = page.getByTestId('cdp-' + kind)
        const cell = row.locator('.t-cell')
        await cell.scrollIntoViewIfNeeded()
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await swipeLeft(cell, 'touchcancel')
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await swipeLeft(cell, 'touchend')
        const action = row.getByRole('button', { name: 'Run example action' })
        await expect(action).toBeVisible()
        await expect
            .poll(() =>
                action.evaluate((button) => {
                    const viewport = button.closest('.t-swipe-cell')!.getBoundingClientRect()
                    const strip = button.closest('.cdp-swipe-actions')!.getBoundingClientRect()
                    const actionRect = button.getBoundingClientRect()
                    const label = document.createRange()
                    label.selectNodeContents(button)
                    const labelRect = label.getBoundingClientRect()
                    return actionRect.left >= viewport.left - 1 && Math.abs(strip.right - viewport.right) <= 1 && Math.abs(actionRect.height - viewport.height) <= 1 && labelRect.left >= actionRect.left && labelRect.right <= actionRect.right
                }),
            )
            .toBe(true)
        await action.click()
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await expect(page).toHaveURL(/section=family&scenario=swipe-cell$/)
    }
})

test('keeps native form cards when entering through a Cell or SwipeCell', async ({ page }) => {
    for (const kind of ['form-page', 'swipe-form-page']) {
        await open(page, 'widget', kind)
        await page
            .getByTestId('cdp-' + kind)
            .locator('.t-cell')
            .click()
        await expect(page).toHaveURL(/section=form&scenario=(?:swipe-)?edit$/)
        await expect(page.locator('.t-cell-group--card .t-form .t-form__item').first()).toBeVisible()
    }
})

test('requires confirmation for a dangerous swipe operation', async ({ page }) => {
    await open(page, 'widget', 'swipe-navigation')
    const row = page.getByTestId('cdp-swipe-navigation')
    const cell = row.locator('.t-cell')
    await cell.scrollIntoViewIfNeeded()
    await swipeLeft(cell, 'touchend')
    await row.getByRole('button', { name: 'Delete example', exact: true }).click()
    const dialog = page.locator('.t-dialog:visible')
    await expect(dialog).toContainText('This marks only this Playground operation as done.')
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(row.getByRole('status')).toHaveCount(0)
    await swipeLeft(cell, 'touchend')
    await row.getByRole('button', { name: 'Delete example', exact: true }).click()
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Done')
    await expect(row.getByRole('status')).toHaveCount(0)
})

test('hides a revealed demo secret after remounting its fixture', async ({ page }) => {
    await open(page, 'widget', 'secret')
    const row = page.getByTestId('cdp-secret')
    await expect(row).not.toContainText('demo-only')
    await row.getByRole('button').click()
    await expect(row).toContainText('demo-only')
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Secret text', exact: true }).click()
    await expect(row).toBeVisible()
    await expect(row).not.toContainText('demo-only')
})

for (const [category, families] of Object.entries(specPlaygroundFamilies)) {
    test(`opens every ${category} family from its category with all primary native Widgets`, async ({ page }) => {
        test.setTimeout(60_000)
        await open(page, 'category', category)
        const rows = page.locator('[data-cdp-block="catalog"] [data-cdp-widget]')
        await expect(rows).toHaveCount(Object.keys(families).length)
        for (const [family, kinds] of Object.entries(families)) {
            await page.getByTestId(family).getByRole('button').click()
            await expect(page).toHaveURL(new RegExp('scenario=' + family + '$'))
            for (const kind of kinds) await expect(page.getByTestId('cdp-' + kind)).toBeAttached()
            await expect(page.locator('.cdp-skeleton')).toHaveCount(0)
            await expect(page.getByTestId('preview-theme')).toHaveCount(0)
            await page.getByRole('button', { name: 'Back', exact: true }).click()
            await expect(rows).toHaveCount(Object.keys(families).length)
        }
    })
}
test('updates Navbar in place and shows the pending spinner and result Toasts', async ({ page }) => {
    await page.goto(url)
    await page.setViewportSize({ width: 375, height: 844 })
    await expect(page.locator('.cdp-navbar .t-navbar__right button')).toHaveCount(0)
    const entries = await page.evaluate(() => history.length)
    const current = page.url()
    await page.getByRole('button', { name: 'Navbar', exact: true }).click()
    await expect(page).toHaveURL(current)
    await expect(page.locator('.cdp-navbar .t-navbar__right button')).toHaveCount(0)
    expect(await page.evaluate(() => history.length)).toBe(entries)
    const run = page.getByRole('button', { name: 'Run', exact: true })
    await page.getByRole('button', { name: 'Pending', exact: true }).click()
    await run.click()
    await expect(run).toBeDisabled()
    await expect(run.locator('.t-icon-loading')).toBeVisible()
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Done')
    await expect(run).toBeEnabled()
    await page.getByRole('button', { name: 'Pending failure', exact: true }).click()
    await run.click()
    await expect(run.locator('.t-icon-loading')).toBeVisible()
    await expect(page.locator('.t-toast').getByRole('alert')).toHaveText('Example action failed')
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(run).toHaveCount(0)
    await page.getByRole('button', { name: 'Overflow title', exact: true }).click()
    const heading = page.locator('.t-navbar__center-title')
    const back = page.getByRole('button', { name: 'Back', exact: true })
    await expect(heading).toHaveText(/Configuration-driven/iu)
    const titleLeft = await heading.evaluate((node) => node.getBoundingClientRect().left)
    const backRight = await back.evaluate((node) => node.getBoundingClientRect().right)
    expect(titleLeft).toBeGreaterThanOrEqual(backRight)
    await back.click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Navbar', exact: true })).toBeVisible()
    await expect(page).toHaveURL(current)
    expect(await page.evaluate(() => history.length)).toBe(entries)
})

test('restores the scroll offset when leaving a Playground widget and going back to the catalog', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 360 })
    await open(page, 'category', 'selectors')
    const content = page.locator('.cdp-content')
    const target = page.getByRole('button', { name: 'Date and time picker', exact: true })
    await target.scrollIntoViewIfNeeded()
    const offset = await content.evaluate((element) => element.scrollTop)
    expect(offset).toBeGreaterThan(0)
    await target.click()
    await expect(page).toHaveURL(/scenario=datetime-picker$/)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/section=category&scenario=selectors$/)
    await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeCloseTo(offset, 0)
})

test('retains native selection popups and shows a spinner on the option or confirmation during saving', async ({ page }) => {
    await mountProbe(page, 'selector-write', 'action-sheet')
    await page.getByTestId('cdp-action-sheet-saving').getByRole('button').click()
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(sheet.locator('.t-icon-check')).toHaveCount(1)
    const item = sheet.locator('.t-action-sheet__list-item').filter({ hasText: 'Manual' })
    await item.click()
    await expect(item.locator('.cdp-loading-icon')).toBeVisible()
    await expect(sheet.locator('.t-icon-check')).toHaveCount(0)
    await finishProbe(page)
    await expect(page.getByTestId('cdp-action-sheet-saving').locator('.t-cell__note')).toHaveText('Manual')
    await mountProbe(page, 'selector-write', 'picker')
    await page.getByTestId('cdp-picker-saving').getByRole('button').click()
    const picker = page.locator('.t-picker:visible')
    const confirm = picker.getByRole('button', { name: 'Confirm' })
    await confirm.click()
    await expect(page.locator('.cdp-selector[aria-busy=true]')).toBeVisible()
    expect(await confirm.evaluate((node) => getComputedStyle(node, '::after').animationName)).toBe('t-spin')
    await finishProbe(page)
    await expect(picker).toHaveCount(0)
})

test('shows the configured textarea counter and saves only the first line to the Cell preview', async ({ page }) => {
    await open(page, 'widget', 'textarea')
    const row = page.getByTestId('cdp-textarea')
    await row.getByRole('button').click()
    const sheet = page.getByRole('dialog', { name: 'Textarea' })
    await sheet.getByRole('textbox').fill('x'.repeat(70))
    await expect(sheet.locator('.t-textarea__indicator')).toHaveText('70/80')
    await sheet.getByRole('textbox').fill('First line\nSecond line')
    await sheet.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.t-cell__note')).toHaveText('First line')
})

test('shows native color presets and aligned Cell controls with slash dates and numeric slider values', async ({ page }) => {
    await open(page, 'widget', 'color-picker')
    const row = page.getByTestId('cdp-color-picker-swatches')
    await expect(row.locator('.t-cell__note .cdp-cell__swatch')).toHaveCSS('background-color', 'rgb(0, 82, 217)')
    await expect(row.locator('.t-cell__note + .t-cell__right .t-icon-chevron-right')).toBeVisible()
    await row.getByRole('button').click()
    const palette = page.getByRole('dialog', { name: 'Color presets' }).locator('.t-color-picker__swatches-item')
    await expect(palette).toHaveCount(3)
    await palette.nth(1).click()
    await page.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.cdp-cell__swatch')).toHaveCSS('background-color', 'rgb(0, 168, 112)')

    await open(page, 'widget', 'segmented')
    await expect(page.getByTestId('cdp-segmented').locator('.t-cell__description .t-segmented')).toBeVisible()
    await open(page, 'widget', 'range-slider')
    await expect(page.getByTestId('cdp-range-slider').locator('.t-cell__note')).toHaveText('20 – 60')
    await open(page, 'widget', 'date-picker')
    await expect(page.getByTestId('cdp-date-picker').locator('.t-cell__note')).toHaveText('2026/12/11')

    await open(page, 'widget', 'checkbox')
    const checkbox = page.getByTestId('cdp-checkbox')
    const center = (element: Element) => {
        const rect = element.getBoundingClientRect()
        return rect.y + rect.height / 2
    }
    expect(await checkbox.locator('.t-cell__title-text').evaluate(center)).toBeCloseTo(await checkbox.getByRole('checkbox').evaluate(center), 0)
})

test('uses the app locale for Playground captions, options, and native buttons', async ({ page }) => {
    await page.goto('/setting')
    await page.getByTestId('language').getByRole('button').click()
    const settingsPicker = page.locator('.t-picker:visible')
    await settingsPicker.getByRole('button', { name: '简体中文', exact: true }).click()
    await settingsPicker.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await open(page, 'widget', 'picker')
    await expect(page.getByRole('heading', { name: '滚轮选择器', level: 1 })).toBeVisible()
    const pickerRow = page.getByTestId('cdp-picker')
    await expect(pickerRow).toContainText('选择器')
    await pickerRow.getByRole('button').click()
    const picker = page.locator('.t-picker:visible')
    await expect(picker.getByRole('button', { name: '自动', exact: true })).toBeVisible()
    await picker.getByRole('button', { name: '取消', exact: true }).click()
    await open(page, 'form', 'fields-selectors')
    await expect(page.getByRole('button', { name: '选择器 自动' })).toBeVisible()
    await expect(page.getByRole('button', { name: '树形选择器 团队 / 设计' })).toBeVisible()
    await open(page, 'runtime', 'locale')
    await page.getByTestId('preview-language').getByRole('button').click()
    await page.getByRole('button', { name: 'English', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Theme & Locale', level: 1 })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
})

test('puts settings and swipe rows in native cards and renders the native group title', async ({ page }) => {
    await page.goto('/me')
    const profile = page.getByTestId('account')
    await expect(page.locator('.t-cell-group--card').filter({ has: profile })).toHaveCount(1)
    await open(page, 'runtime', 'swipe-gesture')
    const swipe = page.locator('.t-cell-group--card .t-swipe-cell .t-cell')
    await expect(swipe).toHaveCount(9)
    const title = page.locator('.t-cell-group__title').filter({ hasText: 'Swipe examples' })
    await expect(title).toHaveText('Swipe examples')
    await expect(title.locator('h2')).toHaveCount(0)
})

test('centers native Avatars in leading and trailing Cell positions', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 })
    await open(page, 'widget', 'avatar')
    const avatar = page.getByTestId('cdp-avatar-right')
    await expect(avatar.locator('.t-cell__note .t-avatar')).toBeVisible()
    await expect(avatar.locator('.t-cell__description .t-avatar')).toHaveCount(0)
    const offset = (row: Locator, placement: string) =>
        row.evaluate((element, slot) => {
            const title = element.querySelector('.t-cell__title-text')
            const avatar = element.querySelector(slot + ' .t-avatar')
            if (!title || !avatar) throw new Error('Missing native Avatar or title')
            const a = title.getBoundingClientRect()
            const b = avatar.getBoundingClientRect()
            return a.y + a.height / 2 - (b.y + b.height / 2)
        }, placement)
    await expect.poll(() => offset(page.getByTestId('cdp-avatar'), '.t-cell__left')).toBeCloseTo(0, 0)
    const soft = expect.configure({ soft: true })
    await soft.poll(() => offset(avatar, '.t-cell__note')).toBeCloseTo(0, 0)
    await mountProbe(page, 'information-layout')
    const withIcon = page.getByTestId('cdp-avatar-icon')
    await expect(withIcon.locator('.t-cell__left-icon .t-icon')).toBeVisible()
    await expect(withIcon.locator('.t-cell__left .t-avatar')).toHaveCount(0)
    await expect(withIcon.locator('.t-cell__note .t-avatar')).toBeVisible()
    await expect.poll(() => offset(withIcon, '.t-cell__note')).toBeCloseTo(0, 0)
})

test('wraps multiple native Tags in note and label positions', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 })
    await open(page, 'widget', 'tag')
    await expect(page.getByTestId('cdp-tag').locator('.t-cell__note .t-tag')).toBeVisible()
    await expect(page.getByTestId('cdp-tag-label').locator('.t-cell__title-text .t-tag')).toHaveCount(4)
    await mountProbe(page, 'information-layout')
    for (const [id, slot] of [
        ['cdp-tags-right', '.t-cell__note'],
        ['cdp-tags-label', '.t-cell__title-text'],
    ]) {
        const tags = page.getByTestId(id).locator(`${slot} .t-tag`)
        await expect(tags).toHaveCount(4)
        const lines = await tags.evaluateAll((nodes) => new Set(nodes.map((tag) => Math.round(tag.getBoundingClientRect().top))).size)
        expect(lines).toBeGreaterThan(1)
    }
    const overflow = await page.getByRole('main', { name: 'Contents' }).evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
})

test('shows the secret action only for values that can be revealed', async ({ page }) => {
    await open(page, 'widget', 'secret')
    await expect(page.getByTestId('cdp-secret-empty').locator('.t-cell__right-icon')).toHaveCount(0)
    const secret = page.getByTestId('cdp-secret')
    await expect(secret.locator('.t-cell__right-icon')).toBeVisible()
    await expect(secret).not.toContainText('demo-only')
    await secret.getByRole('button').click()
    await expect(secret).toContainText('demo-only')
    await secret.getByRole('button').click()
    await expect(secret).not.toContainText('demo-only')
    await mountProbe(page, 'secret')
    await expect(page.getByTestId('cdp-secret-disabled').locator('.t-cell__right-icon')).toHaveCount(0)
})

test('opens the Textarea sheet at three quarters height and drags it to full height before saving', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, 'widget', 'textarea')
    const row = page.getByTestId('cdp-textarea')
    await row.getByRole('button').click()
    const sheet = page.getByRole('dialog', { name: 'Textarea', exact: true })
    const measure = (element: Element) => element.getBoundingClientRect().height
    await expect.poll(() => sheet.evaluate(measure)).toBeCloseTo(844 * 0.75, 0)
    const handle = sheet.getByRole('button', { name: 'Expand editor' })
    const center = await handle.evaluate((element) => {
        const rect = element.getBoundingClientRect()
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
    })
    await page.mouse.move(center.x, center.y)
    await page.mouse.down()
    await page.mouse.move(center.x, 4, { steps: 8 })
    await page.mouse.up()
    await expect(sheet.getByRole('button', { name: 'Collapse editor' })).toHaveAttribute('aria-expanded', 'true')
    await expect.poll(() => sheet.evaluate(measure)).toBeCloseTo(844, 0)
    await sheet.getByRole('textbox', { name: 'Textarea' }).fill('Two lines\nConfirmed edit')
    await expect(row).not.toContainText('Confirmed edit')
    await sheet.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.t-cell__note')).toHaveText('Two lines')
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Saved')
})

test('compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged', async ({ page }) => {
    await open(page, 'family', 'switch')
    const on = page.getByTestId('cdp-switch').getByRole('switch')
    const off = page.getByTestId('cdp-switch-off').getByRole('switch')
    const disabled = page.getByTestId('cdp-switch-disabled').getByRole('switch')
    await expect(on).toHaveAttribute('aria-checked', 'true')
    await expect(off).toHaveAttribute('aria-checked', 'false')
    await on.press('Space')
    await off.press('Space')
    await expect(on).toHaveAttribute('aria-checked', 'false')
    await expect(off).toHaveAttribute('aria-checked', 'true')
    await expect(disabled).toHaveAttribute('aria-disabled', 'true')
    await disabled.dispatchEvent('click')
    await expect(disabled).toHaveAttribute('aria-checked', 'true')

    await open(page, 'family', 'checkbox')
    const unchecked = page.getByTestId('cdp-checkbox').getByRole('checkbox')
    const checked = page.getByTestId('cdp-checkbox-checked').getByRole('checkbox')
    await unchecked.press('Space')
    await checked.press('Space')
    await expect(unchecked).toHaveAttribute('aria-checked', 'true')
    await expect(checked).toHaveAttribute('aria-checked', 'false')
    const group = page.getByTestId('cdp-checkbox-group')
    await group.getByRole('button').click()
    const dialog = page.getByRole('dialog', { name: 'Checkbox group' })
    await dialog.getByRole('checkbox', { name: 'Automatic', exact: true }).press('Space')
    await dialog.getByRole('checkbox', { name: 'Manual', exact: true }).press('Space')
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(group.locator('.t-cell__note')).toHaveText('Automatic, Manual')

    await open(page, 'family', 'rate')
    const whole = page.getByTestId('cdp-rate').getByRole('slider')
    const half = page.getByTestId('cdp-rate-half').getByRole('slider')
    await whole.press('ArrowRight')
    await half.press('ArrowRight')
    await expect(whole).toHaveAttribute('aria-valuenow', '4')
    await expect(half).toHaveAttribute('aria-valuenow', '3')
    await expect(half).toHaveAttribute('aria-valuemax', '4')
})

test('distinguishes ActionSheet selection from a command, and mock share from unavailable share', async ({ page }) => {
    await open(page, 'family', 'action-sheet')
    const selection = page.getByTestId('cdp-action-sheet')
    const command = page.getByTestId('cdp-action-menu')
    const count = page.getByTestId('action-menu-count').locator('.t-cell__note')
    const sheet = page.locator('.t-action-sheet:visible')
    await selection.getByRole('button').click()
    await sheet.getByRole('button', { name: 'Manual', exact: true }).click()
    await expect(selection.locator('.t-cell__note')).toHaveText('Manual')
    await expect(count).toHaveText('0')
    await command.getByRole('button').click()
    await sheet.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(count).toHaveText('0')
    await command.getByRole('button').click()
    await sheet.getByRole('button', { name: 'Run example action', exact: true }).click()
    await expect(count).toHaveText('1')
    await expect(selection.locator('.t-cell__note')).toHaveText('Manual')

    await open(page, 'family', 'share')
    const share = page.getByTestId('cdp-share')
    await share.getByRole('button').click()
    await expect(page.getByTestId('share-count').locator('.t-cell__note')).toHaveText('1')
    await page.getByTestId('share-capability').getByRole('switch').press('Space')
    await expect(share).toContainText('Sharing is unavailable')
    await share.locator('.t-cell').dispatchEvent('click')
    await expect(page.getByTestId('share-count').locator('.t-cell__note')).toHaveText('1')
})

test('observes range Calendar constraints and time-only natural bounds on the native pickers', async ({ page }) => {
    await open(page, 'family', 'calendar')
    const range = page.getByTestId('cdp-date-range')
    await range.getByRole('button').click()
    const calendar = page.getByRole('dialog', { name: 'Date range', exact: true })
    await expect(calendar.locator('.t-calendar__dates-item--disabled').first()).toBeVisible()
    for (const day of ['12', '15']) await calendar.getByRole('button', { name: day, exact: true }).first().press('Enter')
    await calendar.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(range.locator('.t-cell__note')).toHaveText('2026/12/12 – 2026/12/15')

    await open(page, 'family', 'datetime-picker')
    const picker = page.locator('.t-picker:visible')
    const time = page.getByTestId('cdp-time-picker')
    await time.getByRole('button').click()
    const hours = picker.locator('.t-picker-item__group').first().locator('.t-picker-item__item')
    const minutes = picker.locator('.t-picker-item__group').last().locator('.t-picker-item__item')
    await expect(hours).toHaveCount(24)
    await expect(minutes).toHaveCount(60)
    await expect(hours.first()).toContainText(/^0\D/u)
    await expect(hours.last()).toContainText(/^23\D/u)
    await expect(minutes.last()).toContainText(/^59\D/u)
    await picker.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(time.locator('.t-cell__note')).toHaveText('10:30')
    await time.getByRole('button').click()
    await hours.first().press('Enter')
    await minutes.first().press('Enter')
    await picker.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(time.locator('.t-cell__note')).toHaveText('00:00')
    await time.getByRole('button').click()
    await hours.last().press('Enter')
    await minutes.last().press('Enter')
    await picker.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(time.locator('.t-cell__note')).toHaveText('23:59')

    const date = page.getByTestId('cdp-date-picker')
    await date.getByRole('button').click()
    const days = picker.locator('.t-picker-item__group').last().locator('.t-picker-item__item')
    await expect(days).toHaveCount(13)
    await days.first().press('Enter')
    await picker.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(date.locator('.t-cell__note')).toHaveText('2026/12/08')
})

test('steps through compact validation, pending submission and a native Form block', async ({ page }) => {
    await open(page, 'form', 'validation')
    const save = page.getByRole('button', { name: 'Save', exact: true })
    await save.click()
    await expect(page.getByText('Enter a name', { exact: true })).toBeVisible()
    const name = page.locator('input[name=text]')
    await name.fill('123')
    await save.click()
    await expect(page.getByText('Use letters for the example name')).toBeVisible()

    await open(page, 'form', 'submit-pending')
    await name.fill('Pending example')
    await save.click()
    await expect(save).toBeDisabled()
    await expect(name).toBeDisabled()
    await expect(page).toHaveURL(/scenario=validation-submit$/)
    await open(page, 'form', 'composition')
    await expect(page.locator('.t-cell-group--card .t-form__item')).toHaveCount(3)
    await save.click()
    await expect(page).toHaveURL(/section=form$/)
})

test('keeps preview theme across family navigation and restores it on exit', async ({ page }) => {
    await open(page, 'shared', 'theme-locale')
    const root = page.locator('html')
    const original = await root.getAttribute('theme-mode')
    const mode = original === 'dark' ? 'light' : 'dark'
    await page.getByTestId('preview-theme').getByRole('button').click()
    await page.getByRole('button', { name: mode === 'dark' ? 'Dark' : 'Light', exact: true }).click()
    await expect(root).toHaveAttribute('theme-mode', mode)
    await page.getByTestId('theme-text').getByRole('button').click()
    await page.locator('.t-dialog:visible input').fill('Retained across locale change')
    await page.getByRole('button', { name: 'Confirm', exact: true }).click()
    await page.getByTestId('preview-language').getByRole('button').click()
    await page.getByRole('button', { name: '简体中文', exact: true }).click()
    await expect(page.getByTestId('theme-text')).toContainText('Retained across locale change')
    await expect(root).toHaveAttribute('lang', 'zh-CN')
    await page.getByTestId('preview-language').getByRole('button').click()
    await page.getByRole('button', { name: 'English', exact: true }).click()
    for (const label of ['Back', 'Back', 'Widget Catalog', 'Input & Direct Controls', 'Slider']) {
        await page.getByRole('button', { name: label, exact: true }).click()
    }
    await expect(root).toHaveAttribute('theme-mode', mode)
    await page.getByRole('button', { name: 'Reset example', exact: true }).click()
    await expect(root).toHaveAttribute('theme-mode', mode)
    for (let depth = 0; depth < 4; depth++) await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/setting\/debug$/)
    if (original === null) await expect(root).not.toHaveAttribute('theme-mode')
    else await expect(root).toHaveAttribute('theme-mode', original)
})

test('captures desktop and mobile evidence for the approved families and shared views', async ({ page }, testInfo) => {
    for (const [section, scenario, width] of [
        ['widgets', '', 390],
        ['family', 'slider', 390],
        ['family', 'input', 375],
        ['family', 'calendar', 390],
        ['family', 'datetime-picker', 390],
        ['family', 'status', 375],
        ['family', 'swipe-cell', 390],
        ['form', 'fields-direct', 768],
        ['shared', 'theme-locale', 390],
        ['shared', 'skeleton-layout', 390],
        ['shared', 'operation-feedback', 390],
    ] as const) {
        await page.setViewportSize({ width, height: 844 })
        await open(page, section, scenario)
        await expect(page.locator('.cdp-content .t-cell, .cdp-content .t-form__item').first()).toBeVisible()
        const name = scenario || section
        const path = testInfo.outputPath(name + '.png')
        await page.screenshot({ path })
        await testInfo.attach(name, { path, contentType: 'image/png' })
    }
})

test('commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes', async ({ page }) => {
    await open(page, 'family', 'picker')
    const duration = page.getByTestId('cdp-duration')
    await expect(duration.locator('.t-cell__note')).toContainText('5000')
    await duration.getByRole('button').click()
    const picker = page.locator('.t-picker:visible')
    const amount = picker.locator('.t-picker-item__group').first()
    const unit = picker.locator('.t-picker-item__group').last()
    await amount.getByRole('button', { name: '1', exact: true }).click()
    await unit.getByRole('button', { name: 'Minutes', exact: true }).click()
    await picker.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(duration.locator('.t-cell__note')).toContainText('60000')

    await open(page, 'family', 'file-picker')
    const fileRow = page.getByTestId('cdp-file-picker')
    const chooserPromise = page.waitForEvent('filechooser')
    await fileRow.getByRole('button').click()
    const chooser = await chooserPromise
    await chooser.setFiles({ name: 'local-file.txt', mimeType: 'text/plain', buffer: Buffer.from('local sample') })
    await expect(fileRow).toContainText('local-file.txt')
    await fileRow.locator('input[type=file]').dispatchEvent('cancel')
    await expect(fileRow).toContainText('local-file.txt')

    await open(page, 'family', 'upload')
    const avatar = page.getByTestId('cdp-avatar-upload')
    await avatar.getByRole('button').click()
    const upload = page.locator('.t-upload input[type=file]')
    await upload.setInputFiles({ name: 'not-an-image.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') })
    await expect(page.getByRole('alert')).toBeVisible()
    await upload.setInputFiles('public/mock/sticker-thumb.png')
    await expect(avatar.locator('img[src^="blob:"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Confirm', exact: true }).click()
    const preview = avatar.locator('.t-avatar img')
    await expect(preview).toHaveAttribute('src', /^blob:/u)
    const blob = await preview.getAttribute('src')
    if (!blob) throw new Error('Expected a local avatar preview')
    await page.getByRole('button', { name: 'Reset example', exact: true }).click()
    await expect(preview).toHaveCount(0)
    const revoked = await page.evaluate(
        async (url) =>
            fetch(url).then(
                () => false,
                () => true,
            ),
        blob,
    )
    expect(revoked).toBe(true)
})

test('keeps external-link demo requests within the safe local mock and captures its result', async ({ page, context }) => {
    await open(page, 'family', 'external-link')
    const location = new URL(page.url())
    const externalTargets: string[] = []
    await context.route('**/*', async (route) => {
        const requested = new URL(route.request().url())
        if (requested.origin === location.origin || requested.protocol === 'blob:') await route.continue()
        else {
            externalTargets.push(requested.href)
            await route.abort()
        }
    })
    const accepted = page.getByTestId('cdp-external-link').getByRole('link')
    const href = await accepted.getAttribute('href')
    expect(href && new URL(href).origin).toBe(location.origin)
    await accepted.click()
    await expect(page.getByTestId('captured-link').locator('.t-cell__note')).toHaveText('Example link captured')
    await page.getByTestId('cdp-external-link-error').getByRole('link').click()
    await expect(page.locator('.t-toast').getByRole('alert')).toContainText('Example link failed')
    expect(externalTargets).toEqual([])
    expect(context.pages()).toHaveLength(1)
})

test('operates grouped Input and File FormItems and retains the read-only composition', async ({ page }) => {
    await open(page, 'form', 'fields-input')
    const form = page.locator('.t-form')
    await expect(form.locator('.t-form__item')).toHaveCount(5)
    await form.locator('input[name=text]').fill('Local example')
    const password = form.locator('input[type=password]')
    await password.fill('sample-only')
    await expect(password).toHaveValue('sample-only')
    await form.locator('input[name=number]').fill('20')
    await form.locator('textarea').fill('Two\nlines')
    const stepper = form.locator('.t-stepper')
    await stepper.locator('.t-stepper__plus').click()
    await expect(stepper.locator('input')).toHaveValue('4')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)

    await open(page, 'form', 'fields-file')
    await expect(form.locator('.t-form__item')).toHaveCount(2)
    const readonly = form.getByText('Visible but not editable', { exact: true })
    await expect(readonly).toBeVisible()
    await expect(form.locator('input:not([type=file]), textarea')).toHaveCount(0)
    await form.locator('input[type=file]').setInputFiles('public/mock/sticker-thumb.png')
    await expect(form.locator('.t-upload img').first()).toHaveAttribute('src', /^blob:/u)
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})
