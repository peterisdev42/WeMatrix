import { mount } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { createPinia, disposePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { MatrixEvent } from 'matrix-js-sdk/lib/models/event.js'
import { RoomState } from 'matrix-js-sdk/lib/models/room-state.js'
import type { IStateEvent } from 'matrix-js-sdk'
import { createComposerDraft } from '@/composables/composer-draft'
import { selectRoomComposer, type ComposerMode } from '@/matrix/composer'
import { sampleRoomId } from '@/matrix/fixtures'
import { createMockMatrixService } from '@/matrix/mock-service'
import { ready, type RoomNoticeData } from '@/matrix/notices/data'
import { directDemoRoom, groupDemoRoom, replacementDemoRoom } from '@/matrix/notices/mock'
import { currentEventPermissions, megolm, outgoingEventType, pollResponse } from '@/matrix/room-state'
import type { MatrixSnapshot } from '@/matrix/service'
import { i18n } from '@/i18n'
import RoomPage from '@/pages/RoomPage.vue'
import { createAppRouter, roomLocation } from '@/router'
import { navigationKey } from '@/router/navigation'
import { createMatrixStore } from '@/stores/matrix'
import { noticeScenarios } from './fixtures/notice-scenarios'

const session = { user_id: '@demo:matrix.example', device_id: 'COMPOSER', baseUrl: 'https://matrix.example/' }
const piniaInstances: ReturnType<typeof createPinia>[] = []

function required<T>(value: T | undefined): T {
    if (value === undefined) throw new Error('Missing fixture')
    return value
}

function setup() {
    const service = createMockMatrixService(session)
    const send = vi.spyOn(service, 'sendMessage')
    const edit = vi.spyOn(service, 'editMessage')
    const forward = vi.spyOn(service, 'forwardMessage')
    const pinia = createPinia()
    piniaInstances.push(pinia)
    const matrix = createMatrixStore(() => service)(pinia)
    return { matrix, pinia, send, edit, forward, snapshot: () => required(matrix.snapshot) }
}

afterEach(() => {
    for (const pinia of piniaInstances.splice(0)) disposePinia(pinia)
    sessionStorage.clear()
    vi.restoreAllMocks()
})

function roomOf(snapshot: MatrixSnapshot, id: string) {
    return required(snapshot.noticeData?.rooms[id])
}

function updateRoom(snapshot: MatrixSnapshot, id: string, patch: Partial<RoomNoticeData>): MatrixSnapshot {
    const noticeData = required(snapshot.noticeData)
    return { ...snapshot, noticeData: { ...noticeData, rooms: { ...noticeData.rooms, [id]: { ...roomOf(snapshot, id), ...patch } } } }
}

const H = [30, 33, 34, 35, 36, 37, 39, 40, 41]
const D = [2, 18, 19]
const initialModes = new Map<number, ComposerMode>([...H.map((id) => [id, 'hidden'] as const), ...D.map((id) => [id, 'draft-only'] as const)])
const scenarios = noticeScenarios.slice(0, 42).map(([id, scope, scenario]) => ({
    id,
    scope,
    scenario,
    room: scope === 'direct' ? directDemoRoom : groupDemoRoom,
    expected: initialModes.get(id) ?? 'ready',
}))

describe('composer decisions on the existing demo facts', () => {
    it.each(scenarios)('C02 $id $scope $scenario → $expected', ({ scope, scenario, room, expected }) => {
        const { matrix } = setup()
        matrix.setNoticeScenario(scope, scenario)
        expect(matrix.composerFor(room)).toMatchObject({ mode: expected, canSendMessage: expected === 'ready', canEditDraft: expected !== 'hidden' })
    })

    it.each([
        ['account', 'own-identity-changed', directDemoRoom],
        ['direct', 'identity-changed', directDemoRoom],
        ['direct', 'verification-lost', directDemoRoom],
        ['group', 'members-changed', groupDemoRoom],
    ] as const)('C22–C25: %s %s only blocks with a separate outbound fact', (scope, scenario, id) => {
        const { matrix, snapshot } = setup()
        matrix.setNoticeScenario(scope, scenario)
        expect(matrix.composerFor(id).mode).toBe('ready')
        const current = snapshot()
        const outbound = required(roomOf(current, id).outbound)
        expect(selectRoomComposer(updateRoom(current, id, { outbound: { ...outbound, trust: 'unknown' } }), id).mode).toBe('draft-only')
        expect(selectRoomComposer(updateRoom(current, id, { outbound: { ...outbound, trust: 'blocked' } }), id)).toMatchObject({ mode: 'draft-only', primaryReason: 'TRUST_POLICY_BLOCKED' })
    })

    it('C03–C05, C20: hides missing membership and retains an editor while joined state loads', () => {
        const { snapshot } = setup()
        const current = snapshot()
        expect(selectRoomComposer(current, '!missing').mode).toBe('hidden')
        const space = required(current.spaces[0])
        expect(selectRoomComposer(current, space.room_id).mode).toBe('hidden')
        const preview = required(current.directory[0])
        expect(selectRoomComposer(current, preview.room_id).mode).toBe('hidden')
        const absent = updateRoom(current, groupDemoRoom, { membership: undefined })
        expect(selectRoomComposer(absent, groupDemoRoom).primaryReason).toBe('MEMBERSHIP_UNKNOWN')
        const pending = updateRoom(current, groupDemoRoom, { maySend: { status: 'loading' }, cryptoEncryption: { status: 'loading' } })
        expect(selectRoomComposer(pending, groupDemoRoom)).toMatchObject({ mode: 'draft-only', canEditDraft: true })
    })

    it('C06–C08: uses membership instead of the join request or leave reason', async () => {
        const { matrix, snapshot } = setup()
        for (const scenario of ['knock', 'left', 'kicked', 'banned', 'membership-unknown', 'invite-revoked', 'knock-rejected', 'invited']) {
            matrix.setNoticeScenario('group', scenario)
            expect(matrix.composerFor(groupDemoRoom).mode).toBe('hidden')
        }
        const invited = snapshot()
        await required(matrix.joinFromNotice)(groupDemoRoom)
        expect(selectRoomComposer(invited, groupDemoRoom).mode).toBe('hidden')
        expect(matrix.composerFor(groupDemoRoom).mode).toBe('ready')
    })

    it('C10–C12, C17–C21, C27–C32, C46: resolves independent causes in precedence order', () => {
        const { snapshot } = setup()
        const current = snapshot()
        const id = directDemoRoom
        const outbound = required(roomOf(current, id).outbound)
        const evaluate = (patch: Partial<RoomNoticeData>, offline = false) => selectRoomComposer(updateRoom(current, id, patch), id, { offline })
        expect(evaluate({ outbound: { ...outbound, leaving: true } }).primaryReason).toBe('LEAVING')
        expect(evaluate({ maySend: ready(false) }, true)).toMatchObject({ mode: 'hidden', reasons: ['MESSAGE_PERMISSION_DENIED', 'OFFLINE'] })
        expect(evaluate({ tombstone: { body: '', replacement_room: id } }).mode).toBe('ready')
        expect(evaluate({ tombstone: { body: '', replacement_room: replacementDemoRoom } }).primaryReason).toBe('ROOM_UPGRADED')
        expect(evaluate({ membership: KnownMembership.Ban, tombstone: { body: '', replacement_room: replacementDemoRoom }, encryption: { algorithm: 'other' } }).primaryReason).toBe('MEMBERSHIP_NOT_JOINED')
        expect(evaluate({ encryption: { algorithm: 'other' } }).primaryReason).toBe('ROOM_ENCRYPTION_UNSUPPORTED')
        expect(evaluate({ encryption: { algorithm: megolm }, outbound: { ...outbound, crypto: 'blocked' } }).primaryReason).toBe('OUTBOUND_CRYPTO_UNAVAILABLE')
        const plain = evaluate({ encryption: undefined, hasEncryptionStateEvent: ready(false), cryptoEncryption: ready(false), outbound: { ...outbound, crypto: 'blocked' } })
        expect(plain.mode).toBe('ready')
        expect(evaluate({ outbound: { ...outbound, service: 'blocked' } }).primaryReason).toBe('SERVICE_SEND_BLOCKED')
        expect(evaluate({ outbound: { ...outbound, sendBackoff: true } }).primaryReason).toBe('SEND_BACKOFF')
        expect(evaluate({ outbound: { ...outbound, draftStorage: 'blocked' } })).toMatchObject({ mode: 'draft-only', canEditDraft: false })
        const noticeData = required(current.noticeData)
        expect(selectRoomComposer({ ...current, noticeData: { ...noticeData, account: { ...noticeData.account, sessionBlocked: true } } }, id).primaryReason).toBe('SESSION_BLOCKED')
    })

    it('C13–C16: projects SDK event authorization, including a v12 creator outside the users map', () => {
        const id = groupDemoRoom
        const alice = '@alice:matrix.example'
        const creator = '@creator:matrix.example'
        const events: IStateEvent[] = [{ room_id: id, event_id: '$create', origin_server_ts: 0, type: EventType.RoomCreate, state_key: '', sender: creator, content: { room_version: '12' } }, { room_id: id, event_id: '$levels', origin_server_ts: 1, type: EventType.RoomPowerLevels, state_key: '', sender: creator, content: { events_default: 50, users: {}, users_default: 0, events: { [EventType.RoomMessage]: 0, [EventType.RoomMessageEncrypted]: 50, [pollResponse]: 60 } } }, ...[alice, creator].map((sender, index) => ({ room_id: id, event_id: `$join-${index}`, origin_server_ts: 2, type: EventType.RoomMember, state_key: sender, sender, content: { membership: KnownMembership.Join } }))]
        const regular = currentEventPermissions(events, alice)
        const privileged = currentEventPermissions(events, creator)
        expect(regular.canSend(outgoingEventType(EventType.RoomMessage, false))).toBe(true)
        expect(regular.canSend(outgoingEventType(EventType.RoomMessage, true))).toBe(false)
        expect(regular.canSend(pollResponse)).toBe(false)
        expect(privileged.canSend(EventType.RoomMessageEncrypted)).toBe(true)
        expect(outgoingEventType(EventType.Reaction, true)).toBe(EventType.Reaction)
        const sdk = new RoomState(id)
        sdk.setStateEvents(events.map((event) => new MatrixEvent(event)))
        for (const user of [alice, creator]) {
            const projected = currentEventPermissions(events, user)
            for (const type of [EventType.RoomMessage, EventType.RoomMessageEncrypted, pollResponse]) {
                expect(projected.canSend(type)).toBe(sdk.maySendEvent(type, user))
            }
        }
    })

    it('C26: dismissal does not affect readiness', () => {
        const { matrix } = setup()
        matrix.setNoticeScenario('group', 'public-unencrypted')
        matrix.dismiss(required(matrix.noticesFor(groupDemoRoom)[0]))
        matrix.setNoticeScenario('account', 'server-notice')
        matrix.dismiss(required(matrix.noticesFor()[0]))
        expect(matrix.composerFor(groupDemoRoom).mode).toBe('ready')
    })
})

describe('final send guard and in-memory drafts', () => {
    const message = { kind: 'text', body: 'local draft' } as const

    it('C34, C36–C40: blocks direct sends, edits, forwards and deferred media before service dispatch', async () => {
        const { matrix, send, edit, forward } = setup()
        const original = required(matrix.timeline(sampleRoomId).find(({ kind }) => kind === 'text'))
        expect(await matrix.sendMessage(groupDemoRoom, message, { threadRoot: '$missing' })).toMatchObject({ ok: false })
        expect(await matrix.editText(groupDemoRoom, '$missing', 'edit')).toMatchObject({ ok: false })
        matrix.setNoticeScenario('account', 'multiple')
        const file = new File(['draft'], 'draft.txt', { type: 'text/plain' })
        const prepared = Promise.resolve().then(() => matrix.sendMessage(groupDemoRoom, { kind: 'file', file }))
        expect(await prepared).toMatchObject({ ok: false })
        matrix.setNoticeScenario('account', 'normal')
        matrix.setNoticeScenario('group', 'upgraded')
        expect(await matrix.sendMessage(groupDemoRoom, message)).toMatchObject({ ok: false })
        expect(await matrix.forwardMessage(sampleRoomId, groupDemoRoom, original.id)).toMatchObject({ ok: false })
        expect(send).not.toHaveBeenCalled()
        expect(edit).not.toHaveBeenCalled()
        expect(forward).not.toHaveBeenCalled()
        expect(await matrix.sendMessage(replacementDemoRoom, message)).toMatchObject({ ok: true })
        expect(send).toHaveBeenCalledOnce()
    })

    it('C38, C42: discards a prepared message when login generation changes before dispatch', async () => {
        const { matrix, send } = setup()
        const old = matrix.composerSession
        await matrix.signOut()
        await matrix.signIn({
            baseUrl: session.baseUrl,
            request: { type: 'm.login.password', identifier: { type: 'm.id.user', user: session.user_id }, password: 'demo' },
        })
        expect(await matrix.sendMessage(groupDemoRoom, message, undefined, old)).toMatchObject({ ok: false })
        expect(send).not.toHaveBeenCalled()
        expect(matrix.composerFor(groupDemoRoom).mode).toBe('ready')
    })

    it('C11, C41, C44–C45: unmounts the room composer on revocation and restores its local draft', async () => {
        const { matrix, pinia, send } = setup()
        const navigation = createAppRouter(pinia, createMemoryHistory())
        await navigation.router.push(roomLocation(groupDemoRoom))
        const room = mount(RoomPage, {
            props: { roomId: groupDemoRoom },
            global: { plugins: [pinia, i18n, navigation.router], provide: { [navigationKey]: navigation } },
        })
        try {
            const editor = () => room.find('textarea[name="message"]')
            const original = room.get('textarea[name="message"]')
            await original.setValue('keep this draft')
            matrix.setNoticeScenario('account', 'multiple')
            await room.vm.$nextTick()
            expect(editor().element).toBe(original.element)
            await room.get('textarea[name="message"]').trigger('keydown.enter')
            expect(send).not.toHaveBeenCalled()

            matrix.setNoticeScenario('group', 'read-only')
            await room.vm.$nextTick()
            expect(editor().exists()).toBe(false)
            expect(room.find('.page-shell__footer').exists()).toBe(false)
            matrix.setNoticeScenario('group', 'normal')
            matrix.setNoticeScenario('account', 'normal')
            await room.vm.$nextTick()
            expect(room.get<HTMLTextAreaElement>('textarea[name="message"]').element.value).toBe('keep this draft')
            expect(send).not.toHaveBeenCalled()
        } finally {
            room.unmount()
        }
    })

    it('C41: only clears the exact submitted draft revision', () => {
        const draft = createComposerDraft()
        draft.setText('draft')
        const old = draft.revision
        draft.setText('edited')
        draft.setText('draft')
        draft.clearText(old)
        expect(draft.text).toBe('draft')
        draft.clearText(draft.revision)
        expect(draft.text).toBe('')
    })
})
