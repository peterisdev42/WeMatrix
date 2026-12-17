import { expect, test, type Locator, type Page } from '@playwright/test'
import { expectSection, openSection } from './support/mcr-ia'
import { noticeScenarios } from '../src/__tests__/fixtures/notice-scenarios'
import zhCN from '../src/i18n/zh-CN.json' with { type: 'json' }

test.use({ viewport: { width: 390, height: 744 }, reducedMotion: 'reduce' })

async function mockUnsubscribedWebPush(page: Page) {
    // Headless WebKit can stall pointer automation when querying an active worker's push subscription.
    await page.addInitScript(() => {
        if ('PushManager' in window) {
            Object.defineProperty(PushManager.prototype, 'getSubscription', { configurable: true, value: async () => null })
        }
    })
}

async function login(page: Page, matrixId = '@demo') {
    await page.goto('/')
    await page.getByRole('heading', { name: '登录 Matrix' }).waitFor()
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill(matrixId)
    await page.getByPlaceholder('输入演示密码').fill('sample')
    const submit = page.getByRole('banner').getByRole('button', { name: '登录演示' })
    await expect(submit).toHaveAttribute('type', 'submit')
    await submit.click()
    await expect(page).toHaveURL(/\/message$/)
}

async function tab(page: Page, name: string) {
    await page.getByRole('tab', { name: new RegExp(name) }).click()
}

async function openSamples(page: Page) {
    await page.getByRole('button', { name: /消息样例/ }).click()
    return page.getByRole('region', { name: '聊天时间线' })
}

async function findOlder(list: Locator, target: Locator) {
    for (let attempt = 0; attempt < 26 && !(await target.isVisible()); attempt++) {
        await list.evaluate(async (element) => {
            element.scrollBy(0, -230)
            await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        })
    }
    await expect(target).toBeVisible()
}

async function expectOutlineIcons(icons: Locator) {
    await expect(icons.first()).toBeVisible()
    const invalid = await icons.evaluateAll((elements) =>
        elements.flatMap((icon) => {
            const strokes = [...icon.querySelectorAll('[stroke-width]')]
            const fillLayers = icon.querySelectorAll('[fill]:not(defs *)')
            const widths = strokes.map((stroke) => Number.parseFloat(getComputedStyle(stroke).strokeWidth))
            const colors = strokes.filter((stroke) => !stroke.closest('defs')).map((stroke) => getComputedStyle(stroke))
            const invalidColors = colors.filter(({ stroke, color }) => stroke !== 'currentcolor' && stroke !== color).map(({ stroke }) => stroke)
            const fills = [...fillLayers].map((layer) => getComputedStyle(layer).fill).filter((fill) => !['none', 'rgba(0, 0, 0, 0)'].includes(fill))
            return !widths.length || widths.some((width) => width !== 1.5) || invalidColors.length || fills.length ? [{ icon: icon.getAttribute('class'), widths, invalidColors, fills }] : []
        }),
    )
    expect(invalid).toEqual([])
}

async function expectMirroredBubbles(rows: Locator) {
    await expect(rows).toHaveCount(2)
    const [incoming, outgoing] = await rows.evaluateAll((elements) =>
        elements.map((row) => {
            const bubble = row.querySelector('.message-bubble')!
            const { backgroundColor, borderTopColor, color, borderTopLeftRadius, borderTopRightRadius } = getComputedStyle(bubble)
            return { colors: { backgroundColor, borderTopColor, color }, left: borderTopLeftRadius, right: borderTopRightRadius, direction: getComputedStyle(row).flexDirection }
        }),
    )
    expect(outgoing?.colors).toEqual(incoming?.colors)
    expect([incoming?.direction, outgoing?.direction]).toEqual(['row', 'row-reverse'])
    expect([outgoing?.left, outgoing?.right]).toEqual([incoming?.right, incoming?.left])
}

test('logs in locally, replaces tabs, and returns from a child room to its source', async ({ page }) => {
    const matrixRequests: string[] = []
    page.on('request', (request) => {
        if (request.url().includes('_matrix') || new URL(request.url()).hostname === 'matrix.example') {
            matrixRequests.push(request.url())
        }
    })
    await page.goto('/')
    await expect(page.getByRole('banner').getByRole('button', { name: '返回', exact: true })).toHaveCount(0)
    const serverHint = page.locator('[data-form-field="homeserver"]').getByRole('alert')
    const accountHint = page.locator('[data-form-field="account"]').getByRole('alert')
    const passwordHint = page.locator('[data-form-field="password"]').getByRole('alert')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(serverHint).toHaveText('请填写 Homeserver URL。')
    await expect(serverHint).toHaveClass(/t-notice-bar--error/)
    await expect(accountHint).toHaveText('请输入 Matrix 账号。')
    await expect(passwordHint).toHaveText('请输入演示密码。')

    const account = page.getByPlaceholder('@demo', { exact: true })
    const server = page.getByRole('textbox', { name: 'Homeserver URL', exact: true })
    const password = page.getByPlaceholder('输入演示密码')
    await expect(server).toHaveAttribute('inputmode', 'url')
    await server.fill('1.1.')
    await account.focus()
    const invalidHomeserver = '请检查 Matrix Homeserver 地址，输入有效的域名，例如 matrix.example。'
    await expect(serverHint).toHaveText(invalidHomeserver)
    const inputBox = (await server.boundingBox())!
    expect((await serverHint.boundingBox())!.y).toBeGreaterThanOrEqual(inputBox.y + inputBox.height)
    await expect(page).toHaveURL(/\/login$/)

    await account.fill('@demo')
    await password.fill('sample')
    await page.getByRole('button', { name: '显示密码' }).click()
    await expect(password).toHaveAttribute('type', 'text')
    await expect(accountHint).toHaveCount(0)
    await expect(passwordHint).toHaveCount(0)
    await server.fill('hello')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(serverHint).toHaveText(invalidHomeserver)
    await expect(page).toHaveURL(/\/login$/)
    await server.fill('matrix.example')
    await password.press('Enter')
    await expect(page).toHaveURL(/\/message$/)

    const heading = page.getByRole('heading', { name: '消息', exact: true })
    expect(
        await heading.evaluate((element) => {
            const box = element.getBoundingClientRect()
            return Math.abs(box.left + box.width / 2 - innerWidth / 2)
        }),
    ).toBeLessThan(2)
    const sampleRoom = page.getByRole('button', { name: /消息样例/ })
    await expect(sampleRoom.locator('.t-avatar__wrapper .t-badge').getByText('3', { exact: true })).toBeVisible()

    const rootHistoryLength = await page.evaluate(() => history.length)
    await tab(page, '我的')
    await expect(page.getByText('@demo:matrix.example')).toBeVisible()
    await tab(page, '发现')
    await expect(page.getByRole('heading', { name: '发现' })).toBeVisible()
    await expect(page.getByRole('banner')).toHaveText('发现')
    await tab(page, '空间')
    await expect(page.getByRole('button', { name: /消息样例/ })).toHaveCount(0)
    const workspace = page.getByRole('button', { name: /WeMatrix 工作台.*4 个房间/ })
    await workspace.click()
    await expect(page.getByRole('heading', { name: 'WeMatrix 工作台' })).toBeVisible()
    await expect(page).toHaveURL(/\/space$/)
    expect(await page.evaluate(() => history.length)).toBe(rootHistoryLength)
    await page.getByRole('button', { name: '空间设置' }).click()
    await expect(page.getByRole('heading', { name: '空间设置' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'WeMatrix 工作台' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await workspace.click()

    await page.getByRole('button', { name: /消息样例/ }).click()
    await expect(page.getByRole('heading', { name: '消息样例' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page).toHaveURL(/\/space$/)
    await page.goForward()
    await expect(page).toHaveURL(/\/room\//)
    await page.goBack()
    await expect(page).toHaveURL(/\/space$/)
    await page.goForward()
    await page.reload()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page).toHaveURL(/\/message$/)
    expect(matrixRequests).toEqual([])
})

test('shows room encryption status and hides the member count for direct chats', async ({ page }) => {
    await login(page)
    const navbar = page.getByRole('banner')
    const lock = navbar.getByRole('img', { name: '已启用端到端加密' })

    await openSamples(page)
    await expect(navbar.getByRole('heading', { name: '消息样例' })).toBeVisible()
    await expect(navbar.getByText('5 位成员')).toBeVisible()
    await expect(lock).toHaveCount(0)
    await page.getByRole('button', { name: '返回', exact: true }).click()

    await page.getByRole('button', { name: /夏禾/ }).click()
    await expect(navbar.getByRole('heading', { name: /夏禾/ }).getByRole('img', { name: '已启用端到端加密' })).toBeVisible()
    await expect(navbar.getByText(/位成员/)).toHaveCount(0)
    await expectOutlineIcons(lock.locator('svg.t-icon-lock-checked'))
})

test('uses single-color 1.5 TDesign outlines in pages and overlays', async ({ page }) => {
    await page.goto('/')
    await expectOutlineIcons(page.getByRole('button', { name: '显示密码' }).locator('svg.t-icon'))
    await login(page)
    await expectOutlineIcons(page.getByRole('tablist').locator('svg.t-icon'))
    await tab(page, '我的')
    const general = page.getByRole('button', { name: '通用', exact: true })
    await expectOutlineIcons(general.locator('svg.t-icon-chevron-right'))
    await general.click()
    await page.getByRole('button', { name: /主题/ }).click()
    const sheet = page.locator('.t-action-sheet:visible')
    await expectOutlineIcons(sheet.locator('svg.t-icon-check'))
    await sheet.getByText('深色', { exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')

    await page.getByRole('button', { name: '返回', exact: true }).click()
    await tab(page, '消息')
    const timeline = await openSamples(page)
    await expectOutlineIcons(page.locator('.composer__bar svg.t-icon'))
    await page.getByRole('button', { name: '更多功能' }).click()
    await expectOutlineIcons(page.getByRole('region', { name: '更多功能列表' }).locator('svg.t-icon'))
    await page.getByRole('button', { name: '更多功能' }).click()
    const recentMessage = timeline.locator('[data-row-id="$welcome-end"] .message-bubble')
    await recentMessage.press('Shift+F10')
    const menu = page.getByRole('menu', { name: '消息操作' })
    await expectOutlineIcons(menu.locator('svg.t-icon'))
    await page.keyboard.press('Escape')
    for (const id of ['$location-self', '$location']) {
        const location = timeline.locator(`[data-row-id="${id}"] .location-card svg.t-icon-location`)
        await findOlder(timeline, location)
        await expectOutlineIcons(location)
    }
})

test('joins a public room, sends text and emoji, and restores the source list scroll', async ({ page }) => {
    await login(page)
    await tab(page, '发现')
    const directory = page.getByRole('region', { name: '发现列表' })
    await directory.evaluate((element) => {
        element.scrollTop = 43 * 70
    })
    const joinRoom = directory.getByRole('button').filter({ hasText: '独立游戏地图 · 5 组' })
    await joinRoom.click()
    await expect(page.getByRole('heading', { name: '房间详情' })).toBeVisible()
    await expect(page.getByText('公开加入', { exact: true })).toBeVisible()
    await page.getByRole('banner').getByRole('button', { name: '加入房间' }).click()

    const field = page.getByPlaceholder('输入消息')
    await expect(field).toHaveAttribute('enterkeyhint', 'send')
    await field.fill('来自本地的消息')
    await field.press('Shift+Enter')
    await expect(field).toHaveValue('来自本地的消息\n')
    await field.dispatchEvent('compositionstart')
    await field.press('Enter')
    await field.dispatchEvent('compositionend')
    await expect(field).toHaveValue('来自本地的消息\n\n')
    await page.getByRole('button', { name: '表情', exact: true }).click()
    const emoji = page.getByRole('region', { name: '表情列表' })
    await expect(emoji.locator('.composer__emoji-row').first().getByRole('button')).toHaveCount(7)
    await emoji.hover()
    await page.mouse.wheel(0, 600)
    await expect.poll(() => emoji.evaluate((el) => el.scrollTop)).toBeGreaterThan(200)
    await emoji.getByRole('button', { name: '😌', exact: true }).click()
    await expect(field).toHaveValue(/😌$/)
    await expect(page.getByRole('button', { name: '发送', exact: true })).toHaveCount(0)
    await field.press('Enter')
    await expect(field).toHaveValue('')
    await expect(page.getByRole('region', { name: '聊天时间线' }).getByText(/来自本地的消息/)).toBeVisible()
    await page.getByRole('button', { name: '更多功能' }).click()
    await expect(page.getByRole('region', { name: '聊天时间线' }).getByText(/来自本地的消息/)).toBeInViewport()
    const chooserPromise = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: '文件', exact: true }).click()
    const chooser = await chooserPromise
    await chooser.setFiles({ name: '本地附件.txt', mimeType: 'text/plain', buffer: Buffer.from('WeMatrix attachment') })
    await page.getByRole('button', { name: '发送', exact: true }).click()
    const attachment = page.getByRole('region', { name: '聊天时间线' }).getByRole('link', { name: /本地附件.txt/ })
    const downloadPromise = page.waitForEvent('download')
    await attachment.click()
    expect((await downloadPromise).suggestedFilename()).toBe('本地附件.txt')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page.getByRole('heading', { name: '房间详情' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(directory).toBeVisible()
    await expect.poll(() => directory.evaluate((element) => element.scrollTop)).toBeGreaterThan(2800)
    await tab(page, '消息')
    await expect(page.getByRole('button', { name: /独立游戏地图 · 5 组.*本地附件.txt/ })).toBeVisible()
})

test('opens and plays local media and shows message relationship samples', async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: 'light' })
    const mediaRequests: string[] = []
    page.on('request', (request) => {
        const pathname = new URL(request.url()).pathname
        if (pathname.includes('/mock/')) mediaRequests.push(pathname)
    })
    await login(page)
    let timeline = await openSamples(page)
    await expect(timeline.getByText('消息样例都在上面，往上滑就能看到。')).toBeInViewport()
    await expect(timeline.getByText(/这是一条演示服务器通知/)).toHaveCount(0)
    expect(mediaRequests).not.toContain('/mock/lake-thumb.jpg')
    expect(mediaRequests).not.toContain('/mock/lake.jpg')
    await timeline.locator('[data-row-id="$welcome-end"]').getByRole('button', { name: '查看夏禾的资料' }).click()
    await expect(page.getByRole('heading', { name: '用户详情' })).toBeVisible()
    await expect(page.getByRole('button', { name: '发送消息' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await page.getByRole('button', { name: '房间设置' }).click()
    await expect(page.getByRole('heading', { name: '房间设置' })).toBeVisible()
    const mute = page.getByRole('switch', { name: '消息免打扰' })
    await mute.click()
    await expect(mute).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    const thread = timeline.getByRole('button', { name: '2 条回复' })
    await findOlder(timeline, thread)
    await thread.click()
    const sheet = page.getByRole('dialog', { name: '线程回复' })
    await expect(sheet.locator('..')).toHaveClass(/t-popup--bottom/)
    const replies = sheet.getByRole('region', { name: '线程消息' })
    await expect(replies.getByText('我带桂花糕。')).toBeVisible()
    await expectMirroredBubbles(replies.locator('.message-row[data-message-kind="text"]'))
    const viewport = page.viewportSize()!
    const close = sheet.getByRole('button', { name: '关闭', exact: true })
    const title = sheet.getByRole('heading', { name: '线程回复' })
    await expect.poll(async () => (await sheet.boundingBox())?.y).toBe(0)
    expect((await sheet.boundingBox())?.height).toBe(viewport.height)
    expect((await close.boundingBox())!.x).toBeLessThan((await title.boundingBox())!.x)
    const jump = sheet.getByRole('button', { name: '回到最新' })
    await expect(jump).toHaveCount(0)
    await page.setViewportSize({ width: viewport.width, height: 240 })
    await expect.poll(() => replies.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(24)
    await replies.evaluate(async (element) => {
        element.scrollTop = element.scrollHeight
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        element.scrollTop = 0
    })
    await expect(jump).toBeVisible()
    await jump.click()
    await expect(jump).toHaveCount(0)
    await page.setViewportSize(viewport)
    await close.click()
    await expect(timeline.locator('[data-row-id="$edit-target"]').getByText('时间改到周六早上十点集合。')).toBeVisible()
    const serverPair = timeline.locator('[data-message-kind="server-notice"]')
    await findOlder(timeline, serverPair.first())
    await expectMirroredBubbles(serverPair)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveAttribute('theme-mode', 'dark')
    await expectMirroredBubbles(serverPair)
    const attachment = timeline.getByRole('link', { name: /周末路线/ })
    await findOlder(timeline, attachment)
    const downloadPromise = page.waitForEvent('download')
    await attachment.click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('周末路线.txt')
    await download.saveAs(testInfo.outputPath('周末路线.txt'))

    for (const [tag, label] of [
        ['audio', '语音留言'],
        ['video', '湖面短片'],
    ]) {
        const media = timeline.locator(`${tag}[aria-label="${label}"]`)
        await findOlder(timeline, media)
        await media.evaluate(async (node) => {
            const element = node as HTMLMediaElement
            element.muted = true
            await element.play()
        })
        await expect.poll(() => media.evaluate((node) => (node as HTMLMediaElement).currentTime)).toBeGreaterThan(0)
        await media.evaluate((node) => (node as HTMLMediaElement).pause())
    }
    const picture = timeline.getByRole('button', { name: '预览西湖的清晨' })
    await findOlder(timeline, picture)
    await picture.scrollIntoViewIfNeeded()
    await expect(picture.locator('.t-image img')).toHaveAttribute('src', /lake-thumb\.jpg$/)
    expect(mediaRequests).not.toContain('/mock/lake.jpg')
    await picture.click()
    await expect(page.locator('.t-image-viewer')).toBeVisible()
    await expect.poll(() => mediaRequests).toContain('/mock/lake.jpg')
    await expect(page.locator('.t-image-viewer img').first()).toHaveJSProperty('complete', true)

    await page.goto('/message')
    await page.getByRole('button', { name: /服务器通知/ }).click()
    timeline = page.getByRole('region', { name: '聊天时间线' })
    const notice = timeline.getByText(/这是一条演示服务器通知/)
    await expect(notice).toBeVisible()
    const alignment = await notice.evaluate((text) => {
        const icon = text.parentElement!.querySelector('svg')!.getBoundingClientRect()
        const firstLineCenter = text.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(text).lineHeight) / 2
        return Math.abs(firstLineCenter - icon.top - icon.height / 2)
    })
    expect(alignment).toBeLessThan(1)
})

for (const { tabName, action, kind, fallback, input } of [
    { tabName: '消息', action: '创建房间', kind: 'room', fallback: 'message', input: '房间名称' },
    { tabName: '空间', action: '创建空间', kind: 'space', fallback: 'space', input: '空间名称' },
]) {
    test(`returns from the ${kind} form through its shared Header`, async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        await login(page)
        await tab(page, tabName)
        const header = page.getByRole('banner')
        await header.getByRole('button', { name: action, exact: true }).click()
        await expect(page).toHaveURL(new RegExp(`/create/${kind}$`))
        await openSection(page, 'profile')
        await page.locator('[data-capability="room.topic"]').getByRole('button').click()
        await expect(page.locator('textarea[name="topic"]')).toBeVisible()
        await page.getByRole('dialog').getByRole('button', { name: '取消' }).click()
        await page.locator('[data-capability="room.name"]').getByRole('button').click()
        const draft = page.getByRole('dialog').getByRole('textbox', { name: input })
        await draft.fill('未提交的草稿')

        // Simulate a mobile keyboard shifting the visual viewport until the draft loses focus.
        await page.evaluate(() => {
            const viewport = window.visualViewport!
            let offsetTop = 100
            Object.defineProperty(viewport, 'offsetTop', { configurable: true, get: () => offsetTop })
            document.addEventListener(
                'focusout',
                () => {
                    offsetTop = 0
                },
                { capture: true, once: true },
            )
            viewport.dispatchEvent(new Event('resize'))
        })
        await expect(page.locator('.app-window')).toHaveCSS('top', '100px')
        await draft.press('Escape')
        await expect(page.getByRole('dialog')).toBeHidden()
        await expect(page.locator('.app-window')).toHaveCSS('top', '0px')
        await header.getByRole('button', { name: '返回', exact: true }).click()
        await expectSection(page, 'root')
        await header.getByRole('button', { name: '返回', exact: true }).click()
        await expect(page).toHaveURL(new RegExp(`/${fallback}$`))
        await expect(page.getByText('未提交的草稿')).toHaveCount(0)

        await page.goto(`/create/${kind}`)
        await header.getByRole('button', { name: '返回', exact: true }).press('Enter')
        await expect(page).toHaveURL(new RegExp(`/${fallback}$`))
        expect(errors).toEqual([])
    })
}

test('creates a room and a space from their chat-add entries', async ({ page }) => {
    await login(page)
    await expect(page.getByRole('tab', { name: '消息' }).locator('.t-icon-chat')).toBeVisible()
    await expect(page.getByRole('tab', { name: '空间' }).locator('.t-icon-chat-double')).toBeVisible()

    const createRoom = page.getByRole('banner').getByRole('button', { name: '创建房间', exact: true })
    await expectOutlineIcons(createRoom.locator('svg.t-icon-chat-add'))
    await createRoom.click()
    await expect(page).toHaveURL(/\/create\/room$/)
    await expect(createRoom).toHaveAttribute('form', (await page.locator('form').getAttribute('id')) ?? '')
    await createRoom.click()
    await expectSection(page, 'profile')
    await expect(page.getByRole('textbox', { name: '房间名称' })).toBeFocused()
    await page.getByRole('textbox', { name: '房间名称' }).fill('周六摄影')
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    await page.locator('[data-capability="room.topic"]').getByRole('button').click()
    await page.getByPlaceholder('输入简介').fill('记录城市里的光')
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    await openSection(page, 'root')
    await createRoom.click()
    await expect(page.getByRole('heading', { name: '周六摄影' })).toBeVisible()
    await expect(page.getByText('1 位成员')).toBeVisible()
    await expect(page.getByPlaceholder('输入消息')).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page).toHaveURL(/\/message$/)
    await expect(page.getByRole('button', { name: /周六摄影/ })).toBeVisible()

    await tab(page, '空间')
    const createSpace = page.getByRole('banner').getByRole('button', { name: '创建空间', exact: true })
    await expectOutlineIcons(createSpace.locator('svg.t-icon-chat-add'))
    await createSpace.click()
    await expect(page).toHaveURL(/\/create\/space$/)
    await openSection(page, 'profile')
    await page.locator('[data-capability="room.name"]').getByRole('button').click()
    await page.getByRole('textbox', { name: '空间名称' }).fill('城市摄影空间')
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    await openSection(page, 'root')
    await createSpace.click()
    await expect(page).toHaveURL(/\/space$/)
    await expect(page.getByRole('heading', { name: '城市摄影空间' })).toBeVisible()
    await expect(page.getByRole('button', { name: '空间设置', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page.getByRole('button', { name: /城市摄影空间.*0 个房间/ })).toBeVisible()
})

test('opens the themed message popover on long press and performs Matrix actions locally', async ({ page }) => {
    await login(page)
    const timeline = await openSamples(page)
    const source = timeline.locator('[data-row-id="$welcome-end"] .message-bubble')
    await expect(source).toBeInViewport()
    const menu = page.getByRole('menu', { name: '消息操作' })
    const bounds = (await source.boundingBox())!
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page.mouse.down()
    await expect(menu).toBeVisible()
    await page.mouse.up()
    await expect(page.locator('.t-popover:visible')).toHaveAttribute('data-popper-placement', /^top/)
    await expect(menu.getByRole('menuitem', { name: '编辑' })).toHaveCount(0)
    await expect(menu.getByRole('menuitem', { name: '举报' })).toBeVisible()

    await menu.getByRole('menuitem', { name: '添加表情回应' }).click()
    const reactionSheet = page.locator('.t-action-sheet')
    await reactionSheet.getByText('👍', { exact: true }).click()
    const sourceRow = timeline.locator('[data-row-id="$welcome-end"]')
    await expect(sourceRow.getByText('👍 1', { exact: true })).toBeVisible()
    await source.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: '转发', exact: true }).click()
    const forwarding = page.locator('section[aria-label="转发到房间"]')
    await expect(forwarding).toBeVisible()
    await forwarding.locator('header.app-header').getByRole('button', { name: '关闭', exact: true }).click()
    await expect(forwarding).toBeHidden()
    await expect(page).toHaveURL(/\/room\//)

    await source.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: '回复', exact: true }).click()
    await expect(page.getByText(/回复 夏禾/)).toBeVisible()
    const input = page.getByPlaceholder('输入消息')
    await input.fill('本地引用回复')
    await input.press('Enter')
    const local = timeline.locator('.message-bubble').filter({ hasText: '本地引用回复' })
    await expect(local.locator('.message-reply')).toContainText('消息样例都在上面')
    await local.focus()
    await expect(local).toBeInViewport({ ratio: 1 })
    await local.press('Shift+F10')
    await menu.getByRole('menuitem', { name: '线程回复', exact: true }).click()
    const thread = page.getByRole('dialog', { name: '线程回复' })
    const threadList = thread.getByRole('region', { name: '线程消息' })
    await expect(threadList.getByText('本地引用回复', { exact: true })).toBeVisible()
    await expect(threadList.locator('.message-reply')).toHaveCount(0)
    await thread.getByRole('button', { name: '关闭', exact: true }).click()
    await expect(local.locator('.message-reply')).toContainText('消息样例都在上面')
    await local.press('Shift+F10')
    await expect(menu.getByRole('menuitem', { name: '举报' })).toHaveCount(0)
    await menu.getByRole('menuitem', { name: '编辑', exact: true }).click()
    await page.getByPlaceholder('编辑消息').fill('本地修改后的消息')
    await page.getByRole('button', { name: '保存', exact: true }).click()
    const edited = timeline.locator('.message-bubble').filter({ hasText: '本地修改后的消息' })
    await expect(edited.getByText('已编辑')).toBeVisible()
    await edited.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: '置顶', exact: true }).click()
    await expect(timeline.locator('.t-tag').filter({ hasText: '已置顶' })).toBeVisible()
    await edited.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: '取消置顶' }).click()
    await expect(timeline.getByText('已置顶', { exact: true })).toHaveCount(0)
    await edited.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: '撤回', exact: true }).click()
    await page.getByRole('button', { name: '确认', exact: true }).click()
    await expect(edited).toHaveCount(0)

    await source.click({ button: 'right' })
    await menu.getByRole('menuitem', { name: '线程回复', exact: true }).click()
    const threadInput = thread.getByPlaceholder('输入消息')
    await threadInput.fill('本地线程回复')
    await expect(thread.getByRole('button', { name: '发送', exact: true })).toHaveCount(0)
    await threadInput.press('Enter')
    await expect(threadList.getByText('本地线程回复', { exact: true })).toBeVisible()
    await expect(threadList.locator('.message-reply')).toHaveCount(0)
    await thread.getByRole('button', { name: '关闭', exact: true }).click()
    await expect(sourceRow.getByRole('button', { name: '1 条回复' })).toBeVisible()
})

for (const { locale, room, report, confirm, message } of [
    { locale: 'zh-CN', room: /消息样例/, report: '举报', confirm: '确认', message: '已在本地记录举报' },
    { locale: 'en-US', room: /Message samples/, report: 'Report', confirm: 'Confirm', message: 'Report saved locally' },
]) {
    test(`centers a single-line toast in ${locale}`, async ({ page }) => {
        await login(page)
        await page.evaluate((value) => localStorage.setItem('wematrix.locale', value), locale)
        await page.reload()
        await page.getByRole('button', { name: room }).click()
        await page.locator('[data-row-id="$welcome-end"] .message-bubble').click({ button: 'right' })
        await page.getByRole('menuitem', { name: report, exact: true }).click()
        await page.getByRole('button', { name: confirm, exact: true }).click()

        const toast = page.locator('.t-toast').filter({ hasText: message })
        await expect(toast.getByRole('status')).toHaveText(message)
        const text = toast.locator('.t-toast__text--row')
        await expect(text).toHaveCSS('white-space', 'nowrap')
        expect(await text.evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBeLessThanOrEqual(1)
        await expect
            .poll(() =>
                toast.evaluate((element) => {
                    const { left, top, width, height } = element.getBoundingClientRect()
                    return Math.max(Math.abs(left + width / 2 - window.innerWidth / 2), Math.abs(top + height / 2 - window.innerHeight / 2))
                }),
            )
            .toBeLessThan(1)
    })
}

test('jumps from an ordinary reply to an original outside the loaded history', async ({ page }) => {
    await login(page)
    const weekend = page.getByRole('button', { name: /周末计划/ })
    await weekend.click()
    const timeline = page.getByRole('region', { name: '聊天时间线' })
    const original = timeline.locator('[data-row-id="$-weekend-matrix-example-history-90"] .message-bubble')
    await findOlder(timeline, original)
    await original.scrollIntoViewIfNeeded()
    await original.focus()
    await expect(original).toBeInViewport()
    await original.press('Shift+F10')
    await page.getByRole('menuitem', { name: '回复', exact: true }).click()
    const input = page.getByPlaceholder('输入消息')
    await input.fill('回复旧消息的测试')
    await input.press('Enter')
    await expect(timeline.getByText('回复旧消息的测试')).toBeInViewport()

    await page.getByRole('button', { name: '返回', exact: true }).click()
    await weekend.click()
    await expect(original).toHaveCount(0)
    await timeline.getByRole('button', { name: /^跳转到原消息/ }).click()
    await expect(original).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('heading', { name: '周末计划', exact: true })).toBeVisible()
})

test('keeps a virtual scroll anchor while prepending history and fits a narrow keyboard viewport', async ({ page }) => {
    await login(page)
    await page.getByRole('button', { name: /周末计划/ }).click()
    const list = page.getByRole('region', { name: '聊天时间线' })
    const first = list.getByText('周六十点在湖边见！', { exact: true })
    await expect(first).toBeInViewport()
    const before = await list.evaluate((element) => ({
        height: element.scrollHeight,
        mounted: element.querySelectorAll('[data-message-kind]').length,
    }))
    expect(before.mounted).toBeLessThan(25)
    await list.evaluate(async (element) => {
        element.scrollTop = 140
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    })
    const anchor = await list.evaluate((element) => {
        element.scrollTop = 28
        const listTop = element.getBoundingClientRect().top
        const row = [...element.querySelectorAll<HTMLElement>('[data-row-id]')].find((item) => item.getBoundingClientRect().bottom > listTop + 1)
        if (!row?.dataset.rowId) throw new Error('No visible anchor row before prepending')
        return { id: row.dataset.rowId, offset: row.getBoundingClientRect().top - listTop }
    })
    await expect.poll(() => list.evaluate((element) => element.scrollHeight)).toBeGreaterThan(before.height + 800)
    await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(700)
    await expect
        .poll(() =>
            list.evaluate((element, previous) => {
                const row = [...element.querySelectorAll<HTMLElement>('[data-row-id]')].find((item) => item.dataset.rowId === previous.id)
                if (!row) return Infinity
                return Math.abs(row.getBoundingClientRect().top - element.getBoundingClientRect().top - previous.offset)
            }, anchor),
        )
        .toBeLessThan(4)
    expect(await list.locator('[data-message-kind]').count()).toBeLessThan(30)

    await page.getByPlaceholder('输入消息').focus()
    await page.evaluate(() => {
        const viewport = window.visualViewport!
        Object.defineProperty(viewport, 'height', { configurable: true, value: 440 })
        viewport.dispatchEvent(new Event('resize'))
    })
    await expect.poll(() => page.getByPlaceholder('输入消息').evaluate((element) => element.getBoundingClientRect().bottom)).toBeLessThanOrEqual(440)
    await page.evaluate(() => {
        const visual = window.visualViewport!
        Reflect.deleteProperty(visual, 'height')
        visual.dispatchEvent(new Event('resize'))
    })
    await page.getByPlaceholder('输入消息').blur()
    await page.setViewportSize({ width: 690, height: 340 })
    await page.locator('.app-window').evaluate((element) => {
        element.style.setProperty('--safe-left', '36px')
        element.style.setProperty('--safe-right', '26px')
        element.style.setProperty('--safe-bottom', '19px')
    })
    await expect.poll(() => list.evaluate((element) => element.getBoundingClientRect().left)).toBeGreaterThanOrEqual(36)
    await expect.poll(() => list.evaluate((element) => element.getBoundingClientRect().right)).toBeLessThanOrEqual(664)
    await expect(page.getByPlaceholder('输入消息')).toBeInViewport()
})

test('switches the demo between Chinese and English without resetting chat', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'English', exact: true }).click()
    const document = page.locator('html')
    await expect(document).toHaveAttribute('lang', 'en-US')
    await expect(page.getByRole('heading', { name: 'Sign in to Matrix' })).toBeVisible()
    await page.getByRole('button', { name: 'Sign in to demo' }).click()
    await expect(page.locator('[data-form-field="account"]').getByRole('alert')).toHaveText('Enter a Matrix account.')
    await page.getByPlaceholder('matrix.example').fill('matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('Enter a demo password').fill('sample')
    await page.getByRole('button', { name: 'Sign in to demo' }).click()
    await expect(page.getByRole('tab', { name: 'Spaces' })).toBeVisible()
    await page.reload()
    await expect(document).toHaveAttribute('lang', 'en-US')
    await page.getByRole('button', { name: /Message samples/ }).click()
    const timeline = page.getByRole('region', { name: 'Chat timeline' })
    await expect(timeline.getByText('Scroll up to see the message samples.')).toBeVisible()
    const input = page.getByPlaceholder('Type a message')
    await input.fill('消息样例都在上面，往上滑就能看到。')
    await input.press('Enter')
    await expect(timeline.getByText('消息样例都在上面，往上滑就能看到。', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('tab', { name: 'Me', exact: true }).click()
    await page.getByRole('button', { name: 'Debug' }).click()
    await page.getByRole('link', { name: 'Widget Gallery' }).click()
    const settings = page.getByRole('region', { name: 'Settings options' })
    await settings.evaluate((element) => {
        element.scrollTop = element.scrollHeight
    })
    await settings.locator('[data-widget-id="calendar"]').click()
    const calendar = page.locator('.t-calendar:visible')
    await expect(calendar.getByText('Sun', { exact: true })).toBeVisible()
    await calendar.getByText('Confirm', { exact: true }).click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'General', exact: true }).click()
    await page.getByRole('button', { name: /Language/ }).click()
    const language = page.locator('.t-picker:visible')
    await language.getByRole('button', { name: '简体中文' }).click()
    await expect(document).toHaveAttribute('lang', 'en-US')
    await language.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(document).toHaveAttribute('lang', 'zh-CN')
    await expect(page.getByRole('heading', { name: '通用' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await tab(page, '消息')
    const restored = await openSamples(page)
    await expect(restored.locator('.message-row--self').getByText('消息样例都在上面，往上滑就能看到。', { exact: true })).toBeVisible()
})

test('animates the settings Action Sheet when opening, cancelling and selecting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await login(page)
    await tab(page, '我的')
    await page.getByRole('button', { name: '通用' }).click()
    await page.evaluate(() => {
        document.addEventListener(
            'animationstart',
            (event) => {
                const sheet = event.target
                if (!(sheet instanceof HTMLElement) || !sheet.matches('.t-action-sheet')) return
                const root = document.documentElement
                if (event.animationName === 't-slide-bottom-in') root.dataset.sheetEnters = String(Number(root.dataset.sheetEnters ?? 0) + 1)
                if (event.animationName === 't-slide-bottom-out') root.dataset.sheetLeaves = String(Number(root.dataset.sheetLeaves ?? 0) + 1)
            },
            true,
        )
    })
    const root = page.locator('html')
    const theme = page.getByRole('button', { name: /主题/ })
    const sheet = page.locator('.t-action-sheet')
    await theme.click()
    await expect(root).toHaveAttribute('data-sheet-enters', '1')
    await expect(sheet).not.toHaveClass(/slide-bottom-enter-active/)
    await sheet.getByRole('button', { name: '取消' }).click()
    await expect(root).toHaveAttribute('data-sheet-leaves', '1')
    await expect(sheet).toBeHidden()

    await theme.click()
    await expect(root).toHaveAttribute('data-sheet-enters', '2')
    await expect(sheet).not.toHaveClass(/slide-bottom-enter-active/)
    await sheet.getByText('深色', { exact: true }).click()
    await expect(root).toHaveAttribute('theme-mode', 'dark')
    await expect(root).toHaveAttribute('data-sheet-leaves', '2')
    await expect(sheet).toBeHidden()
})

test('switches themes, follows system changes and restores the choice through logout', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await mockUnsubscribedWebPush(page)
    await login(page)
    const document = page.locator('html')
    await expect(document).toHaveAttribute('theme-mode', 'light')
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(document).toHaveAttribute('theme-mode', 'dark')
    await tab(page, '我的')
    await page.getByRole('button', { name: '通用' }).click()
    await page.getByRole('button', { name: /主题/ }).click()
    const sheet = page.locator('.t-action-sheet')
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(document).toHaveAttribute('theme-mode', 'dark')
    await page.getByRole('button', { name: /主题/ }).click()
    await sheet.getByText('浅色', { exact: true }).click()
    await expect(document).toHaveAttribute('theme-mode', 'light')
    await expect(sheet).toBeHidden()
    await page.reload()
    await expect(document).toHaveAttribute('theme-mode', 'light')
    await expect(page.getByRole('button', { name: /主题.*浅色/ })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page).toHaveURL(/\/me$/)
    await page.getByRole('button', { name: '通知', exact: true }).click()
    const notifications = page.getByRole('switch', { name: '消息通知' })
    await expect(notifications).toHaveAttribute('aria-checked', 'true')
    await notifications.click()
    await expect(notifications).toHaveAttribute('aria-checked', 'false')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page.getByRole('button', { name: '账号', exact: true })).toHaveCount(0)
    const profile = page.getByRole('button', { name: /@demo:matrix.example/ })
    await expect(profile.locator('.t-icon-chevron-right')).toBeVisible()
    await profile.click()
    await expect(page).toHaveURL(/\/setting\/account$/)
    await page.getByRole('button', { name: /昵称/ }).click()
    await page.getByPlaceholder('输入昵称').fill('湖边的风')
    await page.getByRole('dialog').getByRole('button', { name: '确认', exact: true }).click()
    await expect(page.getByRole('button', { name: /昵称.*湖边的风/ })).toBeVisible()
    await page.getByRole('button', { name: '退出演示' }).click()
    await page.getByRole('button', { name: '退出', exact: true }).click()
    await expect(page).toHaveURL(/\/login$/)
    await expect(document).toHaveAttribute('theme-mode', 'light')
})

test('places Debug in its own untitled group and shows only debug items', async ({ page }) => {
    await login(page)
    await tab(page, '我的')
    const settingsGroup = page.locator('[data-cdp-block="settings"]').filter({ has: page.getByRole('button', { name: '通用', exact: true }) })
    const debug = page.getByRole('button', { name: '调试', exact: true })
    const debugGroup = page.locator('[data-cdp-block="debug"]').filter({ has: debug })
    await expect(settingsGroup.getByRole('heading')).toHaveCount(0)
    await expect(settingsGroup.getByRole('button')).toHaveCount(4)
    await expect(debugGroup.getByRole('heading')).toHaveCount(0)
    await expect(debugGroup.getByRole('button')).toHaveCount(1)

    await debug.click()
    await expect(page).toHaveURL(/\/setting\/debug$/)
    await expect(page.getByRole('heading', { name: '调试', exact: true })).toBeVisible()
    const items = page.getByRole('main', { name: '页面内容' })
    await expect(items.getByRole('heading', { name: 'Matrix 持久提示演示' })).toBeVisible()
    await expect(items.locator('[data-cdp-widget]:not([data-cdp-widget^="notice-"])')).toHaveCount(1)
    await items.getByRole('link', { name: '控件展示', exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
})

test('exercises the original twelve controls in Widget Gallery', async ({ page }) => {
    await login(page)
    await page.goto('/setting/debug/widgets')
    const settings = page.getByRole('region', { name: '设置项' })
    await settings.evaluate((element) => {
        element.scrollTop = element.scrollHeight
    })
    const row = (id: string) => settings.locator(`[data-widget-id="${id}"]`)

    await expect(row('readonly')).toContainText('示例值')
    await expect(row('readonly')).not.toHaveAttribute('tabindex', '0')

    const switchControl = row('switch').getByRole('switch')
    await switchControl.click()
    await expect(switchControl).toHaveAttribute('aria-checked', 'true')
    const checkbox = settings.getByRole('checkbox', { name: '复选框' })
    await checkbox.getByText('复选框', { exact: true }).click()
    await expect(checkbox).toHaveAttribute('aria-checked', 'true')
    await checkbox.locator('.t-checkbox').click()
    await expect(checkbox).toHaveAttribute('aria-checked', 'false')
    await checkbox.press('Space')
    await expect(checkbox).toHaveAttribute('aria-checked', 'true')
    await checkbox.press('Enter')
    await expect(checkbox).toHaveAttribute('aria-checked', 'false')

    await row('action-sheet').click()
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(sheet.getByText(/^选项 /)).toHaveCount(5)
    await sheet.getByText('选项 5', { exact: true }).click()
    await expect(row('action-sheet')).toContainText('选项 5')

    await row('picker').click()
    const picker = page.locator('.t-picker:visible')
    await expect(picker.locator('.t-picker-item__item')).toHaveCount(5)
    await picker.getByText('选项 2', { exact: true }).click()
    await picker.getByText('取消', { exact: true }).click()
    await expect(row('picker')).toContainText('选项 1')
    await row('picker').click()
    await picker.getByText('选项 2', { exact: true }).click()
    await picker.getByText('确定', { exact: true }).click()
    await expect(row('picker')).toContainText('选项 2')

    await row('calendar').click()
    const calendar = page.locator('.t-calendar:visible')
    await expect(calendar.getByText('日历', { exact: true })).toBeVisible()
    await calendar.locator('.t-calendar__dates-item').filter({ hasText: /^16$/ }).first().click()
    await calendar.getByText('确定', { exact: true }).click()
    await expect(row('calendar')).toContainText(/\/16$/)

    await row('datetime').click()
    await expect(picker.getByText('日期和时间', { exact: true })).toBeVisible()
    const minute = picker.locator('.t-picker-item').last()
    await minute.locator('.t-picker-item__item').nth(31).click()
    await picker.getByText('确定', { exact: true }).click()
    await expect(row('datetime')).toContainText('09:31')

    const confirm = page.getByRole('button', { name: '确定', exact: true })
    const input = row('text').getByRole('textbox', { name: '文本输入', exact: true })
    await input.fill('演示输入')
    await expect(input).toHaveValue('演示输入')

    await row('textarea').click()
    const textarea = page.locator('textarea[name="textarea"]')
    await textarea.fill('第一行\n第二行')
    await page.getByRole('dialog', { name: '多行文本' }).getByRole('button', { name: '确定' }).click()
    await expect(row('textarea')).toContainText(/第一行\s+第二行/)

    const chooser = page.waitForEvent('filechooser')
    await row('file-picker').click()
    await (await chooser).setFiles({ name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') })
    await expect(row('file-picker')).toContainText('demo.txt')

    await row('confirm-action').click()
    await expect(page.getByText('这是一项演示操作。')).toBeVisible()
    await confirm.click()
    await expect(page.locator('.t-toast').getByRole('status')).toHaveText('已确认演示操作')

    await row('navigation').getByText('链接', { exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/about$/)
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
})

test('fills the installed app window before and after the software keyboard opens', async ({ page }) => {
    await page.addInitScript(() => {
        const matchMedia = window.matchMedia.bind(window)
        window.matchMedia = (query) => {
            const media = matchMedia(query)
            if (query.includes('display-mode: fullscreen')) Object.defineProperty(media, 'matches', { value: true })
            return media
        }
        Object.defineProperties(window.visualViewport!, {
            height: { configurable: true, value: 700 },
            offsetTop: { configurable: true, value: 12 },
        })
    })
    await page.goto('/')

    const appWindow = page.locator('.app-window')
    await expect(appWindow).toHaveCSS('top', '0px')
    await expect(appWindow).toHaveCSS('height', '744px')

    const account = page.getByPlaceholder('@demo', { exact: true })
    await account.focus()
    await page.evaluate(() => {
        const visual = window.visualViewport!
        Object.defineProperty(visual, 'height', { configurable: true, value: 440 })
        visual.dispatchEvent(new Event('resize'))
    })
    await expect(appWindow).toHaveCSS('top', '12px')
    await expect(appWindow).toHaveCSS('height', '440px')
    await expect(page.locator('html')).toHaveCSS('--app-viewport-height', '440px')

    await page.evaluate(() => {
        const visual = window.visualViewport!
        Object.defineProperty(visual, 'height', { configurable: true, value: 700 })
        visual.dispatchEvent(new Event('resize'))
    })
    await expect(account).toBeFocused()
    await expect(appWindow).toHaveCSS('top', '0px')
    await expect(appWindow).toHaveCSS('height', '744px')
    await expect(page.locator('html')).toHaveCSS('--app-viewport-height', '')
})

test('fills the visible viewport and keeps the header and footer around the scroll region', async ({ page }) => {
    await login(page)
    await page.evaluate(() => {
        const visual = window.visualViewport!
        Object.defineProperties(visual, {
            height: { configurable: true, value: 630 },
            offsetTop: { configurable: true, value: 18 },
        })
        visual.dispatchEvent(new Event('resize'))
    })

    const shell = page.locator('.page-shell:not([aria-hidden="true"])')
    const header = shell.locator('header')
    const content = shell.locator('main')
    const tabs = page.getByRole('navigation', { name: '主导航' })
    await expect.poll(async () => (await shell.boundingBox())?.height).toBe(630)
    expect((await header.boundingBox())?.y).toBe(18)
    const mainBox = (await content.boundingBox())!
    const footerBox = (await tabs.boundingBox())!
    expect(mainBox.y + mainBox.height).toBeCloseTo(footerBox.y, 0)
    expect(footerBox.y + footerBox.height).toBeCloseTo(648, 0)

    await openSamples(page)
    const composer = shell.locator('.composer')
    expect((await shell.boundingBox())?.height).toBe(630)
    const composerBox = (await composer.boundingBox())!
    expect(composerBox.y + composerBox.height).toBeCloseTo(648, 0)
    const timelineBox = (await content.boundingBox())!
    expect(timelineBox.y + timelineBox.height).toBeCloseTo(composerBox.y, 0)

    await page.evaluate(() => {
        const visual = window.visualViewport!
        Reflect.deleteProperty(visual, 'height')
        Reflect.deleteProperty(visual, 'offsetTop')
        visual.dispatchEvent(new Event('resize'))
    })
    await expect.poll(async () => (await shell.boundingBox())?.height).toBe(744)
})

test('slides detail pages in opposite directions and switches tabs instantly', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await login(page)
    const body = page.locator('body')
    await page.evaluate(() => {
        const moves = new Set<string>()
        document.body.dataset.pageMoves = ''
        const observer = new MutationObserver((records) => {
            for (const { target } of records) {
                if (!(target instanceof HTMLElement)) continue
                for (const direction of ['forward', 'back']) {
                    if (target.classList.contains(`page-${direction}-enter-active`)) {
                        moves.add(`${target.classList.contains('home-content__list') ? 'list' : 'page'}:${direction}:${getComputedStyle(target).transitionDuration}`)
                    }
                }
            }
            document.body.dataset.pageMoves = [...moves].join(',')
        })
        observer.observe(document.body, { subtree: true, attributeFilter: ['class'] })
    })
    await tab(page, '空间')
    await expect(page.getByRole('heading', { name: '空间' })).toBeVisible()
    await expect(body).toHaveAttribute('data-page-moves', '')
    const footer = page.getByRole('navigation', { name: '主导航' })
    await footer.evaluate((element) => {
        ;(element as HTMLElement).dataset.sameFooter = 'true'
    })
    await page.getByRole('button', { name: /WeMatrix 工作台.*4 个房间/ }).click()
    await expect(body).toHaveAttribute('data-page-moves', 'list:forward:0.3s')
    await expect(footer).toHaveAttribute('data-same-footer', 'true')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(body).toHaveAttribute('data-page-moves', 'list:forward:0.3s,list:back:0.3s')
    await page.getByRole('button', { name: /WeMatrix 工作台.*4 个房间/ }).click()
    await page.getByRole('button', { name: /消息样例/ }).click()
    await expect(body).toHaveAttribute('data-page-moves', /page:forward:0.3s/)
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(body).toHaveAttribute('data-page-moves', /page:back:0.3s/)
})

test('sends a sticker, position, and poll through the room composer', async ({ page }) => {
    await login(page, '@chun')
    const timeline = await openSamples(page)
    const more = page.getByRole('button', { name: '更多功能' })
    const send = page.getByRole('button', { name: '发送', exact: true })
    await more.click()
    await page.getByRole('button', { name: '贴纸', exact: true }).click()
    await expect(page.getByRole('img', { name: '贴纸预览' })).toBeVisible()
    await send.click()
    await expect(timeline.getByRole('button', { name: '预览给你一片好心情' }).last()).toBeVisible()

    await more.click()
    await page.getByRole('button', { name: '位置', exact: true }).click()
    await page.getByLabel('纬度', { exact: true }).fill('95')
    await page.getByLabel('经度', { exact: true }).fill('120.1')
    await send.click()
    await expect(page.getByRole('alert').filter({ hasText: '请输入有效的经纬度。' })).toBeVisible()
    await page.getByLabel('纬度', { exact: true }).fill('30.2')
    await page.getByLabel('名称', { exact: true }).fill('见面位置')
    await send.click()
    await expect(timeline.getByText('见面位置')).toBeVisible()

    await more.click()
    await page.getByRole('button', { name: '投票', exact: true }).click()
    await page.getByLabel('投票问题').fill('周末去哪')
    await page.getByLabel('选项 1').fill('上山')
    await page.getByLabel('选项 2').fill('看海')
    await send.click()
    const first = timeline.getByRole('button', { name: '上山', exact: true })
    const second = timeline.getByRole('button', { name: '看海', exact: true })
    await first.click()
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await second.click()
    await expect(first).toHaveAttribute('aria-pressed', 'false')
    await expect(second).toHaveAttribute('aria-pressed', 'true')
    await timeline.getByRole('button', { name: '结束投票', exact: true }).click()
    await expect(timeline.locator('[data-message-kind="poll"]').filter({ hasText: '周末去哪' })).toContainText('已结束')
})

test('explains camera, microphone, and video call permission denials', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'mediaDevices', {
            configurable: true,
            value: {
                getUserMedia: async () => {
                    throw new DOMException('Permission denied', 'NotAllowedError')
                },
            },
        })
    })
    await login(page)
    await openSamples(page)
    const more = page.getByRole('button', { name: '更多功能' })
    await more.click()
    await page.getByRole('button', { name: '相机', exact: true }).click()
    const feedback = page.locator('.t-dialog:visible').filter({ has: page.getByRole('button', { name: '知道了', exact: true }) })
    const message = feedback.locator('.t-dialog__body-text').getByRole('alert')
    const acknowledge = feedback.locator('.t-dialog__footer').getByRole('button', { name: '知道了' })
    await expect(message).toContainText(/允许访问摄像头，/)
    await expect(feedback.locator('.t-result')).toHaveCount(0)
    await acknowledge.click()
    await page.getByRole('button', { name: '切换到语音' }).click()
    await page.getByRole('button', { name: '按住说话' }).press('Space')
    await expect(message).toContainText(/允许访问麦克风，/)
    await acknowledge.click()
    await more.click()
    await page.getByRole('button', { name: '视频通话', exact: true }).click()
    await expect(message).toContainText(/允许访问摄像头和麦克风/)
    await acknowledge.click()
    await expect(feedback).toBeHidden()

    await page.evaluate(() => Object.defineProperty(navigator, 'mediaDevices', { value: {} }))
    await more.click()
    await page.getByRole('button', { name: '语音通话', exact: true }).click()
    await expect(message).toContainText(/请使用 HTTPS 或 localhost/)
    await acknowledge.click()
    await expect(feedback).toBeHidden()
})

test('captures images and audio and joins a MatrixRTC call with local devices', async ({ browserName, page }) => {
    // eslint-disable-next-line playwright/no-skipped-test -- The suite configures native fake devices in Chromium.
    test.skip(browserName !== 'chromium', 'Chromium supplies fake camera and microphone devices')
    await page.context().grantPermissions(['camera', 'microphone'])
    await page.addInitScript(() => {
        const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        const captured: MediaStreamTrack[] = []
        let recordingGeneration = 0
        let recordedBytes = 0
        Object.defineProperties(window, {
            capturedMediaTracks: { value: captured },
            recordedMediaBytes: { get: () => recordedBytes },
            recordedMediaGeneration: { get: () => recordingGeneration },
        })
        const start = MediaRecorder.prototype.start
        MediaRecorder.prototype.start = function (timeslice) {
            const current = ++recordingGeneration
            recordedBytes = 0
            this.addEventListener('dataavailable', ({ data }) => {
                if (current === recordingGeneration) recordedBytes += data.size
            })
            return start.call(this, timeslice)
        }
        navigator.mediaDevices.getUserMedia = async (constraints) => {
            const stream = await getUserMedia(constraints)
            captured.push(...stream.getTracks())
            return stream
        }
    })
    const deviceTracksEnded = () =>
        page.evaluate(() => {
            const tracks = (window as Window & { capturedMediaTracks?: MediaStreamTrack[] }).capturedMediaTracks ?? []
            return tracks.length > 0 && tracks.every((track) => track.readyState === 'ended')
        })
    await login(page)
    await page.getByRole('button', { name: /周末计划/ }).click()
    const timeline = page.getByRole('region', { name: '聊天时间线' })
    const more = page.getByRole('button', { name: '更多功能' })
    await more.click()
    await page.getByRole('button', { name: '相机', exact: true }).click()
    const camera = page.locator('video[aria-label="相机取景"]')
    await expect.poll(() => camera.evaluate((element: HTMLVideoElement) => element.videoWidth)).toBeGreaterThan(0)
    await page.getByRole('button', { name: '拍照', exact: true }).click()
    await expect(page.getByRole('img', { name: '照片预览' })).toBeVisible()
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(timeline.getByRole('button', { name: /预览照片-/ })).toBeVisible()
    await expect.poll(deviceTracksEnded).toBe(true)

    await page.getByRole('button', { name: '切换到语音' }).click()
    const voice = page.getByRole('button', { name: '按住说话' })
    await voice.focus()
    await expect(voice).toBeFocused()
    await page.keyboard.down('Space')
    await expect.poll(deviceTracksEnded).toBe(false)
    await expect.poll(() => page.evaluate(() => (window as Window & { recordedMediaGeneration?: number }).recordedMediaGeneration)).toBe(1)
    await page.keyboard.press('Escape')
    await page.keyboard.up('Space')
    await expect.poll(deviceTracksEnded).toBe(true)
    await expect(timeline.locator('audio')).toHaveCount(0)
    await voice.focus()
    await expect(voice).toBeFocused()
    await page.keyboard.down('Space')
    await expect.poll(deviceTracksEnded).toBe(false)
    await expect
        .poll(() =>
            page.evaluate(() => {
                const media = window as Window & { recordedMediaGeneration?: number; recordedMediaBytes?: number }
                return media.recordedMediaGeneration === 2 ? (media.recordedMediaBytes ?? 0) : 0
            }),
        )
        .toBeGreaterThan(0)
    await page.keyboard.up('Space')
    await expect(timeline.locator('audio')).toBeVisible()
    await expect.poll(deviceTracksEnded).toBe(true)

    await more.click()
    await page.getByRole('button', { name: '视频通话', exact: true }).click()
    await expect(page.getByText('已加入房间通话', { exact: true })).toBeVisible()
    await expect(page.locator('video[aria-label="本地视频预览"]')).toBeVisible()
    await expect(page.getByRole('list', { name: '通话成员' })).toContainText('林照')
    await page.getByRole('button', { name: '静音麦克风' }).click()
    await expect(page.getByRole('button', { name: '开启麦克风' })).toBeVisible()
    await page.getByRole('button', { name: '关闭摄像头' }).click()
    await expect(page.locator('video[aria-label="本地视频预览"]')).toBeHidden()
    await page.getByRole('button', { name: '挂断', exact: true }).click()
    await expect.poll(deviceTracksEnded).toBe(true)
})

async function selectNoticeScenario(page: Page, scope: 'account' | 'direct' | 'group', label: string) {
    const row = page.getByRole('main', { name: '页面内容' }).locator(`[data-cdp-widget="notice-${scope}"]`)
    await row.click()
    await page.locator('.t-action-sheet:visible').getByText(label, { exact: true }).click()
    await expect(row).toContainText(label)
}

async function openComposerFixture(page: Page, scope: string) {
    if (scope !== 'account') return
    await tab(page, '消息')
    await page.getByRole('button', { name: /设计工作室/ }).click()
}

for (const [id, scope, scenario, code, theme, message, action, dismiss] of noticeScenarios) {
    const label = zhCN.notices.mock.scenarios[scenario as keyof typeof zhCN.notices.mock.scenarios]
    const destination = scope === 'account' ? '返回' : scope === 'direct' ? '打开演示私聊' : '打开演示群组'
    const usesArrow = !dismiss && (action === 'roomSettings' || action === 'openRoom' || action === 'announcement')
    const count = code ? 1 : 0
    const operation = action && !usesArrow ? zhCN.notices.actions[action] : ''
    const visible = ![30, 33, 34, 35, 36, 37, 39, 40, 41, 45, 48, 49].includes(id)
    const sendEnabled = visible && ![2, 18, 19].includes(id)

    test(`notice fixture ${id} ${scope} ${scenario}`, async ({ page }) => {
        await login(page)
        await tab(page, '我的')
        await page.getByRole('button', { name: '调试', exact: true }).click()
        await selectNoticeScenario(page, scope, label)
        await page.getByRole(scope === 'account' ? 'button' : 'link', { name: destination, exact: true }).click()

        const banner = page.locator('.page-shell:not([inert]) [data-matrix-notice]')
        await expect(banner).toHaveCount(count)
        await expect(banner.and(page.locator(`[data-matrix-notice="${code}"].t-notice-bar--${theme}`))).toHaveCount(count)
        await expect(banner.locator('.t-notice-bar__content')).toHaveText(message ? [message + operation] : [])
        await expect(banner.locator('.t-notice-bar__suffix-icon .t-icon-chevron-right')).toHaveCount(usesArrow ? 1 : 0)
        await expect(banner.locator('.t-notice-bar__operation')).toHaveText(operation ? [operation] : [])
        await expect(banner.getByRole('button', { name: '关闭', exact: true })).toHaveCount(dismiss ? 1 : 0)
        await openComposerFixture(page, scope)
        const shell = page.locator('.page-shell:not([inert])')
        const input = shell.locator('textarea[name="message"]')
        const extras = shell.locator('.composer button[aria-expanded]').last()
        await expect(input).toHaveCount(visible ? 1 : 0)
        await expect(shell.locator('.page-shell__footer')).toHaveCount(visible ? 1 : 0)
        await expect(extras.and(page.locator('button:enabled'))).toHaveCount(sendEnabled ? 1 : 0)
    })
}

test('retains offline room and thread drafts and sends only on a new explicit Enter', async ({ page, context }) => {
    await login(page)
    const timeline = await openSamples(page)
    const roomEditor = page.locator('.page-shell textarea[name="message"]')
    await roomEditor.fill('房间离线草稿')
    await context.setOffline(true)
    const more = page.locator('.page-shell .composer button[aria-expanded]').last()
    await expect(more).toBeDisabled()
    await expect(roomEditor).toBeEditable()
    await roomEditor.press('Enter')
    await expect(timeline.getByText('房间离线草稿', { exact: true })).toHaveCount(0)
    const thread = timeline.getByRole('button', { name: '2 条回复' })
    await findOlder(timeline, thread)
    await thread.click()
    const sheet = page.getByRole('dialog', { name: '线程回复' })
    const threadEditor = sheet.locator('textarea[name="message"]')
    await threadEditor.fill('线程离线草稿')
    await threadEditor.press('Enter')
    await expect(sheet.getByRole('region', { name: '线程消息' }).getByText('线程离线草稿', { exact: true })).toHaveCount(0)
    await sheet.getByRole('button', { name: '关闭', exact: true }).click()
    await thread.click()
    await expect(threadEditor).toHaveValue(/线程离线草稿/)
    await context.setOffline(false)
    await expect(sheet.locator('.composer button[aria-expanded]').last()).toBeEnabled()
    await expect(threadEditor).toHaveValue(/线程离线草稿/)
    await threadEditor.press('Enter')
    await expect(sheet.getByRole('region', { name: '线程消息' }).getByText('线程离线草稿', { exact: true })).toBeVisible()
    await sheet.getByRole('button', { name: '关闭', exact: true }).click()
    await expect(roomEditor).toHaveValue(/房间离线草稿/)
    await expect(timeline.getByText('房间离线草稿', { exact: true })).toHaveCount(0)
})

test('keeps an attachment local when the connection drops during confirmation', async ({ page, context }) => {
    await login(page)
    const timeline = await openSamples(page)
    await page.locator('.page-shell .composer button[aria-expanded]').last().click()
    const picker = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: '文件', exact: true }).click()
    await (
        await picker
    ).setFiles({
        name: 'pending-attachment.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('local attachment'),
    })
    await expect(page.getByText('pending-attachment.txt', { exact: true })).toBeVisible()
    await context.setOffline(true)
    const send = page.getByRole('button', { name: '发送', exact: true })
    await expect(send).toBeDisabled()
    await expect(timeline.getByText('pending-attachment.txt', { exact: true })).toHaveCount(0)
    await context.setOffline(false)
    await expect(send).toBeEnabled()
    await expect(timeline.getByText('pending-attachment.txt', { exact: true })).toHaveCount(0)
    await send.click()
    await expect(timeline.getByText('pending-attachment.txt', { exact: true })).toBeVisible()
})

test('keeps the migration route available when the old composer is hidden', async ({ page }) => {
    await login(page)
    await tab(page, '我的')
    await page.getByRole('button', { name: '调试', exact: true }).click()
    await selectNoticeScenario(page, 'group', '房间已升级')
    await page.getByRole('link', { name: '打开演示群组', exact: true }).click()
    const editor = page.locator('.page-shell:not([inert]) textarea[name="message"]')
    await expect(editor).toHaveCount(0)
    await page.getByRole('link', { name: '此房间已升级。' }).click()
    await expect(page.getByRole('heading', { name: '夜读俱乐部' })).toBeVisible()
    await expect(editor).toBeEditable()
    await expect(editor).toHaveValue('')
})

test('runs the supported notice retry and invitation operations', async ({ page }) => {
    await login(page)
    await tab(page, '我的')
    await page.getByRole('button', { name: '调试', exact: true }).click()
    await selectNoticeScenario(page, 'account', '备份查询失败')
    await selectNoticeScenario(page, 'group', '当前用户受邀')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    const banner = page.locator('.page-shell:not([inert]) [data-matrix-notice]')
    await banner.getByRole('button', { name: '重试', exact: true }).press('Enter')
    await expect(banner).toHaveCount(0)
    await page.getByRole('button', { name: '调试', exact: true }).click()
    await page.getByText('打开演示群组', { exact: true }).click()
    const editor = page.locator('.page-shell:not([inert]) textarea[name="message"]')
    await expect(editor).toHaveCount(0)
    await banner.getByRole('button', { name: '接受邀请', exact: true }).click()
    await expect(banner).toHaveCount(0)
    await expect(editor).toBeEditable()
})

test('shows the persistent Matrix notice in all tabs and prioritizes a room security violation', async ({ page }) => {
    await login(page)
    const banner = page.locator('.page-shell:not([inert]) [data-matrix-notice]')
    const main = page.locator('.page-shell:not([inert]) > main')
    const header = page.locator('.page-shell:not([inert]) header')
    await expect(banner).toHaveCount(0)
    expect((await main.boundingBox())?.y).toBe((await header.boundingBox())!.y + (await header.boundingBox())!.height)

    await tab(page, '我的')
    await page.getByRole('button', { name: '调试', exact: true }).click()
    await selectNoticeScenario(page, 'account', '服务器使用限制')
    await selectNoticeScenario(page, 'direct', '对方此前已验证身份失效')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(banner).toHaveAttribute('data-matrix-notice', 'SERVER_USAGE_LIMIT')
    for (const name of ['消息', '空间', '发现', '我的', '消息']) {
        await tab(page, name)
        await expect(banner).toHaveAttribute('data-matrix-notice', 'SERVER_USAGE_LIMIT')
        await expect(banner).toHaveClass(/t-notice-bar--error/)
    }
    const barBox = (await banner.boundingBox())!
    expect(barBox.y).toBe((await header.boundingBox())!.y + (await header.boundingBox())!.height)
    expect((await main.boundingBox())?.y).toBe(barBox.y + barBox.height)

    await page.getByRole('button', { name: /夏禾/ }).click()
    await expect(banner).toHaveAttribute('data-matrix-notice', 'ROOM_IDENTITY_VERIFICATION_LOST')
    await expect(banner).toContainText('对方此前验证的身份已失效。')
    await expect(banner.locator('.t-notice-bar__suffix-icon .t-icon-chevron-right')).toBeVisible()
    await expect(page.getByRole('region', { name: '聊天时间线' }).locator('[data-matrix-notice]')).toHaveCount(0)
    await banner.click()
    const member = page.locator('[data-setting-id="@xia:matrix.example"]')
    await expect(member).toHaveClass(/app-cell--single/)
    await expect(member.locator('.t-cell__title-text')).toHaveText('夏禾')
    await expect(member.locator('.t-cell__note')).toHaveText('@xia:matrix.example')
    await expect(member.locator('.t-cell__description')).toHaveCount(0)
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await openSamples(page)
    await expect(banner).toHaveAttribute('data-matrix-notice', 'ROOM_UNENCRYPTED_PRIVATE')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect(banner).toHaveAttribute('data-matrix-notice', 'SERVER_USAGE_LIMIT')
    await expect(banner.locator('.t-notice-bar__suffix-icon .t-icon-chevron-right')).toBeVisible()
    await expect(banner.locator('.t-notice-bar__operation')).toHaveCount(0)
    await banner.click()
    await expect(page.getByRole('heading', { name: '服务器公告' })).toBeVisible()
    await expect(page.getByText('mailto:admin@matrix.example', { exact: true })).toBeVisible()
})

test('dismisses a pinned announcement across tabs and removes a withdrawn announcement', async ({ page }) => {
    await login(page)
    const banner = page.locator('[data-matrix-notice]')
    async function accountScenario(label: string) {
        await tab(page, '我的')
        await page.getByRole('button', { name: '调试', exact: true }).click()
        await selectNoticeScenario(page, 'account', label)
        await page.getByRole('button', { name: '返回', exact: true }).click()
    }

    await accountScenario('服务器公告已置顶')
    await expect(banner).toHaveAttribute('data-matrix-notice', 'SERVER_ANNOUNCEMENT')
    await expect(banner).toHaveClass(/t-notice-bar--info/)
    await expect(banner).toContainText('服务器将于周日维护。')
    const operation = banner.locator('span.t-notice-bar__operation')
    await expect(operation).toHaveText('查看公告')
    await expect(operation.locator('button')).toHaveCount(0)
    await expect(banner.locator('.t-notice-bar__suffix-icon .t-icon-chevron-right')).toHaveCount(0)
    await operation.click()
    await expect(page.getByRole('heading', { name: '服务器公告' })).toBeVisible()
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await banner.getByRole('button', { name: '关闭', exact: true }).press('Enter')
    await expect(banner).toHaveCount(0)
    await tab(page, '消息')
    await expect(banner).toHaveCount(0)
    await accountScenario('服务器公告已取消置顶')
    await expect(banner).toHaveCount(0)
    await accountScenario('服务器公告已置顶')
    await expect(banner).toHaveAttribute('data-matrix-notice', 'SERVER_ANNOUNCEMENT')
    await accountScenario('服务器公告已撤回')
    await expect(banner).toHaveCount(0)
})

test('opens room settings from the entire unencrypted warning', async ({ page }) => {
    await login(page)
    await openSamples(page)

    const settings = page.getByRole('link', { name: '此群组未启用端到端加密。' })
    const warning = settings.locator('[data-matrix-notice="ROOM_UNENCRYPTED_PRIVATE"]')
    await expect(warning).toHaveClass(/t-notice-bar--warning/)
    await expect(warning.locator('.t-notice-bar__suffix-icon .t-icon-chevron-right')).toBeVisible()
    await expect(warning.getByRole('button')).toHaveCount(0)

    await warning.click({ position: { x: 2, y: 8 } })
    await expect(page).toHaveURL(/\/setting\/room\?id=.*message-samples/)
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await settings.press('Enter')
    await expect(page).toHaveURL(/\/setting\/room\?id=.*message-samples/)
})

test('restores the paginated timeline on back while a fresh room visit starts at the latest message', async ({ page }) => {
    await login(page)
    await page.getByRole('button', { name: /周末计划/ }).click()
    const list = page.getByRole('region', { name: '聊天时间线' })
    const latest = list.getByText('周六十点在湖边见！', { exact: true })
    await expect(latest).toBeInViewport()

    const initialHeight = await list.evaluate((element) => element.scrollHeight)
    await list.evaluate((element) => {
        element.scrollTop = 28
    })
    await expect.poll(() => list.evaluate((element) => element.scrollHeight)).toBeGreaterThan(initialHeight + 800)
    await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(700)
    const anchor = await list.evaluate((element) => {
        const top = element.getBoundingClientRect().top
        const row = [...element.querySelectorAll<HTMLElement>('[data-row-id]')].find((item) => item.getBoundingClientRect().bottom > top + 1)
        if (!row?.dataset.rowId) throw new Error('No visible timeline row')
        return { id: row.dataset.rowId, offset: row.getBoundingClientRect().top - top }
    })

    await page.getByRole('banner').getByRole('button', { name: '房间设置' }).click()
    await expect(page).toHaveURL(/\/setting\/room\?id=/)
    await page.getByRole('button', { name: '返回', exact: true }).click()
    await expect
        .poll(() =>
            list.evaluate((element, previous) => {
                const row = [...element.querySelectorAll<HTMLElement>('[data-row-id]')].find((item) => item.dataset.rowId === previous.id)
                return row ? Math.abs(row.getBoundingClientRect().top - element.getBoundingClientRect().top - previous.offset) : Infinity
            }, anchor),
        )
        .toBeLessThan(4)

    await page.getByRole('button', { name: '返回', exact: true }).click()
    await page.getByRole('button', { name: /周末计划/ }).click()
    await expect(latest).toBeInViewport()
})

test('restores settings scroll on browser back and forward', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 360 })
    await login(page)
    await tab(page, '我的')
    await page.getByRole('button', { name: '调试', exact: true }).click()
    const settings = page.getByRole('main', { name: '页面内容' })
    const gallery = page.getByRole('region', { name: '设置项' })
    const galleryLink = settings.getByRole('link', { name: '控件展示', exact: true })
    await galleryLink.scrollIntoViewIfNeeded()
    const debugOffset = await settings.evaluate((element) => element.scrollTop)
    expect(debugOffset).toBeGreaterThan(0)
    await galleryLink.click()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
    await gallery.evaluate((element) => {
        element.scrollTop = 250
    })
    const galleryOffset = await gallery.evaluate((element) => element.scrollTop)
    expect(galleryOffset).toBeGreaterThan(0)

    await page.goBack()
    await expect(page).toHaveURL(/\/setting\/debug$/)
    await expect.poll(() => settings.evaluate((element) => element.scrollTop)).toBeCloseTo(debugOffset, 0)
    await page.goForward()
    await expect(page).toHaveURL(/\/setting\/debug\/widgets$/)
    await expect.poll(() => gallery.evaluate((element) => element.scrollTop)).toBeCloseTo(galleryOffset, 0)
})

test('localizes demo announcements and scrolls long text horizontally on one line', async ({ page }) => {
    await login(page)

    await tab(page, '我的')
    await page.getByRole('button', { name: '调试', exact: true }).click()
    await selectNoticeScenario(page, 'account', '服务器公告已置顶')
    await page.getByRole('button', { name: '返回', exact: true }).click()
    const banner = page.locator('.page-shell:not([inert]) [data-matrix-notice]')
    await expect(banner).toContainText('服务器将于周日维护。')

    await page.getByRole('button', { name: '通用', exact: true }).click()
    await page.getByRole('button', { name: /语言/ }).click()
    await page.locator('.t-picker:visible').getByRole('button', { name: 'English', exact: true }).click()
    await page.locator('.t-picker:visible').getByRole('button', { name: '确认', exact: true }).click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(banner).toContainText('The server will undergo maintenance on Sunday.')
    await expect(banner.locator('.t-notice-bar__operation')).toHaveText('View announcement')

    await page.setViewportSize({ width: 285, height: 744 })
    await page.getByRole('tab', { name: 'Messages', exact: true }).click()
    const text = banner.locator('.t-notice-bar__content')
    await expect(text).toHaveCSS('white-space', 'nowrap')
    await expect(text).not.toHaveCSS('transform', 'none')
})

test('reports notification permission and Web Push subscription independently', async ({ page }) => {
    await login(page)
    await page.evaluate(() => {
        Object.defineProperty(window, 'Notification', {
            configurable: true,
            value: class {
                static permission = 'granted'
                static requestPermission() {
                    throw new Error('Diagnostics must not request permissions')
                }
            },
        })
        Object.defineProperty(window, 'PushManager', { configurable: true, value: class {} })
        const serviceWorker = new EventTarget()
        Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker })
        Object.defineProperty(serviceWorker, 'getRegistration', {
            configurable: true,
            value: async () => ({ active: {}, pushManager: { getSubscription: async () => null } }),
        })
    })
    await tab(page, '我的')
    await page.getByRole('button', { name: '通知', exact: true }).click()
    await expect(page).toHaveURL(/\/setting\/notifications$/)
    const group = page.locator('[data-cdp-block="notification-diagnostics"]').filter({ has: page.getByRole('heading', { name: '通知诊断' }) })
    const permission = group.locator('[data-cdp-widget="notification-permission"]')
    const push = group.locator('[data-cdp-widget="web-push-subscription"]')
    await expect(permission).toContainText('已授权')
    await expect(push).toContainText('未订阅')

    await page.evaluate(() => {
        Object.defineProperty(Notification, 'permission', { value: 'denied' })
        Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
            value: async () => ({ active: {}, pushManager: { getSubscription: async () => ({}) } }),
        })
        window.dispatchEvent(new Event('focus'))
    })
    await expect(permission).toContainText('已拒绝')
    await expect(push).toContainText('已订阅')
    await expect(push).toContainText('尚未接入 Matrix 推送')

    await page.evaluate(() => {
        Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
            value: async () => {
                throw new Error('Registration lookup failed')
            },
        })
        navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))
    })
    await expect(push).toContainText('检查失败')
    await expect(permission).toContainText('已拒绝')
})

test('selects the notification content level with an Action Sheet and preserves it on reload', async ({ page }) => {
    await mockUnsubscribedWebPush(page)
    await login(page)
    await page.goto('/setting/notifications')
    const setting = page.locator('[data-cdp-widget="notification-content"]')
    const sheet = page.locator('.t-action-sheet:visible')
    await expect(setting).toContainText('通知预览')
    await expect(setting).toContainText('仅显示「有新消息」')

    await setting.click()
    await expect(sheet.getByText('显示房间名和消息预览', { exact: true })).toBeVisible()
    await expect(sheet.getByText('仅显示「有新消息」', { exact: true })).toBeVisible()
    await sheet.getByText('仅显示房间名', { exact: true }).click()
    await expect(setting).toContainText('仅显示房间名')
    await page.reload()
    await expect(setting).toContainText('仅显示房间名')
})

test('unignores a direct chat partner only from the named operation', async ({ page }) => {
    await login(page)
    await tab(page, '我的')
    await page.getByRole('button', { name: '调试', exact: true }).click()
    await selectNoticeScenario(page, 'direct', '已忽略对方')
    await page.getByRole('link', { name: '打开演示私聊' }).click()

    const notice = page.locator('[data-matrix-notice="DM_PEER_IGNORED"]')
    await expect(notice).toHaveClass(/t-notice-bar--info/)
    await expect(notice.locator('.t-icon-chevron-right')).toHaveCount(0)
    await notice.getByText('你已忽略此私聊对象。').click()
    await expect(notice).toBeVisible()
    const operation = notice.locator('span.t-notice-bar__operation')
    await expect(operation).toHaveText('取消忽略')
    await expect(operation.locator('button')).toHaveCount(0)
    await notice.getByRole('button', { name: '取消忽略' }).press('Space')
    await expect(notice).toHaveCount(0)
})
