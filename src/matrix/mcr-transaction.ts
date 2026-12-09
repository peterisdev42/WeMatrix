import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { JoinRule } from 'matrix-js-sdk/lib/@types/partials.js'
import type { AccountDataEvents, IJoinedRoom, IStateEvent, StateEvents } from 'matrix-js-sdk'
import type { Json, Registry, StateEvent } from '@/mcr'
import type { McrIntent, McrSnapshot, McrMemberBatchIntent } from '@/mcr-ui/model'
import { t } from '@/i18n'
import type { makeFixtures } from './fixtures'
import { evaluateIntent, prepareMcrCreation, prepareMcrDetail, prepareMcrMemberBatch, type PlannedWrite } from './mcr-execution'
import { mockMcrServer, roomMembers, singleton, wireContent } from './mcr-state'

type Direct = AccountDataEvents[EventType.Direct]
interface MockRoomPorts {
    currentMcr(): McrSnapshot
    nextMcrRoomId(kind: string): string
    fixture(): ReturnType<typeof makeFixtures>
    room(id: string): IJoinedRoom | undefined
    roomState(id: string): readonly IStateEvent[]
    state<K extends keyof StateEvents>(room: IJoinedRoom | undefined, type: K): StateEvents[K] | undefined
    stamp(id: string): { room_id: string; event_id: string; sender: string; origin_server_ts: number }
    setState(event: IStateEvent): void
    setMuted(id: string, muted: boolean): void
    directAccount(): { event: { content: unknown }; content: Direct }
    insertRoom(id: string, room: ReturnType<ReturnType<typeof makeFixtures>['createdRoom']>): void
    publish(): void
}

function isJsonValue(value: unknown): boolean {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
    if (typeof value === 'number') return Number.isFinite(value)
    if (Array.isArray(value)) return Array.from(value).every(isJsonValue)
    return typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype && Object.values(value).every(isJsonValue)
}

export function refreshMcrMemberSummary(data: IJoinedRoom, actor: string) {
    const members = roomMembers(data.state?.events ?? [])
    const joined = Object.entries(members).filter(([, status]) => status === 'join')
    data.summary['m.joined_member_count'] = joined.length
    data.summary['m.heroes'] = joined.map(([member]) => member).filter((member) => member !== actor)
}

export function createMcrTransaction(registry: Registry, ports: MockRoomPorts, beforeMcrCommit?: () => Promise<void>) {
    const { currentMcr, nextMcrRoomId, publish, room, roomState, setMuted, setState, state } = ports
    const confirmations = new Map<string, string>()

    function ensureAliasFree(id: string, alias: string) {
        if (!alias.endsWith(`:${mockMcrServer.name}`) || Object.keys(ports.fixture().sync.rooms.join).some((other) => other !== id && state(room(other), EventType.RoomCanonicalAlias)?.alias === alias) || ports.fixture().directory.some((entry) => entry.room_id !== id && entry.canonical_alias === alias)) throw new Error('MCR_ALIAS_CONFLICT')
    }

    function stateEvent(id: string, event: StateEvent): IStateEvent {
        return { ...ports.stamp(id), ...structuredClone(event) }
    }

    function writeAll(writes: readonly PlannedWrite[]) {
        const events = writes.map(({ roomId, state }) => stateEvent(roomId, state))
        for (const event of events) setState(event)
        for (const id of new Set(writes.filter(({ state }) => state.type === EventType.RoomMember).map(({ roomId }) => roomId))) refreshMcrMemberSummary(room(id)!, currentMcr().actor)
    }

    function setListed(id: string, listed: boolean) {
        const directory = ports.fixture().directory
        const previous = directory.findIndex((entry) => entry.room_id === id)
        if (previous !== -1) directory.splice(previous, 1)
        if (!listed) return
        const data = room(id)!
        const joinRule = state(data, EventType.RoomJoinRules)?.join_rule
        directory.splice(previous === -1 ? directory.length : previous, 0, {
            room_id: id,
            name: state(data, EventType.RoomName)?.name,
            topic: state(data, EventType.RoomTopic)?.topic ?? undefined,
            avatar_url: state(data, EventType.RoomAvatar)?.url,
            canonical_alias: state(data, EventType.RoomCanonicalAlias)?.alias,
            join_rule: joinRule === JoinRule.Public || joinRule === JoinRule.Knock || joinRule === JoinRule.KnockRestricted ? joinRule : undefined,
            world_readable: state(data, EventType.RoomHistoryVisibility)?.history_visibility === 'world_readable',
            guest_can_join: state(data, EventType.RoomGuestAccess)?.guest_access === 'can_join',
            num_joined_members: data.summary['m.joined_member_count'] ?? 0,
        })
    }

    function assertMcrPlan(current: McrSnapshot, intent: McrIntent, confirmed: boolean) {
        if (intent.target.roomId === undefined) {
            const id = nextMcrRoomId(intent.target.kind)
            const plan = prepareMcrCreation(registry, current, intent, id, roomState, confirmed)
            const alias = plan.writes.find(({ state }) => state.type === EventType.RoomCanonicalAlias)?.state.content.alias
            if (typeof alias === 'string') ensureAliasFree(id, alias)
            return { id, creation: plan } as const
        }
        const id = intent.target.roomId
        const plan = prepareMcrDetail(registry, current, intent, roomState, confirmed)
        if (plan.kind === 'state') {
            const alias = plan.writes.find(({ state }) => state.type === EventType.RoomCanonicalAlias)?.state.content.alias
            if (typeof alias === 'string') ensureAliasFree(id, alias)
        }
        return { id, detail: plan } as const
    }

    async function commitMcr(original: McrIntent, token?: string, signal?: AbortSignal) {
        // Capture the submitted value before yielding, then validate against the latest service snapshot.
        if (!original.values || !isJsonValue(original.values) || Object.getPrototypeOf(original.values) !== Object.prototype) throw new Error('MCR_INVALID_OPERATION')
        const intent = structuredClone(original)
        const approval = token && confirmations.get(token)
        if (token) confirmations.delete(token)
        if (token && approval !== JSON.stringify(intent)) throw new Error('MCR_STALE')
        await beforeMcrCommit?.()
        if (signal?.aborted) throw new Error('MCR_STALE')
        const current = currentMcr()
        const { id, creation, detail } = assertMcrPlan(current, intent, Boolean(approval))
        if (creation) {
            const payload = creation.payload
            const data = ports.fixture().createdRoom(id, { kind: intent.target.kind, name: payload.name!, topic: payload.topic ?? '' })
            const originalEvents = data.state?.events ?? []
            const version = payload.room_version ?? current.defaultVersion
            const { users, ...power } = wireContent(originalEvents.find((item) => item.type === EventType.RoomPowerLevels && item.state_key === ''))!
            const trustedInvitees = payload.preset === 'trusted_private_chat' ? (payload.invite ?? []) : []
            const trusted = version !== '12' ? Object.fromEntries(trustedInvitees.map((peer) => [peer, 100])) : {}
            const creator: Record<string, Json> = version === '12' && trustedInvitees.length ? { additional_creators: trustedInvitees } : version === '12' ? {} : { creator: current.actor }
            const writes = [{ roomId: id, state: { type: EventType.RoomCreate, state_key: '', content: { ...payload.creation_content, room_version: version!, ...creator } } }, { roomId: id, state: { type: EventType.RoomPowerLevels, state_key: '', content: { ...power, users: { ...(version === '12' ? {} : (users as Record<string, Json>)), ...trusted }, ...payload.power_level_content_override } } }, ...creation.writes, ...(payload.invite ?? []).map((peer) => ({ roomId: id, state: { type: EventType.RoomMember, state_key: peer, content: { membership: 'invite', ...(payload.is_direct !== undefined ? { is_direct: payload.is_direct } : {}) } } }))]
            ports.insertRoom(id, data)
            writeAll(writes)
            setListed(id, creation.visibility === 'public')
            publish()
            return { roomId: id, navigation: 'created' as const }
        }
        if (detail.kind === 'upgrade') {
            const replacement = nextMcrRoomId(intent.target.kind)
            const previous = room(id)!
            const data = ports.fixture().createdRoom(replacement, { kind: intent.target.kind, name: state(previous, EventType.RoomName)?.name ?? '', topic: state(previous, EventType.RoomTopic)?.topic ?? '' })
            const oldCreate = singleton(roomState(id), EventType.RoomCreate)
            ports.insertRoom(replacement, data)
            const migrated = roomState(id).filter(({ type }) => [EventType.RoomAvatar, EventType.RoomJoinRules, EventType.RoomHistoryVisibility, EventType.RoomGuestAccess, EventType.RoomEncryption, EventType.RoomServerAcl].some((item) => item === type))
            writeAll([...migrated.map(({ type, state_key, content }) => ({ roomId: replacement, state: { type, state_key, content: content as unknown as StateEvent['content'] } })), { roomId: replacement, state: { type: EventType.RoomCreate, state_key: '', content: { room_version: detail.version, ...(detail.version !== '12' ? { creator: current.actor } : {}), ...(oldCreate?.type ? { type: oldCreate.type } : {}), ...(oldCreate?.['m.federate'] !== undefined ? { 'm.federate': oldCreate['m.federate'] } : {}), predecessor: { room_id: id } } } }, { roomId: id, state: { type: EventType.RoomTombstone, state_key: '', content: { body: 'Room upgraded', replacement_room: replacement } } }])
            publish()
            return { roomId: replacement, navigation: 'replacement' as const }
        }
        if (detail.kind === 'state') {
            writeAll(detail.writes)
            for (const affected of new Set(detail.writes.map(({ roomId }) => roomId))) {
                if (ports.fixture().directory.some((entry) => entry.room_id === affected)) setListed(affected, true)
            }
        } else if (detail.kind === 'directory') {
            setListed(id, detail.visibility === 'public')
        } else if (detail.kind === 'mute') {
            setMuted(id, detail.muted)
        } else {
            const { content, event } = ports.directAccount()
            const rooms = Object.hasOwn(content, detail.peer) ? content[detail.peer]! : []
            const updated = rooms.filter((roomId) => roomId !== id)
            if (detail.enabled) updated.push(id)
            event.content = { ...content, [detail.peer]: updated }
        }
        publish()
        return detail.kind === 'state' && detail.leave ? { roomId: id, navigation: 'left' as const } : { roomId: id }
    }

    return {
        confirmMcr(intent: McrIntent) {
            const current = currentMcr()
            if (!isJsonValue(intent.values)) throw new Error('MCR_INVALID_OPERATION')
            if (!evaluateIntent(registry, current, intent).keys.length) throw new Error(t('errors.permission'))
            assertMcrPlan(current, intent, true)
            const token = crypto.randomUUID()
            confirmations.set(token, JSON.stringify(intent))
            return token
        },
        confirmMcrMemberBatch(intent: McrMemberBatchIntent) {
            if (!isJsonValue(intent)) throw new Error('MCR_INVALID_OPERATION')
            prepareMcrMemberBatch(registry, currentMcr(), intent, roomState)
            const token = crypto.randomUUID()
            confirmations.set(token, `batch:${JSON.stringify(intent)}`)
            return token
        },
        async commitMcrMemberBatch(original: McrMemberBatchIntent, token: string, signal?: AbortSignal) {
            const approval = confirmations.get(token)
            confirmations.delete(token)
            if (!isJsonValue(original)) throw new Error('MCR_INVALID_OPERATION')
            const intent = structuredClone(original)
            if (approval !== `batch:${JSON.stringify(intent)}`) throw new Error('MCR_STALE')
            await beforeMcrCommit?.()
            if (signal?.aborted) throw new Error('MCR_STALE')
            const writes = prepareMcrMemberBatch(registry, currentMcr(), intent, roomState)
            writeAll(writes)
            if (ports.fixture().directory.some((entry) => entry.room_id === intent.target.roomId)) setListed(intent.target.roomId, true)
            publish()
            return { roomId: intent.target.roomId, succeeded: intent.targets.map(({ userId }) => userId) }
        },
        cancelMcr(token: string) {
            confirmations.delete(token)
        },
        commitMcr,
        invalidate: () => confirmations.clear(),
    }
}
