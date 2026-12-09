import { expect, test, type Page } from '@playwright/test'
import { actor, operationCases, peer } from '../scripts/mcr-ui/operation-cases'
import { back, currentPage, openCapability, openSection } from './support/mcr-ia'
import oracle from '../scripts/mcr-ia/oracle.json' with { type: 'json' }
import matrix from '../scripts/mcr-ui/spec-matrix.json' with { type: 'json' }

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
type BrowserFixture = typeof import('../scripts/mcr-ui/browser-setup')
const fixture = '/scripts/mcr-ui/browser-setup.ts'
const surfaces = ['room.create', 'room.detail', 'space.create', 'space.detail']
const optionLabel: Record<string, string> = { public: '公开', joined: '从加入开始', forbidden: '访客不可加入', public_chat: '公开聊天' }
const selector = (id: string) => `[data-capability="${id}"]:not([inert] *)`
const state = (page: Page) => page.evaluate(async (path) => ((await import(path)) as BrowserFixture).observation(), fixture)

test.beforeEach(async ({ page, context }) => {
    const local = (url: string) => new URL(url).hostname === '127.0.0.1'
    await context.route(/^https?:/, async (route) => {
        if (local(route.request().url())) await route.continue()
        else await route.abort('blockedbyclient')
    })
    await context.routeWebSocket(/^wss?:/, (route) => {
        if (local(route.url())) route.connectToServer()
        else route.close()
    })
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Homeserver URL' }).fill('https://matrix.example')
    await page.getByPlaceholder('@demo', { exact: true }).fill('@demo')
    await page.getByPlaceholder('输入演示密码').fill('sample')
    await page.getByRole('button', { name: '登录演示' }).click()
    await expect(page).toHaveURL(/\/message$/)
})

async function openSurface(page: Page, surface: string, id?: string) {
    const [kind, phase] = surface.split('.')
    const path = phase === 'create' ? `/create/${kind}` : `/setting/${kind}?id=${encodeURIComponent(id!)}`
    await page.evaluate(
        async ({ path, entry }) => {
            const { testNavigation } = await import(entry)
            await testNavigation.router.push(path)
        },
        { path, entry: '/src/main.ts' },
    )
    const form = page.locator(`[data-mcr-surface="${surface}"]`)
    await expect(form).toBeVisible()
    return form
}

async function openInvite(page: Page) {
    await page.getByRole('button', { name: '更多成员操作' }).click()
    await page
        .locator('.t-action-sheet:visible')
        .getByText(/^(邀请成员|添加邀请对象)$/)
        .click()
}

async function editText(page: Page, id: string, value: string) {
    await openCapability(page, id)
    if (id === 'membership.invite') await openInvite(page)
    else await page.locator(selector(id)).getByRole('button').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill(value)
    await dialog.getByRole('button', { name: '保存' }).click()
}

for (const [index, surface] of surfaces.entries()) {
    test(`WV-04 WV-06 ${surface} independent Widget placements and deferred affordances`, async ({ page }, info) => {
        const { roomId } = await page.evaluate(async ({ fixture, surface }) => ((await import(fixture)) as BrowserFixture).seed(surface, ''), { fixture, surface })
        if (index === 3) {
            await page.setViewportSize({ width: 1280, height: 900 })
            await page.evaluate(async (source) => {
                localStorage.setItem('wematrix.theme', 'dark')
                const i18n = await import(source)
                i18n.setLocale('en-US')
                document.documentElement.setAttribute('theme-mode', 'dark')
            }, '/src/i18n/index.ts')
        }
        if (index === 1) await page.setViewportSize({ width: 320, height: 744 })
        await openSurface(page, surface, roomId)
        const layout = oracle.root[surface as keyof typeof oracle.root]
        const surfaceRoot = currentPage(page)
        await expect(surfaceRoot.locator('[data-mcr-menu]')).toHaveCount(layout.filter((id) => !['encryption', 'mute', 'leave'].includes(id)).length)
        expect(await surfaceRoot.locator('[data-mcr-menu], [data-capability]').evaluateAll((items) => items.map((item) => item.getAttribute('data-mcr-menu') ?? { 'room.encryption': 'encryption', 'notification.roomPreferences': 'mute', 'membership.leave': 'leave' }[item.getAttribute('data-capability')!]))).toEqual(layout)
        const observed = []
        const ownerFor = (id: string) => oracle.owners[id as keyof typeof oracle.owners][index]
        for (const section of ['root', ...layout.filter((id) => !['encryption', 'mute', 'leave'].includes(id))]) {
            await openSection(page, section)
            const form = currentPage(page)
            for (const [id, placements] of Object.entries(matrix)) {
                const placement = placements[index]!
                const owner = ownerFor(id)
                const current = owner?.split('/')[0] === section
                const memberOwned = section === 'members' && ['membership.list', 'membership.invite', 'membership.kick', 'membership.ban', 'membership.unban'].includes(id)
                const field = form.locator(selector(id))
                if (!current) await expect(field).toHaveCount(0)
                else if (!memberOwned) {
                    await expect(field.locator(`[data-widget-id="${id}"]`).or(field.and(page.locator(`[data-widget-id="${id}"]`)))).toBeAttached()
                    if (['R', 'D', 'E'].includes(placement)) await expect(field.locator('button, [role=button], [role=switch], input, textarea')).toHaveCount(0)
                } else if (id === 'membership.invite') {
                    await expect(page.getByRole('button', { name: /更多成员操作|More member actions/ })).toBeVisible()
                } else await expect(form.locator('.t-segmented')).toHaveCount(1)
            }
            await info.attach(`page-${section}`, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
        }
        for (const [id, placements] of Object.entries(matrix)) observed.push({ surface, id, placement: placements[index] })
        await openSection(page, 'root')
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
        await info.attach('widget-placements.json', { body: JSON.stringify(observed), contentType: 'application/json' })
        await info.attach('surface', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    })
}

for (const item of operationCases) {
    for (const surface of item.surfaces) {
        const operationId = `${surface}/${item.id}`

        test(`WV-08 ${operationId} browser controls reach Mock wire and subscription`, async ({ page }, info) => {
            const creating = surface.endsWith('.create')
            const { roomId, related, revision } = await page.evaluate(async ({ fixture, surface, capability }) => ((await import(fixture)) as BrowserFixture).seed(surface, capability), { fixture, surface, capability: item.id })
            await openSurface(page, surface, roomId)
            const target = page.locator(selector(item.id))
            if (creating && item.id !== 'room.name') await editText(page, 'room.name', 'Browser creation')
            if (item.id === 'room.directMarker') await editText(page, 'membership.invite', peer)
            await openCapability(page, item.id)
            const moderation = ['membership.kick', 'membership.ban', 'membership.unban'].includes(item.id)
            if (moderation) {
                await page.getByRole('radio', { name: item.id === 'membership.unban' ? '已封禁' : '已邀请' }).click()
                await page.locator(`[data-member-id="${peer}"]`).getByRole('button').click()
            }
            const toggle = target.getByRole('switch')
            const dialog = page.getByRole('dialog')
            const confirm = page.getByRole('dialog', { name: '确认更改' })
            const interaction: string[] = []
            if (moderation) {
                await target.getByRole('button').click()
                await confirm.locator('input[name="reason"]').fill((item.value as string[])[1]!)
                interaction.push('member detail', 'locked target')
            } else if (await toggle.count()) {
                const value = item.value !== 'false'
                await expect(toggle).toBeVisible()
                await toggle.click()
                interaction.push('toggle')
                if (creating) await expect(toggle).toHaveAttribute('aria-checked', String(value))
            } else {
                if (item.id === 'membership.invite') await openInvite(page)
                else await target.getByRole('button', { name: /./ }).first().click()
                interaction.push('open')
                if (['room.version', 'room.upgrade'].includes(item.id)) {
                    await dialog.locator('.t-picker-item__item').getByText(String(item.value), { exact: true }).click()
                    await dialog.getByText('确定', { exact: true }).click()
                    interaction.push('picker choice')
                } else if (['room.directory.visibility', 'room.historyVisibility', 'room.guestAccess', 'room.preset'].includes(item.id)) {
                    await page.locator('.t-action-sheet:visible').getByText(optionLabel[String(item.value)]!, { exact: true }).click()
                    interaction.push('sheet choice')
                } else {
                    const controls = dialog.locator('textarea, input:not([type=radio])')
                    if (related) {
                        await controls.nth(0).fill(related)
                        await controls.nth(1).fill('matrix.example')
                        if ((await controls.count()) === 3) await controls.nth(2).fill('04')
                        await dialog.getByRole('switch').click()
                    } else if (item.id === 'room.joinRules') {
                        await dialog.getByRole('radiogroup').getByText(optionLabel.public!, { exact: true }).click()
                    } else if (item.id === 'room.directMapping') {
                        await dialog.getByRole('radiogroup').getByText(peer, { exact: true }).click()
                        await dialog.getByRole('switch').click()
                    } else if (item.id === 'permission.powerLevels') {
                        await dialog.getByRole('textbox', { name: 'ban', exact: true }).fill(String(item.value))
                    } else if (await controls.count()) {
                        const values = Array.isArray(item.value) ? item.value : [item.id === 'room.alias' && !creating ? '#chosen:matrix.example' : item.value]
                        for (const [position, value] of values.entries()) await controls.nth(position).fill(value)
                        if (item.id === 'moderation.serverAcl') await dialog.getByRole('switch').click()
                    }
                    expect((await state(page)).submissions).toHaveLength(0)
                    await dialog.getByRole('button', { name: '保存' }).click()
                    interaction.push('explicit save')
                }
            }
            if (creating) {
                expect((await state(page)).submissions).toHaveLength(0)
                await openSection(page, 'root')
                await page
                    .getByRole('banner')
                    .getByRole('button', { name: surface.startsWith('space') ? '创建空间' : '创建房间' })
                    .click()
                interaction.push('submit form')
            }
            if (item.requiresConfirmation) {
                await expect(confirm).toBeVisible()
                expect((await state(page)).confirmations).toBe(0)
                expect((await state(page)).submissions).toHaveLength(0)
                await confirm.getByRole('button', { name: '确定' }).click()
                interaction.push('confirm')
            }
            await expect.poll(async () => (await state(page)).revision ?? 0).toBeGreaterThan(revision)
            const readback = await state(page)
            expect(readback.confirmations).toBe(item.requiresConfirmation ? 1 : 0)
            expect(readback.submissions).toHaveLength(1)
            const submit = readback.submissions[0]!
            const created = Object.entries(readback.rooms ?? {}).find(([, room]) => room.values['room.name'] === (item.id === 'room.name' ? item.value : 'Browser creation'))?.[0]
            const oldId = roomId ?? created
            expect(oldId).toBeTruthy()
            const [wireType, wireField, expectedValue] = item.wire
            const events = readback.wire!.sync.rooms.join[oldId!]?.state?.events ?? []
            const replacement = events.find((event) => event.type === 'm.room.tombstone')?.content.replacement_room
            const finalId = item.id === 'room.upgrade' ? replacement : oldId
            const expected = expectedValue === '@room' ? finalId : Array.isArray(expectedValue) && expectedValue[0] === '@room' ? [oldId] : expectedValue
            let observed: unknown
            if (wireType === 'directory') observed = readback.wire!.directory.find((record) => record.room_id === oldId)?.room_id
            else if (wireType === 'direct') observed = readback.wire!.sync.account_data.events.find((event) => event.type === 'm.direct')?.content[peer]
            else if (wireType === 'push') observed = readback.wire!.sync.account_data.events.find((event) => event.type === 'm.push_rules')?.content.global.room.find((entry: { rule_id: string }) => entry.rule_id === oldId)?.actions
            else {
                const eventType = ['member', 'self'].includes(wireType) ? 'm.room.member' : wireType
                const key = wireType === 'member' ? peer : wireType === 'self' ? actor : (related ?? '')
                observed = events.find((event) => event.type === eventType && event.state_key === key)?.content[wireField]
            }
            expect(observed).toEqual(expected)
            expect(readback.rooms?.[String(finalId)]).toBeDefined()
            const subscribed = readback.rooms?.[oldId!]
            if (wireType === 'member' && item.id !== 'room.directMarker') {
                expect(subscribed?.members[peer]).toBe(expected)
                if (Array.isArray(item.value)) expect(events.find((event) => event.type === 'm.room.member' && event.state_key === peer)?.content.reason).toBe(item.value[1])
            } else if (wireType === 'self') expect(subscribed?.membership).toBe(expected)
            else if (item.id === 'room.directMapping') expect(subscribed?.values[item.id]).toContain(peer)
            else if (item.id === 'permission.powerLevels') expect(subscribed?.values[item.id]).toMatchObject({ ban: expected })
            else if (item.id === 'room.joinRules') expect(subscribed?.values[item.id]).toMatchObject({ value: expected })
            else if (item.id === 'room.encryption' || item.id === 'notification.roomPreferences') expect(subscribed?.values[item.id]).toBe(true)
            const input = submit.values[item.id]
            expect(input).toBeDefined()
            await info.attach('widget-wire.json', {
                body: JSON.stringify({ testId: 'WV-08', operationId, surfaceId: surface, capabilityId: item.id, interaction, input, wireType, wireField, observed, expected, subscription: { revision: readback.revision, roomId: finalId, value: subscribed?.values[item.id], member: subscribed?.members[peer] } }),
                contentType: 'application/json',
            })
        })
    }
}

test('WV-03 WV-10 stale detail editor preserves typed input and produces no extra wire call', async ({ page }) => {
    const roomId = (await page.evaluate(async (fixture) => ((await import(fixture)) as BrowserFixture).seed('room.detail', ''), fixture)).roomId!
    await openSurface(page, 'room.detail', roomId)
    await openSection(page, 'profile')
    await page.locator(selector('room.name')).getByRole('button').click()
    const dialog = page.getByRole('dialog')
    const input = dialog.getByRole('textbox')
    await input.fill('This draft must not overwrite the room')
    expect((await state(page)).submissions).toHaveLength(0)
    await page.evaluate(async ({ fixture, roomId }) => ((await import(fixture)) as BrowserFixture).advanceRevision(roomId), { fixture, roomId })
    await input.press('Enter')
    await expect(dialog.getByRole('alert')).toBeVisible()
    await expect(input).toHaveValue('This draft must not overwrite the room')
    expect((await state(page)).submissions).toHaveLength(1)
    await input.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page.locator(selector('room.name'))).toContainText('Existing title')
    await expect(page.locator(selector('room.topic'))).toContainText('Independent update')
})

test('WV-03 WV-11 power editor rejects fractional drafts and submits signed integers once', async ({ page }) => {
    const roomId = (await page.evaluate(async (fixture) => ((await import(fixture)) as BrowserFixture).seed('room.detail', ''), fixture)).roomId!
    await openSurface(page, 'room.detail', roomId)
    await openSection(page, 'permissions')
    await page.locator(selector('permission.powerLevels')).getByRole('button').click()
    const dialog = page.getByRole('dialog')
    const ban = dialog.getByRole('textbox', { name: 'ban', exact: true })
    await ban.fill('3.5')
    await expect(ban).toHaveAttribute('aria-invalid', 'true')
    await dialog.getByRole('button', { name: '保存' }).click()
    await expect(dialog.getByRole('alert')).toBeVisible()
    expect((await state(page)).submissions).toHaveLength(0)
    await ban.fill('-1')
    await dialog.getByRole('textbox', { name: 'kick', exact: true }).fill('0')
    await ban.press('Enter')
    const confirm = page.getByRole('dialog', { name: '确认更改' })
    await expect(confirm).toBeVisible()
    expect((await state(page)).confirmations).toBe(0)
    await confirm.getByRole('button', { name: '确定' }).click()
    await expect.poll(async () => (await state(page)).rooms?.[roomId]?.values['permission.powerLevels']).toMatchObject({ ban: -1, kick: 0 })
    const result = await state(page)
    expect(result.submissions).toHaveLength(1)
    expect(result.confirmations).toBe(1)
    expect(result.wire?.sync.rooms.join[roomId]?.state?.events?.find(({ type }) => type === 'm.room.power_levels')?.content).toMatchObject({ ban: -1, kick: 0 })
})

test('WV-05 WV-09 Registry layout and labels change real controls and an invalid binding fails closed', async ({ page }) => {
    await openSurface(page, 'room.create')
    await openSection(page, 'access')
    const visibility = page.locator(selector('room.directory.visibility'))
    const originalGroup = await visibility.evaluate((node) => node.closest('[data-mcr-group]')?.getAttribute('data-mcr-group'))
    await page.addInitScript(() => {
        if (window.name === 'layout-and-labels' || window.name === 'invalid-binding') window.mcrBrowserMutation = window.name
    })
    await page.evaluate(() => {
        window.name = 'layout-and-labels'
    })
    await back(page)
    await page.reload()
    await openSection(page, 'access')
    await expect(page.locator('[data-mcr-group="access"] [data-capability]').first()).toHaveAttribute('data-capability', 'room.joinRules')
    await expect(visibility.locator('.t-cell__title-text')).toHaveText('主题')
    await visibility.getByRole('button').click()
    await expect(page.locator('.t-action-sheet:visible').getByText('从加入开始', { exact: true })).toBeVisible()
    await page.evaluate(() => {
        window.name = 'invalid-binding'
    })
    await page.goto('/create/room')
    await expect(page.getByRole('alert')).toContainText('这些设置当前不可用')
    await expect(page.locator('[data-widget-id]')).toHaveCount(0)
    expect((await state(page)).submissions).toHaveLength(0)
    await page.evaluate(() => {
        window.name = ''
    })
    await page.reload()
    await openSection(page, 'access')
    await expect(page.locator(`[data-mcr-group="${originalGroup}"]`).locator(selector('room.directory.visibility'))).toBeVisible()
})
