import { expect, test, type Locator, type Page } from '@playwright/test'

const url = '/setting/debug/widgets'
const open = (page: Page, section: string, scenario?: string) => page.goto(`${url}?section=${section}${scenario ? '&scenario=' + scenario : ''}`)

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

test('retains the debug entry and navigates through all three catalog groups', async ({ page }) => {
    await page.goto('/setting/debug')
    await page.getByText(/widget gallery|widget showcase|control gallery/i).click()
    await expect(page).toHaveURL(new RegExp(url + '$'))
    await page.getByRole('button', { name: 'Widget Catalog' }).click()
    await expect(page.getByRole('button', { name: 'Information' })).toBeVisible()
    for (const [section, count] of [
        ['information', 8],
        ['input-selection', 23],
        ['file-action-form', 20],
    ] as const) {
        await open(page, section)
        await expect(page.locator('[data-cdp-block="catalog"] [data-cdp-widget]')).toHaveCount(count)
    }
})

test('uses independent native pagination and retains existing rows during refresh', async ({ page }) => {
    await open(page, 'list', 'mixed')
    const left = page.locator('[data-cdp-block="Remote A"]')
    const right = page.locator('[data-cdp-block="Remote B"]')
    await expect(page.getByText('Available while loading').first()).toBeVisible()
    await expect(left.getByText('Remote A first a')).toBeVisible()
    await expect(right.getByText('Remote B first a')).toBeVisible()
    await left.getByRole('button', { name: 'Load more' }).click()
    await expect(left.getByText('Remote A first a')).toBeVisible()
    await expect(left.getByText('Remote A second a')).toBeVisible()
    await expect(right.getByText('Remote B second a')).toHaveCount(0)
    await right.getByRole('button', { name: 'Load more' }).focus()
    await right.getByRole('button', { name: 'Load more' }).press('Enter')
    await expect(right.getByText('Remote B second a')).toBeVisible()
    await page.getByRole('button', { name: 'Refresh' }).click()
    await expect(left.getByText('Remote A second a')).toBeVisible()
    await expect(left.getByText('Remote A second a')).toHaveCount(0)
    await expect(left.getByRole('button', { name: 'Load more' })).toBeVisible()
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
    await page.getByRole('button', { name: 'Load more' }).click()
    const footerMessage = page.getByText('Could not load more')
    await expect(footerMessage).toBeVisible()
    const footerText = await footerMessage.evaluate(rect)
    const footerButton = await retry.evaluate(rect)
    expect(footerButton.x - footerText.x - footerText.width).toBeGreaterThanOrEqual(8)
    expect(footerButton.y + footerButton.height / 2).toBeCloseTo(footerText.y + footerText.height / 2, 0)
    await expect(page.getByText('Remote A first a')).toBeVisible()
    await retry.click()
    await expect(page.getByText('Remote A second a')).toBeVisible()
    await open(page, 'list', 'empty')
    await expect(page.getByText('Nothing to show')).toBeVisible()
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0)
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

test('navigates accessible Navbar actions and validates a full native form', async ({ page }) => {
    await open(page, 'navbar', 'icon-action')
    await expect(page.locator('.cdp-navbar .t-safe-area-top')).toHaveCount(1)
    const icon = page.getByRole('button', { name: 'Example icon action' })
    await icon.press('Enter')
    await expect(page.getByTestId('activity-row')).toContainText('Action ran')
    await open(page, 'navbar', 'disabled')
    await expect(page.getByRole('button', { name: 'Run' })).toBeDisabled()
    await open(page, 'form', 'server-error')
    await expect(page.locator('.t-form__item')).toHaveCount(24)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('This example name is unavailable')).toBeVisible()
})

test('uses native single and multicolumn pickers and three time modes', async ({ page }) => {
    await open(page, 'widget', 'picker')
    const picker = page.locator('.t-picker:visible')
    await page.getByTestId('cdp-picker').getByRole('button').click()
    await expect(picker.locator('.t-picker-item__group')).toHaveCount(1)
    await picker.getByRole('button', { name: 'Cancel', exact: true }).click()
    await page.getByTestId('cdp-picker-multicolumn').getByRole('button').click()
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
    await expect(calendarRow).toContainText('2026-12-15')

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
    await expect(row).toContainText('Manual')
    await expect(row).not.toContainText('Automatic')
})

test('commits each native Slider and RangeSlider only once after releasing a drag', async ({ page }) => {
    for (const kind of ['slider', 'range-slider']) {
        await open(page, 'widget', kind)
        const widget = page.getByTestId('cdp-' + kind)
        const handle = widget.getByRole('slider').first()
        const count = page.getByTestId('slider-write-count')
        await handle.scrollIntoViewIfNeeded()
        const { x, y } = await handle.evaluate((element) => {
            const bounds = element.getBoundingClientRect()
            return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
        })
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + 65, y, { steps: 6 })
        await expect(count.locator('.t-cell__note')).toHaveText('0')
        await page.mouse.up()
        await expect(count.locator('.t-cell__note')).toHaveText('1')
    }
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
    await expect(page.getByTestId('activity-row')).toContainText('Action ran')
})

test('shows localized long content without horizontal overflow on mobile or tablet', async ({ page }, testInfo) => {
    for (const width of [375, 390, 768]) {
        await page.setViewportSize({ width, height: 844 })
        for (const theme of ['light', 'dark']) {
            await open(page, 'runtime', 'long-text')
            await page.getByTestId('preview-theme').getByRole('button').click()
            await page
                .locator('.t-action-sheet:visible')
                .getByRole('button', { name: theme === 'light' ? 'Light' : 'Dark', exact: true })
                .click()
            await expect(page.locator('html')).toHaveAttribute('theme-mode', theme)
            await expect(page.getByTestId('runtime-text')).toContainText('中文标题')
            const overflow = await page.locator('.cdp-content').evaluate((element) => element.scrollWidth - element.clientWidth)
            expect(overflow).toBeLessThanOrEqual(1)
            const path = testInfo.outputPath(`${width}-${theme}.png`)
            await page.screenshot({ path })
            await testInfo.attach(`${width}-${theme}`, { path, contentType: 'image/png' })
        }
    }
})

test('matches six native Skeleton layouts to the loaded Cells without replacing the Navbar', async ({ page }) => {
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
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0)
    await expect(page.locator('.cdp-remote .cdp-widget .t-cell')).toHaveCount(12)
    expect(await measure(page.locator('.cdp-remote .cdp-widget .t-cell'))).toEqual(placeholders)
})

test('keeps the registered control and Collapse Skeleton heights equal to their loaded rows', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 390, height: 844 })
    const measure = (row: Element) => {
        const { width, height } = row.getBoundingClientRect()
        return { width, height }
    }
    for (const kind of ['stepper', 'switch', 'checkbox', 'segmented', 'slider', 'range-slider', 'rate', 'readonly-collapse']) {
        await open(page, 'widget', kind)
        const waiting = page.locator('.cdp-remote .cdp-skeleton .t-cell').first()
        const loaded = page.locator('.cdp-remote .cdp-widget .t-cell').first()
        const before = await waiting.evaluate(measure)
        const after = await loaded.evaluate(measure)
        expect(after, kind).toEqual(before)
    }
})

test('operates each native selector from its FormItem before saving the standalone draft', async ({ page }) => {
    await open(page, 'form', 'all-formfields')
    const form = page.locator('.t-form')
    await expect(form.locator('.t-form__item')).toHaveCount(24)
    const slider = form.getByRole('slider', { name: 'Slider', exact: true })
    await slider.press('End')
    await expect(slider).toHaveAttribute('aria-valuenow', '100')
    const range = form.getByRole('slider', { name: 'Range slider 2', exact: true })
    await range.press('End')
    await expect(range).toHaveAttribute('aria-valuenow', '100')
    const rating = form.getByRole('slider', { name: 'Rating', exact: true })
    await rating.press('ArrowUp')
    await expect(rating).toHaveAttribute('aria-valuenow', '4')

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
    await expect(page).toHaveURL(new RegExp(url + '$'))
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
    await expect(page).toHaveURL(new RegExp(url + '$'))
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
    await expect(page).toHaveURL(new RegExp(url + '$'))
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

test('displays real waiting, failed, and successful operations from the Playground catalog', async ({ page }) => {
    await open(page, 'widget', 'copy-text')
    const pending = page.getByTestId('cdp-copy-text-pending')
    await pending.getByRole('button').click()
    await expect(pending.getByRole('button')).toHaveAttribute('aria-busy', 'true')
    await expect(page.locator('.t-toast').getByRole('status')).toContainText('Copied')
    await expect(pending.getByRole('status')).toHaveCount(0)
    const failure = page.getByTestId('cdp-copy-text-error')
    await failure.getByRole('button').click()
    await expect(failure.getByRole('alert')).toContainText('Example copy failed')
    await expect(failure.getByRole('status')).toHaveCount(0)
    await open(page, 'widget', 'navigation')
    const navigation = page.getByTestId('cdp-navigation-pending')
    await navigation.getByRole('button').click()
    await expect(navigation.getByRole('button')).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByTestId('navigation-complete')).toContainText('Navigation completed')
    await open(page, 'widget', 'form-dialog')
    await page.getByTestId('cdp-form-dialog-error').getByRole('button').click()
    await page.locator('.t-dialog:visible').getByRole('button', { name: 'Confirm' }).click()
    await expect(page.locator('.t-dialog:visible')).toContainText('This example name is unavailable')
})

test('opens registered SwipeCell actions with touch and closes a canceled gesture', async ({ page }) => {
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
        await expect(row.getByRole('button', { name: 'Run example action' })).toBeVisible()
        await row.getByRole('button', { name: 'Run example action' }).click()
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await expect(page).toHaveURL(/section=runtime/)
    }
})

test('requires confirmation for a dangerous swipe operation', async ({ page }) => {
    await open(page, 'widget', 'swipe-navigation')
    const row = page.getByTestId('cdp-swipe-navigation-cancel')
    const cell = row.locator('.t-cell')
    await cell.scrollIntoViewIfNeeded()
    await swipeLeft(cell, 'touchend')
    await row.getByRole('button', { name: 'Run example action', exact: true }).click()
    const dialog = page.locator('.t-dialog:visible')
    await expect(dialog).toContainText('This marks only this Playground operation as done.')
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(row.getByRole('status')).toHaveCount(0)
    await swipeLeft(cell, 'touchend')
    await row.getByRole('button', { name: 'Run example action', exact: true }).click()
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Done')
    await expect(row.getByRole('status')).toHaveCount(0)
})

test('hides a revealed demo secret after remounting its fixture', async ({ page }) => {
    await open(page, 'widget', 'secret')
    const row = page.getByTestId('cdp-secret-unmounted')
    await expect(row).not.toContainText('demo-only')
    await row.getByRole('button').click()
    await expect(row).toContainText('demo-only')
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(row).toBeVisible()
    await expect(row).not.toContainText('demo-only')
})

for (const section of ['information', 'input-selection', 'file-action-form']) {
    test(`opens every ${section} registry fixture from the catalog`, async ({ page }) => {
        test.setTimeout(60_000)
        await open(page, section)
        const rows = page.locator('[data-cdp-block="catalog"] [data-cdp-widget]')
        const labels = (await rows.locator('.t-cell__title-text').allTextContents()).map((label) => label.trim())
        expect(labels.length).toBeGreaterThan(0)
        for (const label of labels) {
            await page.getByRole('button', { name: label, exact: true }).click()
            await expect(page).toHaveURL(new RegExp('scenario=' + label + '$'))
            await expect(page.getByTestId('cdp-' + label)).toBeVisible()
            await page.getByRole('button', { name: 'Back', exact: true }).click()
            await expect(rows).toHaveCount(labels.length)
        }
    })
}

test('updates Navbar scenarios in place and replaces other Playground entries', async ({ page }) => {
    await page.goto(url)
    const entries = await page.evaluate(() => history.length)
    await page.getByRole('button', { name: 'Navbar', exact: true }).click()
    await expect(page).toHaveURL(/section=navbar$/)
    expect(await page.evaluate(() => history.length)).toBe(entries)
    const current = page.url()
    await page.getByRole('button', { name: 'Text action', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeVisible()
    await expect(page).toHaveURL(current)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Run', exact: true })).toHaveCount(0)
    await expect(page).toHaveURL(current)
})

test('uses the app locale for Playground captions, options, and native buttons', async ({ page }) => {
    await page.goto('/setting')
    await page.getByTestId('language').getByRole('button').click()
    const settingsPicker = page.locator('.t-picker:visible')
    await settingsPicker.getByRole('button', { name: '简体中文', exact: true }).click()
    await settingsPicker.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await open(page, 'widget', 'picker')
    await expect(page.getByRole('heading', { name: 'CDP 调试台' })).toBeVisible()
    const pickerRow = page.getByTestId('cdp-picker')
    await expect(pickerRow).toContainText('滚轮选择器')
    await pickerRow.getByRole('button').click()
    const picker = page.locator('.t-picker:visible')
    await expect(picker.getByRole('button', { name: '自动', exact: true })).toBeVisible()
    await picker.getByRole('button', { name: '取消', exact: true }).click()
    await open(page, 'form', 'all-formfields')
    await expect(page.getByRole('button', { name: '滚轮选择器 自动' })).toBeVisible()
    await expect(page.getByRole('button', { name: '树形选择器 团队 / 设计' })).toBeVisible()
    await open(page, 'runtime', 'locale')
    await page.getByRole('button', { name: '切换语言', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'CDP Playground' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
})

test('puts settings and swipe rows in native cards and renders the native group title', async ({ page }) => {
    await page.goto('/me')
    const profile = page.getByTestId('account')
    await expect(page.locator('.t-cell-group--card').filter({ has: profile })).toHaveCount(1)
    await open(page, 'runtime', 'swipe-gesture')
    const swipe = page.locator('.t-cell-group--card .t-swipe-cell .t-cell')
    await expect(swipe).toHaveCount(5)
    const title = page.locator('.t-cell-group__title').filter({ hasText: 'Swipe examples' })
    await expect(title).toHaveText('Swipe examples')
    await expect(title.locator('h2')).toHaveCount(0)
})

test('places Avatar in the right note and places Tag beside the label when configured', async ({ page }) => {
    await open(page, 'widget', 'avatar')
    const avatar = page.getByTestId('cdp-avatar-right')
    await expect(avatar.locator('.t-cell__note .t-avatar')).toBeVisible()
    await expect(avatar.locator('.t-cell__description .t-avatar')).toHaveCount(0)
    await open(page, 'widget', 'tag')
    await expect(page.getByTestId('cdp-tag').locator('.t-cell__note .t-tag')).toBeVisible()
    await expect(page.getByTestId('cdp-tag-label').locator('.t-cell__title-text .t-tag')).toBeVisible()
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
    await expect(row).toContainText('Confirmed edit')
})
