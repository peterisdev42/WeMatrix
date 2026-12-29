import { expect, test, type Locator, type Page } from '@playwright/test'
import { evidence, openRegression } from './cdp-reference/evidence'

const url = '/setting/debug/widgets'
const open = (page: Page, section: string, scenario?: string) => (['family', 'form', 'actions'].includes(section) ? openRegression(page, section, scenario) : page.goto(`${url}?section=${section}${scenario ? '&scenario=' + scenario : ''}`))
const showcase = (page: Page, section: 'control' | 'field', kind: string) => section === 'field' ? openRegression(page, section, kind) : page.goto(`${url}?section=${section}&control=${kind}`)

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

test('retains the debug entry, inline directory, canonical links and Back', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/setting/debug')
    await page.getByText(/widget gallery|widget showcase|control gallery/i).click()
    const root = new RegExp(url + '$')
    await expect(page).toHaveURL(root)
    const information = page.getByRole('button', { name: 'Information', exact: true })
    await expect(information).toHaveAttribute('aria-expanded', 'true')
    const category = page.getByRole('button', { name: 'Text editors', exact: true })
    await expect(category).toHaveAttribute('aria-expanded', 'false')
    const historyLength = await page.evaluate(() => history.length)
    await category.press('Space')
    await expect(category).toHaveAttribute('aria-expanded', 'true')
    await expect(page).toHaveURL(root)
    expect(await page.evaluate(() => history.length)).toBe(historyLength)
    await expect.poll(() => page.locator('[data-cdp-block="text-editors"] .t-collapse-panel__body').evaluate((panel) => panel.clientHeight)).toBeGreaterThan(100)
    await testInfo.attach('directory-expanded', { body: await page.screenshot(), contentType: 'image/png' })
    await page.getByRole('button', { name: 'Tag', exact: true }).click()
    await expect(page).toHaveURL(/section=control&control=tag$/)
    await page.reload()
    await expect(page).toHaveURL(/section=control&control=tag$/)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(root)
    await expect(category).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/setting\/debug$/)
    for (const [obsolete, name] of [
        ['information', 'Information'],
        ['input-selection', 'Text editors'],
        ['file-action-form', 'File & Media'],
    ] as const) {
        await open(page, obsolete)
        await expect(page).toHaveURL(root)
        await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-expanded', 'true')
    }
    await open(page, 'widget', 'unknown-widget')
    await expect(page).toHaveURL(root)
})
test('shows each control example statically under Cell Group Titles without a state selector', async ({ page }) => {
    await showcase(page, 'control', 'switch')
    const defaults = page.locator('[data-cdp-block="switch-default"]')
    const disabled = page.locator('[data-cdp-block="switch-disabled"]')
    await expect(defaults.locator('[data-cdp-widget]')).toHaveCount(2)
    await expect(disabled.locator('[data-cdp-widget]')).toHaveCount(2)
    await expect(defaults).toContainText('Basic switches')
    await expect(disabled).toContainText('Disabled')
    await expect(page.locator('[data-cdp-block="state-content-control"], [data-cdp-block="state-availability"], [data-cdp-block="state-operations"]')).toHaveCount(0)

    const enabled = page.getByTestId('cdp-switch').getByRole('switch')
    await enabled.click()
    await expect(enabled).toHaveAttribute('aria-checked', 'false')
    const locked = page.getByTestId('cdp-switch-disabled').getByRole('switch')
    await expect(locked).toBeDisabled()
    await expect(locked).toHaveAttribute('aria-checked', 'true')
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
    await page.locator('.cdp-content:not([inert] *)').evaluate((element) => {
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
    await page.getByRole('button', { name: 'Shared Foundations', exact: true }).click()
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
    await expect(footerRetry).toHaveClass(/t-button--outline/)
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
    await expect(dialog.getByText('Room members will see this nickname.')).toBeVisible()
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
    await input.fill('X')
    await confirm.click()
    await expect(dialog.getByRole('alert')).toHaveText('Enter at least two characters')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await cancel.click()

    const number = page.getByTestId('cdp-number')
    await number.getByRole('button').click()
    await expect(input).toHaveAttribute('type', 'number')
    await expect(input).toHaveValue('8')
    await input.fill('11')
    await confirm.click()
    await expect(dialog.getByRole('alert')).toBeVisible()
    const invalidField = dialog.locator('form .t-cell-group--card .t-form__item')
    await expect(invalidField.getByRole('alert')).toHaveCount(1)
    await expect(invalidField.locator('.t-cell .t-input')).toBeVisible()
    await expect(input).toHaveAccessibleDescription('Enter a number from 6 to 10. Enter a valid number')
    await expect(input).toBeFocused()
    await input.fill('9')
    await confirm.click()
    await expect(number.locator('.t-cell__note')).toHaveText('9')

    await open(page, 'shared', 'editing-binding')
    await expect(page.getByTestId('runtime-disabled').locator('.t-cell__right .t-icon-chevron-right')).toHaveCount(0)
    await expect(page.getByTestId('runtime-readonly').locator('.t-cell__right .t-icon-chevron-right')).toHaveCount(0)
    const failed = page.getByTestId('runtime-text')
    await failed.getByRole('button').click()
    await input.fill('Unsaved draft')
    await confirm.click()
    await expect(page.locator('.t-toast [role=alert]')).toHaveText('Example write failed')
    await expect(dialog.getByRole('alert')).toHaveCount(0)
    await expect(input).toHaveValue('Unsaved draft')
    await expect(dialog.locator('.t-form__item .t-cell .t-input')).toBeVisible()
    await expect(input).not.toHaveAttribute('aria-invalid', 'true')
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
        description: dialog.querySelector('.cdp-text-dialog__description')?.textContent?.trim() ?? '',
        buttons: [...dialog.querySelectorAll('button')].map((button) => button.textContent?.trim()),
        top: styles.marginTop,
        rounding: styles.borderRadius,
        verticalPadding: styles.getPropertyValue('--td-input-vertical-padding').trim(),
    }
}

test('renders a borderless FormInput Cell in the native Dialog with optional help', async ({ page }) => {
    await open(page, 'widget', 'text')
    for (const [row, description] of [
        ['cdp-text', ''],
        ['cdp-text-with-editor-description', 'Room members will see this nickname.'],
    ]) {
        await page.getByTestId(row).getByRole('button').click()
        const app = page.locator('.t-dialog:visible')
        const input = app.locator('form .t-form__item .t-cell .t-input input')
        await expect(input).toBeVisible()
        expect(await app.evaluate(nativeDialogStructure)).toEqual({
            inputs: 1,
            type: 'text',
            description,
            buttons: ['Cancel', 'Confirm'],
            top: '0px',
            rounding: '0px',
            verticalPadding: '0px',
        })
        await expect(input).toHaveAccessibleDescription(description)
        await app.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(app).toHaveCount(0)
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
    await expect(page.locator('.t-form .t-cell-group--card .t-form__item')).toHaveCount(1)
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
    const row = page.getByTestId('cdp-checkbox-group-empty')
    const opener = row.getByRole('button')
    const panel = page.getByRole('dialog', { name: 'Checkbox group', exact: true })
    await expect(row.getByRole('checkbox')).toHaveCount(0)
    await opener.press('Enter')
    await expect(panel).toBeFocused()
    const choice = panel.getByRole('checkbox', { name: 'Automatic', exact: true })
    await expect(choice).toHaveAttribute('aria-checked', 'false')
    await choice.press('Space')
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await choice.press('Escape')
    await expect(panel).toBeHidden()
    await expect(opener).toBeFocused()
    await expect(row.locator('.t-cell__note')).toHaveText('Choose')
    await opener.press('Enter')
    await expect(choice).toHaveAttribute('aria-checked', 'false')
    await panel.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(opener).toBeFocused()
    const multi = page.getByTestId('cdp-checkbox-group-multiple')
    await expect(multi).toContainText('Automatic, Manual')
})

test('changes the real read-only Cell, multiline description and Collapse content from the family controller', async ({ page }) => {
    await open(page, 'family', 'read-only')
    const note = page.getByTestId('cdp-readonly').locator('.t-cell__note')
    const multiline = page.getByTestId('cdp-readonly-multiline').locator('.t-cell__description')
    const collapse = page.getByTestId('cdp-readonly-collapse')
    const header = collapse.getByRole('button')
    await header.press('Enter')
    const details = collapse.locator('.t-collapse-panel__content p')
    const values = [note, multiline, details]
    for (const value of values) await expect(value).toHaveText(/\S/u)
    const initialNote = await note.textContent()
    const select = async (option: string) => {
        await page.getByTestId('state-content-control').getByRole('button').click()
        await page.locator('.t-action-sheet:visible').getByRole('button', { name: option, exact: true }).click()
    }
    await select('Empty content')
    await expect(note).toHaveCount(0)
    await expect(multiline).toHaveCount(0)
    await expect(details).toHaveText('')
    await select('Long text')
    for (const value of values) await expect(value).toContainText('A long Widget title for testing wrapping')
    await page.getByRole('button', { name: 'Reset example' }).click()
    await expect(note).toHaveText(initialNote ?? '')
    await expect(header).toHaveAttribute('aria-expanded', 'false')
})

test('opens genuinely empty Cascader and TreeSelect option sources and leaves no committed path', async ({ page }) => {
    for (const kind of ['cascader', 'tree-select']) {
        await showcase(page, 'control', kind)
        const row = page.getByTestId('cdp-' + kind + '-no-options').locator('.t-cell')
        await expect(row).toHaveAttribute('aria-disabled', 'true')
        await expect(row).toContainText('No options available')
        await expect(row.locator('.t-cell__right')).toHaveCount(0)
        const position = await page.evaluate(() => history.state.position)
        const hit = await row.boundingBox()
        await page.mouse.click(hit!.x + hit!.width / 2, hit!.y + hit!.height / 2)
        for (const key of ['Enter', ' ']) await row.dispatchEvent('keydown', { key })
        await expect(page.getByRole('dialog')).toHaveCount(0)
        expect(await page.evaluate(() => history.state.position)).toBe(position)
    }
})

test('rejects disabled native wheel and tree options without replacing the committed selection', async ({ page }) => {
    await open(page, 'family', 'picker')
    const pickerRow = page.getByTestId('cdp-picker')
    await pickerRow.getByRole('button').click()
    const wheel = page.locator('.t-picker:visible')
    const disabledWheel = wheel.locator('.t-picker-item__item--disabled').filter({ hasText: 'Unavailable' })
    await expect(disabledWheel).toBeVisible()
    await disabledWheel.dispatchEvent('pointerup', { pointerType: 'mouse', button: 0 })
    await wheel.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(pickerRow.locator('.t-cell__note')).toHaveText('Automatic')

    for (const kind of ['cascader', 'tree-select']) {
        await open(page, 'family', kind)
        const row = page.getByTestId('cdp-' + kind)
        const note = row.locator('.t-cell__note')
        const initial = await note.textContent()
        await row.getByRole('button').click()
        const panel = kind === 'cascader' ? page.locator('.t-cascader:visible') : page.locator('.cdp-selector:visible')
        if (kind === 'cascader') await panel.locator('.t-cascader__step').getByText('Team', { exact: true }).click()
        await panel.getByText('Operations', { exact: true }).first().click()
        const disabledNode = panel.getByText('Planning', { exact: true })
        await expect(disabledNode).toBeVisible()
        await disabledNode.dispatchEvent('click')
        await expect(panel).toBeVisible()
        await panel.press('Escape')
        await expect(note).toHaveText(initial ?? '')
    }
})

test('commits each native Slider and both RangeSlider handles once per release', async ({ page }) => {
    await openRegression(page, 'family', 'slider')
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
    await openRegression(page, 'runtime', 'swipe-gesture')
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
                const overflow = await page.locator('.cdp-content:not([inert] *)').evaluate((element) => element.scrollWidth - element.clientWidth)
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
    await expect(form.locator('.t-form__item')).toHaveCount(11)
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
    await expect(form.locator('.t-form__item')).toHaveCount(17)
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

test('changes each native Form selector and commits the resulting standalone draft', async ({ page }) => {
    await open(page, 'form', 'fields-selectors')
    const form = page.locator('.t-form')
    const wheel = page.locator('.t-picker:visible')
    const calendar = page.locator('.t-calendar:visible')
    const procedure = [
        ['Picker', wheel, () => wheel.locator('.t-picker-item__item').filter({ hasText: 'Manual' }).press('Enter')],
        [
            'Cascader',
            page.locator('.t-cascader:visible'),
            async () => {
                const panel = page.locator('.t-cascader:visible')
                await panel.locator('.t-cascader__step').getByText('Team', { exact: true }).click()
                await panel.getByText('Operations', { exact: true }).first().click()
            },
        ],
        ['Tree select', page.locator('.cdp-selector:visible'), () => page.locator('.cdp-selector:visible').getByText('Operations', { exact: true }).click()],
        ['Calendar', calendar, () => calendar.getByRole('button', { name: '12', exact: true }).first().press('Enter')],
        [
            'Date range',
            calendar,
            async () => {
                for (const day of ['12', '15']) await calendar.getByRole('button', { name: day, exact: true }).first().press('Enter')
            },
        ],
        ['Date picker', wheel, () => wheel.locator('.t-picker-item__group').last().locator('.t-picker-item__item').filter({ hasText: /^12\D/u }).press('Enter')],
        ['Time picker', wheel, () => wheel.locator('.t-picker-item__group').first().locator('.t-picker-item__item').filter({ hasText: /^11\D/u }).press('Enter')],
        ['Date and time', wheel, () => wheel.locator('.t-picker-item__group').nth(2).locator('.t-picker-item__item').filter({ hasText: /^12\D/u }).press('Enter')],
        ['Color', page.locator('.cdp-selector:visible'), () => page.locator('.cdp-selector:visible .t-color-picker__swatches-item').nth(1).click()],
    ] as const
    for (const [field, panel, select] of procedure) {
        const opener = form.getByRole('button', { name: new RegExp('^' + field + ' ') })
        const initial = await opener.textContent()
        await opener.press('Enter')
        await select()
        if (field !== 'Cascader') await panel.getByRole('button', { name: 'Confirm', exact: true }).click()
        await expect(panel).toBeHidden()
        await expect(opener).not.toHaveText(initial?.trim() ?? '')
    }
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('edits native boolean and choice FormItems and enforces disabled choices', async ({ page }) => {
    await open(page, 'form', 'fields-direct')
    const form = page.locator('.t-form')
    const toggle = form.getByRole('switch', { name: 'Enabled', exact: true })
    const optIn = form.getByRole('checkbox', { name: 'Opt in', exact: true })
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await expect(optIn).toHaveAttribute('aria-checked', 'false')
    await toggle.press('Space')
    await optIn.press('Space')
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await expect(optIn).toHaveAttribute('aria-checked', 'true')

    const radioEntry = form.getByRole('button', { name: /^Radio / })
    await expect(form.getByRole('radio')).toHaveCount(0)
    await radioEntry.press('Enter')
    const radioField = page.getByRole('dialog', { name: 'Radio', exact: true })
    const radio = radioField.getByRole('radio', { name: 'Manual', exact: true })
    await expect(radioField.getByRole('radio', { name: 'Unavailable', exact: true })).toBeDisabled()
    await radio.press('Enter')
    await expect(radio).toBeChecked()
    await expect(radioEntry).toContainText('Automatic')
    await radioField.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(radioField).toBeHidden()
    await expect(radioEntry).toContainText('Manual')
    const checkboxEntry = form.getByRole('button', { name: /^Checkbox group / })
    await checkboxEntry.click()
    const checkboxField = page.getByRole('dialog', { name: 'Checkbox group', exact: true })
    const groupOption = checkboxField.getByRole('checkbox', { name: 'Automatic', exact: true })
    const blockedGroupOption = checkboxField.getByRole('checkbox', { name: 'Unavailable', exact: true })
    await expect(checkboxField.getByRole('checkbox', { name: 'Manual', exact: true })).toHaveAttribute('aria-checked', 'true')
    await expect(groupOption).toHaveAttribute('aria-checked', 'false')
    await blockedGroupOption.dispatchEvent('click')
    await expect(blockedGroupOption).toHaveAttribute('aria-checked', 'false')
    await groupOption.press('Space')
    await expect(groupOption).toHaveAttribute('aria-checked', 'true')
    await checkboxField.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(checkboxField).toBeHidden()
    await expect(checkboxEntry).toContainText('Manual, Automatic')

    const segments = form.locator('.t-segmented')
    await segments.press('ArrowLeft')
    await expect(segments.locator('.t-segmented__item--active')).toHaveText('Automatic')
    const blockedSegment = segments.locator('.t-segmented__item--disabled').filter({ hasText: 'Unavailable' })
    await blockedSegment.scrollIntoViewIfNeeded()
    const bounds = await blockedSegment.boundingBox()
    if (!bounds) throw new Error('Missing disabled native segment')
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await expect(segments.locator('.t-segmented__item--active')).toHaveText('Automatic')
    const rating = form.getByRole('slider', { name: 'Half-star rating', exact: true })
    await expect(rating).toHaveAttribute('aria-valuenow', '2.5')
    await rating.press('ArrowUp')
    await expect(rating).toHaveAttribute('aria-valuenow', '3')
    await rating.press('Home')
    await expect(rating).toHaveAttribute('aria-valuenow', '0')
    await rating.press('End')
    await expect(rating).toHaveAttribute('aria-valuenow', '4')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('opens empty and unavailable choice sources in the actual grouped FormFields without writing a default', async ({ page }) => {
    await open(page, 'form', 'fields-direct')
    const form = page.locator('.t-form')
    const field = (name: string) => form.locator('.t-form__item').filter({ has: page.getByText(name, { exact: true }) })
    const emptyRadio = field('No radio option selected').getByRole('button')
    await emptyRadio.press('Enter')
    const radioPanel = page.getByRole('dialog', { name: 'No radio option selected', exact: true })
    await expect(radioPanel.locator('input:checked')).toHaveCount(0)
    await expect(radioPanel.getByRole('button', { name: 'Confirm', exact: true })).toBeDisabled()
    await radioPanel.press('Escape')
    await expect(radioPanel).toBeHidden()
    const emptyCheckbox = field('No checkbox option selected').getByRole('button')
    await emptyCheckbox.press('Enter')
    const checkboxPanel = page.getByRole('dialog', { name: 'No checkbox option selected', exact: true })
    const emptyChecks = checkboxPanel.getByRole('checkbox')
    await expect(emptyChecks).toHaveCount(3)
    for (const option of await emptyChecks.all()) await expect(option).toHaveAttribute('aria-checked', 'false')
    await checkboxPanel.press('Escape')
    await expect(checkboxPanel).toBeHidden()

    await open(page, 'form', 'fields-selectors')
    const emptySelectors = [
        ['No picker option selected', '.t-picker:visible', false],
        ['Empty cascader', '.t-cascader:visible', false],
        ['No Cascader choices', '.t-cascader:visible', true],
        ['No tree node selected', '.cdp-selector:visible', false],
        ['No TreeSelect choices', '.cdp-selector:visible', true],
        ['No date selected', '.t-calendar:visible', false],
        ['No date range selected', '.t-calendar:visible', false],
    ] as const
    for (const [label, selector, noOptions] of emptySelectors) {
        if (noOptions) {
            const row = field(label).locator('.t-cell')
            await expect(row).toHaveAttribute('aria-disabled', 'true')
            await expect(row).toContainText('No options available')
            await expect(row.locator('.t-cell__right')).toHaveCount(0)
            await row.click()
            for (const key of ['Enter', ' ']) await row.dispatchEvent('keydown', { key })
            await expect(page.locator(selector)).toHaveCount(0)
            continue
        }
        const opener = field(label).getByRole('button')
        await expect(opener.locator('.t-cell__note')).toHaveText('Choose')
        await opener.press('Enter')
        const panel = page.locator(selector)
        await expect(panel).toBeVisible()
        if (selector.includes('calendar')) await expect(panel.getByRole('button', { name: 'Confirm', exact: true })).toBeDisabled()
        if (selector.includes('picker')) await panel.getByRole('button', { name: 'Cancel', exact: true }).click()
        else await panel.press('Escape')
        await expect(panel).toBeHidden()
        await expect(opener.locator('.t-cell__note')).toHaveText('Choose')
    }
    const multiple = field('Two columns').getByRole('button')
    await multiple.press('Enter')
    await expect(page.locator('.t-picker:visible .t-picker-item__group')).toHaveCount(2)
})

test('enforces native Form Stepper and slider bounds, ordering, step and drag', async ({ page }) => {
    await open(page, 'form', 'fields-input')
    const stepper = page.locator('.t-form .t-stepper')
    const quantity = stepper.locator('input')
    await expect(quantity).toHaveValue('2')
    await stepper.locator('.t-stepper__minus').click()
    await expect(quantity).toHaveValue('0')
    for (const next of ['2', '4', '6', '8', '10']) {
        await stepper.locator('.t-stepper__plus').click()
        await expect(quantity).toHaveValue(next)
    }
    await stepper.locator('.t-stepper__plus').dispatchEvent('click')
    await expect(quantity).toHaveValue('10')

    await open(page, 'form', 'fields-direct')
    const form = page.locator('.t-form')
    const slider = form.getByRole('slider', { name: 'Slider', exact: true })
    const lower = form.getByRole('slider', { name: 'Range slider 1', exact: true })
    const upper = form.getByRole('slider', { name: 'Range slider 2', exact: true })
    await slider.press('Home')
    await expect(slider).toHaveAttribute('aria-valuenow', '0')
    await slider.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '5')
    await lower.press('End')
    await expect(lower).toHaveAttribute('aria-valuenow', '60')
    await expect(upper).toHaveAttribute('aria-valuemin', '60')
    await lower.press('Home')
    await expect(lower).toHaveAttribute('aria-valuenow', '0')
    await lower.press('ArrowRight')
    await expect(lower).toHaveAttribute('aria-valuenow', '5')
    for (const thumb of [slider, lower, upper]) {
        const previous = Number(await thumb.getAttribute('aria-valuenow'))
        await thumb.scrollIntoViewIfNeeded()
        const bounds = await thumb.boundingBox()
        if (!bounds) throw new Error('Missing real slider thumb')
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
        await page.mouse.down()
        await page.mouse.move(bounds.x + bounds.width / 2 + 40, bounds.y + bounds.height / 2, { steps: 5 })
        await page.mouse.up()
        await expect.poll(async () => Number(await thumb.getAttribute('aria-valuenow'))).toBeGreaterThan(previous)
    }
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('leaves an empty Upload FormItem unchanged on type and size errors, then selects and removes files', async ({ page }) => {
    await open(page, 'form', 'fields-file')
    const form = page.locator('.t-form')
    await form.getByRole('button', { name: /^Upload / }).click()
    const panel = page.getByRole('dialog', { name: 'Upload' })
    const file = panel.locator('.t-upload input[type=file]')
    const remove = panel.locator('.t-upload__delete-btn, .t-upload__list-item-delete')
    await expect(remove).toHaveCount(0)
    await file.setInputFiles({ name: 'wrong.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') })
    await expect(panel.getByRole('alert')).toHaveText('The selected file cannot be added')
    await expect(remove).toHaveCount(0)
    await file.setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(100_001) })
    await expect(panel.getByRole('alert')).toHaveText('The selected file exceeds the size limit')
    await expect(remove).toHaveCount(0)
    const images = ['first.png', 'second.png'].map((name) => ({ name, mimeType: 'image/png', buffer: Buffer.from('sample') }))
    await file.setInputFiles(images)
    await expect(remove).toHaveCount(2)
    await remove.last().click()
    await expect(remove).toHaveCount(1)
    await panel.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(form).toContainText('first.png')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('respects native Form selector limits and cancels edited date, time and color drafts', async ({ page }) => {
    await open(page, 'form', 'fields-selectors')
    const form = page.locator('.t-form')
    const field = (label: string) => form.getByRole('button', { name: new RegExp('^' + label + ' ') })
    for (const [label, selector, disabledClass] of [
        ['Picker', '.t-picker:visible', '.t-picker-item__item--disabled'],
        ['Cascader', '.t-cascader:visible', '.t-radio__title--disabled'],
        ['Tree select', '.cdp-selector:visible', '.t-tree-select__item--disabled, .t-side-bar-item--disabled'],
        ['Calendar', '.t-calendar:visible', '.t-calendar__dates-item[aria-disabled=true]'],
        ['Date range', '.t-calendar:visible', '.t-calendar__dates-item[aria-disabled=true]'],
    ] as const) {
        const opener = field(label)
        const prior = (await opener.textContent())?.trim()
        await opener.press('Enter')
        const panel = page.locator(selector)
        if (label === 'Cascader') await panel.locator('.t-cascader__step').getByText('Team', { exact: true }).click()
        const blocked = panel.locator(disabledClass).first()
        await expect(blocked).toBeVisible()
        await blocked.dispatchEvent('click')
        await expect(panel).toBeVisible()
        if (label === 'Picker') await panel.getByRole('button', { name: 'Cancel', exact: true }).click()
        else await panel.press('Escape')
        await expect(opener).toHaveText(prior ?? '')
    }

    const wheel = page.locator('.t-picker:visible')
    const column = (index: number) => wheel.locator('.t-picker-item__group').nth(index).locator('.t-picker-item__item')
    for (const [label, count, check] of [
        [
            'Date picker',
            13,
            async () => {
                await expect(column(2).first()).toContainText(/^0?8\D/u)
                await expect(column(2).last()).toContainText(/^20\D/u)
                await column(2).first().press('Enter')
            },
        ],
        [
            'Time picker',
            24,
            async () => {
                await expect(column(0).first()).toContainText(/^0\D/u)
                await expect(column(0).last()).toContainText(/^23\D/u)
                await expect(column(1)).toHaveCount(60)
                await expect(column(1).last()).toContainText(/^59\D/u)
                await column(0).first().press('Enter')
            },
        ],
        [
            'Date and time',
            13,
            async () => {
                await column(2).first().press('Enter')
                await expect(column(3).first()).toContainText(/^0?9\D/u)
                await column(3).first().press('Enter')
                await expect(column(4).first()).toContainText(/^15\D/u)
            },
        ],
    ] as const) {
        const opener = field(label)
        const prior = (await opener.textContent())?.trim()
        await opener.press('Enter')
        await expect(column(label === 'Time picker' ? 0 : 2)).toHaveCount(count)
        await check()
        await wheel.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(opener).toHaveText(prior ?? '')
    }
    const color = field('Color')
    const priorColor = (await color.textContent())?.trim()
    await color.press('Enter')
    const palette = page.locator('.cdp-selector:visible')
    await palette.locator('.t-color-picker__swatches-item').nth(1).click()
    await palette.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(color).toHaveText(priorColor ?? '')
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

test('P07 closes only the open Form selector on browser Back, then protects the changed outer draft', async ({ page }) => {
    await open(page, 'form', 'field-catalog')
    const parentUrl = page.url()
    await page.getByRole('button', { name: 'Selector fields' }).click()
    const form = page.locator('.t-form')
    const opener = form.getByRole('button', { name: /^Picker / })
    await opener.click()
    const picker = page.locator('.t-picker:visible')
    await picker.getByRole('button', { name: 'Manual', exact: true }).click()
    await picker.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(opener).toContainText('Manual')
    await opener.click()
    await picker.getByRole('button', { name: 'Automatic', exact: true }).click()
    const formUrl = page.url()
    await page.goBack()
    await expect(picker).toBeHidden()
    await expect(page).toHaveURL(formUrl)
    await expect(opener).toHaveText(/Manual/)
    await expect(opener).toBeFocused()
    await expect(page.getByText('Discard changes?')).toBeHidden()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByText('Discard changes?')).toBeVisible()
    await page.getByRole('button', { name: 'Discard', exact: true }).click()
    await expect(page).toHaveURL(parentUrl)
})

test('stages an Upload file locally and commits only after confirmation', async ({ page }) => {
    await open(page, 'widget', 'file-upload')
    const row = page.getByTestId('cdp-file-upload-multiple')
    await row.getByRole('button').click()
    await page.locator('.t-upload input[type=file]').setInputFiles({ name: 'local-example.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') })
    await expect(row).not.toContainText('local-example.txt')
    await page.getByRole('dialog', { name: 'Multiple files' }).getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row).toContainText('local-example.txt')
})

test('previews a chosen image with ImageViewer and revokes its local URL on cancel', async ({ page }) => {
    await open(page, 'widget', 'image-upload')
    const row = page.getByTestId('cdp-image-upload-multiple')
    await row.getByRole('button').click()
    await page.locator('.t-upload input[type=file]').setInputFiles({
        name: 'pixel.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64'),
    })
    const thumbnail = page.locator('.t-upload__image img')
    await expect(thumbnail).toHaveAttribute('src', /^blob:/)
    const url = await thumbnail.getAttribute('src')
    const opener = page.getByRole('button', { name: 'Preview image pixel.png', exact: true })
    await opener.press('Enter')
    const viewer = page.locator('.t-image-viewer:visible')
    await expect(viewer).toBeVisible()
    await expect(viewer.locator('img').first()).toHaveAttribute('src', /^blob:/)
    await expect
        .poll(() =>
            viewer.evaluate((node) => {
                const bounds = node.getBoundingClientRect()
                return { top: bounds.top, height: bounds.height, viewport: window.innerHeight, nestedPopup: Boolean(node.closest('.t-popup')) }
            }),
        )
        .toEqual({ top: 0, height: page.viewportSize()!.height, viewport: page.viewportSize()!.height, nestedPopup: false })
    const close = viewer.getByRole('button', { name: 'Close' })
    await expect(close).toBeFocused()
    await close.press('Escape')
    await expect(opener).toBeFocused()
    await opener.press('Space')
    await viewer.getByRole('button', { name: 'Close' }).click()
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

test('displays real waiting, failed, and successful operations with a natural retry', async ({ page }) => {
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
    const pending = page.getByRole('button', { name: 'Refresh devices', exact: true })
    await pending.click()
    await expect(pending).toHaveAttribute('aria-busy', 'true')
    await pending.dispatchEvent('click')
    await expect(page.locator('.t-toast').getByRole('alert')).toContainText('Example action failed')
    await expect(pending).not.toHaveAttribute('aria-busy', 'true')
    await pending.click()
    await expect(pending).toHaveAttribute('aria-busy', 'true')
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Done')
})
test('opens registered SwipeCell actions with touch and closes a canceled gesture', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 })
    await openRegression(page, 'runtime', 'swipe-gesture')
    await page.getByTestId('state-disable-swipe-action').getByRole('switch').press('Space')
    const kinds = ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page']
    for (const kind of kinds) {
        const row = page.getByTestId('cdp-' + kind)
        const cell = row.locator('.t-cell')
        await cell.evaluate(async (element) => {
            element.scrollIntoView({ block: 'center' })
            await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        })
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
        const disabled = row.getByRole('button', { name: kind === 'swipe-status' ? 'Disabled' : 'Delete example', exact: true })
        await expect(disabled).toBeVisible()
        await expect(disabled).toBeDisabled()
        await disabled.dispatchEvent('click')
        await expect(action).toBeVisible()
        await expect(page.locator('.t-toast:visible')).toHaveCount(0)
        await action.click()
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await expect(page).toHaveURL(/section=family&scenario=swipe-cell$/)
    }
})

test('keeps native form cards when entering through a Cell or SwipeCell', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const kind of ['form-page', 'swipe-form-page']) {
        await open(page, 'widget', kind)
        const fromSwipe = kind === 'swipe-form-page'
        const opener = page.getByTestId('cdp-' + kind).locator('.t-cell')
        const cellPadding = fromSwipe ? await opener.evaluate((cell) => getComputedStyle(cell).padding) : '16px'
        if (fromSwipe) await opener.click()
        await expect(page).toHaveURL(new RegExp(`section=control-form&control=${kind}$`))
        const form = page.locator('.t-form .t-cell-group--card')
        const rows = page.locator('.t-form .t-form__item')
        await expect(rows).toHaveCount(fromSwipe ? 3 : 25)
        await expect(page.locator('.t-cell .t-form')).toHaveCount(0)
        const titles = fromSwipe ? ['Name', 'Budget', 'Enabled'] : ['Name', 'Member limit', 'Enabled']
        for (const title of titles) {
            const row = rows.filter({ has: page.locator('.t-cell__title-text').filter({ hasText: new RegExp('^' + title) }) })
            const cell = row.locator('.t-cell')
            await expect(cell).toHaveCount(1)
            await expect(cell.locator('.t-cell__title-text')).toContainText(title)
            await expect(row.locator('.t-form__label')).toBeHidden()
            expect(await cell.evaluate((element) => getComputedStyle(element).padding)).toBe(cellPadding)
        }
        await expect(form.locator('.t-cell__title-text .t-cell--required').first()).toBeVisible()
        await expect(form.getByRole('textbox', { name: 'Name' })).toBeVisible()
        await expect(form.getByRole('spinbutton', { name: titles[1] })).toBeVisible()
        await expect(form.getByRole('switch', { name: 'Enabled' })).toBeVisible()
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
    await expect(dialog).toContainText('This changes only the example.')
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(row.getByRole('status')).toHaveCount(0)
    await swipeLeft(cell, 'touchend')
    await row.getByRole('button', { name: 'Delete example', exact: true }).click()
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Done')
    await expect(row.getByRole('status')).toHaveCount(0)
})

test('presents all four SwipeCell tones and opens equivalent keyboard actions for every registered swipe row', async ({ page }) => {
    await open(page, 'family', 'swipe-cell')
    const tones = [
        ['cdp-swipe-status-neutral', 'Unknown'],
        ['cdp-swipe-status', 'Available'],
        ['cdp-swipe-status-warning', 'Needs review'],
        ['cdp-swipe-status-error', 'Unavailable'],
    ] as const
    const colors = new Set<string>()
    for (const [id, label] of tones) {
        const state = page.getByTestId(id).locator('.t-cell__note')
        await expect(state).toHaveText(label)
        colors.add(await state.locator('.t-badge--dot').evaluate((badge) => getComputedStyle(badge).backgroundColor))
    }
    expect(colors.size).toBe(4)
    for (const kind of ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page']) {
        await page
            .getByTestId('cdp-' + kind)
            .getByRole('group', { name: 'Row actions' })
            .press('Shift+F10')
        await expect(page).toHaveURL(/section=actions$/)
        await page.getByRole('button', { name: 'Back', exact: true }).click()
        await expect(page).toHaveURL(/section=family&scenario=swipe-cell$/)
    }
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

const expectedWidgetDirectory = {
    information: ['readonly', 'readonly-multiline', 'readonly-collapse', 'copy-text', 'secret', 'status', 'tag', 'avatar'],
    'text-editors': ['text', 'textarea', 'password', 'number'],
    'direct-controls': ['stepper', 'switch', 'checkbox', 'segmented', 'slider', 'range-slider', 'rate'],
    selectors: ['radio-group', 'checkbox-group', 'action-sheet', 'picker', 'cascader', 'tree-select', 'color-picker'],
    'date-time': ['calendar', 'date-range', 'date-picker', 'time-picker', 'datetime-picker', 'duration'],
    'file-media': ['image-upload'],
    'navigation-actions': ['navigation'],
    swipe: ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page'],
    forms: ['form-page', 'form-sheet'],
}

for (const [category, kinds] of Object.entries(expectedWidgetDirectory)) {
    test(`opens every ${category} control directly with native group titles and isolated rows`, async ({ page }) => {
        test.setTimeout(60_000)
        await open(page, 'category', category)
        const rows = page.locator('[data-cdp-block="' + category + '"] [data-cdp-widget]:not([data-cdp-widget^=workflow-])')
        await expect(rows).toHaveCount(kinds.length)
        expect(await rows.evaluateAll((entries) => entries.map((entry) => entry.getAttribute('data-cdp-widget')))).toEqual(kinds)
        for (const kind of kinds) {
            await page.getByTestId(kind).getByRole('button').click()
            await expect(page).toHaveURL(new RegExp('section=control' + (category === 'forms' ? '-form' : '') + '&control=' + kind + '$'))
            if (category === 'forms') {
                const form = page.locator('.t-form')
                await expect(form.locator('.t-form__item')).toHaveCount(25)
                const dismiss = page.getByRole('button', { name: kind === 'form-sheet' ? 'Cancel' : 'Back', exact: true })
                await dismiss.click()
                await expect(rows).toHaveCount(kinds.length)
                continue
            }
            if (kind === 'segmented') {
                await expect(page.locator('.cdp-segmented-bar.t-segmented')).toBeVisible()
                await page.getByRole('button', { name: 'Back', exact: true }).click()
                await expect(rows).toHaveCount(kinds.length)
                continue
            }
            const groups = page.locator('.cdp-list:not([inert] *) [data-cdp-block]')
            expect(await groups.count()).toBeGreaterThan(0)
            for (const group of await groups.all()) {
                await expect(group.locator('.t-cell-group__title[role="heading"]')).toHaveText(/\S/)
                const widgets = group.locator('[data-cdp-widget]')
                expect(await widgets.count()).toBeGreaterThan(0)
                for (const widget of await widgets.all()) {
                    const prefix = category === 'file-media' ? '(file-picker|file-upload|image-upload|avatar-upload)' : category === 'navigation-actions' ? '(navigation|external-link|action|action-menu|confirm-action|danger-action|download|share)' : kind
                    await expect(widget).toHaveAttribute('data-cdp-widget', new RegExp('^cdp-' + prefix + '(?:-|$)'))
                }
            }
            await expect(page.locator('.cdp-skeleton, [data-cdp-widget^="state-"], [data-cdp-widget="preview-theme"]')).toHaveCount(0)
            await page.getByRole('button', { name: 'Back', exact: true }).click()
            await expect(rows).toHaveCount(kinds.length)
        }
    })
}
test('updates Navbar in place and shows the pending spinner and result Toasts', async ({ page }) => {
    await page.goto(url)
    await page.setViewportSize({ width: 375, height: 844 })
    await expect(page.locator('.cdp-navbar .t-navbar__right button')).toHaveCount(0)
    await page.getByRole('button', { name: 'Shared Foundations', exact: true }).click()
    await page.getByRole('button', { name: 'Navbar', exact: true }).click()
    await expect(page).toHaveURL(/section=navbar$/)
    const entries = await page.evaluate(() => history.length)
    const current = page.url()
    await expect(page.locator('.cdp-navbar .t-navbar__right button')).toHaveCount(0)
    expect(await page.evaluate(() => history.length)).toBe(entries)
    const run = page.getByRole('button', { name: 'Run', exact: true })
    await page.getByRole('button', { name: 'Pending', exact: true }).click()
    await run.click()
    await expect(run).toBeDisabled()
    await expect(run.locator('.t-loading')).toBeVisible()
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('Done')
    await expect(run).toBeEnabled()
    await page.getByRole('button', { name: 'Pending failure', exact: true }).click()
    await run.click()
    await expect(run.locator('.t-loading')).toBeVisible()
    await expect(page.locator('.t-toast').getByRole('alert')).toHaveText('Example action failed')
    await expect(page).toHaveURL(/scenario=pending-failure$/)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/scenario=pending$/)
    await expect(run).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(run).toHaveCount(0)
    await page.getByRole('button', { name: 'Overflow title', exact: true }).click()
    const heading = page.locator('.t-navbar__center-title:not([inert] *)')
    const back = page.getByRole('button', { name: 'Back', exact: true })
    await expect(heading).toHaveText(/Configuration-driven/iu)
    const titleLeft = await heading.evaluate((node) => node.getBoundingClientRect().left)
    const backRight = await back.evaluate((node) => node.getBoundingClientRect().right)
    expect(titleLeft).toBeGreaterThanOrEqual(backRight)
    await back.click()
    await expect(page).toHaveURL(current)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Navbar', exact: true })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(url + '$'))
    expect(await page.evaluate(() => history.length)).toBeGreaterThan(entries)
})

test('restores the scroll offset when leaving a Playground widget and going back to the catalog', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 360 })
    await open(page, 'category', 'date-time')
    const content = page.locator('.cdp-content:not([inert] *)')
    const target = page.getByRole('button', { name: 'Date and time picker', exact: true })
    await target.scrollIntoViewIfNeeded()
    const offset = await content.evaluate((element) => element.scrollTop)
    expect(offset).toBeGreaterThan(0)
    await target.click()
    await expect(page).toHaveURL(/control=datetime-picker$/)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(url + '$'))
    await expect(page.getByRole('button', { name: 'Date and time', exact: true })).toHaveAttribute('aria-expanded', 'true')
    await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeCloseTo(offset, 0)
})

test('retains native selection popups and shows a spinner on the option or confirmation during saving', async ({ page }) => {
    await mountProbe(page, 'selector-write', 'action-sheet')
    await page.getByTestId('cdp-action-sheet-saving').getByRole('button').click()
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(sheet.locator('.t-icon-check')).toHaveCount(0)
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

test('shows the configured textarea counter and previews the first nonempty line while preserving the full draft', async ({ page }) => {
    await open(page, 'widget', 'textarea')
    const row = page.getByTestId('cdp-textarea-limit')
    await row.getByRole('button').click()
    const sheet = page.getByRole('dialog', { name: 'Room description' })
    await sheet.getByRole('textbox').fill('x'.repeat(150))
    await expect(sheet.locator('.t-textarea__indicator')).toHaveText('150/200')
    const content = '\n   \nFirst line\nSecond line'
    await sheet.getByRole('textbox').fill(content)
    await sheet.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.t-cell__note')).toHaveText('First line')
    await row.getByRole('button').click()
    await expect(sheet.getByRole('textbox')).toHaveValue(content)
    await sheet.getByRole('button', { name: 'Cancel', exact: true }).click()
})

test('shows native color presets and aligned Cell controls with slash dates and numeric slider values', async ({ page }) => {
    await open(page, 'widget', 'color-picker')
    const row = page.getByTestId('cdp-color-picker-swatches')
    await expect(row.locator('.t-cell__note .cdp-cell__swatch')).toHaveCSS('background-color', 'rgb(0, 82, 217)')
    await expect(row.locator('.t-cell__note + .t-cell__right .t-icon-chevron-right')).toBeVisible()
    await row.getByRole('button').click()
    const panel = page.getByRole('dialog', { name: 'Color' })
    await expect(panel.locator('.t-color-picker__saturation')).toBeVisible()
    const palette = panel.locator('.t-color-picker__swatches-item')
    expect(await palette.count()).toBeGreaterThan(3)
    const choice = palette.locator('.t-color-picker__swatches-inner').filter({ visible: true }).nth(1)
    const selectedColor = await choice.evaluate((item) => getComputedStyle(item).backgroundColor)
    await palette.nth(1).click()
    await panel.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.cdp-cell__swatch')).toHaveCSS('background-color', selectedColor)

    await open(page, 'widget', 'segmented')
    await expect(page.locator('.cdp-segmented-bar.t-segmented')).toBeVisible()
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
    expect(await checkbox.locator('.t-cell__title-text').evaluate(center)).toBeCloseTo(await checkbox.locator('.t-checkbox').evaluate(center), 0)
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
    await openRegression(page, 'runtime', 'swipe-gesture')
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

test('fits native Tags on one line and opens complete details from the remaining count', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 })
    await open(page, 'widget', 'tag')
    await expect(page.getByTestId('cdp-tag').locator('.cdp-tags__visible .t-tag')).toBeVisible()
    await mountProbe(page, 'information-layout')
    for (const [id, slot, title] of [
        ['cdp-tags-right', '.t-cell__note', 'Right tags'],
        ['cdp-tags-label', '.t-cell__title-text', 'Title tags'],
    ]) {
        const row = page.getByTestId(id).locator(slot)
        const more = row.getByRole('button', { name: /Show \d more tags/ })
        await expect(more).toBeVisible()
        const shown = await row.locator('.cdp-tags__visible .t-tag').count()
        await expect(more).toHaveText('+' + (4 - shown))
        await more.press('Enter')
        const details = page.getByRole('dialog', { name: title, exact: true })
        await expect(details).toContainText('A long tag wraps at narrow viewports · A long tag wraps at narrow viewports 2 · A long tag wraps at narrow viewports 3 · A long tag wraps at narrow viewports 4')
        await details.getByRole('button', { name: 'Close', exact: true }).click()
        await expect(more).toBeFocused()
    }
    const overflow = await page.getByRole('main', { name: 'Contents' }).evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
})

test('previews only an explicitly authorized avatar', async ({ page }) => {
    await showcase(page, 'control', 'avatar')
    await expect(page.getByTestId('cdp-avatar-image').getByRole('button', { name: /Preview/ })).toHaveCount(0)
    const authorized = page.getByTestId('cdp-avatar-right').getByRole('button', { name: 'Preview image Avatar on the right' })
    await authorized.click()
    const viewer = page.getByRole('dialog', { name: 'Avatar on the right' })
    await expect(viewer.getByRole('img')).toBeVisible()
    await viewer.getByRole('button', { name: 'Close', exact: true }).press('Escape')
    await expect(viewer).toBeHidden()
    await expect(authorized).toBeFocused()
    await showcase(page, 'control', 'avatar-upload')
    const previewOnly = page.getByTestId('cdp-avatar-upload-preview-only')
    const preview = previewOnly.getByRole('button', { name: 'Preview image Avatar preview' })
    await expect(previewOnly.getByRole('button')).toHaveCount(1)
    await preview.click()
    await expect(page.getByRole('dialog', { name: 'Avatar preview' }).getByRole('img')).toBeVisible()
    await expect(page.locator('.cdp-upload-editor:visible')).toHaveCount(0)

})

test('changes and resets the registered Status and Tag content from their family controls', async ({ page }) => {
    const choose = async (name: string) => {
        await page.getByTestId('state-content-control').getByRole('button').click()
        await page.locator('.t-action-sheet:visible').getByRole('button', { name, exact: true }).click()
    }
    await open(page, 'family', 'status')
    const status = page.getByTestId('cdp-status').locator('.t-cell__note')
    const colors = new Set<string>()
    for (const label of ['Unknown', 'Needs review', 'Unavailable', 'Available']) {
        await choose(label)
        await expect(status).toHaveText(label)
        colors.add(await status.locator('.t-badge--dot').evaluate((dot) => getComputedStyle(dot).backgroundColor))
    }
    expect(colors.size).toBe(4)
    await choose('Unknown')
    await page.getByRole('button', { name: 'Reset example' }).click()
    await expect(status).toHaveText('Available')

    await open(page, 'family', 'tag')
    const tag = page.getByTestId('cdp-tag').locator('.t-cell__note .cdp-tags__visible .t-tag')
    await expect(tag).toHaveCount(1)
    for (const [label, theme] of [
        ['Default', 'default'],
        ['Available', 'success'],
        ['Needs review', 'warning'],
        ['Unavailable', 'danger'],
        ['Primary', 'primary'],
    ]) {
        await choose(label)
        await expect(tag).toHaveClass(new RegExp('t-tag--' + theme))
    }
    await choose('Default')
    await page.getByRole('button', { name: 'Reset example' }).click()
    await expect(tag).toHaveClass(/t-tag--primary/u)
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

test('preserves the empty copy row and only runs the adapter for actual content', async ({ page }) => {
    await open(page, 'family', 'copy-text')
    const empty = page.getByTestId('cdp-copy-text-empty')
    const populated = page.getByTestId('cdp-copy-text')
    await expect(empty.locator('.t-cell__note, .t-cell__right-icon')).toHaveCount(0)
    await populated.locator('.t-cell__note').click()
    await expect(populated.locator('.t-cell__note')).toHaveText('Example text')
    await expect(page.locator('.t-toast').getByRole('status')).toContainText('Copied')
    await page.getByTestId('state-controlled-response').getByRole('switch').click()
    await empty.locator('.t-cell').dispatchEvent('click')
    await empty.locator('.t-cell').dispatchEvent('keydown', { key: 'Enter' })
    await expect(page.getByTestId('state-started').locator('.t-cell__note')).toHaveText('0')
})

test('opens the Textarea sheet at three quarters height and drags it to full height before saving', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, 'widget', 'textarea')
    const row = page.getByTestId('cdp-textarea-limit')
    await row.getByRole('button').click()
    const sheet = page.getByRole('dialog', { name: 'Room description', exact: true })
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
    await sheet.getByRole('textbox', { name: 'Room description' }).fill('Two lines\nConfirmed edit')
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
    await unchecked.locator('.t-cell__title-text').click()
    const checkedMark = checked.locator('.t-checkbox')
    const mark = await checkedMark.boundingBox()
    if (!mark) throw new Error('Missing native Checkbox mark')
    await page.mouse.click(mark.x + mark.width / 2, mark.y + mark.height / 2)
    await expect(checked).toHaveAttribute('aria-checked', 'false')
    await checked.press('Space')
    await expect(checked).toHaveAttribute('aria-checked', 'true')
    await checked.press('Space')
    await expect(unchecked).toHaveAttribute('aria-checked', 'true')
    await expect(checked).toHaveAttribute('aria-checked', 'false')
    const group = page.getByTestId('cdp-checkbox-group')
    await group.getByRole('button').click()
    const panel = page.getByRole('dialog', { name: 'Checkbox group', exact: true })
    await panel.getByRole('checkbox', { name: 'Automatic', exact: true }).press('Space')
    await panel.getByRole('checkbox', { name: 'Manual', exact: true }).press('Space')
    await panel.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(group.locator('.t-cell__note')).toHaveText('Automatic, Manual')

    await open(page, 'family', 'rate')
    const whole = page.getByTestId('cdp-rate').getByRole('slider')
    const half = page.getByTestId('cdp-rate-half').getByRole('slider')
    await whole.press('ArrowRight')
    await half.press('ArrowRight')
    await expect(whole).toHaveAttribute('aria-valuenow', '4')
    await expect(half).toHaveAttribute('aria-valuenow', '3')
    await expect(half).toHaveAttribute('aria-valuemax', '5')
})

test.describe('half-star Rate hit area', () => {
    test.use({ hasTouch: true })

    test('aligns both star layers and selects halves by the visual midpoint', async ({ page }) => {
        await showcase(page, 'control', 'rate')
        const rate = page.getByTestId('cdp-rate-half').getByRole('slider')
        await expect(rate).toHaveAttribute('aria-valuenow', '2.5')
        const third = rate.locator('.t-rate__icon').nth(2)
        const painted = await third.evaluate((element) => {
            const outline = element.querySelector(':scope > svg')?.getBoundingClientRect()
            const fill = element.querySelector('.t-rate__icon-left svg')?.getBoundingClientRect()
            const clip = element.querySelector('.t-rate__icon-left')?.getBoundingClientRect()
            return outline && fill && clip && { outline: outline.toJSON(), fill: fill.toJSON(), clipWidth: clip.width }
        })
        expect(painted?.fill).toEqual(painted?.outline)
        expect(painted?.clipWidth).toBe((painted?.outline.width ?? 0) / 2)

        const bounds = await third.boundingBox()
        if (!bounds) throw new Error('Missing third Rate star')
        const midpointY = bounds.y + bounds.height / 2
        await page.mouse.click(bounds.x + bounds.width * 0.6, midpointY)
        await expect(rate).toHaveAttribute('aria-valuenow', '3')
        await page.mouse.click(bounds.x + bounds.width * 0.42, midpointY)
        await expect(rate).toHaveAttribute('aria-valuenow', '2.5')
        await page.touchscreen.tap(bounds.x + bounds.width * 0.6, midpointY)
        await expect(rate).toHaveAttribute('aria-valuenow', '3')
        await page.touchscreen.tap(bounds.x + bounds.width * 0.42, midpointY)
        await expect(rate).toHaveAttribute('aria-valuenow', '2.5')
    })
})

test('operates the registered Stepper, Slider and Rate between their real native bounds', async ({ page }) => {
    await open(page, 'family', 'stepper')
    const stepper = page.getByTestId('cdp-stepper')
    const quantity = stepper.locator('input')
    await expect(quantity).toHaveValue('2')
    await stepper.locator('.t-stepper__minus').click()
    await expect(quantity).toHaveValue('0')
    await stepper.locator('.t-stepper__minus').dispatchEvent('click')
    await expect(quantity).toHaveValue('0')
    for (const next of ['2', '4', '6', '8', '10']) {
        await stepper.locator('.t-stepper__plus').click()
        await expect(quantity).toHaveValue(next)
    }
    await stepper.locator('.t-stepper__plus').dispatchEvent('click')
    await expect(quantity).toHaveValue('10')

    await open(page, 'family', 'slider')
    const single = page.getByTestId('cdp-slider').getByRole('slider')
    const range = page.getByTestId('cdp-range-slider').getByRole('slider')
    await single.press('Home')
    await expect(single).toHaveAttribute('aria-valuenow', '0')
    await single.press('End')
    await expect(single).toHaveAttribute('aria-valuenow', '100')
    await range.first().press('Home')
    await expect(range.first()).toHaveAttribute('aria-valuenow', '0')
    await range.last().press('End')
    await expect(range.last()).toHaveAttribute('aria-valuenow', '100')
    await range.first().press('ArrowRight')
    await expect(range.first()).toHaveAttribute('aria-valuenow', '1')

    await open(page, 'family', 'rate')
    const rating = page.getByTestId('cdp-rate').getByRole('slider')
    await expect(rating).toHaveAttribute('aria-valuenow', '3')
    await rating.press('Home')
    await expect(rating).toHaveAttribute('aria-valuenow', '0')
    await rating.press('End')
    await expect(rating).toHaveAttribute('aria-valuenow', '5')
})

test('W13 previews a Stepper burst, rejects one final write and skips an unchanged burst', async ({ page }) => {
    await mountProbe(page, 'stepper-burst')
    const stepper = page.getByTestId('stepper-burst')
    const quantity = stepper.locator('input')
    const button = (sign: 'plus' | 'minus') => stepper.locator('.t-stepper__' + sign)
    const click = (sign: 'plus' | 'minus') => button(sign).dispatchEvent('click')
    const writes = () => page.evaluate(() => Reflect.get(window, 'cdpProbe').writes())
    await expect(quantity).toHaveValue('3')
    for (const value of ['4', '5', '6']) {
        await click('plus')
        await expect(quantity).toHaveValue(value)
    }
    await expect.poll(writes).toEqual([6])
    await page.evaluate(() => Reflect.get(window, 'cdpProbe').reject())
    await expect(quantity).toHaveValue('3')
    await expect(page.getByRole('alert')).toContainText('Example write failed')

    await click('plus')
    await expect(quantity).toHaveValue('4')
    await click('minus')
    await expect(quantity).toHaveValue('3')
    await click('minus')
    await expect(quantity).toHaveValue('2')
    await expect.poll(writes).toEqual([6, 2])
    await finishProbe(page)
    await expect(quantity).toHaveValue('2')
})

test('P08 keeps the whole Slider track independent of summary width in Widget and Form Cards', async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const photos = await evidence(info, 'independent', 'configured-slider-and-choices')
    for (const kind of ['control', 'field'] as const) {
        await showcase(page, kind, 'slider')
        const sample = kind === 'control' ? page.getByTestId('cdp-slider') : page.locator('[data-cdp-form="field-slider-default-form"]')
        const row = sample.locator('.cdp-cell--slider')
        const cardAppearance = await row.evaluate((cell) => {
            const card = cell.closest('.t-cell-group--card')
            if (!card) throw new Error('Missing Slider Card')
            const form = card.closest('.t-form')
            return { left: card.getBoundingClientRect().left, formBackground: form && getComputedStyle(form).backgroundColor }
        })
        expect(cardAppearance.left).toBe(16)
        if (kind === 'field') expect(cardAppearance.formBackground).toBe('rgba(0, 0, 0, 0)')
        const thumb = row.getByRole('slider')
        const width = () => row.evaluate((cell) => {
            const track = cell.querySelector('.t-slider')
            const value = cell.querySelector('.t-cell__note')
            if (!track || !value) throw new Error('Missing Slider track or summary')
            const padding = getComputedStyle(cell)
            return {
                available: cell.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight),
                track: track.getBoundingClientRect().width,
                value: value.textContent?.trim(),
            }
        })
        await thumb.press('Home')
        await expect(thumb).toHaveAttribute('aria-valuenow', '0')
        const short = await width()
        await thumb.press('End')
        await expect(thumb).toHaveAttribute('aria-valuenow', '100')
        const long = await width()
        expect(short.value).toBe('0')
        expect(long.value).toBe('100')
        expect(long.track).toBeCloseTo(long.available, 0)
        expect(short.track).toBe(long.track)
        await photos.image(page, kind + '-full-track')
    }
    await showcase(page, 'control', 'checkbox-group')
    await page.getByTestId('cdp-checkbox-group').getByRole('button').click()
    const dialog = page.getByRole('dialog', { name: 'Checkbox group', exact: true })
    const options = dialog.getByRole('checkbox')
    await expect(options).toHaveCount(3)
    for (const option of await options.all()) {
        const spacing = await option.evaluate((node) => {
            const card = node.closest('.t-cell')?.closest('.t-cell-group--card')
            const sheet = node.closest('.cdp-selector')
            if (!card || !sheet) throw new Error('Missing choice Card or sheet')
            const bounds = card.getBoundingClientRect()
            const panel = sheet.getBoundingClientRect()
            return { left: bounds.left - panel.left, right: panel.right - bounds.right }
        })
        expect(spacing).toEqual({ left: 16, right: 16 })
    }
    await photos.image(page, 'checkbox-group-card')
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await showcase(page, 'control', 'file-upload')
    await page.getByTestId('cdp-file-upload-multiple').getByRole('button').click()
    const upload = page.getByRole('dialog', { name: 'Multiple files' })
    await expect(upload.locator('.t-cell-group--card .t-cell .t-upload')).toBeVisible()
    await photos.image(page, 'upload-card')
})

test('W19 leaves a removed wheel value uncommitted until the user chooses a valid option', async ({ page }) => {
    await mountProbe(page, 'stale-picker')
    const row = page.getByTestId('stale-picker')
    const writes = () => page.evaluate(() => Reflect.get(window, 'cdpProbe').writes())
    await row.getByRole('button').click()
    const picker = page.locator('.t-picker:visible')
    const confirm = picker.getByRole('button', { name: 'Confirm', exact: true })
    await expect(picker.locator('.t-picker-item__item--active')).toHaveText('Choose')
    await confirm.click()
    await expect(picker).toBeVisible()
    expect(await writes()).toEqual([])
    await picker.getByRole('button', { name: 'Second option', exact: true }).click()
    await confirm.click()
    await expect(row.locator('.t-cell__note')).toHaveText('Second option')
    expect(await writes()).toEqual([['next']])
})

test('W15 switches the native Checkbox by its description and preserves the subject label', async ({ page }) => {
    await showcase(page, 'control', 'checkbox')
    const row = page.getByTestId('cdp-checkbox-described').getByRole('checkbox', { name: 'Include mobile sessions' })
    await expect(row).toHaveAttribute('aria-checked', 'false')
    await row.locator('.t-cell__description').click()
    await expect(row).toHaveAttribute('aria-checked', 'true')
    await row.press('Space')
    await expect(row).toHaveAttribute('aria-checked', 'false')
    for (const example of ['disabled', 'readonly']) {
        const unavailable = page.getByTestId('cdp-checkbox-' + example).getByRole('checkbox')
        const state = await unavailable.getAttribute('aria-checked')
        await expect(unavailable).toHaveAttribute('aria-disabled', 'true')
        await unavailable.dispatchEvent('click')
        expect(await unavailable.getAttribute('aria-checked')).toBe(state)
    }
})

test('selects an empty radio value and a partial checkbox group while rejecting their disabled options', async ({ page }) => {
    await open(page, 'family', 'radio')
    const empty = page.getByTestId('cdp-radio-group-unselected')
    await empty.getByRole('button').click()
    const radioPanel = page.getByRole('dialog', { name: 'No radio option selected', exact: true })
    const radio = radioPanel.getByRole('group')
    await expect(radio.locator('.t-radio__icon-circle').first()).toBeVisible()
    await expect(radio.locator('input:checked')).toHaveCount(0)
    const unavailable = radio.getByRole('radio', { name: 'Unavailable' })
    await expect(unavailable).toBeDisabled()
    await radio.getByText('Unavailable', { exact: true }).click()
    await expect(radio.locator('input:checked')).toHaveCount(0)
    await radio.getByRole('radio', { name: 'Manual', exact: true }).press('Enter')
    await radioPanel.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(empty.locator('.t-cell__note')).toHaveText('Manual')

    await open(page, 'family', 'checkbox')
    const row = page.getByTestId('cdp-checkbox-group')
    await row.getByRole('button').click()
    const checkboxPanel = page.getByRole('dialog', { name: 'Checkbox group', exact: true })
    const group = checkboxPanel.getByRole('group')
    await expect(group.locator('.t-checkbox__icon-rectangle').first()).toBeVisible()
    const blocked = group.getByRole('checkbox', { name: 'Unavailable', exact: true })
    await expect(blocked).toHaveAttribute('aria-disabled', 'true')
    await blocked.dispatchEvent('click')
    await expect(blocked).toHaveAttribute('aria-checked', 'false')
    await group.getByRole('checkbox', { name: 'Manual', exact: true }).press('Space')
    await checkboxPanel.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.t-cell__note')).toHaveText('Manual')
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
    await selection.getByRole('button').click()
    await sheet.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(selection.locator('.t-cell__note')).toHaveText('Manual')
    await command.getByRole('button').click()
    const disabledCommand = sheet.getByRole('button', { name: 'Disabled command', exact: true })
    await expect(disabledCommand).toBeDisabled()
    await disabledCommand.dispatchEvent('click')
    await expect(sheet).toBeVisible()
    await expect(count).toHaveText('0')
    await sheet.getByRole('button', { name: 'Delete example', exact: true }).click()
    const confirmation = page.locator('.t-dialog:visible').filter({ hasText: 'Confirm this example operation?' })
    await expect(confirmation).toBeVisible()
    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(confirmation).toBeHidden()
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
    await expect(picker).toHaveCount(0)

    const dateTime = page.getByTestId('cdp-datetime-picker')
    await dateTime.getByRole('button').click()
    const dateTimePanel = page.getByRole('dialog', { name: 'Date and time', exact: true })
    const column = (index: number) => dateTimePanel.locator('.t-picker-item__group').nth(index).locator('.t-picker-item__item')
    await expect(column(2)).toHaveCount(13)
    await column(2).first().press('Enter')
    await expect(column(2).first()).toHaveClass(/t-picker-item__item--active/u)
    await expect(column(3).first()).toContainText(/^0?9\D/u)
    await column(3).first().press('Enter')
    await expect(column(4).first()).toContainText(/^15\D/u)
    await column(4).first().press('Enter')
    await dateTimePanel.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(dateTime.locator('.t-cell__note')).toHaveText('2026/12/08 09:15')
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
    await expect(root).toHaveAttribute('theme-mode', /^(light|dark)$/)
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
    for (const label of ['Back', 'Direct controls', 'Slider']) {
        await page.getByRole('button', { name: label, exact: true }).click()
    }
    await expect(root).toHaveAttribute('theme-mode', mode)
    await page.getByRole('button', { name: 'Reset examples', exact: true }).click()
    await expect(root).toHaveAttribute('theme-mode', mode)
    for (let depth = 0; depth < 2; depth++) await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/setting\/debug$/)
    if (original === null) await expect(root).not.toHaveAttribute('theme-mode')
    else await expect(root).toHaveAttribute('theme-mode', original)
})

test('captures desktop and mobile evidence for control details and shared views', async ({ page }, testInfo) => {
    for (const [section, scenario, width] of [
        ['widgets', '', 390],
        ['control', 'slider', 390],
        ['control', 'text', 375],
        ['control', 'calendar', 390],
        ['control', 'datetime-picker', 390],
        ['control', 'status', 375],
        ['control', 'swipe-navigation', 390],
        ['field', 'switch', 768],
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
    await expect(duration.locator('.t-cell__note')).toHaveText('5 s')
    await duration.getByRole('button').click()
    const picker = page.locator('.t-picker:visible')
    const amount = picker.locator('.t-picker-item__group').first()
    const unit = picker.locator('.t-picker-item__group').last()
    await amount.getByRole('button', { name: '1', exact: true }).click()
    await unit.getByRole('button', { name: 'Minutes', exact: true }).click()
    await picker.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(duration.locator('.t-cell__note')).toHaveText('1 min')
    await duration.getByRole('button').click()
    await expect(picker.locator('.t-picker-item__item--active').first()).toHaveText('1')
    await expect(picker.locator('.t-picker-item__item--active').last()).toHaveText('Minutes')
    await picker.getByRole('button', { name: 'Cancel', exact: true }).click()

    await open(page, 'family', 'file-picker')
    const fileRow = page.getByTestId('cdp-file-picker')
    await expect(fileRow.locator('.t-cell__note')).toHaveCount(0)
    await fileRow.locator('input[type=file]').setInputFiles({ name: 'wrong.gif', mimeType: 'image/gif', buffer: Buffer.from('local sample') })
    await expect(page.locator('.t-toast').getByRole('alert')).toContainText('The selected file')
    await expect(fileRow.locator('.t-cell__note')).toHaveCount(0)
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
    const upload = avatar.locator('input[type=file]')
    await upload.setInputFiles({ name: 'not-an-image.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') })
    await expect(page.getByRole('alert')).toBeVisible()
    await upload.setInputFiles('public/mock/sticker-thumb.png')
    await expect(page.getByRole('dialog')).toHaveCount(0)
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
    await expect(page.getByTestId('captured-link')).toContainText('Example link captured')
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
    const opener = form.getByRole('button', { name: /^Notes / })
    await opener.press('Enter')
    const notesSheet = page.getByRole('dialog', { name: 'Notes' })
    await notesSheet.locator('textarea').fill('Two\nlines')
    await notesSheet.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(opener).toBeFocused()
    await expect(opener).toHaveText(/Two/)
    await opener.press('Enter')
    await expect(notesSheet.locator('textarea')).toHaveValue('Two\nlines')
    await notesSheet.locator('textarea').fill('discard this')
    await notesSheet.press('Escape')
    await expect(opener).toBeFocused()
    await expect(opener).toHaveText(/Two/)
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
    await form.getByRole('button', { name: /^Upload / }).click()
    const sheet = page.getByRole('dialog', { name: 'Upload' })
    await sheet.locator('input[type=file]').setInputFiles('public/mock/sticker-thumb.png')
    await expect(sheet.locator('.t-upload img').first()).toHaveAttribute('src', /^blob:/u)
    await sheet.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(form).toContainText('sticker-thumb.png')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('drives Switch pending, duplicate blocking, rollback and retry from its own family', async ({ page }) => {
    await open(page, 'family', 'switch')
    const row = page.getByTestId('cdp-switch')
    const control = row.getByRole('switch')
    const count = page.getByTestId('state-started').locator('.t-cell__note')
    const commits = page.getByTestId('state-committed').locator('.t-cell__note')
    await page.getByTestId('state-controlled-response').getByRole('switch').click()
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await control.press('Space')
    await expect(row.locator('.t-cell')).toHaveAttribute('aria-busy', 'true')
    await expect(row.locator('.t-loading')).toBeVisible()
    await control.dispatchEvent('click')
    await expect(count).toHaveText('1')
    await page.getByTestId('state-reject').getByRole('button').click()
    await expect(page.getByRole('alert')).toContainText('Mock operation rejected')
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(commits).toHaveText('0')
    await control.press('Space')
    await expect(count).toHaveText('2')
    await page.getByTestId('state-resolve').getByRole('button').click()
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await expect(commits).toHaveText('1')
    await page.getByTestId('state-availability-control').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByRole('button', { name: 'Read-only', exact: true }).click()
    await expect(row).toContainText('Read only')
    await control.dispatchEvent('click')
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await expect(count).toHaveText('2')
    await page.getByRole('button', { name: 'Reset example', exact: true }).click()
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(count).toHaveText('0')
})

test('shows real modal write failure, keeps the draft and allows a fresh retry', async ({ page }) => {
    await open(page, 'family', 'input')
    await page.getByTestId('state-controlled-response').getByRole('switch').click()
    await page.getByTestId('state-dialog-response').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByRole('button', { name: 'Reject next modal operation', exact: true }).click()
    await page.clock.install()
    const row = page.getByTestId('cdp-text')
    const dialog = page.locator('.t-dialog:visible')
    await row.getByRole('button').click()
    await dialog.locator('input').fill('Preserved draft')
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(dialog.getByRole('button', { name: 'Confirm', exact: true })).toBeDisabled()
    await expect(row.locator('.t-cell')).toHaveJSProperty('inert', true)
    await expect(row.locator('.t-loading')).toHaveCount(0)
    await expect(dialog.locator('button .t-loading')).toHaveCount(1)
    await page.clock.runFor(2050)
    await expect(page.locator('.t-toast [role=alert]')).toHaveText('Mock operation rejected')
    await expect(dialog.locator('input')).toHaveValue('Preserved draft')
    await expect(row.locator('.t-cell__note')).toHaveText('Example')
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await page.clock.runFor(2050)
    await expect(row.locator('.t-cell__note')).toHaveText('Preserved draft')
    await expect(page.getByTestId('state-started').locator('.t-cell__note')).toHaveText('2')
    await expect(page.getByTestId('state-committed').locator('.t-cell__note')).toHaveText('1')
})

test('demonstrates approved unselected Calendars before confirming valid native days', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 15, 12))
    await open(page, 'family', 'calendar')
    const single = page.getByTestId('cdp-calendar-empty')
    const range = page.getByTestId('cdp-date-range-empty')
    const native = page.locator('.t-calendar:visible')
    await expect(single.locator('.t-cell__note')).toHaveText('Choose')
    await single.getByRole('button').click()
    await expect(native.locator('.t-calendar__dates-item--selected')).toHaveCount(0)
    await native.getByRole('button', { name: '12', exact: true }).first().press('Enter')
    await native.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(single.locator('.t-cell__note')).toHaveText('2026/12/12')
    await expect(range.locator('.t-cell__note')).toHaveText('Choose')
    await range.getByRole('button').click()
    await expect(native.locator('.t-calendar__dates-item--start, .t-calendar__dates-item--end')).toHaveCount(0)
    await native.getByRole('button', { name: '12', exact: true }).first().press('Enter')
    await native.getByRole('button', { name: '15', exact: true }).first().press('Enter')
    await native.getByRole('button', { name: 'Confirm', exact: true }).press('Enter')
    await expect(range.locator('.t-cell__note')).toHaveText('2026/12/12 – 2026/12/15')
})

test('cancels unfinished Calendar selections, preserves no date and presents native disabled days', async ({ page }) => {
    await open(page, 'family', 'calendar')
    for (const [kind, title] of [
        ['calendar', 'No date selected'],
        ['date-range', 'No date range selected'],
    ] as const) {
        const row = page.getByTestId('cdp-' + kind + '-empty')
        const opener = row.getByRole('button', { name: title, exact: true })
        await opener.click()
        const native = page.getByRole('dialog', { name: title, exact: true })
        const disabled = native.locator('.t-calendar__dates-item--disabled').first()
        await expect(disabled).toBeVisible()
        await expect(disabled).toHaveAttribute('aria-disabled', 'true')
        await native.getByRole('button', { name: '12', exact: true }).first().press('Enter')
        await native.press('Escape')
        await expect(native).toBeHidden()
        await expect(opener).toBeFocused()
        await expect(row.locator('.t-cell__note')).toHaveText('Choose')
    }
})

test('keeps readonly Form text focusable and disabled Form text inactive', async ({ page }) => {
    await open(page, 'form', 'fields-input')
    const text = page.locator('input[name=text]')
    const controller = page.getByTestId('form-field-state').getByRole('button')
    const options = page.locator('.t-action-sheet:visible')
    await controller.click()
    await options.getByRole('button', { name: 'Read-only', exact: true }).click()
    await expect(text).toHaveAttribute('readonly', '')
    await expect(text).toBeEnabled()
    await text.focus()
    await expect(text).toBeFocused()
    await controller.click()
    await options.getByRole('button', { name: 'Disabled', exact: true }).click()
    await expect(text).toBeDisabled()
    await expect(text).toHaveValue('Example')
})

test('exposes a real pending submission and input constraints from the grouped fields demo', async ({ page }) => {
    await open(page, 'form', 'fields-input')
    const form = page.locator('.cdp-form')
    const name = form.locator('input[name=text]')
    const password = form.locator('input[type=password]')
    const notesEntry = form.getByRole('button', { name: /^Notes / })
    await notesEntry.press('Enter')
    const notesSheet = page.getByRole('dialog', { name: 'Notes' })
    const notes = notesSheet.locator('textarea')
    await expect(name).toHaveValue('Example')
    await expect(notes).toHaveValue('Visible notes')
    await expect(password).toHaveValue('')
    await notes.fill('')
    await expect(notes).toHaveValue('')
    await notes.fill('a'.repeat(81))
    await expect(notes).toHaveValue('a'.repeat(80))
    await notesSheet.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(notesEntry).toBeFocused()
    for (const [input, limit] of [
        [name, 40],
        [password, 40],
    ] as const) {
        await input.fill('')
        await expect(input).toHaveValue('')
        await input.fill('a'.repeat(limit + 1))
        await expect(input).toHaveValue('a'.repeat(limit))
    }
    await password.fill('Example secret')
    await expect(password).toHaveValue('Example secret')
    const budget = form.locator('input[name=number]')
    const save = page.getByRole('button', { name: 'Save', exact: true })
    await budget.fill('101')
    await save.click()
    await expect(form.getByText('Enter a valid number', { exact: true })).toBeVisible()
    await expect(page).toHaveURL(/scenario=fields-input$/)
    await budget.fill('')
    await expect(budget).toHaveValue('')
    await budget.fill('100')
    const response = page.getByTestId('state-controlled-response').getByRole('switch')
    await response.press('Space')
    await expect(response).toHaveAttribute('aria-checked', 'true')
    await save.click()
    await expect(form).toHaveAttribute('aria-busy', 'true')
    await expect(password).toBeDisabled()
    await page.getByTestId('state-reject').getByRole('button').click()
    await expect(page.locator('.t-toast [role=alert]')).toHaveText('Mock operation rejected')
    await expect(password).toHaveValue('Example secret')
    await save.click()
    await page.getByTestId('state-resolve').getByRole('button').click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
})

test('shows a configured custom validation error on every editable native FormItem', async ({ page }) => {
    for (const [group, editable] of [
        ['fields-input', 5],
        ['fields-direct', 11],
        ['fields-selectors', 17],
        ['fields-file', 1],
    ] as const) {
        await open(page, 'form', group)
        const preview = page.getByTestId('form-field-validation').getByRole('switch')
        const save = page.getByRole('button', { name: 'Save', exact: true })
        await preview.click()
        await save.click()
        const messages = page.locator('.t-form__item').filter({ hasText: 'Change this value before submitting the example' })
        await expect(messages).toHaveCount(editable)
        await expect(page).toHaveURL(new RegExp('scenario=' + group + '$'))
        await preview.click()
        await save.click()
        await expect(page).toHaveURL(/scenario=field-catalog$/)
    }
})

test('shows native Avatar loading for a real image request and configured fallbacks on missing and broken sources', async ({ page }) => {
    const image = Promise.withResolvers<void>()
    await page.route('**/mock/sticker.png', async (route) => {
        await image.promise
        await route.continue()
    })
    const avatar = page.getByTestId('cdp-avatar-right')
    try {
        await openRegression(page, 'family', 'avatar')
        await expect(avatar.locator('.t-avatar .t-image__mask .t-loading')).toBeVisible()
    } finally {
        image.resolve()
    }
    await expect(avatar.locator('.t-avatar .t-image__mask')).toHaveCount(0)
    await expect.poll(() => avatar.locator('.t-avatar img').evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0)
    const broken = page.getByTestId('cdp-avatar-broken')
    await expect(broken.locator('.t-avatar')).toHaveText('B')
    await expect(broken.locator('img')).toHaveCount(0)
    await page.getByTestId('state-content-control').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByRole('button', { name: 'Missing image' }).click()
    await expect(avatar.locator('.t-avatar')).toHaveText('A')
    await expect(avatar.locator('img')).toHaveCount(0)
})

test('rejects typed Upload selection, then shows actual pending failure and successful retry', async ({ page }) => {
    await open(page, 'family', 'upload')
    await page.getByTestId('state-controlled-response').getByRole('switch').click()
    await page.getByTestId('state-dialog-response').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByRole('button', { name: 'Reject next modal operation', exact: true }).click()
    await page.clock.install()
    const row = page.getByTestId('cdp-file-upload')
    await row.getByRole('button').click()
    const dialog = page.locator('.cdp-upload-editor:visible')
    const file = dialog.locator('input[type=file]')
    await file.setInputFiles({ name: 'wrong.gif', mimeType: 'image/gif', buffer: Buffer.from('sample') })
    await expect(dialog.getByRole('alert')).toBeVisible()
    await expect(row).not.toContainText('wrong.gif')
    const local = { name: 'ready.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') }
    await file.setInputFiles(local)
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(dialog.getByRole('button', { name: 'Confirm', exact: true })).toBeDisabled()
    await expect(row.locator('.t-cell')).toHaveJSProperty('inert', true)
    await expect(row.locator('.t-loading')).toHaveCount(0)
    await expect(dialog.locator('button .t-loading')).toHaveCount(1)
    await page.clock.runFor(2100)
    await expect(page.locator('.t-toast [role=alert]')).toHaveText('Mock operation rejected')
    await expect(dialog).toContainText('ready.txt')
    await expect(row).not.toContainText('ready.txt')
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    await page.clock.runFor(2100)
    await expect(row).toContainText('ready.txt')
})

for (const [kind, family, scenario] of [
    ['form-page', 'form-entry', 'edit'],
    ['swipe-form-page', 'swipe-cell', 'swipe-edit'],
] as const) {
    test('retains the native ' + kind + ' draft through validation, a canceled Back and a rejected submit', async ({ page }) => {
        await open(page, 'family', family)
        await page
            .getByTestId('cdp-' + kind)
            .getByRole('button')
            .click()
        await expect(page).toHaveURL(new RegExp('section=form&scenario=' + scenario + '$'))
        const name = page.locator('input[name=text]')
        await expect(name).toHaveValue('Example')
        const preview = page.getByTestId('form-field-state').getByRole('button')
        const sheet = page.locator('.t-action-sheet:visible')
        for (const label of ['Read-only', 'Disabled', 'Enabled']) {
            await preview.click()
            await sheet.getByRole('button', { name: label, exact: true }).click()
            if (label === 'Read-only') {
                await expect(name).toHaveAttribute('readonly', '')
                await expect(name).toBeEnabled()
            }
            if (label === 'Disabled') await expect(name).toBeDisabled()
        }
        await name.fill('')
        const save = page.getByRole('button', { name: 'Save', exact: true })
        await save.click()
        await expect(page.getByText('Enter a name', { exact: true })).toBeVisible()
        await name.fill('Keep pending draft')
        await page.getByRole('button', { name: 'Back', exact: true }).click()
        await expect(page.getByText('Discard changes?', { exact: true })).toBeVisible()
        await page.getByRole('button', { name: 'Keep editing', exact: true }).click()
        await expect(name).toHaveValue('Keep pending draft')
        await page.getByTestId('state-controlled-response').getByRole('switch').click()
        const attempts = page.getByTestId('state-started').locator('.t-cell__note')
        await save.click()
        await expect(page.locator('.cdp-form')).toHaveAttribute('aria-busy', 'true')
        await expect(name).toBeDisabled()
        await save.dispatchEvent('click')
        await expect(attempts).toHaveText('1')
        await page.getByTestId('state-reject').getByRole('button').click()
        await expect(page.locator('.t-toast [role=alert]')).toHaveText('Mock operation rejected')
        await expect(name).toHaveValue('Keep pending draft')
        await save.click()
        await expect(attempts).toHaveText('2')
        await page.getByTestId('state-resolve').getByRole('button').click()
        await expect(page).toHaveURL(new RegExp('section=family&scenario=' + family + '$'))
    })
}

test('validates, rejects and retries the same real Form Dialog draft and previews unavailable field modes', async ({ page }) => {
    await open(page, 'family', 'form-entry')
    const opener = page.getByTestId('cdp-form-dialog').getByRole('button')
    const availability = page.getByTestId('state-availability-control').getByRole('button')
    const sheet = page.locator('.t-action-sheet:visible')
    const dialog = page.locator('.cdp-textarea-sheet:visible').filter({ has: page.locator('.cdp-form') })
    const name = dialog.locator('input[name=text]')
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
    const confirm = dialog.getByRole('button', { name: 'Confirm', exact: true })
    for (const label of ['Read-only', 'Disabled fields', 'Enabled']) {
        await availability.click()
        await sheet.getByRole('button', { name: label, exact: true }).click()
        if (label === 'Enabled') break
        await opener.click()
        await expect(name).toHaveValue('Example')
        if (label === 'Read-only') {
            await expect(name).toHaveAttribute('readonly', '')
            await expect(name).toBeEnabled()
        } else {
            await expect(name).toBeDisabled()
        }
        await cancel.click()
        await expect(dialog).toBeHidden()
    }

    await page.getByTestId('state-controlled-response').getByRole('switch').click()
    await page.getByTestId('state-dialog-response').getByRole('button').click()
    await sheet.getByRole('button', { name: 'Reject next modal operation', exact: true }).click()
    await page.clock.install()
    await opener.click()
    await expect(name).toHaveValue('Example')
    await name.fill('')
    await confirm.click()
    await expect(dialog.getByText('Enter a name', { exact: true })).toBeVisible()
    await expect(page.getByTestId('state-started').locator('.t-cell__note')).toHaveText('0')
    await name.fill('Unchanged on retry')
    await confirm.click()
    await expect(dialog.locator('.cdp-form')).toHaveAttribute('aria-busy', 'true')
    await expect(confirm.locator('.t-loading')).toBeVisible()
    await confirm.dispatchEvent('click')
    await expect(page.getByTestId('state-started').locator('.t-cell__note')).toHaveText('1')
    await page.clock.runFor(2050)
    await expect(page.locator('.t-toast [role=alert]')).toHaveText('Mock operation rejected')
    await expect(name).toHaveValue('Unchanged on retry')
    await confirm.click()
    await page.clock.runFor(2050)
    await expect(dialog).toBeHidden()
    await expect(page.getByTestId('state-started').locator('.t-cell__note')).toHaveText('2')
    await expect(page.getByTestId('state-committed').locator('.t-cell__note')).toHaveText('1')
})

test('enforces the real size limits across Upload variants and removes one of two staged images', async ({ page }) => {
    await open(page, 'family', 'upload')
    const editor = page.locator('.cdp-upload-editor:visible')
    const input = editor.locator('input[type=file]')
    for (const [kind, limit, mime, extension] of [
        ['file-upload', 1024, 'text/plain', 'txt'],
        ['image-upload', 100_000, 'image/png', 'png'],
        ['avatar-upload', 100_000, 'image/png', 'png'],
    ] as const) {
        await page
            .getByTestId('cdp-' + kind)
            .getByRole('button')
            .click()
        const chooser = kind === 'avatar-upload' ? page.getByTestId('cdp-avatar-upload').locator('input[type=file]') : input
        if (kind !== 'avatar-upload') await expect(editor.locator('.t-cell-group--card .t-cell .t-upload')).toHaveCount(1)
        await chooser.setInputFiles({ name: 'large.' + extension, mimeType: mime, buffer: Buffer.alloc(limit + 1) })
        const alert = kind === 'avatar-upload' ? page.locator('.t-toast [role=alert]') : editor.getByRole('alert')
        await expect(alert).toHaveText('The selected file exceeds the size limit')
        await expect(editor.locator('.t-upload__delete-btn, .t-upload__list-item-delete')).toHaveCount(0)
        if (kind !== 'avatar-upload') await editor.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(editor).toBeHidden()
    }

    const row = page.getByTestId('cdp-image-upload')
    await row.getByRole('button').click()
    const files = ['first.png', 'second.png', 'third.png'].map((name) => ({ name, mimeType: 'image/png', buffer: Buffer.from('sample') }))
    await input.setInputFiles(files)
    await expect(editor.getByRole('alert')).toHaveText('The selection exceeds the file limit')
    await input.setInputFiles(files.slice(0, 2))
    const remove = editor.locator('.t-upload__delete-btn, .t-upload__list-item-delete')
    await expect(remove).toHaveCount(2)
    await remove.first().click()
    await expect(remove).toHaveCount(1)
    await editor.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(row.locator('.t-cell__note')).toHaveText('1 image')
    await row.getByRole('button').click()
    await expect(editor.getByRole('button', { name: 'Preview image second.png' })).toBeVisible()
    await expect(editor.getByRole('button', { name: 'Preview image first.png' })).toHaveCount(0)
    await editor.getByRole('button', { name: 'Cancel', exact: true }).click()
})

test('preserves a single-file value when the chooser is canceled and rejects a non-image in multi Upload', async ({ page }) => {
    await showcase(page, 'control', 'image-upload')
    const file = page.getByTestId('cdp-file-upload')
    const chooser = file.locator('input[type=file]')
    await file.getByRole('button').click()
    await chooser.setInputFiles({ name: 'local.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
    await expect(file).toContainText('local.txt')
    await chooser.dispatchEvent('cancel')
    await expect(file).toContainText('local.txt')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const avatar = page.getByTestId('cdp-avatar-upload')
    await avatar.getByRole('button').click()
    const image = avatar.locator('input[type=file]')
    await image.setInputFiles('public/mock/sticker-thumb.png')
    await expect(avatar.locator('img')).toHaveAttribute('src', /^blob:/)
    const previous = await avatar.locator('img').getAttribute('src')
    await image.dispatchEvent('cancel')
    await expect(avatar.locator('img')).toHaveAttribute('src', previous!)
    await page.getByTestId('cdp-image-upload-multiple').getByRole('button').click()
    const editor = page.locator('.cdp-upload-editor:visible')
    await editor.locator('input[type=file]').setInputFiles({ name: 'wrong.txt', mimeType: 'text/plain', buffer: Buffer.from('test') })
    await expect(editor.getByRole('alert')).toBeVisible()
    await expect(editor.locator('.t-upload__delete-btn, .t-upload__list-item-delete')).toHaveCount(0)
})

test('CDP-SEARCH-01 uses native Search outside Cells and Forms with pageable, abortable results', async ({ page }) => {
    await open(page, 'list', 'search')
    const query = page.getByRole('searchbox', { name: 'Search results' })
    const results = page.locator('.t-list[data-cdp-block=search-results]')
    await expect(query).toBeVisible()
    expect(
        await query.evaluate((input) => ({
            inCell: Boolean(input.closest('.t-cell, .t-swipe-cell')),
            inForm: Boolean(input.closest('form')),
            afterNavbar: !!input.closest('.cdp-page-header__search')?.previousElementSibling?.matches('.t-navbar, .cdp-navbar'),
        })),
    ).toEqual({ inCell: false, inForm: false, afterNavbar: true })
    await expect(results.getByText('Design')).toBeVisible()
    await results.getByRole('button', { name: 'Load more' }).press('Enter')
    await expect(results.getByText('Support')).toBeVisible()
    await query.fill('unknown')
    await expect(results.getByText('Nothing to show')).toBeVisible()
    await page.getByRole('button', { name: 'Clear search' }).press('Enter')
    await expect(query).toHaveValue('')
    await expect(results.getByText('Design')).toBeVisible()

    const gate = page.getByTestId('state-controlled-response').getByRole('switch')
    const resolve = page.getByTestId('state-resolve').getByRole('button')
    const reject = page.getByTestId('state-reject').getByRole('button')
    await gate.click()
    await query.fill('Design')
    await expect(results).toHaveAttribute('aria-busy', 'true')
    await query.fill('Research')
    await reject.click()
    await expect(results.getByRole('alert')).toBeVisible()
    await results.getByRole('button', { name: 'Try again', exact: true }).click()
    await expect(results).toHaveAttribute('aria-busy', 'true')
    await resolve.click()
    await expect(results.getByText('Research')).toBeVisible()
    await expect(results.getByText('Design')).toHaveCount(0)
    await page.getByRole('button', { name: 'Reset example', exact: true }).click()
    await expect(query).toHaveValue('')
    await expect(results.getByText('Design')).toBeVisible()
})

test('CDP-PASSWORD-01 exposes keyboard reveal only with permission and preserves the draft', async ({ page }) => {
    await open(page, 'family', 'input')
    await page.getByTestId('cdp-password').getByRole('button').click()
    const dialog = page.getByRole('dialog')
    const input = dialog.getByRole('textbox', { name: 'Password' }).or(dialog.locator('input[type=password]'))
    await expect(input).toHaveAttribute('type', 'password')
    const reveal = dialog.getByRole('button', { name: /^(Show|Hide) password$/ })
    await expect(reveal).toHaveAttribute('aria-pressed', 'false')
    await reveal.press('Space')
    await expect(input).toHaveAttribute('type', 'text')
    await expect(input).toHaveValue('demo-password')
    await expect(reveal).toHaveAttribute('aria-pressed', 'true')
    await reveal.press('Enter')
    await expect(input).toHaveAttribute('type', 'password')
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await page.getByTestId('cdp-password-empty').getByRole('button').click()
    await expect(dialog.locator('input[type=password]')).toBeVisible()
    await expect(dialog.getByRole('button', { name: /^(Show|Hide) password$/ })).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    const row = page.getByTestId('cdp-password').locator('.t-cell')
    const availability = page.getByTestId('state-availability-control').getByRole('button')
    for (const mode of ['Disabled', 'Read-only']) {
        await availability.click()
        await page.locator('.t-action-sheet:visible').getByRole('button', { name: mode, exact: true }).click()
        await row.dispatchEvent('click')
        await row.dispatchEvent('keydown', { key: 'Enter' })
        await expect(dialog).toHaveCount(0)
        await expect(row).not.toContainText('demo-password')
    }
})

test('CDP-FORM-PASSWORD verifies opt-in reveal, lockout, and draft reset', async ({ page }) => {
    await open(page, 'form', 'password-permission')
    const form = page.locator('.cdp-form')
    const allowed = form.locator('input[name=allowed]')
    const concealed = form.locator('input[name=concealed]')
    const reveal = form.getByRole('button', { name: /^(Show|Hide) password$/ })
    const availability = page.getByTestId('form-field-state').getByRole('button')
    const select = async (name: string) => {
        await availability.click()
        await page.locator('.t-action-sheet:visible').getByRole('button', { name, exact: true }).click()
    }
    await expect(reveal).toHaveCount(1)
    await expect(concealed).toHaveAttribute('type', 'password')
    await reveal.press('Space')
    await expect(reveal).toHaveAttribute('aria-pressed', 'true')
    await expect(allowed).toHaveAttribute('type', 'text')
    await allowed.fill('draft-only')
    await select('Read-only')
    await expect(allowed).toHaveAttribute('readonly', '')
    await expect(allowed).toHaveAttribute('type', 'password')
    await expect(reveal).toHaveCount(0)
    await select('Disabled')
    await expect(allowed).toBeDisabled()
    await expect(reveal).toHaveCount(0)
    await select('Enabled')
    await expect(reveal).toHaveAttribute('aria-pressed', 'false')
    await expect(allowed).toHaveValue('draft-only')
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Discard', exact: true }).click()
    await expect(page).toHaveURL(/scenario=field-catalog$/)
    await open(page, 'form', 'password-permission')
    await expect(allowed).toHaveValue('sample-only')
    await expect(reveal).toHaveAttribute('aria-pressed', 'false')
})

test('shows six native Switch groups and preserves independent values across pending, failure and reset', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await showcase(page, 'control', 'switch')
    const nativeTitles = page.locator('.t-cell-group__title')
    await expect(nativeTitles).toHaveText(['Basic switches', 'Switch with a description', 'Loading switches', 'Disabled', 'Read-only', 'Save failure and retry'])
    const expected = ['true', 'false', 'false', 'true', 'false', 'true', 'false', 'true', 'false', 'false'] as const
    const switches = await page.getByRole('switch').all()
    expect(switches).toHaveLength(expected.length)
    for (const [index, control] of switches.entries()) {
        await expect(control).toHaveAttribute('aria-checked', expected[index])
        await expect(page.locator('.t-cell__right-icon').getByRole('switch').nth(index)).toHaveAttribute('aria-checked', expected[index])
        if (index === 3 || index === 4) await expect(control).toHaveAttribute('aria-busy', 'true')
        if (index >= 3 && index <= 8) {
            await expect(control).toBeDisabled()
            await control.dispatchEvent('click')
            await control.dispatchEvent('keydown', { key: ' ' })
            await expect(control).toHaveAttribute('aria-checked', expected[index])
        }
    }
    await switches[0].press('Space')
    await expect(switches[0]).toHaveAttribute('aria-checked', 'false')
    await expect(switches[1]).toHaveAttribute('aria-checked', 'false')
    await switches[1].click()
    await expect(switches[0]).toHaveAttribute('aria-checked', 'false')
    await expect(switches[1]).toHaveAttribute('aria-checked', 'true')
    await expect(switches[0]).toHaveAccessibleName('Message reminders')
    await switches[9].click()
    await expect(page.getByRole('alert')).toHaveText('Example write failed')
    await expect(switches[9]).toHaveAttribute('aria-checked', 'false')
    await switches[9].click()
    await expect(switches[9]).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('button', { name: 'Reset examples' }).click()
    await expect(switches[3]).toHaveAttribute('aria-busy', 'true')
    await expect(switches[9]).toHaveAttribute('aria-checked', 'false')
    await expect(switches[0]).toHaveAttribute('aria-checked', 'true')
    await expect(switches[1]).toHaveAttribute('aria-checked', 'false')
    await expect(page.locator('.t-toast:visible')).toHaveCount(0)
    const viewport = page.locator('.cdp-content:not([inert] *)')
    await viewport.evaluate((element) => {
        element.scrollTop = 0
    })
    await testInfo.attach('switch-390x844', { body: await page.screenshot(), contentType: 'image/png' })
    const contentHeight = await viewport.evaluate((element) => element.scrollHeight)
    const navHeight = await page.locator('.cdp-navbar').evaluate((element) => element.clientHeight)
    await page.setViewportSize({ width: 390, height: contentHeight + navHeight })
    await expect(switches[9]).toBeInViewport()
    await testInfo.attach('switch-static-groups', { body: await page.screenshot(), contentType: 'image/png' })
})

test('keeps isolated FormField drafts and restores them on reset', async ({ page }, testInfo) => {
    await showcase(page, 'field', 'text')
    const ordinary = page.locator('[data-cdp-block="field-text-default"]')
    const validation = page.locator('[data-cdp-block="field-text-validation"]')
    const input = ordinary.locator('input')
    await expect(ordinary.locator('.t-cell-group__title')).toHaveText('Default')
    await expect(input).toHaveValue('Example')
    await expect(page.getByRole('button', { name: 'Save example' })).toHaveCount(0)
    await input.fill('First draft')
    await expect(validation.locator('input')).toHaveValue('')
    await expect(page).toHaveURL(/section=field&scenario=text$/)
    await validation.locator('input').fill('Second draft')
    await expect(input).toHaveValue('First draft')
    await page.getByRole('button', { name: 'Reset examples' }).click()
    await expect(input).toHaveValue('Example')
    await expect(validation.locator('input')).toHaveValue('')
    await expect(page.locator('[data-cdp-block="field-text-disabled"] input')).toBeDisabled()
    await expect(page.locator('[data-cdp-block="field-text-readonly"] input')).toHaveAttribute('readonly', '')
    await testInfo.attach('form-field-static-groups', { body: await page.screenshot(), contentType: 'image/png' })
})

test('keeps a failed production Dialog draft for retry and aborts a pending write on route change', async ({ page }) => {
    await showcase(page, 'control', 'text')
    const ordinary = page.getByTestId('cdp-text')
    const retry = page.getByTestId('cdp-text-retry')
    const dialog = page.locator('.t-dialog:visible')
    const confirm = dialog.getByRole('button', { name: 'Confirm', exact: true })
    await retry.getByRole('button').click()
    await dialog.locator('input').fill('Retried draft')
    await confirm.click()
    await expect(confirm).toBeDisabled()
    await expect(page.locator('.t-toast [role=alert]')).toHaveText('Example write failed')
    await expect(dialog.getByRole('alert')).toHaveCount(0)
    await expect(dialog.locator('input')).toHaveValue('Retried draft')
    await confirm.click()
    await expect(retry).toContainText('Retried draft')
    await expect(ordinary).toContainText('Example')
    await page.getByRole('button', { name: 'Reset examples' }).click()
    await retry.getByRole('button').click()
    await dialog.locator('input').fill('Stale draft')
    await confirm.click()
    await expect(confirm).toBeDisabled()
    // Route updates cover the same unmount cancellation path even while a modal traps input.
    await page.evaluate(() => {
        window.history.replaceState(window.history.state, '', '?section=control&control=switch')
        window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
    })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Switch')
    await expect(page.getByText('Stale draft')).toHaveCount(0)
})

test('folds FormField bookmarks into the two full form destinations without adding history', async ({ page }) => {
    await open(page, 'widget', 'password')
    await expect(page).toHaveURL(/section=control&control=password$/)
    await page.goto(url + '?section=family&scenario=input')
    await expect(page).toHaveURL(/section=control&control=text$/)
    const { formFieldCatalog } = await import('../src/cdp/form/catalog')
    for (const kind of Object.keys(formFieldCatalog)) {
        await page.goto(url + '?section=field&control=' + kind)
        if (kind === 'segmented') await expect(page).toHaveURL(/section=control&control=segmented$/)
        else {
            await expect(page).toHaveURL(/section=control-form&control=form-page$/)
            await expect(page.locator('.t-form__item')).toHaveCount(25)
        }
    }
    await page.goto(url + '?section=control&control=form-dialog')
    await expect(page).toHaveURL(/section=control-form&control=form-sheet$/)
    await expect(page.getByRole('dialog').locator('.t-form__item')).toHaveCount(25)
})

test('localizes the new catalog and native group headings in Simplified Chinese', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('wematrix.locale', 'zh-CN'))
    await page.goto(url)
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await expect(page.getByRole('button', { name: '表单入口', exact: true })).toBeVisible()
    await showcase(page, 'control', 'switch')
    await expect(page.locator('.t-cell-group__title')).toHaveText(['基础开关', '带描述开关', '加载中', '禁用', '只读', '保存失败与重试'])
    await expect(page.getByRole('switch', { name: '消息提醒' }).first()).toBeEnabled()
    await showcase(page, 'control', 'password')
    await expect(page.getByText('密码草稿默认遮蔽。权限允许时，可切换查看明文。')).toBeVisible()
})

test('uses native SwipeCell gesture and keyboard actions on a single control page', async ({ page }) => {
    await showcase(page, 'control', 'swipe-navigation')
    const row = page.getByTestId('cdp-swipe-navigation')
    const swipe = row.locator('.t-swipe-cell')
    await expect(swipe.locator('.cdp-swipe-actions')).toHaveAttribute('inert', '')
    await swipeLeft(swipe, 'touchend')
    await expect(swipe.locator('.cdp-swipe-actions')).not.toHaveAttribute('inert', '')
    await row.getByRole('group', { name: 'Row actions' }).press('Escape')
    await expect(swipe.locator('.cdp-swipe-actions')).toHaveAttribute('inert', '')
    await row.getByRole('group', { name: 'Row actions' }).press('Shift+F10')
    const command = row.getByRole('button', { name: 'Run example action' })
    await expect(command).toBeFocused()
    await command.press('Enter')
    await expect(page.getByRole('status')).toContainText('Done')
    await expect(page).toHaveURL(/section=control&control=swipe-navigation$/)
    const disabled = page.getByTestId('cdp-swipe-navigation-disabled-option')
    await disabled.getByRole('group', { name: 'Row actions' }).press('Shift+F10')
    await expect(disabled.getByRole('button', { name: 'Delete example' })).toBeDisabled()
    await disabled.getByRole('button', { name: 'Run example action' }).press('Escape')
    await expect(disabled.getByRole('group', { name: 'Row actions' })).toBeFocused()
    await expect(disabled.locator('.cdp-swipe-actions')).toHaveAttribute('inert', '')
})

test('uses one visible Cell caption and keeps accessible input names in CDP Dialogs', async ({ page }) => {
    const dialog = page.locator('.t-dialog:visible')
    const fieldLabels = 'label:not(:empty), .t-input__label:not(:empty)'
    await page.setViewportSize({ width: 390, height: 844 })
    for (const [kind, name] of [
        ['text', 'Nickname'],
        ['number', 'Number'],
        ['password', 'Password'],
    ] as const) {
        await showcase(page, 'control', kind)
        await page
            .getByTestId('cdp-' + kind)
            .getByRole('button')
            .click()
        const field = dialog.locator('.t-form__item')
        await expect(field.locator('input')).toHaveAccessibleName(name)
        await expect(dialog.locator('.t-dialog__header')).toHaveText(name)
        await expect(dialog.locator('.t-cell-group--card .t-cell__title')).toHaveCount(0)
        await expect(field.locator(fieldLabels)).toHaveCount(0)
        await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    }

    await showcase(page, 'control', 'form-dialog')
    const formSheet = page.locator('.cdp-textarea-sheet:visible')
    for (const [name, caption] of [
        ['text', 'Name'],
        ['number', 'Member limit'],
    ] as const) {
        const input = formSheet.locator(`input[name="${name}"]`)
        await expect(input).toHaveAccessibleName(caption)
        const item = formSheet.locator('.t-form__item').filter({ has: page.locator('input[name=' + name + ']') })
        await expect(item.locator('.t-cell__title-text')).toHaveText(new RegExp('^' + caption + '(?:\\s+\\*)?$'))
        await expect(item.locator('.t-cell--required')).toHaveCount(name === 'text' ? 1 : 0)
        await expect(
            formSheet
                .locator('.t-form__item')
                .filter({ has: page.locator(`input[name="${name}"]`) })
                .locator(fieldLabels),
        ).toHaveCount(0)
    }
    await expect(formSheet.getByRole('switch', { name: 'Enabled' })).toBeVisible()

    await showcase(page, 'field', 'text')
    await expect(page.locator('.t-form__item .t-cell__title').first()).toHaveText('Name')
})

test('renders row-specific showcase guidance in the native Cell description', async ({ page }) => {
    for (const [kind, examples] of [
        ['text', [['retry', 'The local save fails once. Confirm again to retry the same draft.']]],
        ['stepper', [['step', 'Each step changes the value by two.']]],
        [
            'file-upload',
            [
                ['limits', 'Choose a text file up to 1 KB.'],
                ['retry', 'The local save fails once. Choose the file again to retry.'],
            ],
        ],
        ['image-upload', [['multiple', 'Choose up to two images, then preview or remove either one.']]],
    ] as const) {
        await showcase(page, 'control', kind)
        for (const [suffix, description] of examples) {
            const cell = page.getByTestId(`cdp-${kind}-${suffix}`)
            await expect(cell.locator('.t-cell__description')).toHaveText(description)
        }
        await expect(page.locator('.cdp-group__description')).toHaveCount(0)
    }
})

test('shows availability once when a group heading already describes its rows', async ({ page }) => {
    for (const [control, heading] of [
        ['number', 'Read-only'],
        ['switch', 'Read-only'],
    ] as const) {
        await showcase(page, 'control', control)
        const group = page.locator('.cdp-group').filter({ has: page.getByRole('heading', { name: heading, exact: true }) })
        await expect(group.getByRole('heading')).toHaveText(heading)
        await expect(group.locator('.t-cell__description')).toHaveCount(0)
    }

    await showcase(page, 'control', 'navigation')
    for (const command of ['download', 'share']) {
        const row = page.locator('[data-cdp-block="' + command + '-commands"] [aria-disabled=true]')
        await expect(row.locator('.t-cell__description')).toHaveCount(0)
        await expect(row.locator('.t-cell__right')).toHaveCount(0)
    }
    await showcase(page, 'field', 'text')
    const readonlyField = page.locator('[data-cdp-block="field-text-readonly"]')
    await expect(readonlyField.locator('input')).toHaveAttribute('readonly', '')
    await expect(readonlyField.locator('.t-form__item-help')).toHaveCount(0)
})

test('aligns Dialog input dimensions across text, number, password and compact forms', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    const dialog = page.locator('.t-dialog:visible')
    const measure = (field: Locator) =>
        field.evaluate((element) => {
            const input = element.querySelector('input')!
            const body = element.closest('.t-dialog__body, .cdp-textarea-sheet__body')!
            const frame = element.getBoundingClientRect()
            const actual = input.getBoundingClientRect()
            const style = getComputedStyle(input)
            return {
                width: frame.width,
                withinDialog: actual.left >= body.getBoundingClientRect().left && actual.right <= body.getBoundingClientRect().right,
                height: actual.height,
                fontSize: style.fontSize,
                lineHeight: style.lineHeight,
            }
        })

    await showcase(page, 'control', 'text')
    await page.getByTestId('cdp-text-with-editor-description').getByRole('button').click()
    const fields = dialog.locator('.cdp-field-input')
    const dimensions = await measure(fields)
    expect(dimensions.height).toBeGreaterThanOrEqual(32)
    const help = dialog.getByText('Room members will see this nickname.')
    const helpBox = (await help.boundingBox())!
    const inputBox = (await fields.boundingBox())!
    expect(inputBox.x).toBeCloseTo(helpBox.x, 0)
    expect(inputBox.y).toBeGreaterThanOrEqual(helpBox.y + helpBox.height)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()

    for (const [kind, id] of [
        ['number', 'cdp-number'],
        ['password', 'cdp-password'],
        ['password', 'cdp-password-concealed'],
    ] as const) {
        await showcase(page, 'control', kind)
        await page.getByTestId(id).getByRole('button').click()
        await expect.poll(() => measure(fields)).toEqual(dimensions)
        await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    }

    await showcase(page, 'control', 'form-dialog')
    const inlineFields = page.locator('.cdp-textarea-sheet .cdp-field-input').filter({ has: page.locator('input:is([name=text], [name=number])') })
    await expect(inlineFields).toHaveCount(2)
    const { ...typography } = dimensions
    for (const field of await inlineFields.all()) {
        const { width, ...actual } = await measure(field)
        expect(actual).toMatchObject({ withinDialog: true, fontSize: typography.fontSize, lineHeight: typography.lineHeight })
        expect(width).toBeLessThan((page.viewportSize()?.width ?? 390) - 32)
        const spacing = await field.evaluate((element) => {
            const cell = element.closest('.t-cell')!
            const label = cell.querySelector('.t-cell__title')!
            return element.getBoundingClientRect().left - label.getBoundingClientRect().right
        })
        expect(spacing).toBeGreaterThanOrEqual(8)
    }
    const first = (await inlineFields.first().boundingBox())!
    const last = (await inlineFields.last().boundingBox())!
    expect(first.x + first.width).toBeCloseTo(last.x + last.width, 0)
    await inlineFields.first().evaluate((element) => {
        const label = element.closest('.t-cell')!.querySelector('.t-cell__title-text')!
        label.textContent = 'Full room display name'
    })
    const extended = (await inlineFields.first().boundingBox())!
    expect(extended.width).toBeLessThan(first.width)
    expect(extended.x + extended.width).toBeCloseTo(first.x + first.width, 0)
})

async function expectCardCells(page: Page) {
    const violations = await page.locator('.t-cell').evaluateAll((cells) =>
        cells.flatMap((cell) => {
            const group = cell.closest('.t-cell-group')
            const row = cell.closest('[data-cdp-widget], [data-cdp-block]')
            const id = row?.getAttribute('data-cdp-widget') ?? row?.getAttribute('data-cdp-block') ?? cell.textContent?.trim()
            if (!group?.classList.contains('t-cell-group--card')) return [`${id}: missing native Card`]
            if (group.parentElement?.closest('.t-cell-group')) return [`${id}: nested CellGroup`]
            if (!cell.getClientRects().length) return []
            const swipe = cell.closest('.t-swipe-cell:has(.cdp-swipe-actions:not([inert]))')
            const rect = (swipe ?? cell).getBoundingClientRect()
            const card = group.getBoundingClientRect()
            if (swipe && getComputedStyle(group).overflowX !== 'hidden') return [id + ': open SwipeCell is not clipped by its Card']
            if (rect.left < card.left - 1 || rect.right > card.right + 1) return [id + ': Cell outside Card']
            const title = cell.querySelector('.t-cell__title')?.getBoundingClientRect()
            const note = cell.querySelector('.t-cell__note')?.getBoundingClientRect()
            const right = cell.querySelector('.t-cell__right')?.getBoundingClientRect()
            if (title && (note ?? right) && title.right > (note ?? right)!.left + 1) return [`${id}: Cell title overlaps trailing area`]
            return []
        }),
    )
    expect(violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual((page.viewportSize()?.width ?? 390) + 1)
}

for (const scope of ['control', 'field'] as const) {
    test(`scans the native Card geometry of every ${scope} detail linked from the live directory`, async ({ page }) => {
        test.setTimeout(150_000)
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => localStorage.setItem('wematrix.locale', 'zh-CN'))
        await page.goto(url)
        const directory = page.locator('.cdp-list__disclosure')
        await expect(directory).toHaveCount(10)
        for (const panel of await directory.all()) {
            const button = panel.locator('.t-collapse-panel__header')
            if ((await button.getAttribute('aria-expanded')) === 'false') await button.press('Space')
        }
        await expectCardCells(page)
        const groups = scope === 'control' ? '[data-cdp-block]:not([data-cdp-block=forms], [data-cdp-block=shared])' : '[data-cdp-block=forms]'
        const ids = await page.locator(`.cdp-list > ${groups} [data-cdp-widget]:not([data-cdp-widget^=workflow-])`).evaluateAll((rows) => rows.map((row) => row.getAttribute('data-cdp-widget') ?? ''))
        expect(ids).toHaveLength(scope === 'control' ? 39 : 2)
        expect(new Set(ids).size).toBe(ids.length)
        for (const id of ids) {
            const kind = id
            await test.step(kind, async () => {
                await page.getByTestId(id).getByRole('button').click()
                await expect(page).toHaveURL(new RegExp('section=' + (scope === 'field' ? 'control-form' : scope) + '&control=' + kind + '$'))
                await expect(page.locator(kind === 'form-sheet' ? '.cdp-textarea-sheet .t-cell' : '.cdp-list .t-cell').first()).toBeVisible()
                await expectCardCells(page)
                await page.getByRole('button', { name: kind === 'form-sheet' ? '取消' : '返回', exact: true }).click()
                await expect(page).toHaveURL(new RegExp(url + '$'))
            })
        }
    })
}

test('captures editor and disclosure Cards at narrow and wide viewports', async ({ page }, testInfo) => {
    const photo = async (fixture: string) => {
        await expectCardCells(page)
        await testInfo.attach(fixture, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    }
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 320, height: 568 })
    await showcase(page, 'control', 'readonly-collapse')
    const disclosure = page.getByTestId('cdp-readonly-collapse').getByRole('button')
    await disclosure.press('Enter')
    await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
    await expect
        .poll(() =>
            page
                .getByTestId('cdp-readonly-collapse')
                .locator('.t-collapse-panel__body')
                .evaluate((panel) => panel.clientHeight),
        )
        .toBeGreaterThan(20)
    await photo('320-readonly-collapse')
    await showcase(page, 'control', 'text')
    await page.getByTestId('cdp-text-with-editor-description').getByRole('button').click()
    await expect(page.locator('.t-dialog:visible .t-cell-group--card input')).toBeFocused()
    await photo('320-text-with-editor-description')
    await openRegression(page, 'workflow', 'create-room')
    await page.getByRole('button', { name: 'Create', exact: true }).click()
    await expect(page.getByRole('textbox').first()).toHaveAttribute('aria-invalid', 'true')
    await photo('320-create-room-validation')
    await page.setViewportSize({ width: 430, height: 932 })
    await showcase(page, 'control', 'textarea')
    await page.getByTestId('cdp-textarea-limit').getByRole('button').click()
    const sheet = page.locator('.cdp-textarea-sheet')
    await expect(sheet.locator('textarea')).toBeFocused()
    await expect
        .poll(() =>
            sheet.evaluate((node) => {
                const heading = node.querySelector('header')!.getBoundingClientRect()
                const input = node.querySelector('textarea')!.getBoundingClientRect()
                return input.top - heading.bottom
            }),
        )
        .toBeLessThan(48)
    await photo('430-textarea-focus')
    await showcase(page, 'control', 'picker')
    await page.getByTestId('cdp-picker-multiple').getByRole('button').click()
    await expect(page.locator('.t-picker:visible')).toBeVisible()
    await photo('430-picker-multiple')
    await showcase(page, 'control', 'swipe-avatar')
    await swipeLeft(page.getByTestId('cdp-swipe-avatar').locator('.t-swipe-cell'), 'touchend')
    const swipeActions = page.getByTestId('cdp-swipe-avatar').locator('.cdp-swipe-actions')
    await expect(swipeActions).not.toHaveAttribute('inert', '')
    await expect
        .poll(() =>
            swipeActions.evaluate((actions) => {
                const card = actions.closest('.t-cell-group--card')?.getBoundingClientRect()
                const rect = actions.getBoundingClientRect()
                return Boolean(card && Math.abs(rect.right - card.right) <= 1 && rect.left >= card.left - 1)
            }),
        )
        .toBe(true)
    await photo('430-swipe-avatar-open')
    await showcase(page, 'control', 'avatar')
    const avatar = page.getByTestId('cdp-avatar-icon')
    await expect(avatar.locator('.t-cell__left-icon .t-icon')).toBeVisible()
    await expect(avatar.locator('.t-cell__note .t-avatar')).toBeVisible()
    await photo('430-avatar-icon')
    await showcase(page, 'control', 'range-slider')
    const slider = page.getByTestId('cdp-range-slider')
    await expect(slider.locator('.t-cell__description [role=slider]')).toHaveCount(2)
    await expect(slider.locator('.t-cell__note')).toHaveText('20 – 60')
    await photo('430-range-slider')
    await showcase(page, 'control', 'image-upload')
    await page.getByTestId('cdp-image-upload-multiple').getByRole('button').click()
    await page.locator('.t-upload input[type=file]').setInputFiles('public/mock/sticker.png')
    await page.getByRole('button', { name: 'Preview image sticker.png' }).press('Enter')
    await expect(page.locator('.t-image-viewer:visible')).toBeVisible()
    await photo('430-image-upload-preview')
    await open(page, 'list', 'pagination-error')
    const remote = page.locator('[data-cdp-block="Remote A"]')
    await expect(remote.getByText('Remote A first a')).toBeVisible()
    await scrollToBlockEnd(remote)
    const retry = remote.getByRole('button', { name: 'Could not load more. Try again' })
    await retry.scrollIntoViewIfNeeded()
    await expect(retry).toBeInViewport({ ratio: 1 })
    await photo('430-pagination-error')
    await page.goto('/setting/privacy')
    await expect(page.getByTestId('read-receipts').locator('.t-cell__right-icon [role=switch]')).toBeVisible()
    await photo('430-settings-privacy')
    await open(page, 'shared', 'theme-locale')
    await page.getByTestId('preview-theme').getByRole('button').click()
    await page.locator('.t-action-sheet:visible').getByText('Dark', { exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Cell Layout', exact: true }).click()
    await page.evaluate(() => {
        for (const node of document.querySelectorAll<HTMLElement>('.t-cell__title-text, .t-cell__description, .t-cell__note')) {
            node.style.fontSize = Number.parseFloat(getComputedStyle(node).fontSize) * 2 + 'px'
            node.style.lineHeight = '1.3'
        }
    })
    await expect(page.getByTestId('layout-long').locator('.t-cell')).not.toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await photo('430-dark-200-percent-text')
})
