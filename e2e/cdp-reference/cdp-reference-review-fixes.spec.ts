import { expect, test, type Locator, type Page } from '@playwright/test'
import { box, evidence, events, fixture, geometry, goto, reply, setup, showcase, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, actionTimeout: 5000 })

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const waitForWrite = (page: Page, action: string, count: number) => expect.poll(async () => (await writes(page, action)).length).toBe(count)

async function setupLargeText(page: Page) {
    await page.setViewportSize({ width: 320, height: 568 })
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
}
const activeInDialog = (page: Page) => page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')))

async function waitForOverlayMotion(overlay: Locator) {
    await overlay.evaluate(async (element) => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        const motion: Promise<Animation>[] = []
        for (let node: Element | null = element; node; node = node.parentElement) {
            for (const animation of node.getAnimations()) motion.push(animation.finished)
        }
        await Promise.allSettled(motion)
    })
}

test('P1-01 preserves both committed slider values across preset navigation', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, '', '?lang=en')
    const category = page.getByRole('button', { name: 'Direct controls', exact: true })
    await category.click()
    for (const [kind, action, key, value] of [
        ['slider', 'volume', 'ArrowRight', '21'],
        ['range-slider', 'range', 'ArrowLeft', '89'],
    ] as const) {
        await page.getByTestId(kind).getByRole('button').click()
        const slider = page.getByTestId('cdp-' + kind + '-retry').getByRole('slider').last()
        await slider.press(key)
        await waitForWrite(page, action, 1)
        await reply(page, action)
        await expect(slider).toHaveAttribute('aria-valuenow', value)
        await button(page, 'Back').click()
        await expect(category).toHaveAttribute('aria-expanded', 'true')
        await page.goForward()
        await expect(slider).toHaveAttribute('aria-valuenow', value)
        await slider.press(key)
        await waitForWrite(page, action, 2)
        await reply(page, action, 'network')
        await expect(slider).toHaveAttribute('aria-valuenow', value)
        await button(page, 'Back').click()
    }
    const capture = await evidence(info, 'R04', 'review-fixes')
    await capture.report({ log: await events(page) })
    expect(errors).toEqual([])

})

test('P1-02 isolates the create business dialog and restores the originating control', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r05')
    await page.getByRole('textbox', { name: '昵称', exact: true }).fill('审查房间')
    await button(page, '创建').click()
    await waitForWrite(page, 'create-room', 1)
    await reply(page, 'create-room', 'business')
    const dialog = page.getByRole('dialog', { name: '暂时无法创建房间' })
    await expect(dialog.getByRole('button', { name: '确定' })).toBeFocused()
    const track = []
    for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
        await page.keyboard.press(key)
        track.push(await activeInDialog(page))
    }
    expect(track).toEqual([true, true, true])
    await expect(page.locator('.reference-list')).toHaveAttribute('inert', '')
    await expect(page.locator('.t-picker')).toHaveCount(0)
    const capture = await evidence(info, 'R05', 'review-fixes')
    await capture.image(page, 'business-contained')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(button(page, '创建')).toBeFocused()
    await button(page, '创建').click()
    await waitForWrite(page, 'create-room', 2)
    await reply(page, 'create-room', 'business')
    await expect(dialog).toBeVisible()
    await page.goBack()
    await expect(dialog).toBeHidden()
    await expect(button(page, '创建')).toBeFocused()
    await expect(page.getByRole('textbox', { name: '昵称', exact: true })).toHaveValue('审查房间')
    await capture.report({ focusInside: track, log: await events(page) })
    expect(errors).toEqual([])
})

test('P1-02 and P1-05 contain member confirmation, identify each member, and return focus', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r10')
    const capture = await evidence(info, 'R10', 'review-fixes')
    for (const name of ['张三', '李四']) {
        const row = button(page, new RegExp('^' + name))
        await row.press('ArrowLeft')
        await button(page, '移除成员').press('Enter')
        const dialog = page.getByRole('dialog', { name: '移除「' + name + '」' })
        await expect(dialog.getByRole('button', { name: '取消' })).toBeFocused()
        for (const key of ['Shift+Tab', 'Tab', 'Tab']) {
            await page.keyboard.press(key)
            expect(await activeInDialog(page)).toBe(true)
        }
        await capture.image(page, 'confirm-' + (name === '张三' ? 'alice' : 'lee'))
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(row).toBeFocused()
    }
    await button(page, /^张三/).click()
    await button(page, '移除成员').click()
    const detailDialog = page.getByRole('dialog', { name: '移除「张三」' })
    await expect(detailDialog).toBeVisible()
    await page.goBack()
    await expect(detailDialog).toBeHidden()
    await expect(button(page, '移除成员')).toBeFocused()
    expect(await writes(page)).toHaveLength(0)
    await capture.report({ log: await events(page), restoredFocus: 'member row or detail action' })
    expect(errors).toEqual([])
})

test('P1-03 and P2-03 keep Sheet actions visible and identify the two save boundaries', async ({ page }, info) => {
    await setupLargeText(page)
    const errors = await setup(page)
    await goto(page, 'r06', '?lang=en&theme=dark')
    const capture = await evidence(info, 'R06', '320-en-dark-200')
    const metrics = []
    for (const scope of ['widget', 'field']) {
        if (scope === 'field') await page.goto('/setting/debug/widgets?section=field&control=textarea')
        const row = scope === 'widget' ? page.getByTestId('cdp-textarea').getByRole('button') : page.locator('[data-cdp-block="field-textarea-retry"]').getByRole('button', { name: /^Room description/ })
        await expect(row).toBeVisible()
        await capture.image(page, scope + '-save-boundaries')
        await row.click()
        const dialog = page.getByRole('dialog', { name: 'Room description' })
        const action = 'Confirm'
        const editor = dialog.getByRole('textbox')
        await editor.fill('A long paragraph with line breaks.\n'.repeat(7))
        await waitForOverlayMotion(dialog)
        const scroll = await editor.evaluate((textarea) => {
            textarea.scrollTop = 0
            const start = textarea.scrollTop
            textarea.scrollTop = textarea.scrollHeight
            return { start, end: textarea.scrollTop, height: textarea.clientHeight, totalHeight: textarea.scrollHeight }
        })
        expect(scroll.end).toBeGreaterThan(scroll.start)
        await expect(dialog.getByRole('button', { name: action })).toBeInViewport({ ratio: 1 })
        await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeInViewport({ ratio: 1 })
        const sizes = await geometry(dialog, { heading: 'h2', cancel: 'button:first-child', confirm: 'button:last-child', editor: 'textarea' })
        expect(sizes.confirm!.right).toBeLessThanOrEqual(320)
        expect(sizes.cancel!.x).toBeGreaterThanOrEqual(0)
        metrics.push({ action, scroll, ...sizes })
        await capture.image(page, scope + '-editor')
        await dialog.getByRole('button', { name: 'Cancel' }).click()
    }
    expect(await writes(page)).toHaveLength(0)
    await capture.report({ viewport: page.viewportSize(), metrics, log: await events(page) })
    expect(errors).toEqual([])
})

test('P1-04 and P2-04 lock a submitted wheel value and keep sibling entry usable', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r08', '?lang=en')
    const capture = await evidence(info, 'R08', 'review-fixes')
    const interval = page.getByTestId('cdp-picker-retry').getByRole('button')
    await interval.click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Manual' }).press('Enter')
    const confirm = dialog.getByRole('button', { name: 'Confirm' })
    await confirm.click()
    await waitForWrite(page, 'interval', 1)
    await expect(dialog).toHaveAttribute('aria-busy', 'true')
    await dialog.getByRole('button', { name: 'Automatic' }).press('Enter')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
    await capture.image(page, 'picker-pending')
    await reply(page, 'interval', 'network')
    await expect(dialog).not.toHaveAttribute('aria-busy', 'true')
    await confirm.click()
    await waitForWrite(page, 'interval', 2)
    expect((await writes(page, 'interval')).map((entry) => entry.value)).toEqual([['manual'], ['manual']])
    await reply(page, 'interval')
    await expect(interval).toContainText('Manual')
    await page.getByTestId('cdp-picker').getByRole('button').click()
    await expect(dialog).toBeVisible()
    await capture.report({ log: await events(page) })
    expect(errors).toEqual([])

})

test('P2-01 and P2-02 keep the failed input reachable and connect labels to editing', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r02')
    await page.getByTestId('cdp-text-retry').getByRole('button').click()
    const input = page.getByRole('textbox', { name: '昵称' })
    await input.fill('需要复核的昵称')
    await button(page, '确认').click()
    await waitForWrite(page, 'nickname', 1)
    await reply(page, 'nickname', 'network')
    const feedback = page.locator('.t-form__item-extra:visible')
    await expect(feedback).toHaveText('示例写入失败')
    const feedbackRect = await box(feedback)
    const editor = await box(input)
    expect(feedbackRect.y).toBeGreaterThanOrEqual(editor.y + editor.height)
    await expect(page.locator('.t-toast:visible')).toHaveCount(0)
    await input.tap()
    await expect(input).toBeFocused()
    const capture = await evidence(info, 'R02', 'review-fixes')
    await capture.image(page, 'error-clear-of-input')
    await capture.report({ feedbackRect, editor, log: await events(page) })

    await goto(page, 'r03')
    await page.locator('label').filter({ hasText: '昵称' }).tap()
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('aria-required', 'true')
    await input.fill('文本')
    const clear = button(page, '清空 昵称')
    const size = { input: await box(input), clear: await box(clear) }
    expect(size.input.height).toBeGreaterThanOrEqual(44)
    expect(size.clear.height).toBeGreaterThanOrEqual(44)
    const field = await evidence(info, 'R03', 'review-fixes')
    await field.image(page, 'touch-targets')
    await field.report(size)
    expect(errors).toEqual([])
})

test('P2-05 uses native radio geometry and saves false only from the form action', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r09?choose=single')
    const capture = await evidence(info, 'R09', 'review-fixes')
    const alice = page.getByRole('radio', { name: /^张三/ })
    const lee = page.getByRole('radio', { name: /^李四/ })
    await expect(page.getByRole('radio', { name: /王五.*访客不可选/ })).toHaveAttribute('aria-disabled', 'true')
    await alice.press('ArrowDown')
    await expect(lee).toBeFocused()
    await expect(lee).toHaveAttribute('aria-checked', 'true')
    await lee.press('ArrowDown')
    await expect(alice).toBeFocused()
    await capture.image(page, 'radio-navigation')
    await button(page, '返回').click()
    expect(await writes(page)).toHaveLength(0)
    await showcase(page, 'checkbox', 'field')
    const form = page.locator('[data-cdp-form="field-checkbox-default-form"]')
    const choice = form.getByRole('checkbox')
    await choice.tap()
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await choice.tap()
    await expect(choice).toHaveAttribute('aria-checked', 'false')
    expect(await writes(page)).toHaveLength(0)
    await capture.image(page, 'false-draft')
    await capture.report({ log: await events(page) })
    expect(errors).toEqual([])

})

test('P2-02/P2-04 show readable field captions and picker title at 320px with enlarged dark text', async ({ page }, info) => {
    const errors = await setup(page)
    await setupLargeText(page)
    const preferences = '?lang=en&theme=dark'
    for (const sample of ['r03', 'r05']) {
        await goto(page, sample, preferences)
        const capture = await evidence(info, sample.toUpperCase(), '320-en-dark-200')
        const caption = page.locator('label').getByText('Limit', { exact: true })
        await expect(caption).toBeInViewport({ ratio: 1 })
        await caption.tap()
        await expect(page.getByRole('textbox', { name: 'Member limit' })).toBeFocused()
        const field = await geometry(page.locator('.reference-input-cell').filter({ has: caption }), { label: 'label', input: 'input' })
        expect(field.label!.right).toBeLessThan(field.input!.x)
        expect(field.input!.height).toBeGreaterThanOrEqual(44)
        await capture.image(page, 'field-layout')
        await capture.report({ field, viewport: page.viewportSize() })
    }
    await goto(page, 'r08', preferences)
    await page.getByTestId('cdp-picker').getByRole('button').click()
    const popup = page.getByRole('dialog', { name: 'Picker' })
    const capture = await evidence(info, 'R08', '320-en-dark-200')
    await waitForOverlayMotion(popup)
    const metrics = await geometry(popup, { title: '.t-picker__title', cancel: '.t-picker__cancel', confirm: '.t-picker__confirm' })
    expect(metrics.title!.width).toBeGreaterThan(250)
    expect(metrics.title!.scrollWidth).toBeLessThanOrEqual(metrics.title!.clientWidth + 1)
    expect(metrics.title!.y).toBeGreaterThanOrEqual(0)
    expect(metrics.confirm!.y + metrics.confirm!.height).toBeLessThanOrEqual(568)
    await expect(popup.getByRole('button', { name: 'Confirm' })).toBeInViewport({ ratio: 1 })
    await expect(popup.getByRole('button', { name: 'Cancel' })).toBeInViewport({ ratio: 1 })
    await capture.image(page, 'picker-toolbar')
    await capture.report({ metrics, viewport: page.viewportSize() })
    expect(errors).toEqual([])
})
