import { createHash } from 'node:crypto'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { back, expectSection, openSection } from './support/mcr-ia'

type Fixture = typeof import('../scripts/mcr-ui/browser-setup')
const fixture = '/scripts/mcr-ui/browser-setup.ts'
const first = '@batch-first:matrix.example'
const second = '@batch-second:matrix.example'
const names = ['已加入', '已邀请', '待审批', '已封禁']
const observe = (page: Page) => page.evaluate(async (path) => ((await import(path)) as Fixture).observation(), fixture)
const row = (page: Page, id: string) => page.locator(`[data-member-id="${id}"]:not([inert] *)`)

test.use({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' })

test.beforeEach(async ({ page, context }) => {
    const allow = (url: string) => new URL(url).hostname === '127.0.0.1'
    await context.route(/^https?:/, (route) => (allow(route.request().url()) ? route.continue() : route.abort('blockedbyclient')))
    await context.routeWebSocket(/^wss?:/, (route) => (allow(route.url()) ? route.connectToServer() : route.close()))
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('输入演示密码').fill('sample')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
})

async function capture(page: Page, info: TestInfo, name: string) {
    const image = await page.screenshot({ animations: 'disabled' })
    await info.attach(name, { body: image, contentType: 'image/png' })
    await info.attach(`${name}.json`, { body: JSON.stringify({ viewport: page.viewportSize(), path: new URL(page.url()).pathname, sha256: createHash('sha256').update(image).digest('hex') }), contentType: 'application/json' })
}

async function seed(page: Page, kind: 'room' | 'space', capability = '') {
    const result = await page.evaluate(async ({ path, kind, capability }) => ((await import(path)) as Fixture).seed(`${kind}.detail`, capability), { path: fixture, kind, capability })
    const id = result.roomId!
    await page.evaluate(
        async ({ id, kind, source }) => {
            const { testNavigation } = await import(source)
            await testNavigation.router.push({ name: 'setting', params: { category: kind }, query: { id } })
        },
        { id, kind, source: '/src/main.ts' },
    )
    await openSection(page, 'members')
    return id
}

async function menu(page: Page, label: string) {
    await page.getByRole('button', { name: '更多成员操作' }).click()
    await page.locator('.t-action-sheet:visible').getByText(label, { exact: true }).click()
}

async function inviteTwo(page: Page) {
    await menu(page, '邀请成员')
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill(`${first}, ${second}, ${first}`)
    await dialog.getByRole('button', { name: '保存' }).click()
    await expect(dialog).toBeHidden()
}

for (const kind of ['room', 'space'] as const) {
    test(`IA04 IA05 ${kind} real Segmented, member detail and atomic moderation`, async ({ page }, info) => {
        if (kind === 'space') await page.setViewportSize({ width: 430, height: 878 })
        const id = await seed(page, kind)
        const group = page.getByRole('radiogroup', { name: '成员状态' })
        await expect(group.locator('.t-segmented')).toHaveCount(1)
        await expect(group.getByRole('radio')).toHaveText(names)
        await expect(group.getByRole('radio', { name: '已加入' })).toBeChecked()
        await capture(page, info, 'joined')
        await group.getByRole('radio', { name: '已加入' }).press('ArrowRight')
        await expect(group.getByRole('radio', { name: '已邀请' })).toBeChecked()
        await expect(group.getByRole('radio', { name: '已邀请' })).toBeFocused()
        await capture(page, info, 'invited-empty')
        await group.getByRole('radio', { name: '待审批' }).click()
        await expect(group.getByRole('radio', { name: '待审批' })).toBeChecked()
        await capture(page, info, 'requests')
        await page.getByRole('button', { name: '更多成员操作' }).click()
        await expect(page.locator('.t-action-sheet:visible')).toBeVisible()
        await capture(page, info, 'action-sheet')
        await page.locator('.t-action-sheet:visible').getByText('取消', { exact: true }).click()
        const priorInvite = (await observe(page)).revision!
        await inviteTwo(page)
        let observed = await observe(page)
        expect(observed.revision).toBe(priorInvite + 1)
        expect(observed.rooms?.[id]?.members).toMatchObject({ [first]: 'invite', [second]: 'invite' })
        await group.getByRole('radio', { name: '已邀请' }).click()
        await expect(row(page, first)).toBeVisible()
        await row(page, first).getByRole('button').press('Enter')
        await expect(page).toHaveURL(/\/members\//)
        await expect(page.locator('.member-details').and(row(page, first))).toBeVisible()
        await capture(page, info, 'member-detail')
        await page.getByRole('button', { name: '撤销邀请' }).click()
        const dialog = page.getByRole('dialog', { name: '确认更改' })
        await expect(dialog.getByText(first, { exact: true })).toBeVisible()
        await dialog.getByRole('button', { name: '取消' }).click()
        expect((await observe(page)).revision).toBe(observed.revision)
        await back(page)
        await expectSection(page, 'members')

        const reports = []
        for (const [label, segment, membership] of [
            ['批量封禁', '已邀请', 'ban'],
            ['批量解封', '已封禁', 'leave'],
            ['批量踢出或撤销邀请', '已邀请', 'leave'],
        ] as const) {
            if (label === '批量踢出或撤销邀请') await inviteTwo(page)
            await group.getByRole('radio', { name: segment }).click()
            if (segment === '已封禁') await capture(page, info, 'banned')
            await menu(page, label)
            const search = page.getByRole('searchbox')
            await search.fill('batch-first')
            await page.getByRole('button', { name: '选择当前结果' }).click()
            await expect(page.getByRole('status')).toContainText('已选 1 位')
            await search.fill('batch-second')
            await expect(page.getByRole('status')).toContainText('其中 1 位')
            await page.getByRole('button', { name: '选择当前结果' }).click()
            await group.getByRole('radio', { name: '已加入' }).click()
            await expect(page.getByRole('status')).toContainText('其中 2 位')
            await capture(page, info, `select-${membership}-${segment}`)
            await page.getByRole('button', { name: '下一步' }).click()
            await expect(dialog.getByText(first, { exact: true })).toBeVisible()
            await expect(dialog.getByText(second, { exact: true })).toBeVisible()
            await dialog.getByRole('textbox').fill('UI batch review')
            const before = (await observe(page)).revision!
            await capture(page, info, `confirm-${membership}-${segment}`)
            await dialog.getByRole('button', { name: '确定' }).click()
            await expect(dialog).toBeHidden()
            observed = await observe(page)
            expect(observed.revision).toBe(before + 1)
            const events = (observed.wire?.sync.rooms.join[id]?.state?.events ?? []).filter((event) => event.type === 'm.room.member' && [first, second].includes(event.state_key))
            expect(events).toHaveLength(2)
            for (const event of events) expect(event.content).toMatchObject({ membership, reason: 'UI batch review' })
            expect(observed.rooms?.[id]?.members).toMatchObject({ [first]: membership, [second]: membership })
            reports.push({ id, label, before, after: observed.revision, events })
            await search.clear()
        }
        await info.attach('batch-wire.json', { body: JSON.stringify(reports), contentType: 'application/json' })
    })
}

test('IA03 creation invite survives navigation, adds and removes drafts without wire writes', async ({ page }, info) => {
    const revision = (await observe(page)).revision
    await page.getByRole('banner').getByRole('button', { name: '创建房间' }).click()
    await openSection(page, 'profile')
    await page.locator('[data-capability="room.name"]').getByRole('button').click()
    await page.getByRole('dialog').getByRole('textbox').fill('IA draft round trip')
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    await openSection(page, 'members')
    await expect(page.locator('.t-segmented')).toHaveCount(0)
    await menu(page, '添加邀请对象')
    await page.getByRole('dialog').getByRole('textbox').fill(`${first} ${second}`)
    await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
    await expect(row(page, first)).toBeVisible()
    await expect(row(page, second)).toBeVisible()
    await page.goBack()
    await expectSection(page, 'root')
    await page.goForward()
    await expectSection(page, 'members')
    await expect(row(page, second)).toBeVisible()
    await menu(page, '移除待邀请者')
    await row(page, second).getByRole('checkbox').check()
    await page.getByRole('button', { name: '下一步' }).click()
    await expect(row(page, second)).toHaveCount(0)
    await openSection(page, 'root')
    await expect(page.locator('[data-mcr-menu="profile"]')).toContainText('IA draft round trip')
    expect((await observe(page)).revision).toBe(revision)
    await capture(page, info, 'create-draft')
    await back(page)
    const discard = page.getByRole('dialog', { name: '放弃创建草稿？' })
    await expect(discard).toBeVisible()
    await discard.getByRole('button', { name: '取消' }).click()
    await expect(page.locator('[data-mcr-menu="profile"]')).toContainText('IA draft round trip')
    await page.getByRole('banner').getByRole('button', { name: '创建房间' }).click()
    await expect(page).toHaveURL(/\/room\//)
    const data = await observe(page)
    const created = Object.values(data.rooms ?? {}).find((room) => room.values['room.name'] === 'IA draft round trip')
    expect(created?.members[first]).toBe('invite')
    expect(created?.members[second]).toBeUndefined()
})

test('IA04 native Chromium touch gesture reveals SwipeCell without navigation or writes', async ({ page, browserName, context }, info) => {
    await seed(page, 'room', 'membership.kick')
    await page.getByRole('radio', { name: '已邀请' }).click()
    const target = row(page, '@test-peer:matrix.example')
    if (browserName !== 'chromium') {
        await target.getByRole('button').press('Enter')
        await expect(page).toHaveURL(/\/members\//)
        await page.getByRole('button', { name: '撤销邀请' }).press('Enter')
        await expect(page.getByRole('dialog', { name: '确认更改' })).toBeVisible()
        await capture(page, info, 'keyboard-action')
        return
    }
    const bounds = await target.boundingBox()
    expect(bounds).toBeTruthy()
    const revision = (await observe(page)).revision
    const session = await context.newCDPSession(page)
    const x = bounds!.x + bounds!.width * 0.8
    const y = bounds!.y + bounds!.height / 2
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 8; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - i * 24, y }] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(target.locator('.swipe-actions')).toHaveAttribute('aria-hidden', 'false')
    await expect(page).toHaveURL(/\/members\?/)
    expect((await observe(page)).revision).toBe(revision)
    expect(await target.locator('.swipe-actions button').evaluateAll((buttons) => buttons.every((button) => button.scrollWidth <= button.clientWidth))).toBe(true)
    await capture(page, info, 'swipe-open')
    await target.getByRole('button', { name: '撤销邀请' }).click()
    await expect(page.getByRole('dialog', { name: '确认更改' })).toBeVisible()
    expect((await observe(page)).revision).toBe(revision)
})

test('IA03 deep links return to their real parents and new tabs cannot recover creation drafts', async ({ page }) => {
    await page.goto('/create/space/profile')
    await expect(page).toHaveURL(/\/create\/space\?draft=new$/)
    await expect(page.getByRole('alert')).toContainText('已开始新草稿')
    await expect(page.getByRole('button', { name: '创建空间' })).toBeVisible()
    const room = encodeURIComponent('!weekend:matrix.example')
    await page.goto(`/setting/space/access?id=${room}`)
    await expect(page.getByRole('alert')).toContainText('这些设置当前不可用')
    await page.goto(`/setting/room/members/%40absent%3Amatrix.example?id=${room}`)
    await expect(page.getByRole('alert')).toContainText('当前会话或成员不可用')
    await back(page)
    await expect(page).toHaveURL(/\/setting\/room\/members\?/)
    await expect(page.getByRole('radiogroup', { name: '成员状态' })).toBeVisible()
    await back(page)
    await expect(page).toHaveURL(/\/setting\/room\?/)
})

test('IA02 an advanced Registry projection relocates the root encryption switch into its configured secondary page', async ({ page }, info) => {
    await page.goto('/create/room')
    await expect(page.locator('[data-capability="room.encryption"]').getByRole('switch')).toBeVisible()
    await page.addInitScript(() => {
        window.mcrBrowserMutation = 'advance-encryption'
    })
    await page.reload()
    await expect(page.locator('[data-capability="room.encryption"]')).toHaveCount(0)
    await openSection(page, 'advanced')
    await expect(page.locator('[data-mcr-group="fallback"] [data-capability="room.encryption"]').getByRole('switch')).toBeVisible()
    await capture(page, info, 'advanced-fallback')
})

test('IA05 a stale batch confirmation keeps the full selection and produces zero member writes', async ({ page }, info) => {
    const id = await seed(page, 'room')
    await inviteTwo(page)
    await page.getByRole('radio', { name: '已邀请' }).click()
    await menu(page, '批量封禁')
    await page.getByRole('button', { name: '选择当前结果' }).click()
    await expect(page.getByRole('status')).toContainText('已选 2 位')
    await page.getByRole('button', { name: '下一步' }).click()
    const dialog = page.getByRole('dialog', { name: '确认更改' })
    await expect(dialog.getByText(first, { exact: true })).toBeVisible()
    await expect(dialog.getByText(second, { exact: true })).toBeVisible()
    await page.evaluate(async ({ fixture, id }) => ((await import(fixture)) as Fixture).advanceRevision(id), { fixture, id })
    const before = await observe(page)
    await dialog.getByRole('button', { name: '确定' }).click()
    await expect(dialog.getByRole('alert')).toContainText('会话状态已更改')
    const after = await observe(page)
    expect(after.revision).toBe(before.revision)
    expect(after.wire).toEqual(before.wire)
    expect(after.rooms?.[id]?.members).toMatchObject({ [first]: 'invite', [second]: 'invite' })
    await capture(page, info, 'stale-batch')
    await info.attach('stale-wire.json', { body: JSON.stringify({ roomId: id, before: before.revision, after: after.revision, targets: [first, second] }), contentType: 'application/json' })
    await dialog.getByRole('button', { name: '取消' }).click()
    await expect(page.getByRole('status')).toContainText('已选 2 位')
})

test('IA04 IA06 a large subscribed member list virtualizes rows and separates requests, bans and unknown states', async ({ page }, info) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.evaluate(() => {
        window.name = 'ia-member-coverage'
        localStorage.setItem('wematrix.locale', 'en-US')
    })
    await page.goto('/setting/room/members?id=!weekend%3Amatrix.example')
    const segment = page.getByRole('radiogroup', { name: 'Membership' })
    await expect(segment.getByRole('radio')).toHaveText(['Joined', 'Invited', 'Requests', 'Banned'])
    await expect(segment.getByRole('radio', { name: 'Joined' })).toBeChecked()
    const visible = page.locator('.member-row')
    await expect(visible.first()).toBeVisible()
    expect(await visible.count()).toBeLessThan(60)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await expect(page.getByRole('alert')).toContainText('Some members have unknown membership')
    const search = page.getByRole('searchbox')
    await search.fill('coverage-329')
    await expect(row(page, '@coverage-329:matrix.example')).toBeVisible()
    await expect(visible).toHaveCount(1)
    await capture(page, info, 'virtualized-dark-en-375')
    await search.clear()
    await segment.getByRole('radio', { name: 'Requests' }).click()
    await expect(row(page, '@coverage-request:matrix.example')).toBeVisible()
    await expect(row(page, '@coverage-future:matrix.example')).toHaveCount(0)
    await capture(page, info, 'actual-request')
    await segment.getByRole('radio', { name: 'Banned' }).click()
    await expect(row(page, '@coverage-ban:matrix.example')).toBeVisible()
    await page.setViewportSize({ width: 1366, height: 900 })
    await capture(page, info, 'banned-dark-en-desktop')
})
