import { expect, test, type Page } from '@playwright/test'
import { box, evidence, goto, playground, setup, touch, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true })

test.beforeEach(async ({ page }) => {
    await setup(page)
    await goto(page, '', '?lang=en')
})

async function mount(page: Page, fixture: 'mountGroupedList' | 'mountColors') {
    await page.evaluate(async (fixture) => {
        const path = '/src/cdp/__tests__/round-3-review-fixture.ts'
        const setup = await import(path)
        Reflect.set(window, 'cdpR3Fixture', setup[fixture]())
    }, fixture)
}

test('R3-Matrix list-group emptiness, hidden-group recovery, concurrent loading and retry', async ({ page }, info) => {
    const capture = await evidence(info, 'round-3', 'list-group-matrix')
    await mount(page, 'mountGroupedList')
    const a = page.locator('[data-cdp-block=A]')
    const b = page.locator('[data-cdp-block=B]')
    const search = page.getByRole('searchbox', { name: 'Find records' })
    for (const group of [a, b]) await expect(group.locator('.t-cell-group--card .t-cell')).toHaveCount(1)

    await search.fill('A only')
    await expect(a.getByText('Record A')).toBeVisible()
    await expect(b.getByText('Group B')).toHaveCount(0)
    await expect(a.getByText('No records for A')).toHaveCount(0)
    await capture.image(page, 'optional-group-hidden')

    await search.fill('B only')
    await expect(a.getByText('Group A')).toBeVisible()
    await expect(a.getByText('No records for A')).toBeVisible()
    await expect(b.getByText('Group B')).toBeVisible()
    await expect(b.getByText('Record B')).toBeVisible()
    await capture.image(page, 'required-empty-group')

    await search.fill('none')
    await expect(page.getByText('Nothing to show', { exact: true })).toHaveCount(1)
    await expect(page.getByText(/^No records for/)).toHaveCount(0)

    await search.fill('hold')
    await expect(b.getByText('Record B')).toBeVisible()
    await expect(a.locator('.cdp-skeleton')).toBeVisible()
    await capture.image(page, 'other-group-loading')
    await page.evaluate(() => Reflect.get(window, 'cdpR3Fixture').release())
    await expect(a.getByText('Record A')).toBeVisible()

    await search.fill('fail')
    await expect(b.getByText('Record B')).toBeVisible()
    await expect(a.getByRole('alert')).toContainText('Could not load results for this query')
    await capture.image(page, 'other-group-failed')
    await a.getByRole('button', { name: 'Try again' }).click()
    await expect(a.getByText('Record A')).toBeVisible()
    const requests = await page.evaluate(() => Reflect.get(window, 'cdpR3Fixture').requests)
    expect(requests.filter(({ group, query }: { group: string; query: string }) => group === 'A' && query === 'fail')).toHaveLength(2)
    expect(requests.filter(({ group, query }: { group: string; query: string }) => group === 'B' && query === 'fail')).toHaveLength(1)
    await capture.report({ requests })
})

test('R3-Matrix color mode cancellation, write failure, exact retry and opaque configuration', async ({ page }, info) => {
    const capture = await evidence(info, 'round-3', 'color-retry-matrix')
    await mount(page, 'mountColors')
    const accent = page.getByTestId('color-retry')
    await accent.getByRole('button').click()
    const panel = page.getByRole('dialog')
    const submissions = () => page.evaluate(() => Reflect.get(window, 'cdpR3Fixture').writes)
    await panel.getByRole('tab', { name: 'HEX' }).click()
    await panel.locator('input[name=HEX]').fill('11223340')
    await panel.getByRole('button', { name: 'Cancel' }).click()
    expect(await submissions()).toEqual([])
    await expect(accent).toContainText('#0052d9')
    await accent.getByRole('button').click()
    await panel.getByRole('tab', { name: 'HEX' }).click()
    const input = panel.locator('input[name=HEX]')
    await input.fill('11223340')
    await panel.getByRole('button', { name: 'Confirm' }).click()
    await expect(page.locator('.t-toast:visible')).toContainText('Synthetic color write failure')
    await expect(input).toHaveValue('11223340')
    await expect(panel.getByRole('tab', { name: 'HEX' })).toHaveAttribute('aria-selected', 'true')
    await capture.image(page, 'color-write-retry')
    await panel.getByRole('button', { name: 'Confirm' }).click()
    expect(await submissions()).toEqual(['#11223340', '#11223340'])
    await page.getByTestId('color-opaque').getByRole('button').click()
    await panel.getByRole('tab', { name: 'RGB', exact: true }).click()
    await expect(panel.locator('input[name=A]')).toHaveCount(0)
    await panel.getByRole('tab', { name: 'HEX' }).click()
    await input.fill('#0052d900')
    await panel.getByRole('button', { name: 'Confirm' }).click()
    await expect(panel.getByRole('alert')).toHaveText('Enter six hexadecimal digits')
    expect(await submissions()).toHaveLength(2)
    await capture.report({ writes: await submissions() })
})

test('R3-Matrix touch and keyboard change the Form Sheet snap without writing', async ({ page }, info) => {
    const capture = await evidence(info, 'round-3', 'sheet-touch-and-keyboard')
    await page.goto(playground + '?section=control-form&control=form-sheet')
    const sheet = page.getByRole('dialog', { name: 'Form', exact: true })
    const handle = sheet.locator('.cdp-textarea-sheet__handle')
    await sheet.locator('input[name=text]').fill('Synthetic draft')
    const before = await box(sheet)
    const bounds = await box(handle)
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    await touch(page, [{ x, y }, { x, y: y - 120 }, { x, y: y - 250 }, { x, y: y - 350 }])
    await expect.poll(async () => (await box(sheet)).height).toBeGreaterThanOrEqual(840)
    const expanded = await box(sheet)
    await expect(sheet.locator('input[name=text]')).toHaveValue('Synthetic draft')
    await capture.image(page, 'touch-expanded')
    await handle.press('ArrowDown')
    await expect.poll(async () => (await box(sheet)).height).toBeLessThanOrEqual(424)
    expect(await writes(page, 'form.save')).toHaveLength(0)
    await capture.report({ before, expanded, collapsed: await box(sheet), requests: await writes(page, 'form.save'), input: 'Chromium emulated touch and keyboard' })
})
