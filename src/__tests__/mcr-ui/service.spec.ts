import { afterEach, describe, expect, test } from 'vitest'
import { createMockMatrixService, type MockMcrOptions } from '@/matrix/mock-service'
import type { MatrixSnapshot } from '@/matrix/service'
import { contextFor, productionRegistry, type CapabilityValues, type ConversationKind, type McrIntent, type McrMemberBatchIntent, type McrTarget } from '@/mcr-ui/model'
import { Registry, type Json } from '@/mcr'
import { rememberMutation } from './evidence'
import { mutableInput, mutateEntry, specSlots, specSurfaces } from './fixtures'

const actor = '@demo:matrix.example'
const session = { user_id: actor, device_id: 'TEST', baseUrl: 'https://matrix.example' }
const relation = (roomId: string) => ({ roomId, via: ['matrix.example'] })
const acl = { allow: ['*'], deny: ['blocked.example'], allowIpLiterals: false }
const peer = '@peer:matrix.example'
const peerTwo = '@peer2:matrix.example'
const releases: (() => void)[] = []
afterEach(() => {
    releases.splice(0).forEach((release) => release())
    sessionStorage.clear()
})

function harness(options: MockMcrOptions = {}) {
    let latest!: MatrixSnapshot
    let fixture!: Parameters<NonNullable<MockMcrOptions['observeWire']>>[0]
    const service = createMockMatrixService(session, {
        ...options,
        observeWire: (wire) => {
            fixture = wire
        },
    })
    releases.push(
        service.subscribe((value) => {
            latest = value
        }),
    )
    const intent = (values: CapabilityValues, target: McrTarget = { kind: 'room' }): McrIntent => ({
        target,
        generation: latest.mcr!.generation,
        revision: latest.mcr!.revision,
        values,
    })
    const send = async (values: CapabilityValues, target: McrTarget, confirmed = false) => {
        const input = intent(values, target)
        return service.commitMcr!(input, confirmed ? service.confirmMcr!(input) : undefined)
    }
    const create = async (kind: ConversationKind = 'room', values: CapabilityValues = {}, confirm = false) => {
        return (await send({ 'room.name': 'MCR test', ...values }, { kind }, confirm)).roomId
    }
    const update = (roomId: string, id: string, value: Json, confirm = false) => {
        return send({ [id]: value }, { roomId, kind: latest.mcr!.rooms[roomId]!.kind }, confirm)
    }
    const state = (roomId: string, type: string, key = '') => fixture.sync.rooms.join[roomId]?.state?.events.find((event) => event.type === type && event.state_key === key)
    return { service, intent, create, update, send, state, snapshot: () => latest, wire: () => fixture }
}

describe('Mock protocol integration', () => {
    test('CR-02 rejects hidden draft values on the real Space service', async () => {
        const h = harness()
        for (const [id, value] of Object.entries({ 'room.encryption': true, 'room.directMarker': false, 'room.historyVisibility': 'shared', 'room.rawStateEditor': [] })) {
            await expect(h.create('space', { [id]: value })).rejects.toThrow('MCR_INVALID_OPERATION')
        }
        expect(h.snapshot().spaces.every(({ name }) => name !== 'MCR test')).toBe(true)
    })

    test('CR-03 writes name, topic, MXC and canonical alias and rejects conflicts atomically', async () => {
        const h = harness()
        const id = await h.create('room', { 'room.name': ' Name ', 'room.topic': '', 'room.avatar': 'mxc://matrix.example/media', 'room.alias': 'test' })
        expect(h.state(id, 'm.room.name')?.content.name).toBe('Name')
        expect(h.state(id, 'm.room.topic')?.content.topic).toBe('')
        expect(h.state(id, 'm.room.avatar')?.content.url).toBe('mxc://matrix.example/media')
        expect(h.state(id, 'm.room.canonical_alias')?.content.alias).toBe('#test:matrix.example')
        const before = structuredClone(h.wire())
        await expect(h.create('room', { 'room.alias': 'test' })).rejects.toThrow('MCR_ALIAS_CONFLICT')
        await expect(h.create('room', { 'room.avatar': 'https://example.net/media' })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.wire()).toEqual(before)
    })

    test('CR-04 directory visibility, presets, and explicit state are independent', async () => {
        const h = harness()
        const id = await h.create('room', { 'room.directory.visibility': 'public' })
        expect(h.wire().directory.map((value) => value.room_id)).toContain(id)
        expect(h.state(id, 'm.room.join_rules')?.content.join_rule).toBe('invite')
        expect(h.state(id, 'm.room.history_visibility')?.content.history_visibility).toBe('shared')
        expect(h.state(id, 'm.room.guest_access')?.content.guest_access).toBe('can_join')
        expect(h.state(id, 'm.room.federate')).toBeUndefined()
        expect(h.state(id, 'm.room.create')?.content).not.toHaveProperty('m.federate')
        const other = await h.create('room', { 'room.preset': 'public_chat', 'room.directory.visibility': 'private', 'room.joinRules': { value: 'invite' }, 'room.historyVisibility': 'joined', 'room.guestAccess': 'can_join' })
        expect(h.wire().directory.map((value) => value.room_id)).not.toContain(other)
        expect(h.state(other, 'm.room.join_rules')?.content.join_rule).toBe('invite')
        expect(h.state(other, 'm.room.history_visibility')?.content.history_visibility).toBe('joined')
        expect(h.state(other, 'm.room.guest_access')?.content.guest_access).toBe('can_join')
    })

    test('CR-05 validates selected room version and restricted joins and fixes Space type', async () => {
        const h = harness()
        const accessible = await h.create('space')
        expect(h.state(accessible, 'm.room.create')?.content.type).toBe('m.space')
        const joinRules = { value: 'restricted', allow: [accessible] }
        await expect(h.create('room', { 'room.version': '7', 'room.joinRules': joinRules })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.create('room', { 'room.version': '99' })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        const id = await h.create('room', { 'room.version': '8', 'room.joinRules': joinRules, 'room.federation': false })
        expect(h.state(id, 'm.room.create')?.content).toMatchObject({ room_version: '8', creator: actor, 'm.federate': false })
        expect(h.state(id, 'm.room.join_rules')?.content).toEqual({ join_rule: 'restricted', allow: [{ room_id: accessible, type: 'm.room_membership' }] })
    })

    test('CR-06 high-risk creation requires an intent-bound confirmation and preserves false', async () => {
        const h = harness()
        const values = { 'room.encryption': true, 'room.preset': 'trusted_private_chat', 'moderation.serverAcl': acl, 'permission.powerLevels': { kick: 60 }, 'room.federation': false }
        await expect(h.create('room', values)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        const env = h.intent({ 'room.name': 'cancel', ...values })
        const token = h.service.confirmMcr!(env)
        h.service.cancelMcr!(token)
        await expect(h.service.commitMcr!(env, token)).rejects.toThrow('MCR_STALE')
        const id = await h.create('room', values, true)
        expect(h.state(id, 'm.room.encryption')?.content).toEqual({ algorithm: 'm.megolm.v1.aes-sha2' })
        expect(h.state(id, 'm.room.server_acl')?.content.allow_ip_literals).toBe(false)
        expect(h.state(id, 'm.room.power_levels')?.content.kick).toBe(60)
        expect(h.state(id, 'm.room.create')?.content['m.federate']).toBe(false)
    })

    test('CR-07 invitation wire events preserve direct marker without writing account data', async () => {
        const h = harness()
        const before = structuredClone(h.snapshot().direct)
        for (const invite of [[peer, peer], ['bad-id'], Array<string>(2)]) await expect(h.create('room', { 'membership.invite': invite })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.create('room', { 'membership.invite': [actor] })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        const id = await h.create('room', { 'membership.invite': [peer, peerTwo], 'room.directMarker': true })
        expect(h.state(id, 'm.room.member', peer)?.content).toEqual({ membership: 'invite', is_direct: true })
        expect(h.state(id, 'm.room.member', peerTwo)?.content.membership).toBe('invite')
        expect(h.snapshot().direct).toEqual(before)
        expect(h.snapshot().rooms[id]?.num_joined_members).toBe(1)
    })

    test('CR-08 parent and child post-create writes are keyed, directional and transactional', async () => {
        const h = harness()
        const parent = await h.create('space')
        const childRoom = await h.create('room')
        const childSpace = await h.create('space')
        const before = h.wire()
        await expect(h.create('space', { 'space.parent': relation(childRoom), 'space.childRoom': relation(childRoom) })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.create('space', { 'space.childRoom': relation(childSpace) })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.create('space', { 'space.parent': relation(parent), 'space.childSpace': relation(parent) })).rejects.toThrow('MCR_INVALID_OPERATION')
        expect(h.wire()).toEqual(before)
        const id = await h.create('space', { 'space.parent': { ...relation(parent), canonical: true }, 'space.childRoom': relation(childRoom), 'space.childSpace': { ...relation(childSpace), suggested: false, order: '7' } })
        expect(h.state(id, 'm.space.parent', parent)?.content).toEqual({ via: ['matrix.example'], canonical: true })
        expect(h.state(parent, 'm.space.child', id)?.content).toEqual({ via: ['matrix.example'] })
        expect(h.state(id, 'm.space.child', childRoom)?.content.via).toEqual(['matrix.example'])
        expect(h.state(id, 'm.space.child', childSpace)?.content).toEqual({ via: ['matrix.example'], suggested: false, order: '7' })
        expect(h.snapshot().spaces.find(({ room_id }) => room_id === id)?.children).toEqual([childRoom, childSpace])
    })

    test('CR-09 guards legacy creation and does not create twice for a stale draft', async () => {
        const h = harness()
        const draft = h.intent({ 'room.name': 'only once' })
        const outcomes = await Promise.allSettled([h.service.commitMcr!(draft), h.service.commitMcr!(draft)])
        expect(outcomes.map(({ status }) => status)).toEqual(['fulfilled', 'rejected'])
        expect(h.snapshot().joinedRoomIds.filter((id) => h.snapshot().rooms[id]?.name === 'only once')).toHaveLength(1)
        const hidden = harness({ registry: mutateEntry('room.name', { presentation: 'hidden', mode: 'readonly', descriptorId: undefined, reason: 'Hidden by test policy.' }) })
        await expect(hidden.service.createConversation({ kind: 'room', name: 'bypass', topic: '' })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(hidden.snapshot().joinedRoomIds.some((id) => hidden.snapshot().rooms[id]?.name === 'bypass')).toBe(false)
    })

    test('CR-10 create results are projected from the same state stream', async () => {
        const h = harness()
        const id = await h.create('space', { 'room.topic': 'wire topic', 'room.avatar': 'mxc://matrix.example/fixture', 'room.alias': 'topic', 'room.directory.visibility': 'public', 'membership.invite': [peer], 'room.version': '11' })
        expect(h.snapshot().spaces.find(({ room_id }) => room_id === id)).toMatchObject({ name: 'MCR test', topic: 'wire topic' })
        expect(h.snapshot().mcr?.rooms[id]?.values).toMatchObject({ 'room.type': 'm.space', 'room.version': '11', 'room.topic': 'wire topic', 'room.avatar': 'mxc://matrix.example/fixture', 'room.alias': '#topic:matrix.example', 'room.directory.visibility': 'public' })
        expect(h.snapshot().mcr?.rooms[id]?.members[peer]).toBe('invite')
    })

    test.each(['room', 'space'] as const)('DT-02 %s edits name topic avatar through state without touching unrelated fields', async (kind) => {
        const h = harness()
        const id = await h.create(kind)
        const createEvent = h.state(id, 'm.room.create')
        await h.update(id, 'room.name', 'Renamed')
        await h.update(id, 'room.topic', 'Edited')
        await h.update(id, 'room.avatar', 'mxc://matrix.example/next')
        await expect(h.update(id, 'room.avatar', 'blob:invalid')).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.snapshot().rooms[id]).toMatchObject({ name: 'Renamed', topic: 'Edited' })
        expect(h.state(id, 'm.room.avatar')?.content.url).toBe('mxc://matrix.example/next')
        expect(h.state(id, 'm.room.create')).toEqual(createEvent)
    })

    test('DT-03 detail state and directory read back independently', async () => {
        const h = harness()
        const id = await h.create('room', { 'room.alias': 'first' })
        const other = await h.create('room', { 'room.alias': 'second' })
        await expect(h.update(other, 'room.alias', '#first:matrix.example')).rejects.toThrow('MCR_ALIAS_CONFLICT')
        await h.update(id, 'room.alias', '#next:matrix.example')
        await h.update(id, 'room.directory.visibility', 'public')
        expect(h.state(id, 'm.room.join_rules')?.content.join_rule).toBe('invite')
        await h.update(id, 'room.joinRules', { value: 'public' })
        await h.update(id, 'room.historyVisibility', 'joined')
        await h.update(id, 'room.guestAccess', 'forbidden')
        expect(h.wire().directory.find(({ room_id }) => room_id === id)).toMatchObject({ canonical_alias: '#next:matrix.example', join_rule: 'public' })
        expect(h.state(id, 'm.room.history_visibility')?.content.history_visibility).toBe('joined')
        expect(h.state(id, 'm.room.guest_access')?.content.guest_access).toBe('forbidden')
        await h.update(id, 'room.directory.visibility', 'private')
        expect(h.state(id, 'm.room.join_rules')?.content.join_rule).toBe('public')
    })

    test('DT-04 detail encryption is irreversible and create properties are immutable', async () => {
        const h = harness()
        const id = await h.create()
        for (const [capability, value] of Object.entries({ 'room.version': '11', 'room.type': 'm.space', 'room.federation': false, 'room.encryption': false })) {
            await expect(h.update(id, capability, value, capability === 'room.encryption')).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        }
        await h.update(id, 'room.encryption', true, true)
        await expect(h.update(id, 'room.encryption', true, true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.state(id, 'm.room.encryption')?.content.algorithm).toBe('m.megolm.v1.aes-sha2')
        expect(h.snapshot().rooms[id]?.is_encrypted).toBe(true)
    })

    test('DT-05 ACL and power updates validate fields and preserve previous content', async () => {
        const h = harness()
        const id = await h.create()
        const before = h.state(id, 'm.room.power_levels')?.content.events
        await expect(h.update(id, 'permission.powerLevels', { kick: 3.5 }, true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.update(id, 'moderation.serverAcl', { allow: ['bad/path'], deny: [], allowIpLiterals: true }, true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await h.update(id, 'permission.powerLevels', { kick: 30 }, true)
        await h.update(id, 'moderation.serverAcl', acl, true)
        expect(h.state(id, 'm.room.power_levels')?.content).toMatchObject({ events: before, kick: 30 })
        expect(h.state(id, 'm.room.server_acl')?.content).toEqual({ allow: ['*'], deny: ['blocked.example'], allow_ip_literals: false })
    })

    test.each([
        ['membership.kick', 'leave'],
        ['membership.ban', 'ban'],
        ['membership.unban', 'leave'],
    ] as const)('DT-06 %s updates a typed member state and count', async (capability, status) => {
        const h = harness()
        const id = await h.create()
        await h.update(id, 'membership.invite', [peer])
        if (capability === 'membership.unban') await h.update(id, 'membership.ban', peer, true)
        await expect(h.update(id, capability, actor, true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await h.update(id, capability, peer, true)
        expect(h.state(id, 'm.room.member', peer)?.content.membership).toBe(status)
        expect(h.snapshot().mcr?.rooms[id]?.values['membership.list']).toContainEqual({ userId: peer, membership: status })
        expect(h.snapshot().rooms[id]?.num_joined_members).toBe(1)
    })

    test('DT-07 personal preference and direct mapping use independent account events', async () => {
        const h = harness()
        const id = await h.create('room', { 'membership.invite': [peer] })
        await expect(h.update(id, 'room.directMapping', true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        const previousEvents = h.wire().sync.rooms.join[id]?.state?.events
        await h.update(id, 'room.directMapping', { enabled: true, peer })
        await h.update(id, 'notification.roomPreferences', true)
        expect(h.snapshot().direct[peer]).toContain(id)
        expect(h.snapshot().rooms[id]?.muted).toBe(true)
        const rules = h.wire().sync.account_data.events.find(({ type }) => type === 'm.push_rules')
        expect(rules?.content.global.room).toContainEqual(expect.objectContaining({ rule_id: id, enabled: true, actions: ['dont_notify'] }))
        expect(h.wire().sync.rooms.join[id]?.state?.events).toEqual(previousEvents)
        await h.update(id, 'notification.roomPreferences', false)
        await h.update(id, 'room.directMapping', { enabled: false, peer })
        expect(h.snapshot().rooms[id]?.muted).toBe(false)
        expect(h.snapshot().direct[peer]).toEqual([])
    })

    test('DT-08 details reject self links, cycles and duplicates, and update navigation', async () => {
        const h = harness()
        const parent = await h.create('space')
        const room = await h.create()
        const child = await h.create('space')
        await h.update(room, 'space.parent', relation(parent))
        await h.update(parent, 'space.childSpace', relation(child))
        await expect(h.update(child, 'space.childSpace', relation(parent))).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.update(room, 'space.parent', relation(parent))).rejects.toThrow('MCR_INVALID_OPERATION')
        await h.update(parent, 'space.childRoom', { ...relation(room), order: '5' })
        await expect(h.update(parent, 'space.childRoom', { ...relation(room), order: '5' })).rejects.toThrow('MCR_INVALID_OPERATION')
        expect(h.state(parent, 'm.space.child', room)?.content).toEqual({ via: ['matrix.example'], order: '5' })
        await expect(h.update(parent, 'space.childSpace', relation(parent))).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.state(room, 'm.space.parent', parent)?.content).toEqual({ via: ['matrix.example'] })
        expect(h.snapshot().spaces.find(({ room_id }) => room_id === parent)?.children).toEqual([child, room])
        const additional = await h.create('room')
        await h.update(parent, 'space.childRoom', relation(additional))
        expect(h.state(parent, 'm.space.child', additional)?.content.via).toEqual(['matrix.example'])
    })

    test.each(['room', 'space'] as const)('DT-09 %s upgrade commits a replacement and leaves original version intact', async (kind) => {
        const h = harness()
        const id = await h.create(kind, { 'room.version': '11', 'room.avatar': 'mxc://matrix.example/photo' })
        await expect(h.update(id, 'room.upgrade', '11', true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.update(id, 'room.upgrade', '12')).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        const result = await h.update(id, 'room.upgrade', '12', true)
        expect(result.navigation).toBe('replacement')
        expect(h.state(id, 'm.room.tombstone')?.content.replacement_room).toBe(result.roomId)
        expect(h.state(id, 'm.room.create')?.content.room_version).toBe('11')
        expect(h.state(result.roomId, 'm.room.create')?.content).toMatchObject({ room_version: '12', predecessor: { room_id: id } })
        expect(h.state(result.roomId, 'm.room.avatar')?.content.url).toBe('mxc://matrix.example/photo')
        await expect(h.update(id, 'room.upgrade', '12', true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
    })

    test.each(['room', 'space'] as const)('DT-10 %s leave only changes the current membership', async (kind) => {
        const h = harness()
        const child = await h.create('room')
        const id = await h.create(kind, kind === 'space' ? { 'space.childRoom': relation(child) } : {})
        const before = h.wire()
        await expect(h.update(id, 'membership.leave', null)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.wire()).toEqual(before)
        expect(await h.update(id, 'membership.leave', null, true)).toEqual({ roomId: id, navigation: 'left' })
        expect(h.state(id, 'm.room.member', actor)?.content.membership).toBe('leave')
        expect(h.state(child, 'm.room.member', actor)?.content.membership).toBe('join')
        expect(h.snapshot().joinedRoomIds).not.toContain(id)
        expect(h.snapshot().spaces.map(({ room_id }) => room_id)).not.toContain(id)
        await expect(h.update(id, 'membership.leave', null, true)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
    })

    test.each(specSurfaces)('DT-11 %s refuses the five deferred operations even through the facade', async (surface) => {
        const h = harness()
        const kind = surface.startsWith('room') ? 'room' : 'space'
        const roomId = surface.endsWith('detail') ? await h.create(kind) : undefined
        const before = h.wire()
        for (const capability of ['room.avatar.upload', 'membership.inviteThirdParty', 'room.retention', 'room.pinnedEvents', 'room.report']) {
            expect(capability in specSlots).toBe(true)
            await expect(h.send({ [capability]: 'test', ...(roomId === undefined ? { 'room.name': 'blocked' } : {}) }, { kind, roomId })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        }
        expect(h.wire()).toEqual(before)
    })

    test('UX-02/UX-04 stale and duplicate commits cannot write after another revision', async () => {
        let unblock!: () => void
        let delayed = false
        const h = harness({
            beforeMcrCommit: () =>
                delayed
                    ? new Promise<void>((resolve) => {
                          unblock = resolve
                      })
                    : Promise.resolve(),
        })
        const id = await h.create()
        delayed = true
        const stale = h.update(id, 'room.name', 'old')
        await h.service.setPresence('online')
        unblock()
        await expect(stale).rejects.toThrow('MCR_STALE')
        expect(h.state(id, 'm.room.name')?.content.name).toBe('MCR test')
    })

    test('UX-03 logout or an aborted route prevents a previously started write', async () => {
        let unblock!: () => void
        let delayed = false
        const h = harness({
            beforeMcrCommit: () =>
                delayed
                    ? new Promise<void>((resolve) => {
                          unblock = resolve
                      })
                    : Promise.resolve(),
        })
        const id = await h.create()
        delayed = true
        const input = h.intent({ 'room.name': 'pending' }, { kind: 'room', roomId: id })
        const controller = new AbortController()
        const pending = h.service.commitMcr!(input, undefined, controller.signal)
        controller.abort()
        unblock()
        await expect(pending).rejects.toThrow('MCR_STALE')
        const loggedOut = h.service.commitMcr!(input)
        await h.service.logout()
        unblock()
        await expect(loggedOut).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.snapshot().mcr).toBeUndefined()
    })

    test('UX-05 confirmation is consumed and cannot be borrowed or replayed', async () => {
        const h = harness()
        const id = await h.create()
        const input = h.intent({ 'membership.leave': null }, { kind: 'room', roomId: id })
        const token = h.service.confirmMcr!(input)
        const before = h.wire()
        await expect(h.service.commitMcr!({ ...input, values: { 'room.encryption': true } }, token)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.service.commitMcr!(input, token)).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.wire()).toEqual(before)
    })

    test('MU-07 inherited, forged confirmation and forged authorization cannot change wire state', async () => {
        const h = harness()
        const id = await h.create()
        const input = h.intent({ 'membership.leave': null }, { kind: 'room', roomId: id })
        const before = h.wire()
        await expect(h.service.commitMcr!({ ...input, values: Object.create({ 'membership.leave': null }) })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.service.commitMcr!(input, 'yes')).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        await expect(h.service.commitMcr!({ ...input, ...({ context: { confirmations: { 'membership.leave': 'yes' } } } as Partial<McrIntent>) })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.wire()).toEqual(before)
        rememberMutation('MU-07', { denied: ['inherited-value', 'fake-token', 'forged-context'] }, { unchangedWire: true })
    })

    test('DT-07 legacy mute delegates to the same Registry operation and cannot bypass deny', async () => {
        const input = mutableInput()
        const registry = new Registry({ ...input, allow: input.allow.filter((id) => id !== 'notification.roomPreferences'), deny: { ...input.deny, 'notification.roomPreferences': 'Injected personal preference restriction.' } })
        expect(registry.validateRegistry()).toEqual([])
        const h = harness({ registry })
        const id = await h.create()
        const before = h.wire()
        await expect(h.service.setRoomMuted(id, true)).rejects.toThrow('MCR_INVALID_OPERATION')
        expect(h.wire()).toEqual(before)
    })

    test('MU-10 unexpected operation scope fails before any state write', async () => {
        const input = mutableInput()
        const registry = new Registry({ ...input, operations: input.operations.map((operation) => (operation.id === 'room.detail/room.name' ? { ...operation, scope: 'media' } : operation)) })
        const h = harness({ registry })
        const id = await h.create()
        const before = h.wire()
        await expect(h.update(id, 'room.name', 'wrong scope')).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        expect(h.wire()).toEqual(before)
        rememberMutation('MU-10', { operation: 'room.detail/room.name', changedScope: 'media' }, { rejected: true, unchangedWire: true })
    })

    test('DT-12 missing state remains missing and context rejects a mismatched target', async () => {
        const h = harness()
        const id = await h.create()
        const snapshot = h.snapshot().mcr!
        expect(snapshot.rooms[id]?.values['room.type']).toBeNull()
        expect(snapshot.rooms[id]?.values['room.avatar']).toBeUndefined()
        expect(contextFor(snapshot, { kind: 'space', roomId: id })).toBeUndefined()
        expect(productionRegistry.evaluateCapability('room.type', contextFor(snapshot, { kind: 'room', roomId: id })!, 'room.detail').canExecute).toBe(false)
    })
})

describe('IA05 atomic membership batch', () => {
    const reason = 'reviewed by the moderator'
    test.each(['room', 'space'] as const)('%s binds confirmation and commits two members in one publication', async (kind) => {
        const h = harness()
        const roomId = await h.create(kind, { 'membership.invite': [peer, peerTwo] })
        const batch = (capabilityId: 'membership.kick' | 'membership.ban' | 'membership.unban'): McrMemberBatchIntent => {
            const { generation, revision } = h.snapshot().mcr!
            return { capabilityId, target: { roomId, kind }, generation, revision, targets: [peer, peerTwo].map((userId) => ({ userId, reason })) }
        }
        let publications = 0
        releases.push(
            h.service.subscribe(() => {
                publications++
            }),
        )
        for (const [capability, membership] of [
            ['membership.ban', 'ban'],
            ['membership.unban', 'leave'],
            ['membership.kick', 'leave'],
        ] as const) {
            if (capability === 'membership.kick') await h.update(roomId, 'membership.invite', [peer, peerTwo])
            const input = batch(capability)
            const previous = publications
            const token = h.service.confirmMcrMemberBatch!(input)
            expect(publications).toBe(previous)
            const result = await h.service.commitMcrMemberBatch!(input, token)
            expect(result.succeeded).toEqual([peer, peerTwo])
            expect(publications).toBe(previous + 1)
            for (const user of [peer, peerTwo]) {
                expect(h.state(roomId, 'm.room.member', user)?.content).toMatchObject({ membership, reason })
                expect(h.snapshot().mcr?.rooms[roomId]?.members[user]).toBe(membership)
            }
            await expect(h.service.commitMcrMemberBatch!(input, token)).rejects.toThrow('MCR_STALE')
        }
    })

    test('refuses duplicates, self, mixed scope, changed target, changed reason, stale revision and abort before any member write', async () => {
        const h = harness()
        const roomId = await h.create('room', { 'membership.invite': [peer, peerTwo] })
        const other = await h.create('space')
        const { generation, revision } = h.snapshot().mcr!
        const input: McrMemberBatchIntent = { capabilityId: 'membership.kick', target: { roomId, kind: 'room' }, targets: [{ userId: peer }, { userId: peerTwo, reason }], generation, revision }
        const before = structuredClone(h.wire())
        for (const changed of [
            [{ userId: peer }, { userId: peer }],
            [{ userId: peer }, { userId: actor }],
            [{ userId: peer }, { userId: '@not-invited:matrix.example' }],
        ]) {
            expect(() => h.service.confirmMcrMemberBatch!({ ...input, targets: changed })).toThrow('MCR_INVALID_OPERATION')
        }
        expect(() => h.service.confirmMcrMemberBatch!({ ...input, target: { roomId: other, kind: 'room' } })).toThrow('MCR_INVALID_OPERATION')
        for (const changed of [
            { ...input, targets: input.targets.slice(0, 1) },
            { ...input, targets: [{ userId: peer }, { userId: peerTwo, reason: 'changed' }] },
        ]) {
            const token = h.service.confirmMcrMemberBatch!(input)
            await expect(h.service.commitMcrMemberBatch!(changed, token)).rejects.toThrow('MCR_STALE')
            await expect(h.service.commitMcrMemberBatch!(input, token)).rejects.toThrow('MCR_STALE')
        }
        const aborted = h.service.confirmMcrMemberBatch!(input)
        await expect(h.service.commitMcrMemberBatch!(input, aborted, AbortSignal.abort())).rejects.toThrow('MCR_STALE')
        expect(h.wire()).toEqual(before)
        const stale = h.service.confirmMcrMemberBatch!(input)
        await h.update(roomId, 'room.topic', 'Changed independently')
        const changed = structuredClone(h.wire())
        await expect(h.service.commitMcrMemberBatch!(input, stale)).rejects.toThrow('MCR_STALE')
        expect(h.wire()).toEqual(changed)
    })
})

test('IA04 additional v12 creator protection and unknown membership project the same eligibility the writer enforces', async () => {
    const id = '!weekend:matrix.example'
    const h = harness({
        setupFixture({ sync }) {
            const events = sync.rooms.join[id]?.state?.events ?? []
            const created = events.find(({ type }) => type === 'm.room.create')!
            created.sender = actor
            created.content.room_version = '12'
            created.content.additional_creators = ['@xia:matrix.example']
            const unknown = events.find(({ state_key }) => state_key === '@lin:matrix.example')
            if (unknown) unknown.content.membership = 'future-state'
        },
    })
    const details = h.snapshot().mcr?.rooms[id]?.memberDetails ?? []
    const find = (id: string) => details.find((member) => member.id === id)
    expect(find(actor)?.authority).toEqual({ kind: 'creator' })
    expect(find(actor)?.actions['membership.kick']).toEqual({ status: 'no', reason: 'self' })
    expect(find('@xia:matrix.example')?.authority).toEqual({ kind: 'creator' })
    expect(find('@xia:matrix.example')?.actions['membership.ban']).toEqual({ status: 'no', reason: 'power' })
    expect(find('@lin:matrix.example')?.actions['membership.ban']).toEqual({ status: 'unknown', reason: 'unknown' })
    const before = structuredClone(h.wire())
    for (const member of ['@xia:matrix.example', '@lin:matrix.example']) {
        const intent = h.intent({ 'membership.ban': { userId: member } }, { kind: 'room', roomId: id })
        expect(() => h.service.confirmMcr!(intent)).toThrow('MCR_INVALID_OPERATION')
    }
    expect(h.wire()).toEqual(before)
})

test('IA05 concurrent submissions consume one batch token and publish once', async () => {
    const h = harness()
    const roomId = await h.create('space', { 'membership.invite': [peer, peerTwo] })
    const { generation, revision } = h.snapshot().mcr!
    const input: McrMemberBatchIntent = { capabilityId: 'membership.ban', target: { roomId, kind: 'space' }, targets: [{ userId: peer }, { userId: peerTwo }], generation, revision }
    const token = h.service.confirmMcrMemberBatch!(input)
    const result = await Promise.allSettled([h.service.commitMcrMemberBatch!(input, token), h.service.commitMcrMemberBatch!(input, token)])
    expect(result.map(({ status }) => status)).toEqual(['fulfilled', 'rejected'])
    expect(h.snapshot().mcr?.revision).toBe(revision + 1)
    expect(h.snapshot().mcr?.rooms[roomId]?.members).toMatchObject({ [peer]: 'ban', [peerTwo]: 'ban' })
})
