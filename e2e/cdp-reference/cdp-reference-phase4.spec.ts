import { expect, test, type Locator, type Page } from '@playwright/test'
import { box, evidence, events, focusAppearance, geometry, goto, reply, setup, touch, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, actionTimeout: 5000 })

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const requestCount = (page: Page, name: string, count: number) => expect.poll(async () => (await writes(page, name)).length).toBe(count)
const variants = [
    { id: '390-zh-light', width: 390, height: 844, query: '' },
    { id: '320-zh-light', width: 320, height: 568, query: '' },
    { id: '430-zh-dark', width: 430, height: 932, query: '?theme=dark' },
    { id: '320-en-dark-200', width: 320, height: 568, query: '?lang=en&theme=dark' },
]

async function enlarge(page: Page) {
    await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
            const root = document.documentElement
            const css = getComputedStyle(root)
            const tokens = [...css].filter((key) => /^--td-(font-size|line-height)-/.test(key)).map((key) => [key, parseFloat(css.getPropertyValue(key))] as const)
            for (const [key, value] of tokens) if (Number.isFinite(value)) root.style.setProperty(key, value * 2 + 'px')
        })
    })
}

for (const variant of variants) {
    test('A08 workflows and canonical editors retain native titled groups and token spacing at ' + variant.id, async ({ page }, info) => {
        const errors = await setup(page)
        await page.setViewportSize(variant)
        if (variant.id.endsWith('-200')) await enlarge(page)
        for (let number = 1; number <= 10; number++) {
            const sample = 'r' + String(number).padStart(2, '0')
            await goto(page, sample, variant.query)
            const list = page.locator(number === 2 || number === 6 ? '.cdp-list' : '.reference-list:visible')
            await expect(list.locator('.t-cell-group--card:visible').first()).toBeVisible()
            const metrics = await list.evaluate((element) => {
                const cards = [...element.querySelectorAll('.t-cell-group--card')].filter((card) => card.getClientRects().length)
                const bounds = element.getBoundingClientRect()
                const padding = parseFloat(getComputedStyle(element).paddingBottom)
                const groups = cards.map((card, index) => {
                    const rect = card.getBoundingClientRect()
                    const title = card.previousElementSibling?.classList.contains('t-cell-group__title') ? card.previousElementSibling.getBoundingClientRect() : undefined
                    return {
                        x: rect.x,
                        width: rect.width,
                        gap: (title?.top ?? rect.top) - (cards[index - 1]?.getBoundingClientRect().bottom ?? bounds.top),
                        titleHeight: title?.height ?? 0,
                        bottom: rect.bottom,
                    }
                })
                element.scrollTop = element.scrollHeight
                const bottomGap = bounds.bottom - cards.at(-1)!.getBoundingClientRect().bottom
                element.scrollTop = 0
                return { groups, padding, bottomGap, scrolls: element.scrollHeight > element.clientHeight, overflow: element.scrollWidth - element.clientWidth }
            })
            expect(metrics.padding).toBeCloseTo(16, 0)
            expect(metrics.overflow).toBeLessThanOrEqual(1)
            if (metrics.scrolls) expect(metrics.bottomGap).toBeCloseTo(16, 0)
            for (const group of metrics.groups) {
                expect(group.gap).toBeCloseTo(group.titleHeight ? 0 : 16, 0)
                expect(group.x).toBeCloseTo(16, 0)
                expect(group.width).toBeCloseTo(variant.width - 32, 0)
            }
            const summary = number === 6 && variant.id.endsWith('-200') ? await geometry(page.getByTestId('cdp-textarea'), { cell: '.t-cell', note: '.t-cell__note' }) : undefined
            if (summary) {
                expect(summary.note!.width).toBeGreaterThan(80)
                expect(summary.note!.right).toBeLessThan(summary.cell!.right)
            }
            const capture = await evidence(info, sample.toUpperCase(), 'phase4-' + variant.id)
            await capture.image(page, 'page')
            if (number === 7 && metrics.scrolls) {
                await list.evaluate((element) => {
                    element.scrollTop = element.scrollHeight
                })
                await capture.image(page, 'bottom')
            }
            await capture.report({ ...metrics, summary })
        }
        if (variant.id.endsWith('-200')) {
            for (const [id, full, caption] of [
                ['r05', 'Create room', 'Room'],
                ['r09?choose=multi', 'Notify members', 'People'],
            ] as const) {
                await goto(page, id, variant.query)
                const heading = page.getByRole('heading', { name: full })
                await expect(heading.locator('.reference-nav-short')).toHaveText(caption)
                await expect(heading.locator('.reference-nav-short')).toBeVisible()
                expect(await heading.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
                await expect(button(page, 'Back')).toBeInViewport()
                await expect(button(page, full === 'Create room' ? 'Create' : 'Confirm')).toBeInViewport()
                if (id.startsWith('r09')) {
                    const bounds = await geometry(page.locator('main'), { search: '.t-search__input-box', input: '.reference-search input', list: '.reference-list', card: '.t-cell-group--card' })
                    expect(bounds.input!.y).toBeGreaterThanOrEqual(bounds.search!.y)
                    expect(bounds.input!.y + bounds.input!.height).toBeLessThanOrEqual(bounds.search!.y + bounds.search!.height)
                    expect(bounds.card!.y - bounds.search!.y - bounds.search!.height).toBeCloseTo(16, 0)
                    const capture = await evidence(info, 'R09', 'phase4-search-200')
                    await capture.image(page, 'search')
                    await capture.report(bounds)
                }
            }
        }
        expect(errors).toEqual([])
    })
}

function typography(input: Locator) {
    return input.evaluate((element) => {
        const values = (style: CSSStyleDeclaration) => ({
            family: style.fontFamily,
            size: style.fontSize,
            weight: style.fontWeight,
            line: style.lineHeight,
            color: style.color,
            opacity: style.opacity,
            tracking: style.letterSpacing,
        })
        return { value: values(getComputedStyle(element)), placeholder: values(getComputedStyle(element, '::placeholder')) }
    })
}

test('A01 A06 A07 Input matches native typography, shows keyboard focus and spends space on actual labels', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'native/r03')
    const native = await typography(page.locator('input').first())
    await goto(page, 'r03')
    const fields = page.locator('main input')
    for (const field of await fields.all()) expect(await typography(field)).toEqual(native)
    await expect(button(page, '返回')).toBeVisible()
    await button(page, '返回').focus()
    await page.keyboard.press('Tab')
    await expect(button(page, '注册')).toBeFocused()
    const focus = []
    for (const index of [0, 1, 2, 1, 0]) {
        await page.keyboard.press((index === 1 && focus.length >= 3) || (index === 0 && focus.length >= 3) ? 'Shift+Tab' : 'Tab')
        const field = fields.nth(index)
        await expect(field).toBeFocused()
        focus.push(await focusAppearance(field))
    }
    for (const result of focus) expect(result).toEqual({ focused: true, editorFrame: false, wrapperFocus: true })
    const capture = await evidence(info, 'R03', 'phase4-fields')
    await capture.image(page, 'keyboard-focus')
    await fields.first().tap()
    expect(await focusAppearance(fields.first())).toEqual({ focused: true, editorFrame: false, wrapperFocus: false })
    await capture.image(page, 'pointer-focus')
    await fields.first().fill('很长的昵称与清空操作')
    await page.keyboard.press('Tab')
    await expect(button(page, '清空 昵称')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(fields.first()).toBeFocused()
    await fields.nth(2).fill('-123.4')
    await fields.nth(2).blur()
    await expect(page.locator('#limit-error')).toContainText('0 至 5000')
    await capture.image(page, 'numeric-error')
    const cell = page.locator('.reference-input-cell').first()
    const labels = []
    for (const name of ['名', '昵称', '服务器地址', 'A very long English server address label']) {
        await cell.locator('label').evaluate((label, value) => {
            label.textContent = value
        }, name)
        const sizes = await geometry(cell, { row: ':self', title: '.t-cell__title-text', label: 'label', input: 'input' })
        expect(sizes.input!.x - sizes.title!.right).toBeCloseTo(16, 0)
        expect(sizes.input!.right).toBeCloseTo(sizes.row!.right - sizes.row!.rightPadding, 0)
        labels.push({ name, ...sizes })
    }
    expect(labels[0]!.input!.width).toBeGreaterThan(labels[1]!.input!.width)
    expect(labels[1]!.input!.width).toBeGreaterThan(labels[2]!.input!.width)
    expect(labels[2]!.input!.width).toBeGreaterThan(labels[3]!.input!.width)
    await capture.report({ native, focus, labels })
    await goto(page, 'r02')
    const opener = page.getByTestId('cdp-text').getByRole('button')
    await opener.press('Enter')
    const dialog = page.getByRole('dialog')
    const nickname = dialog.getByRole('textbox')
    await expect(nickname).toBeFocused()
    expect(await focusAppearance(nickname)).toEqual({ focused: true, editorFrame: false, wrapperFocus: false })
    await page.keyboard.press('Shift+Tab')
    await expect(dialog.getByRole('button', { name: '确认' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(nickname).toBeFocused()
    const dialogCapture = await evidence(info, 'R02', 'phase4-keyboard')
    await dialogCapture.image(page, 'typing-focus')
    const focusedTypography = await typography(nickname)
    await page.keyboard.press('Escape')
    await expect(opener).toBeFocused()
    await dialogCapture.report({ field: focusedTypography, log: await events(page) })
    expect(errors).toEqual([])
})

test('A03 coincident and crossing range thumbs retain the fixed endpoint throughout touch gestures', async ({ page }, info) => {
    const errors = await setup(page)
    const capture = await evidence(info, 'R04', 'phase4-coincident')
    const scenarios = [
        { name: 'left-rollback', initial: 90, moves: [84, 77, 70], expected: [70, 90], result: 'network' },
        { name: 'right', initial: 90, moves: [95, 100], expected: [90, 100], result: 'ok' },
        { name: 'reverse', initial: 90, moves: [84, 76, 100], expected: [90, 90], result: 'none' },
        { name: 'cancelled', initial: 90, moves: [84, 70], expected: [70, 90], result: 'cancel' },
        { name: 'from-zero', initial: 0, moves: [6, 20], expected: [0, 20], result: 'ok' },
        { name: 'from-maximum', initial: 100, moves: [94, 80], expected: [80, 100], result: 'ok' },
        { name: 'crossing', initial: 90, moves: [46, 100], expected: [90, 90], result: 'ok', separated: true },
        { name: 'light-tap', initial: 90, moves: [], expected: [90, 90], result: 'none' },
    ] as const
    const reports = []
    for (const scenario of scenarios) {
        const { name, initial, moves, expected, result } = scenario
        await goto(page, 'r04')
        const lower = page.getByRole('slider', { name: /提醒范围.*下限/ })
        const upper = page.getByRole('slider', { name: /提醒范围.*上限/ })
        const fixed = moves[0] !== undefined && moves[0] > initial && !('separated' in scenario) ? 0 : 1
        let count = 0
        const set = async (control: Locator, key: string) => {
            await control.press(key)
            await requestCount(page, 'range', ++count)
            await reply(page, 'range')
            await expect(control).toHaveAttribute('aria-busy', 'false')
        }
        if (initial === 0) {
            await set(lower, 'Home')
            await set(upper, 'Home')
        } else if (initial === 100) {
            await set(upper, 'End')
            await set(lower, 'End')
        } else if (!('separated' in scenario)) await set(lower, 'End')
        const eventStart = (await events(page)).length
        const before = await box('separated' in scenario ? lower : upper)
        const bar = await box(page.locator('.reference-slider-cell').last().locator('.t-slider__bar'))
        const y = before.y + before.height / 2
        await touch(page, [{ x: before.x + before.width / 2, y }, ...moves.map((value) => ({ x: bar.x + (bar.width * value) / 100, y }))], result === 'cancel' ? 'touchCancel' : 'touchEnd', async () => {
            await requestCount(page, 'range', count)
            await expect(lower).toHaveAttribute('aria-valuenow', String(expected[0]))
            await expect(upper).toHaveAttribute('aria-valuenow', String(expected[1]))
        })
        if (result === 'network' || result === 'ok') {
            await requestCount(page, 'range', ++count)
            expect((await writes(page, 'range')).at(-1)?.value).toEqual(expected)
            await expect(page.locator('.reference-slider-cell').last().locator('.t-loading')).toBeVisible()
            if (name === 'left-rollback' || name === 'right') await capture.image(page, name + '-pending')
            await reply(page, 'range', result)
        } else await requestCount(page, 'range', count)
        if (result === 'network' || result === 'cancel') {
            await expect(lower).toHaveAttribute('aria-valuenow', String(initial))
            await expect(upper).toHaveAttribute('aria-valuenow', String(initial))
        }
        if (name === 'left-rollback') {
            await capture.image(page, 'left-rollback-restored')
            const retry = await box(upper)
            await touch(page, [{ x: retry.x + retry.width / 2, y }, ...moves.map((value) => ({ x: bar.x + (bar.width * value) / 100, y }))], 'touchEnd', async () => {
                await requestCount(page, 'range', count)
                await expect(upper).toHaveAttribute('aria-valuenow', '90')
            })
            await requestCount(page, 'range', ++count)
            expect((await writes(page, 'range')).at(-1)?.value).toEqual(expected)
            await reply(page, 'range')
            await expect(lower).toHaveAttribute('aria-valuenow', '70')
            await expect(upper).toHaveAttribute('aria-valuenow', '90')
            await expect(page.locator('.t-toast:visible')).toHaveCount(0)
            await capture.image(page, 'left-retry')
        }
        const log = (await events(page)).slice(eventStart)
        for (const changed of log.filter((entry) => entry.event === 'range.change')) expect((changed.value as number[])[fixed]).toBe(initial)
        reports.push({ name, log })
    }
    await capture.report({ reports })
    expect(errors).toEqual([])
})

test('A02 large text network feedback stays readable above all four editing or confirmation surfaces', async ({ page }, info) => {
    const errors = await setup(page)
    await page.setViewportSize({ width: 320, height: 568 })
    await enlarge(page)
    const stress = '?lang=en&theme=dark'
    for (const sample of ['r02', 'r06', 'r08', 'r10']) {
        await goto(page, sample, stress)
        let action: string
        if (sample === 'r02') {
            await page.getByTestId('cdp-text-retry').getByRole('button').tap()
            await page.getByRole('textbox').fill('Recheck')
            await button(page, 'Confirm').tap()
            action = 'nickname'
        } else if (sample === 'r06') {
            await page.getByTestId('cdp-textarea-retry').getByRole('button').tap()
            await page.locator('textarea').fill('A long description that should remain readable after failure.\n'.repeat(4))
            await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).tap()
            action = 'bio'
        } else if (sample === 'r08') {
            await button(page, /^Interval/).tap()
            await page.getByRole('dialog').press('ArrowDown')
            await button(page, 'Confirm').tap()
            action = 'interval'
        } else {
            const row = button(page, /^Alice/)
            await row.press('ArrowLeft')
            const more = button(page, 'More actions')
            await expect(more).toBeInViewport({ ratio: 1 })
            const capture = await evidence(info, 'R10', 'phase4-member-action')
            await capture.image(page, 'opened')
            const clip = await box(page.locator('.t-cell-group--card'))
            const name = await box(row.locator('.t-cell__title-text'))
            const actionBox = await box(more)
            expect(name.x).toBeGreaterThanOrEqual(clip.x)
            expect(name.x + name.width).toBeLessThanOrEqual(actionBox.x)
            await more.tap()
            await expect(page.getByText('Actions for Alice')).toBeVisible()
            await capture.image(page, 'named-actions')
            await button(page, 'Remove member').tap()
            await expect(page.getByRole('dialog', { name: 'Remove Alice' })).toBeVisible()
            const cancel = button(page, 'Cancel')
            await expect(cancel).toBeFocused()
            const cancelBox = await box(cancel)
            const removeBox = await box(button(page, 'Remove'))
            expect(cancelBox.y + cancelBox.height).toBeLessThan(removeBox.y)
            const bounds = await button(page, 'Remove').evaluate((element) => {
                const rect = element.getBoundingClientRect()
                const range = document.createRange()
                range.selectNodeContents(element)
                const text = range.getBoundingClientRect()
                return { left: text.left - rect.left, right: rect.right - text.right, buttonWidth: rect.width, textWidth: text.width }
            })
            expect(bounds.left).toBeGreaterThanOrEqual(8)
            expect(bounds.right).toBeGreaterThanOrEqual(8)
            await capture.image(page, 'confirmation')
            await capture.report({ clip, name, actionBox, cancelBox, removeBox, bounds })
            await button(page, 'Remove').tap()
            action = 'remove-member'
        }
        await requestCount(page, action, 1)
        await reply(page, action, 'network')
        const fieldError = sample === 'r02' || sample === 'r06'
        const feedback = page.locator(fieldError ? '.t-form__item-extra:visible' : '.t-toast:visible')
        await expect(feedback).toHaveCount(1)
        await expect(feedback).toHaveText(fieldError ? 'Example write failed' : 'Failed. Try again.')
        const feedbackBox = await box(feedback)
        const dialogBox = await box(page.getByRole('dialog'))
        if (fieldError) {
            const editor = await box(page.getByRole('textbox'))
            expect(feedbackBox.y).toBeGreaterThanOrEqual(editor.y + editor.height)
            await expect(page.locator('.t-toast:visible')).toHaveCount(0)
        } else expect(feedbackBox.y + feedbackBox.height).toBeLessThanOrEqual(dialogBox.y)
        const words = await (fieldError ? feedback : feedback.locator('.t-toast__text')).evaluate((element) => {
            const range = document.createRange()
            range.selectNodeContents(element)
            const box = element.getBoundingClientRect()
            return [...range.getClientRects()].map((rect) => ({ left: rect.left - box.left, right: box.right - rect.right, height: rect.height }))
        })
        expect(words.length).toBeGreaterThan(0)
        expect(words.every(({ left, right }) => left >= -1 && right >= -1)).toBe(true)
        const capture = await evidence(info, sample.toUpperCase(), 'phase4-error-200')
        await capture.image(page, 'failure')
        await capture.report({ feedbackBox, dialogBox, words, log: await events(page) })
        await button(page, sample === 'r10' ? 'Remove' : 'Confirm').last().tap()
        await requestCount(page, action, 2)
        await reply(page, action)
        await expect(page.getByRole('dialog')).toBeHidden()
    }
    expect(errors).toEqual([])
})

test('A04 A05 R09 confirms filtered choices without a count and keeps two notification scopes independent', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r09')
    const capture = await evidence(info, 'R09', 'phase4-choices')
    const messages = page.getByRole('checkbox', { name: /^同步消息通知/ })
    const callsEntry = button(page, /^来电通知偏好/)
    await expect(messages).toHaveAttribute('aria-checked', 'false')
    await messages.tap()
    await expect(messages).toHaveAttribute('aria-busy', 'true')
    await expect(messages.locator('.t-loading')).toBeVisible()
    await expect(callsEntry).toBeEnabled()
    await capture.image(page, 'message-pending')
    await reply(page, 'notify-devices')
    await callsEntry.tap()
    const calls = page.getByRole('checkbox', { name: '同步来电通知' })
    await expect(calls).toHaveAttribute('aria-checked', 'true')
    await capture.image(page, 'call-preferences')
    await calls.tap()
    await button(page, '返回').tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await button(page, /放弃/).tap()
    await expect(callsEntry).toContainText('已开启')
    await callsEntry.tap()
    await calls.tap()
    await button(page, '保存').tap()
    await requestCount(page, 'save-device-preferences', 1)
    await reply(page, 'save-device-preferences')
    await expect(messages).toHaveAttribute('aria-checked', 'true')
    await expect(callsEntry).toContainText('已关闭')

    const chooser = button(page, /^通知成员/)
    await chooser.tap()
    const confirm = button(page, '确认')
    const search = page.getByRole('searchbox', { name: '搜索成员' })
    const alice = page.getByRole('checkbox', { name: /^张三/ })
    const lee = page.getByRole('checkbox', { name: /^李四/ })
    await expect(alice).toHaveAttribute('aria-checked', 'true')
    await search.fill('李')
    await lee.tap()
    await expect(confirm).toHaveText('确认')
    await search.fill('无法匹配')
    await expect(page.getByText('没有匹配的成员')).toBeVisible()
    await expect(confirm).toHaveText('确认')
    await search.press('Tab')
    const clear = button(page, '清除搜索')
    await expect(clear).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(search).toBeFocused()
    await expect(search).toHaveValue('')
    for (const option of [alice, lee]) await expect(option).toHaveAttribute('aria-checked', 'true')
    await capture.image(page, 'filtered-selection-restored')
    await confirm.tap()
    await requestCount(page, 'recipients', 1)
    expect((await writes(page, 'recipients'))[0]?.value).toEqual(['alice', 'li'])
    await reply(page, 'recipients')
    await chooser.tap()
    await page.goBack()
    await requestCount(page, 'recipients', 1)
    await capture.report({ log: await events(page) })
    expect(errors).toEqual([])
})

test('A10 A12 guarded controls explain the lock and Switch keeps its native hit boundary', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, 'r05')
    await page.getByRole('textbox', { name: '昵称' }).fill('新房间')
    await button(page, '创建').tap()
    await requestCount(page, 'create-room', 1)
    const field = page.locator('.t-cell').filter({ hasText: '提醒间隔' })
    await expect(field).not.toHaveAttribute('tabindex')
    await expect(field.locator('.t-cell__right')).toHaveCount(0)
    await field.tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const form = await evidence(info, 'R05', 'phase4-pending')
    await form.image(page, 'locked')
    await reply(page, 'create-room', 'network')
    await expect(button(page, /^提醒间隔/)).toBeEnabled()
    await expect(page.getByRole('textbox', { name: '昵称' })).toHaveValue('新房间')
    await form.report({ log: await events(page) })
    await goto(page, 'native/r07')
    const native = await box(page.locator('.t-switch').first())
    await goto(page, 'r07')
    const control = page.getByRole('switch').first()
    const actual = await box(control)
    expect([actual.width, actual.height]).toEqual([native.width, native.height])
    const x = actual.x + actual.width / 2,
        y = actual.y + actual.height / 2
    const hit = await control.evaluate((element) => {
        const rect = element.getBoundingClientRect()
        return [-25, -13, 0, 13, 25].map((delta) => element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2 + delta)))
    })
    expect(hit).toEqual([false, true, true, true, false])
    await page.mouse.click(x, y - 25)
    await page.getByText('消息提醒', { exact: true }).first().tap()
    expect((await writes(page)).filter((entry) => !entry.action?.endsWith('.sync'))).toHaveLength(0)
    await page.touchscreen.tap(x, y)
    await expect(control.locator('.t-loading')).toBeVisible()
    expect((await writes(page)).filter((entry) => !entry.action?.endsWith('.sync'))).toHaveLength(1)
    const capture = await evidence(info, 'R07', 'phase4-native-touch')
    await capture.image(page, 'switch-pending')
    await capture.report({ native, actual, hit, log: await events(page) })
    expect(errors).toEqual([])
})

test('Exploratory R10 successful removal from a member detail returns to the real list entry', async ({ page }, info) => {
    const errors = await setup(page)
    await goto(page, '')
    await page.getByRole('button', { name: '滑动操作', exact: true }).click()
    await page.getByText('成员管理', { exact: true }).filter({ visible: true }).first().tap()
    await button(page, /^张三/).tap()
    const cards = page.locator('.t-cell-group--card')
    const nav = await box(page.locator('.reference-nav'))
    const member = await box(cards.first())
    const danger = await box(cards.last())
    expect(member.y - nav.y - nav.height).toBeCloseTo(16, 0)
    expect(danger.y - member.y - member.height).toBeCloseTo(16, 0)
    const detail = await evidence(info, 'R10', 'phase4-detail-layout')
    await detail.image(page, 'separate-danger-card')
    await detail.report({ nav, member, danger })
    await button(page, '移除成员').tap()
    await button(page, '移除').tap()
    await requestCount(page, 'remove-member', 1)
    await reply(page, 'remove-member')
    await expect(button(page, /^李四/)).toBeVisible()
    await expect(page).toHaveURL(/section=workflow&scenario=manage-members$/)
    await expect(button(page, '返回')).toBeFocused()
    await expect(page.locator('.t-dialog:visible')).toHaveCount(0)
    const capture = await evidence(info, 'R10', 'phase4-exploratory')
    await capture.image(page, 'after-removal')
    const listUrl = page.url()
    await button(page, '返回').tap()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
    await capture.report({ listUrl, parentUrl: page.url(), log: await events(page) })
    await page.setViewportSize({ width: 320, height: 568 })
    await goto(page, 'r10', '?lang=en')
    const row = button(page, /^Alice/)
    await row.press('ArrowLeft')
    const more = button(page, 'More actions')
    await expect(more).toBeInViewport({ ratio: 1 })
    const english = await evidence(info, 'R10', 'phase4-english-swipe')
    await english.image(page, 'member-visible')
    const card = await box(page.locator('.t-cell-group--card'))
    const name = await box(row.locator('.t-cell__title-text'))
    expect(name.x).toBeGreaterThanOrEqual(card.x)
    expect(name.x + name.width).toBeLessThanOrEqual((await box(more)).x)
    await english.report({ card, name, action: await box(more) })
    expect(errors).toEqual([])
})

test('A01 A06 A07 dark input styles match native and the long field error keeps full words at 200 percent', async ({ page }, info) => {
    const errors = await setup(page)
    const darkEnglish = '?lang=en&theme=dark'
    await goto(page, 'native/r03', darkEnglish)
    const native = await typography(page.locator('input').first())
    await goto(page, 'r03', darkEnglish)
    for (const field of await page.locator('main input').all()) expect(await typography(field)).toEqual(native)
    const regular = await evidence(info, 'R03', 'phase4-english')
    await regular.image(page, 'regular')
    await regular.report({ native })

    await page.setViewportSize({ width: 320, height: 568 })
    await enlarge(page)
    await goto(page, 'r05', darkEnglish)
    await page.getByRole('textbox', { name: 'Nickname' }).fill('Ada')
    const limit = page.getByRole('textbox', { name: 'Member limit' })
    await limit.fill('-123.4')
    await button(page, 'Create').tap()
    await expect(limit).toBeFocused()
    await expect(limit).toHaveAttribute('aria-describedby', 'limit-error')
    const message = page.locator('#limit-error')
    await expect(message).toContainText('Enter a whole number')
    const result = await message.evaluate((element) => {
        const bounds = element.getBoundingClientRect()
        const text = element.firstChild!
        const words = [...text.textContent!.matchAll(/\S+/g)].map((match) => {
            const range = document.createRange()
            range.setStart(text, match.index!)
            range.setEnd(text, match.index! + match[0].length)
            return { word: match[0], boxes: range.getClientRects().length }
        })
        return { x: bounds.x, width: bounds.width, height: bounds.height, words }
    })
    expect(result.x).toBeCloseTo(32, 0)
    expect(result.width).toBeCloseTo(256, 0)
    expect(result.words.every(({ boxes }) => boxes === 1)).toBe(true)
    const capture = await evidence(info, 'R05', 'phase4-error-field-200')
    await capture.image(page, 'invalid-limit')
    await capture.report(result)
    await limit.fill('0')
    await expect(message).toHaveCount(0)
    expect(errors).toEqual([])
})
