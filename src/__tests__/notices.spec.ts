import { createPinia, disposePinia } from 'pinia'
import { effectScope, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { JoinRule } from 'matrix-js-sdk/lib/@types/partials.js'
import { UserVerificationStatus } from 'matrix-js-sdk/lib/crypto-api/index.js'
import { createMockMatrixService } from '@/matrix/mock-service'
import { normalizeUserTrust, QUERY_FAILURE_GRACE_MS, ready, STARTUP_GRACE_MS, valueOf, type IdentityStatus, type MatrixNoticeData, type Read, type RoomNoticeData } from '@/matrix/notices/data'
import { accountScenarios, directDemoRoom, directScenarios, groupDemoRoom, groupScenarios } from '@/matrix/notices/mock'
import { policies, type Notice } from '@/matrix/notices/model'
import { activeServerNotices, resolveAccountNotices, resolveRoomNotices } from '@/matrix/notices/resolve'
import { orderNotices, selectRoomNotices } from '@/matrix/notices/select'
import { noticeText } from '@/matrix/notices/text'
import { createMatrixStore } from '@/stores/matrix'
import { createNoticeStore } from '@/stores/notices'
import { setLocale } from '@/i18n'
import zhCN from '@/i18n/zh-CN.json'
import enUS from '@/i18n/en-US.json'
import { noticeScenarios } from './fixtures/notice-scenarios'

const session = { user_id: '@demo:matrix.example', device_id: 'DEMO', baseUrl: 'https://matrix.example/' }
const piniaInstances: ReturnType<typeof createPinia>[] = []
const scopes: ReturnType<typeof effectScope>[] = []
const peer = '@xia:matrix.example'
const codes = (notices: Notice[]) => notices.map(({ type }) => type)

function requireValue<T>(value?: T): T {
    if (value === undefined) throw new Error('Expected fixture value')
    return value
}

function setup() {
    const pinia = createPinia()
    piniaInstances.push(pinia)
    const matrix = createMatrixStore(() => createMockMatrixService(session))(pinia)
    return { matrix, data: () => requireValue(matrix.snapshot?.noticeData) }
}

function fixtureRoom(data: MatrixNoticeData, roomId: string) {
    return requireValue(data.rooms[roomId])
}

function withRoom(data: MatrixNoticeData, roomId: string, patch: Partial<RoomNoticeData>): MatrixNoticeData {
    return { ...data, rooms: { ...data.rooms, [roomId]: { ...fixtureRoom(data, roomId), ...patch } } }
}

function snapshotStore(snapshot: MatrixNoticeData) {
    const current = shallowRef(snapshot)
    const scope = effectScope()
    scopes.push(scope)
    return { current, notices: requireValue(scope.run(() => createNoticeStore(() => current.value))) }
}

beforeEach(() => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
    })
})

afterEach(() => {
    for (const pinia of piniaInstances.splice(0)) disposePinia(pinia)
    for (const scope of scopes.splice(0)) scope.stop()
    sessionStorage.clear()
    setLocale('zh-CN')
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('T01: notice demo fixtures', () => {
    it.each(noticeScenarios.map(([id, scope, scenario, type, theme, message, action, dismiss]) => ({ id, scope, scenario, type, theme, message, action, dismiss })))('$id $scope $scenario', ({ scope, scenario, type, theme, message, action, dismiss }) => {
        const { matrix } = setup()
        matrix.setNoticeScenario(scope, scenario)
        const roomId = scope === 'account' ? undefined : scope === 'direct' ? directDemoRoom : groupDemoRoom
        const visible = matrix.noticesFor(roomId)
        const notice = visible[0]
        expect(notice?.type ?? null).toBe(type)
        expect(notice?.theme).toBe(theme)
        expect(notice?.dismissPolicy).toBe(type ? (dismiss ?? 'never') : undefined)
        expect(notice?.action?.kind).toBe(action)
        expect(notice && noticeText(notice)).toBe(message)
    })

    it.each([zhCN, enUS])('has messages for every rule and demo in each locale', (messages) => {
        expect(Object.keys(messages.notices.messages).sort()).toEqual(Object.keys(policies).sort())
        expect(Object.keys(messages.notices.mock.scenarios).sort()).toEqual([...new Set([...accountScenarios, ...directScenarios, ...groupScenarios])].sort())
    })

    it('formats aggregate counts and pluralizes using the active locale', () => {
        const { matrix } = setup()
        setLocale('en-US')
        matrix.setNoticeScenario('group', 'single-verification-lost')
        expect(noticeText(requireValue(matrix.noticesFor(groupDemoRoom)[0]))).toContain('1 member’s')
        matrix.setNoticeScenario('group', 'members-changed')
        expect(noticeText(requireValue(matrix.noticesFor(groupDemoRoom)[0]))).toContain('2 members’')
    })
})

describe('fact transitions and selectors', () => {
    it('T02–T03: waits during startup and distinguishes missing device status from an unverified device', () => {
        vi.useFakeTimers()
        const { data } = setup()
        const snapshot = data()
        const startedAt = Date.now()
        const starting = { ...snapshot, account: { ...snapshot.account, startedAt, device: { status: 'loading' } as const, backup: { info: { status: 'loading' } as const } } }
        const { current, notices } = snapshotStore(starting)
        expect(notices.noticesFor()).toEqual([])
        current.value = snapshot
        expect(notices.noticesFor()).toEqual([])
        current.value = { ...snapshot, account: { ...snapshot.account, startedAt, device: ready('unknown') } }
        expect(notices.noticesFor()).toEqual([])
        vi.advanceTimersByTime(STARTUP_GRACE_MS)
        expect(codes(notices.noticesFor())).toEqual(['DEVICE_VERIFICATION_UNKNOWN'])
        current.value = { ...current.value, account: { ...current.value.account, device: ready('unverified') } }
        expect(codes(notices.noticesFor())).toEqual(['DEVICE_UNVERIFIED'])
        current.value = snapshot
        expect(notices.noticesFor()).toEqual([])
    })

    it('T04–T05, T39: debounces failures, keeps confirmed risks and separates absence from failed reads', () => {
        vi.useFakeTimers()
        const { data, matrix } = setup()
        matrix.setNoticeScenario('account', 'backup-untrusted')
        const previous = data()
        const info = requireValue(valueOf(previous.account.backup?.info))
        const since = Date.now()
        const { notices, current } = snapshotStore(previous)
        const setInfo = (read: NonNullable<MatrixNoticeData['account']['backup']>['info'], absenceConfirmed = false) => {
            current.value = { ...previous, account: { ...previous.account, backup: { ...previous.account.backup, info: read, absenceConfirmed } } }
        }
        const stale = { status: 'stale', value: info, observedAt: since, failure: { reason: 'query', since, attempts: 1 } } as const
        setInfo(stale)
        vi.advanceTimersByTime(QUERY_FAILURE_GRACE_MS - 1)
        setInfo({ ...stale, failure: { ...stale.failure, attempts: 2 } })
        expect(codes(notices.noticesFor())).toEqual(['BACKUP_UNTRUSTED', 'BACKUP_KEY_MISSING'])
        vi.advanceTimersByTime(1)
        expect(codes(notices.noticesFor())).toContain('BACKUP_QUERY_FAILED')
        expect(notices.noticesFor()[0]?.type).toBe('BACKUP_UNTRUSTED')
        setInfo(ready(null))
        expect(notices.noticesFor()).toEqual([])
        setInfo(ready(null), true)
        expect(codes(notices.noticesFor())).toEqual(['BACKUP_MISSING'])
        matrix.setNoticeScenario('account', 'normal')
        current.value = data()
        expect(notices.noticesFor()).toEqual([])
    })

    it('T06–T09: maps real SDK trust flags in their specified order', () => {
        const { data } = setup()
        const snapshot = data()
        const read = (status: Read<IdentityStatus>) => codes(resolveRoomNotices(withRoom(snapshot, directDemoRoom, { identities: { [peer]: status } }), directDemoRoom, Date.now()))
        expect(read({ status: 'loading' })).toEqual([])
        expect(read(ready('unknown'))).toEqual(['DM_IDENTITY_UNKNOWN'])
        expect(read(ready('unverified'))).toEqual(['DM_IDENTITY_UNVERIFIED'])
        expect(read(ready('verified'))).toEqual([])
        expect(normalizeUserTrust(new UserVerificationStatus(false, true, true, true))).toBe('lost')
        expect(normalizeUserTrust(new UserVerificationStatus(false, false, true, true))).toBe('changed')
        expect(normalizeUserTrust(new UserVerificationStatus(false, false, true, false))).toBe('unverified')
        expect(normalizeUserTrust(new UserVerificationStatus(true, true, true, true))).toBe('verified')
        expect(normalizeUserTrust(new UserVerificationStatus(true, false, false, false))).toBeUndefined()
    })

    it('T10–T13, T38: aggregates only current joined members and reveals the next independent issue', () => {
        const { data } = setup()
        const snapshot = data()
        const member = requireValue(Object.values(valueOf(fixtureRoom(snapshot, groupDemoRoom).members) ?? {})[0])
        const users = Array.from({ length: 300 }, (_, index) => `@member${index}:matrix.example`)
        const identities: Record<string, Read<IdentityStatus>> = Object.fromEntries(users.map((id) => [id, ready('unverified')]))
        const groups = withRoom(snapshot, groupDemoRoom, {
            members: ready(Object.fromEntries(users.map((id) => [id, { ...member, state_key: id, content: { membership: KnownMembership.Join } }]))),
            encryptionTargets: ready([...users, ...users]),
            identities,
        })
        const roomNotices = (input: MatrixNoticeData) => orderNotices(resolveRoomNotices(input, groupDemoRoom, Date.now()))
        expect(roomNotices(groups)).toEqual([])
        const lost = users.slice(0, 2)
        const changed = users.slice(2, 5)
        for (const id of lost) identities[id] = ready('lost')
        for (const id of changed) identities[id] = ready('changed')
        expect(roomNotices(groups)).toMatchObject([
            { type: 'ROOM_IDENTITY_VERIFICATION_LOST', userIds: lost, message: { params: { count: 2 } } },
            { type: 'ROOM_IDENTITY_CHANGED', userIds: changed, message: { params: { count: 3 } } },
        ])
        for (const id of lost) identities[id] = ready('verified')
        expect(roomNotices(groups)).toMatchObject([{ type: 'ROOM_IDENTITY_CHANGED', userIds: changed }])
        const [left] = changed
        const members = { ...valueOf(fixtureRoom(groups, groupDemoRoom).members) }
        delete members[requireValue(left)]
        expect(roomNotices(withRoom(groups, groupDemoRoom, { members: ready(members) }))).toMatchObject([{ userIds: changed.slice(1) }])
        expect(resolveRoomNotices(groups, directDemoRoom, Date.now())).toEqual([])
    })

    it('T14–T15: separates loading, unsupported encryption and spaces', () => {
        const { data, matrix } = setup()
        matrix.setNoticeScenario('group', 'public-unencrypted')
        const snapshot = data()
        const read = (patch: Partial<RoomNoticeData>) => codes(resolveRoomNotices(withRoom(snapshot, groupDemoRoom, patch), groupDemoRoom, Date.now()))
        expect(read({ isSpace: true })).toEqual([])
        expect(read({ cryptoEncryption: { status: 'loading' } })).toEqual([])
        expect(read({ joinRule: undefined })).toEqual(['ROOM_UNENCRYPTED_PRIVATE'])
        expect(read({ hasEncryptionStateEvent: ready(true) })).toEqual(['ROOM_ENCRYPTION_UNSUPPORTED'])
    })

    it('T16: persists a public dismissal through a reload and expires it on confirmed change', () => {
        const { data, matrix } = setup()
        matrix.setNoticeScenario('group', 'public-unencrypted')
        const snapshot = data()
        matrix.dismiss(requireValue(matrix.noticesFor(groupDemoRoom)[0]))
        const reload = snapshotStore({ ...snapshot, account: { ...snapshot.account, sessionId: 'reload' } })
        expect(reload.notices.noticesFor(groupDemoRoom)).toEqual([])
        reload.current.value = withRoom(snapshot, groupDemoRoom, { cryptoEncryption: { status: 'loading' } })
        reload.current.value = snapshot
        expect(reload.notices.noticesFor(groupDemoRoom)).toEqual([])
        reload.current.value = withRoom(snapshot, groupDemoRoom, { joinRule: JoinRule.Invite })
        expect(codes(reload.notices.noticesFor(groupDemoRoom))).toEqual(['ROOM_UNENCRYPTED_PRIVATE'])
        reload.current.value = snapshot
        expect(codes(reload.notices.noticesFor(groupDemoRoom))).toEqual(['ROOM_UNENCRYPTED_PUBLIC'])
    })

    it('T17, T22: dismisses each announcement within its login, while Member Errors stay in Room', () => {
        const { matrix, data } = setup()
        matrix.setNoticeScenario('account', 'server-notice')
        matrix.setNoticeScenario('group', 'members-changed')
        const notice = requireValue(matrix.noticesFor()[0])
        expect(notice.type).toBe('SERVER_ANNOUNCEMENT')
        expect(matrix.noticesFor(groupDemoRoom)[0]).toMatchObject({
            type: 'ROOM_IDENTITY_VERIFICATION_LOST',
            userIds: ['@lin:matrix.example', '@zhou:matrix.example'],
        })
        matrix.dismiss(notice)
        expect(matrix.noticesFor()).toEqual([])
        const snapshot = data()
        const taggedRoom = requireValue(snapshot.account.serverRooms[0])
        const event = requireValue(taggedRoom.events.find(({ event_id }) => event_id === '$server-general'))
        const successor = { ...event, event_id: '$new', origin_server_ts: event.origin_server_ts + 1 }
        const serverRooms = [{ ...taggedRoom, events: [...taggedRoom.events, successor], pinned: { pinned: [event.event_id, successor.event_id] } }]
        const { notices } = snapshotStore({ ...snapshot, account: { ...snapshot.account, serverRooms } })
        expect(notices.noticesFor()[0]?.action).toMatchObject({ eventId: '$new' })
        matrix.setNoticeScenario('account', 'server-unpinned')
        matrix.setNoticeScenario('account', 'server-notice')
        expect(matrix.noticesFor()).toHaveLength(1)
        matrix.setNoticeScenario('account', 'server-redacted')
        expect(matrix.noticesFor()).toEqual([])
    })

    it('validates server notice event scope, pins, tag, shape and redaction', () => {
        const { data, matrix } = setup()
        matrix.setNoticeScenario('account', 'server-limit')
        const room = requireValue(data().account.serverRooms[0])
        const event = requireValue(room.events.find(({ event_id }) => event_id === '$server'))
        expect(activeServerNotices(room)).toHaveLength(1)
        for (const invalid of [
            { ...room, tags: {} },
            { ...room, membership: KnownMembership.Leave },
            { ...room, events: [{ ...event, redacted: true }] },
            { ...room, events: [{ ...event, room_id: '!other' }] },
            { ...room, events: [{ ...event, content: { ...event.content, admin_contact: undefined } }] },
            { ...room, events: [{ ...event, state_key: '' }] },
        ])
            expect(activeServerNotices(invalid)).toEqual([])
    })

    it('T18–T24: keeps independent account candidates and propagates only room-relevant issues', () => {
        const { data, matrix } = setup()
        matrix.setNoticeScenario('account', 'backup-untrusted')
        expect(codes(matrix.noticesFor())).toEqual(['BACKUP_UNTRUSTED', 'BACKUP_KEY_MISSING'])
        const untrusted = data().account
        expect(codes(resolveAccountNotices({ ...untrusted, backup: { ...requireValue(untrusted.backup), inactiveBecauseUntrusted: false } }, Date.now()))).toContain('BACKUP_DISABLED')
        matrix.setNoticeScenario('account', 'storage-missing')
        expect(matrix.noticesFor(groupDemoRoom)).toEqual([])
        const account = { ...data().account, backup: { info: ready(null), absenceConfirmed: true } }
        expect(codes(orderNotices(resolveAccountNotices(account, Date.now())))).toEqual(['SECRET_STORAGE_MISSING', 'BACKUP_MISSING'])
        matrix.setNoticeScenario('account', 'capacity-and-identity')
        expect(codes(matrix.noticesFor()).slice(0, 2)).toEqual(['OWN_IDENTITY_VERIFICATION_LOST', 'CROSS_SIGNING_NOT_READY'])
        expect(matrix.noticesFor(directDemoRoom)[0]?.type).toBe('OWN_IDENTITY_VERIFICATION_LOST')
        matrix.setNoticeScenario('direct', 'unencrypted')
        expect(codes(matrix.noticesFor(directDemoRoom))).toEqual(['ROOM_UNENCRYPTED_PRIVATE'])
        matrix.setNoticeScenario('account', 'multiple')
        const snapshot = data()
        const service = requireValue(snapshot.account.serviceLimit)
        const impacted = { ...snapshot, account: { ...snapshot.account, serviceLimit: { ...service, affectedRoomIds: [groupDemoRoom] } } }
        expect(matrix.noticesFor()[0]?.type).toBe('SERVER_USAGE_LIMIT')
        expect(codes(matrix.noticesFor())).toContain('OWN_IDENTITY_VERIFICATION_LOST')
        const cleared = { ...snapshot.account, serverRooms: [], startedAt: Date.now() }
        expect(orderNotices(resolveAccountNotices(cleared, Date.now()))[0]?.type).toBe('OWN_IDENTITY_VERIFICATION_LOST')
        expect(orderNotices(resolveRoomNotices(impacted, groupDemoRoom, Date.now()))[0]?.type).toBe('ROOM_SERVICE_BLOCKED')
    })

    it('T25–T29: filters by membership, migration and definite peer participation', () => {
        const { data, matrix } = setup()
        matrix.setNoticeScenario('group', 'group-identity-changed')
        const snapshot = data()
        const withUpgrade = withRoom(snapshot, groupDemoRoom, { tombstone: { body: '', replacement_room: '!replacement' }, maySend: ready(false) })
        expect(codes(selectRoomNotices(orderNotices(resolveRoomNotices(withUpgrade, groupDemoRoom, Date.now()))))).toEqual(['ROOM_UPGRADED'])
        expect(codes(resolveRoomNotices(withRoom(withUpgrade, groupDemoRoom, { membership: KnownMembership.Ban }), groupDemoRoom, Date.now()))).toEqual(['ROOM_BANNED'])
        expect(codes(resolveRoomNotices(withRoom(snapshot, groupDemoRoom, { membership: KnownMembership.Leave }), groupDemoRoom, Date.now()))).toEqual(['ROOM_NOT_JOINED'])
        for (const scenario of ['peer-invited', 'peer-left']) {
            matrix.setNoticeScenario('direct', scenario)
            expect(matrix.noticesFor(directDemoRoom)).toHaveLength(1)
            expect(matrix.canSend(directDemoRoom)).toBe(true)
        }
    })

    it('T30: returns a stable order and candidate identity across repeated snapshots', () => {
        const { matrix } = setup()
        matrix.setNoticeScenario('account', 'multiple')
        const first = matrix.noticesFor()
        expect(orderNotices([...first].reverse(), first)).toEqual(first)
        matrix.setNoticeScenario('account', 'multiple')
        expect(matrix.noticesFor().map(({ id }) => id)).toEqual(first.map(({ id }) => id))
    })

    it('T31–T32: serializes operations and rejects stale notices after relogin', async () => {
        const { matrix } = setup()
        matrix.setNoticeScenario('account', 'backup-query-failed')
        const retry = requireValue(matrix.noticesFor()[0])
        const failure = await matrix.runNoticeAction(retry.id, () => Promise.reject(new Error('retry failed')))
        expect(failure).toMatchObject({ ok: false })
        expect(matrix.noticesFor()[0]?.id).toBe(retry.id)
        const operation = vi.fn<() => Promise<void>>(requireValue(matrix.retryBackup))
        const first = matrix.runNoticeAction(retry.id, operation)
        await matrix.runNoticeAction(retry.id, operation)
        expect(await first).toMatchObject({ ok: true })
        expect(operation).toHaveBeenCalledTimes(1)
        expect(matrix.noticesFor()).toEqual([])
        matrix.setNoticeScenario('account', 'server-notice')
        const old = requireValue(matrix.noticesFor()[0])
        await matrix.signOut()
        await matrix.signIn({
            baseUrl: session.baseUrl,
            request: { type: 'm.login.password', identifier: { type: 'm.id.user', user: session.user_id }, password: 'demo' },
        })
        matrix.setNoticeScenario('account', 'server-notice')
        expect(matrix.isCurrentNotice(old)).toBe(false)
        expect(matrix.noticesFor()[0]?.id).not.toBe(old.id)
    })

    it('T33: a message operation failure stays local', async () => {
        const { matrix } = setup()
        expect(await matrix.editText(groupDemoRoom, '$missing', 'edited')).toMatchObject({ ok: false })
        expect(matrix.noticesFor(groupDemoRoom)).toEqual([])
        expect(matrix.noticesFor()).toEqual([])
    })
})
