import { expect, test, type Locator } from '@playwright/test'
import { box, evidence, geometry, goto, reply, setup, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })

const path = '/setting/debug/widgets'
const detail = (kind: string) => path + '?section=control&control=' + kind
const center = async (locator: Locator) => {
    const rect = await box(locator)
    return rect.y + rect.height / 2
}

test('review 1–4 compares native description, secret and Badge geometry', async ({ page }, info) => {
    const errors = await setup(page)
    const capture = await evidence(info, 'round-1-cells')
    await goto(page, '')
    await page.goto(detail('readonly'))
    const intro = page.locator('.cdp-list__intro')
    const description = intro.locator('.t-cell__description')
    await expect(description).toBeVisible()
    await expect(intro.locator('.t-cell-group__title,.t-cell__title-text:visible,.t-cell__note,.t-cell__right')).toHaveCount(0)
    const introCard = await box(intro.locator('.t-cell-group--card'))
    const firstCard = await box(page.locator('[data-cdp-block="readonly-default"] .t-cell-group--card'))
    expect(introCard.x).toBe(firstCard.x)
    expect(introCard.width).toBe(firstCard.width)
    const navbar = await box(page.locator('.t-navbar'))
    expect(introCard.y - navbar.y - navbar.height).toBe(16)
    await capture.image(page, 'read-only')

    await page.goto(detail('secret'))
    const secret = page.getByTestId('cdp-secret')
    const eye = secret.getByRole('button')
    const secretCenters = []
    for (const value of ['••••••', 'demo-only']) {
        const note = secret.locator('.t-cell__note')
        await expect(note).toHaveText(value)
        const ys = await Promise.all([secret.locator('.t-cell__title-text'), note, eye.locator('svg')].map(center))
        expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(1)
        secretCenters.push(ys)
        await capture.image(page, value === 'demo-only' ? 'secret-revealed' : 'secret-concealed')
        if (value !== 'demo-only') await eye.click()
    }
    const disabled = page.getByTestId('cdp-secret-disabled')
    await expect(disabled.getByRole('button')).toHaveCount(0)
    expect((await box(disabled)).height).toBe((await box(secret)).height)
    await expect(page.getByTestId('cdp-secret-empty').locator('.t-cell__note')).toHaveCount(0)

    await page.goto(detail('status'))
    for (const tone of ['neutral', 'success', 'error']) {
        const trailing = page.getByTestId('cdp-status-' + tone).locator('.t-cell__note')
        await expect(trailing.locator('.t-badge--dot')).toHaveCount(1)
        await expect(trailing.locator('.cdp-cell__status-text')).not.toBeEmpty()
    }
    const inline = page.getByTestId('cdp-status-warning')
    await expect(inline.locator('.t-cell__title-text')).toHaveText('新设备')
    await expect(inline.getByRole('img', { name: '待审核' })).toBeVisible()
    await expect(inline.locator('.t-cell__note')).toHaveCount(0)
    await capture.image(page, 'status')

    await page.goto(detail('avatar'))
    for (const [example, count] of [
        ['one', '1'],
        ['max', '99'],
        ['overflow', '99+'],
    ] as const) {
        await expect(page.getByTestId('cdp-avatar-' + example).locator('.t-badge__count')).toHaveText(count)
    }
    await expect(page.getByTestId('cdp-avatar-zero').locator('.t-has-count,.t-badge--dot')).toHaveCount(0)
    await page.getByTestId('cdp-avatar-zero').scrollIntoViewIfNeeded()
    await capture.image(page, 'avatar-counts')

    await page.evaluate(async () => {
        const module = '/src/cdp/__tests__/browser-fixtures.ts'
        const { mountBrowserFixture } = await import(module)
        Reflect.set(window, 'cdpReview', mountBrowserFixture('review-card'))
    })
    const simulated = page.getByTestId('review-count')
    const avatarGeometry = { avatar: '.t-avatar', label: '.t-cell__title-text' }
    await expect(simulated.locator('.t-badge__count')).toHaveText('1')
    const withCount = await geometry(simulated, avatarGeometry)
    await page.evaluate(() => Reflect.get(window, 'cdpReview').setCount(0))
    await expect(simulated.locator('.t-badge__count')).toHaveCount(0)
    expect(await geometry(simulated, avatarGeometry)).toEqual(withCount)
    await page.evaluate(() => Reflect.get(window, 'cdpReview').setCount(100))
    await expect(simulated.locator('.t-badge__count')).toHaveText('99+')
    expect(await geometry(simulated, avatarGeometry)).toEqual(withCount)
    const probeIntro = page.locator('[data-cdp-page=matrix-probe] .cdp-list__intro')
    await expect(probeIntro).toHaveCount(0)
    await page.evaluate(() => Reflect.get(window, 'cdpReview').setDescription('   '))
    await expect(probeIntro).toHaveCount(0)
    await capture.image(page, 'no-description')
    await page.evaluate(() => Reflect.get(window, 'cdpReview').setDescription('用于核对页面说明在窄屏上是否会自然换行。'.repeat(7)))
    const wrappingDescription = probeIntro.locator('.t-cell__description')
    await expect(wrappingDescription).toBeVisible()
    await expect.poll(async () => (await box(wrappingDescription)).height).toBeGreaterThan(48)
    await capture.image(page, 'long-description')
    await capture.report({ introCard, firstCard, navbar, secretCenters, avatar: withCount })
    expect(errors).toEqual([])
})

for (const width of [320, 390, 430]) {
    test(`review 5 and 8 measure Hero and actual textarea at ${width}px`, async ({ page }, info) => {
        await page.setViewportSize({ width, height: 844 })
        const errors = await setup(page)
        const capture = await evidence(info, 'round-1-geometry', width + '-zh-light')
        await goto(page, 'r01')
        const hero = page.getByTestId('account-hero')
        const readOnly = page.getByTestId('account-hero-readonly')
        await expect(readOnly.getByRole('button')).toHaveCount(0)
        await expect(readOnly.locator('.t-icon-chevron-right')).toHaveCount(0)
        const heroParts = { avatar: '.t-avatar', title: '.t-cell__title-text', description: '.t-cell__description' }
        const account = await geometry(hero, heroParts)
        const readOnlyDimensions = await geometry(readOnly, heroParts)
        expect(readOnlyDimensions.description!.height).toBeGreaterThan(account.description!.height)
        expect(readOnlyDimensions.description!.scrollWidth).toBe(readOnlyDimensions.description!.clientWidth)
        const fallback = page.getByTestId('account-hero-fallback')
        await expect(fallback.locator('.t-avatar')).toHaveText('M')
        await capture.image(page, 'playground-hero')
        if (width === 390) {
            for (const part of ['.t-avatar', '.t-cell__title-text', '.t-cell__description', '.t-icon-chevron-right']) {
                const history = await page.evaluate(() => window.history.state.position)
                await hero.locator(part).click()
                await expect(page).toHaveURL(/layer=profile$/)
                expect(await page.evaluate(() => window.history.state.position)).toBe(history + 1)
                await page.goBack()
                await expect(hero).toBeVisible()
            }
            await readOnly.locator('.t-avatar').click()
            await expect(page).toHaveURL(/scenario=account-details$/)
        }
        await page.goto('/me')
        const settings = page.getByTestId('account')
        await expect(settings.locator('.t-avatar')).toBeVisible()
        const home = await geometry(settings, heroParts)
        for (const prop of ['width', 'height'] as const) expect(account.avatar![prop]).toBe(home.avatar![prop])
        expect(account.title!.font).toBe(home.title!.font)
        expect(account.description!.font).toBe(home.description!.font)
        await capture.image(page, 'settings-hero')

        await page.goto(detail('textarea'))
        await page.getByTestId('cdp-textarea-limit').getByRole('button').click()
        const sheet = page.getByRole('dialog')
        const textarea = sheet.getByRole('textbox')
        const counter = sheet.locator('.t-textarea__indicator')
        const sheetParts = { editor: 'textarea', area: '.t-textarea', count: '.t-textarea__indicator' }
        await textarea.fill('字'.repeat(150))
        await expect(counter).toHaveText('150/200')
        const collapsed = await geometry(sheet, sheetParts)
        expect(collapsed.editor!.width).toBeCloseTo(collapsed.area!.width - collapsed.area!.leftPadding - collapsed.area!.rightPadding, 0)
        expect(collapsed.editor!.x - collapsed.area!.x).toBeGreaterThanOrEqual(12)
        expect(collapsed.area!.right - collapsed.editor!.right).toBeGreaterThanOrEqual(12)
        expect(collapsed.area!.height - collapsed.editor!.height - collapsed.count!.height).toBeGreaterThanOrEqual(24)
        expect(collapsed.editor!.height).toBeGreaterThan(350)
        await capture.image(page, 'sheet-150')
        await textarea.press('End')
        await textarea.pressSequentially('字'.repeat(51))
        await expect(counter).toHaveText('200/200')
        await expect(textarea).toHaveValue('字'.repeat(200))
        await sheet.getByRole('button', { name: '展开编辑器' }).click()
        const expanded = await geometry(sheet, sheetParts)
        expect(expanded.editor!.height).toBeGreaterThan(collapsed.editor!.height)
        await capture.image(page, 'sheet-200-expanded')
        if (width === 390) {
            await textarea.fill('字'.repeat(197) + '末')
            await textarea.evaluate((el: HTMLTextAreaElement) => {
                el.setSelectionRange(197, 197)
                const clipboardData = new DataTransfer()
                clipboardData.setData('text/plain', '一二三四')
                el.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
            })
            await expect(textarea).toHaveValue('字'.repeat(197) + '一二末')
            await textarea.fill('字'.repeat(198) + '末')
            await textarea.evaluate((el: HTMLTextAreaElement) => {
                el.setSelectionRange(198, 198)
                el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
                el.setRangeText('甲乙', 198, 198, 'end')
                el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
                el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '甲乙' }))
            })
            await expect(textarea).toHaveValue('字'.repeat(198) + '甲末')
            await expect(counter).toHaveText('200/200')
        }
        await sheet.getByRole('button', { name: '取消' }).click()
        await page.getByTestId('cdp-textarea').getByRole('button').click()
        await expect(counter).toHaveCount(0)
        const editor = await box(textarea)
        await textarea.click({ position: { x: 20, y: editor.height - 10 } })
        await expect(textarea).toBeFocused()
        await capture.image(page, 'sheet-unlimited')
        await capture.report({ account, readOnlyDimensions, home, collapsed, expanded })
        expect(errors).toEqual([])
    })
}

test('review 10 submits registration once and retains the local draft on rejection', async ({ page }, info) => {
    const errors = await setup(page)
    const capture = await evidence(info, 'round-1-registration')
    await goto(page, '')
    const forms = page.locator('[data-cdp-block="forms"]').getByRole('button', { name: '表单入口', exact: true })
    await forms.click()
    await page.getByRole('button', { name: '注册资料', exact: true }).click()
    await expect(page).toHaveURL(/scenario=registration-details$/)
    const submit = page.locator('.t-navbar').getByRole('button', { name: '注册' })
    const name = page.getByRole('textbox', { name: '昵称', exact: true })
    const password = page.locator('input[type=password]')
    const limit = page.getByRole('textbox', { name: '人数上限' })
    await name.fill('Alice')
    await password.fill('private-sample')
    await limit.fill('5.5')
    await submit.click()
    await expect(limit).toBeFocused()
    await expect(page.locator('.t-form__item-extra:visible')).toContainText('请输入 0 至 5000 的整数')
    expect(await writes(page, 'register')).toHaveLength(0)
    await capture.image(page, 'invalid-number')

    await limit.fill('5')
    await submit.click()
    await expect.poll(async () => (await writes(page, 'register')).length).toBe(1)
    await expect(submit.locator('.t-loading')).toBeVisible()
    await submit.dispatchEvent('click')
    expect(await writes(page, 'register')).toHaveLength(1)
    await capture.image(page, 'waiting')
    await reply(page, 'register', 'network')
    await expect(page.locator('.t-toast:visible')).toHaveText('操作失败，请重试')
    await expect(submit).toBeEnabled()
    await expect(password).toHaveValue('private-sample')
    await capture.image(page, 'network')
    await submit.click()
    await expect.poll(async () => (await writes(page, 'register')).length).toBe(2)
    await reply(page, 'register', 'duplicate')
    await expect(name).toBeFocused()
    await expect(page.locator('.t-form__item-extra:visible')).toContainText('该昵称已被使用')
    await submit.click()
    await expect.poll(async () => (await writes(page, 'register')).length).toBe(3)
    await reply(page, 'register', 'business')
    await expect(page.getByRole('dialog', { name: '暂时无法注册' })).toBeVisible()
    await page.getByRole('button', { name: '确定' }).click()
    await submit.click()
    await expect.poll(async () => (await writes(page, 'register')).length).toBe(4)
    await reply(page, 'register')
    await expect(page.getByText('示例注册成功')).toBeVisible()
    await expect(submit).toHaveCount(0)
    const requests = await writes(page, 'register')
    expect(requests.map(({ value }) => value)).toEqual(Array.from({ length: 4 }, () => ({ nickname: 'Alice', limit: 5 })))
    await capture.image(page, 'success')
    await capture.report({ requests })

    await goto(page, 'r03', '?lang=en&theme=dark')
    const register = page.getByRole('button', { name: 'Register', exact: true })
    await expect(register).toBeVisible()
    await page.getByRole('textbox', { name: 'Nickname', exact: true }).fill('Draft')
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByRole('dialog', { name: 'Discard unsaved changes?' })).toBeVisible()
    await page.getByRole('button', { name: 'Keep editing' }).click()
    await expect(page.getByRole('textbox', { name: 'Nickname', exact: true })).toHaveValue('Draft')
    await capture.image(page, 'english-dark-navbar')
    expect(errors).toEqual([])
})

test('review 6 compares Dialog typography with TDesign at default and 200% text size', async ({ page }, info) => {
    const errors = await setup(page)
    const typography = (host: Locator, selector: string) =>
        host
            .locator(selector)
            .first()
            .evaluate((node) => {
                const { fontSize, fontWeight, lineHeight } = getComputedStyle(node)
                return { fontSize, fontWeight, lineHeight }
            })
    const header = '.t-dialog__header'
    const body = '.t-dialog__body'
    const button = '.t-dialog__footer button'
    for (const large of [false, true]) {
        const capture = await evidence(info, 'round-1-dialogs', large ? '320-en-dark-200' : '390-en-light')
        if (large) {
            await page.setViewportSize({ width: 320, height: 568 })
            await page.addInitScript(() => {
                document.addEventListener('DOMContentLoaded', () => {
                    const styles = getComputedStyle(document.documentElement)
                    for (const token of Array.from(styles).filter((key) => /^--td-(font-size|line-height)-/.test(key))) {
                        document.documentElement.style.setProperty(token, parseFloat(styles.getPropertyValue(token)) * 2 + 'px')
                    }
                })
            })
        }
        const preferences = large ? '?lang=en&theme=dark' : '?lang=en'
        await goto(page, '', preferences)
        await goto(page, 'native/r02', preferences)
        const nativeOpener = page.getByRole('button', { name: 'Edit nickname' })
        await nativeOpener.click()
        const native = page.locator('.t-dialog:visible')
        const nativeStyle = {
            header: await typography(native, header),
            body: await typography(native, body),
            button: await typography(native, button),
            input: await typography(native, 'input'),
        }
        await capture.image(page, 'native')
        const measurements: Record<string, unknown> = {}
        for (const [kind, id, trigger] of [
            ['text', 'cdp-text-with-editor-description', '[role=button]'],
            ['number', 'cdp-number-bounded', '[role=button]'],
            ['password', 'cdp-password', '[role=button]'],
            ['form-dialog', 'cdp-form-dialog', '[role=button]'],
            ['confirm-action', 'cdp-confirm-action', '[role=button]'],
            ['danger-action', 'cdp-danger-action', '[role=button]'],
            ['avatar', 'cdp-avatar-right', '.cdp-avatar-preview__trigger'],
            ['tag', 'cdp-tag-label', 'button.cdp-tags__overflow'],
        ] as const) {
            await page.goto(detail(kind))
            await page.getByTestId(id).locator(trigger).click()
            const dialog = page.getByRole('dialog')
            await expect(dialog).toBeVisible()
            const typographyResult = {
                header: await typography(dialog, header),
                body: await typography(dialog, body),
                button: await typography(dialog, button),
                input: (await dialog.locator('input').count()) ? await typography(dialog, 'input') : undefined,
            }
            expect(typographyResult.header).toEqual(nativeStyle.header)
            expect(typographyResult.body).toEqual(nativeStyle.body)
            expect(typographyResult.button).toEqual(nativeStyle.button)
            if (typographyResult.input) expect(typographyResult.input).toEqual(nativeStyle.input)
            measurements[kind] = typographyResult
            await capture.image(page, kind)
        }
        await capture.report({ nativeStyle, measurements })
    }
    expect(errors).toEqual([])
})

test('review 11 browser Back closes the textarea Sheet before leaving its canonical page', async ({ page }) => {
    const errors = await setup(page)
    await goto(page, '')
    await page.goto('/setting/debug')
    await page.getByRole('link', { name: '控件展示' }).click()
    await page.getByRole('button', { name: '文本编辑', exact: true }).click()
    await page.getByRole('button', { name: '多行文本框', exact: true }).click()
    await expect(page).toHaveURL(/section=control&control=textarea$/)
    const opener = page.getByTestId('cdp-textarea-retry').getByRole('button')
    await opener.click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('textbox').fill('临时房间简介')
    await page.evaluate(() => history.back())
    await expect(sheet).toHaveCount(0)
    await expect(page).toHaveURL(/section=control&control=textarea$/)
    await expect(opener).toBeFocused()
    await expect(opener).not.toContainText('临时房间简介')
    expect(await writes(page, 'bio')).toHaveLength(0)
    expect(errors).toEqual([])
})
