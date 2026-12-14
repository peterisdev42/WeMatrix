import { expect, test, type Page } from '@playwright/test'

const url = '/setting/debug/widgets'
const open = (page: Page, section: string, scenario?: string) => page.goto(`${url}?section=${section}${scenario ? '&scenario=' + scenario : ''}`)

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('wematrix.locale', 'en-US'))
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
    await expect(page.getByText('Example request failed')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('Remote A first a')).toBeVisible()
    await open(page, 'list', 'pagination-error')
    await page.getByRole('button', { name: 'Load more' }).click()
    await expect(page.getByText('Example request failed')).toBeVisible()
    await expect(page.getByText('Remote A first a')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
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

test('navigates accessible Navbar actions and validates a full native form', async ({ page }) => {
    await open(page, 'navbar', 'icon-action')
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
    await page.getByTestId('cdp-picker').getByRole('button').click()
    await expect(page.locator('.t-picker:visible .t-picker-item__group')).toHaveCount(1)
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByTestId('cdp-picker-multicolumn').getByRole('button').click()
    await expect(page.locator('.t-picker:visible .t-picker-item__group')).toHaveCount(2)
    await page.getByRole('button', { name: 'Cancel' }).click()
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
        await expect(page.locator('.t-picker:visible .t-picker-item__group')).toHaveCount(count)
        await page.getByRole('button', { name: 'Confirm' }).click()
        await expect(page.locator('.t-picker:visible')).toHaveCount(0)
    }
})

test('keeps the SwipeCell closed geometry and supports a keyboard action menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, 'runtime', 'swipe-gesture')
    const normal = page.getByTestId('cell-alignment').locator('.t-cell')
    const swipe = page.getByTestId('cdp-swipe-navigation').locator('.t-cell')
    const rect = (element: Element) => {
        const { x, width, height } = element.getBoundingClientRect()
        return { x, width, height }
    }
    const [a, b] = await Promise.all([normal.evaluate(rect), swipe.evaluate(rect)])
    expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1)
    expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1)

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

test('uses six native Skeleton layouts without replacing the Navbar', async ({ page }) => {
    await open(page, 'runtime', 'skeleton-layout')
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible()
    await expect(page.locator('.cdp-skeleton')).toHaveCount(6)
    await expect(page.locator('.cdp-skeleton [tabindex]')).toHaveCount(0)
    await expect(page.locator('.cdp-skeleton')).toHaveCount(0)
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
    await expect(pending.getByRole('status')).toContainText('Copied')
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
        const swipe = async (ending: 'touchend' | 'touchcancel') => {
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
        await swipe('touchcancel')
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await swipe('touchend')
        await expect(row.getByRole('button', { name: 'Run example action' })).toBeVisible()
        await row.getByRole('button', { name: 'Run example action' }).click()
        await expect(row.getByRole('button', { name: 'Run example action' })).toHaveCount(0)
        await expect(page).toHaveURL(/section=runtime/)
    }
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
            await page.goBack()
            await expect(rows).toHaveCount(labels.length)
        }
    })
}
