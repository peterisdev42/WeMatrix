import { acceptsRoomVersion, compileRoomDraft, draftKeys, relationTargets, relationValid, simulateCreationState, simulateOperation, userId, type CreatePayload, type Json, type Registry, type RoomDraft, type RuntimeContext, type StateEvent } from '@/mcr'
import { confirmationKeys, contextFor, surfaceId, withConfirmations, memberBatchLimit, moderationCapabilities, type McrIntent, type McrSnapshot, type McrMemberBatchIntent } from '@/mcr-ui/model'
import { memberActions, stateBindings, operationIsBound } from '@/mcr-ui/bindings'
import type { IStateEvent } from 'matrix-js-sdk'
import { currentEventPermissions, megolm } from './room-state'
import { memberPolicy, mockMcrServer, singleton, wireContent } from './mcr-state'

export type PlannedWrite = { roomId: string; state: StateEvent }
export type CreationPlan = { payload: CreatePayload; writes: PlannedWrite[]; visibility: 'public' | 'private' }
export type DetailPlan = { kind: 'state'; writes: PlannedWrite[]; leave?: true } | { kind: 'directory'; visibility: 'public' | 'private' } | { kind: 'direct'; peer: string; enabled: boolean } | { kind: 'mute'; muted: boolean } | { kind: 'upgrade'; version: string }

type StateReader = (id: string) => readonly IStateEvent[]
const fail = () => {
    throw new Error('MCR_INVALID_OPERATION')
}
const event = (type: string, content: StateEvent['content'], state_key = ''): StateEvent => ({ type, state_key, content })

function validIntent(snapshot: McrSnapshot | undefined, intent: McrIntent) {
    if (!snapshot || snapshot.generation !== intent.generation || snapshot.revision !== intent.revision) throw new Error('MCR_STALE')
    const context = contextFor(snapshot, intent.target)
    if (!context || !intent.values || Object.getPrototypeOf(intent.values) !== Object.prototype || !Object.keys(intent.values).length) return fail()
    return context
}

function memberWrites(read: StateReader, roomId: string, actor: string, capability: keyof typeof memberActions, value: Json): PlannedWrite[] {
    const current = read(roomId)
    const policy = memberPolicy(current, actor)
    const member = value && typeof value === 'object' && 'userId' in value ? value : undefined
    const reason = member && 'reason' in member && typeof member.reason === 'string' ? member.reason.trim() : undefined
    const targets = Array.isArray(value) ? [...value] : [member ? member.userId : value]
    if (new Set(targets).size !== targets.length) return fail()
    return targets.map((target) => {
        if (!userId(target) || policy.eligibility(capability, target).status !== 'yes') return fail()
        const prior = policy.memberEvents.get(target)
        return { roomId, state: event('m.room.member', { ...wireContent(prior), membership: memberActions[capability], ...(reason ? { reason } : {}) }, target) }
    })
}

function reachesSpace(read: StateReader, source: string, destination: string, staged: readonly PlannedWrite[] = []): boolean {
    const visited = new Set<string>()
    function visit(id: string): boolean {
        if (id === destination) return true
        if (visited.has(id)) return false
        visited.add(id)
        const added = staged.filter((write) => write.roomId === id).map((write) => write.state)
        return [...read(id), ...added].some((item) => item.type === 'm.space.child' && Array.isArray(item.content.via) && item.content.via.length && visit(item.state_key))
    }
    return visit(source)
}

function relationWrites(read: StateReader, snapshot: McrSnapshot, roomId: string, target: 'parent' | 'childRoom' | 'childSpace', state: StateEvent): PlannedWrite[] {
    const related = state.state_key
    const actual = Object.hasOwn(snapshot.rooms, related) ? snapshot.rooms[related] : undefined
    if (!actual || (target === 'childRoom' ? actual.kind !== 'room' : actual.kind !== 'space') || related === roomId) return fail()
    const parent = target === 'parent' ? related : roomId
    const child = target === 'parent' ? roomId : related
    if (reachesSpace(read, child, parent)) return fail()
    const previous = wireContent(read(roomId).find((item) => item.type === state.type && item.state_key === related))
    const hasChanges = !previous || Object.entries(state.content).some(([key, value]) => JSON.stringify(previous[key]) !== JSON.stringify(value))
    if (!hasChanges) return fail()
    const writes = [{ roomId, state: event(state.type, { ...previous, ...state.content }, related) }]
    if (target === 'parent') {
        const existingChild = wireContent(read(parent).find((item) => item.type === 'm.space.child' && item.state_key === child))
        writes.push({ roomId: parent, state: event('m.space.child', { ...existingChild, via: state.content.via! }, child) })
    }
    return writes
}

export function evaluateIntent(registry: Registry, snapshot: McrSnapshot | undefined, intent: McrIntent) {
    const context = validIntent(snapshot, intent)
    const surface = surfaceId(intent.target)
    const version = intent.values['room.version']
    const candidate = typeof version === 'string' && context.mode === 'create' ? { ...context, roomVersion: version } : context
    const keys = Object.entries(intent.values).flatMap(([id, value]) => confirmationKeys(registry, surface, id, candidate, value))
    return { context: candidate, keys, surface }
}

function stateUpdate(read: StateReader, id: string, capability: keyof typeof stateBindings, value: Json) {
    const [type, field] = stateBindings[capability]
    const prior = wireContent(read(id).find((item) => item.type === type && item.state_key === ''))
    let content: StateEvent['content'] = { ...prior }
    switch (capability) {
        case 'room.joinRules': {
            const join = value as { value: string; allow?: readonly string[] }
            const { allow: _previous, ...rest } = content
            content = { ...rest, join_rule: join.value, ...(join.allow ? { allow: join.allow.map((room_id) => ({ type: 'm.room_membership', room_id })) } : {}) }
            break
        }
        case 'room.encryption':
            content = { ...content, algorithm: megolm }
            break
        case 'permission.powerLevels':
            content = { ...content, ...(value as Record<string, number>) }
            break
        case 'moderation.serverAcl': {
            const acl = value as NonNullable<RoomDraft['serverAcl']>
            content = { ...content, allow: acl.allow, deny: acl.deny, allow_ip_literals: acl.allowIpLiterals }
            break
        }
        default:
            content = { ...content, [field]: value }
    }
    return event(type, content)
}

function candidateValue(capability: string, value: Json, actor: string) {
    if (capability in memberActions && capability !== 'membership.invite' && value && typeof value === 'object' && 'userId' in value) {
        if (!Object.keys(value).every((key) => key === 'userId' || key === 'reason') || ('reason' in value && typeof value.reason !== 'string')) return fail()
        return value.userId
    }
    if (capability !== 'room.directMapping') return value
    if (!value || typeof value !== 'object' || !('peer' in value) || !('enabled' in value) || !userId(value.peer) || value.peer === actor || typeof value.enabled !== 'boolean') return fail()
    return value.enabled
}

export function prepareMcrCreation(registry: Registry, snapshot: McrSnapshot, intent: McrIntent, id: string, read: StateReader, confirmed: boolean): CreationPlan {
    const { context, keys, surface } = evaluateIntent(registry, snapshot, intent)
    if (context.mode !== 'create' || !context.roomVersion || !acceptsRoomVersion(context.roomVersion, context.serverFeatures)) return fail()
    const resolved = confirmed ? withConfirmations(context, keys) : context
    const fields: Record<string, Json> = Object.create(null)
    let parent: RoomDraft['parent']
    const children: NonNullable<RoomDraft['children']>[number][] = []
    const name = intent.values['room.name']
    const topic = intent.values['room.topic']
    if (typeof name !== 'string' || !name.trim() || name.length > 64 || (topic !== undefined && (typeof topic !== 'string' || topic.length > 256))) return fail()
    for (const [capability, input] of Object.entries(intent.values)) {
        const value = capability === 'room.name' || capability === 'room.topic' ? (input as string).trim() : input
        const result = simulateOperation(registry, { surfaceId: surface, capabilityId: capability, context: resolved }, value)
        if (result.kind === 'post-create-intent') {
            if (!relationValid(value)) return fail()
            if (result.target === 'parent') parent = value
            else children.push({ target: result.target === 'childRoom' ? 'room' : 'space', relation: value })
        } else if (result.kind === 'draft-patch' && Object.hasOwn(draftKeys, capability)) fields[draftKeys[capability]!] = value
        else return fail()
    }
    if (Array.isArray(fields.invite) && (new Set(fields.invite).size !== fields.invite.length || fields.invite.includes(snapshot.actor))) return fail()
    const { payload, postCreate } = compileRoomDraft({ ...fields, parent, children }, resolved)
    const relations = postCreate.flatMap(({ target, state }) => relationWrites(read, snapshot, id, target, state))
    if (new Set(relations.map(({ roomId, state }) => JSON.stringify([roomId, state.type, state.state_key]))).size !== relations.length || relations.some(({ roomId, state }) => state.type === 'm.space.child' && reachesSpace(read, state.state_key, roomId, relations))) return fail()
    // The preset controls join defaults. Directory listing is a separate wire model.
    const initial = simulateCreationState({ ...payload, visibility: undefined }, mockMcrServer.name)
    return {
        payload,
        writes: [...initial.map((state) => ({ roomId: id, state })), ...relations],
        visibility: payload.visibility ?? 'private',
    }
}

export function prepareMcrDetail(registry: Registry, snapshot: McrSnapshot, intent: McrIntent, read: StateReader, confirmed: boolean): DetailPlan {
    const { context, keys, surface } = evaluateIntent(registry, snapshot, intent)
    const id = context.roomId
    const [pair] = Object.entries(intent.values)
    if (!id || !pair || Object.keys(intent.values).length !== 1) return fail()
    const [capability, input] = pair
    const value = candidateValue(capability, input, snapshot.actor)
    const resolved: RuntimeContext = confirmed ? withConfirmations(context, keys) : context
    const receipt = simulateOperation(registry, { surfaceId: surface, capabilityId: capability, context: resolved }, value)
    if (receipt.kind !== 'mock-receipt') return fail()
    const operation = registry.getOperation(receipt.operationId)
    if (!operation || !operationIsBound(capability, operation) || operation.scope !== receipt.scope || receipt.roomId !== id) return fail()
    const change = (state: StateEvent): DetailPlan => ({ kind: 'state', writes: [{ roomId: id, state }] })
    if (operation.scope === 'state' && Object.hasOwn(stateBindings, capability)) {
        if (capability === 'room.name' && (typeof value !== 'string' || !value.trim() || value.length > 64)) return fail()
        if (capability === 'room.topic' && (typeof value !== 'string' || value.length > 256)) return fail()
        if (capability === 'permission.powerLevels' && Object.values(value as Record<string, number>).some((level) => level > currentEventPermissions(read(id), snapshot.actor).power)) return fail()
        return change(stateUpdate(read, id, capability as keyof typeof stateBindings, value))
    }
    if (operation.scope === 'directory') {
        if (capability === 'room.alias') return change(event('m.room.canonical_alias', { ...wireContent(read(id).find((item) => item.type === 'm.room.canonical_alias' && item.state_key === '')), alias: value }))
        if (capability === 'room.directory.visibility' && (value === 'public' || value === 'private')) return { kind: 'directory', visibility: value }
    }
    if (operation.scope === 'membership') {
        if (capability === 'membership.leave') {
            const prior = read(id).find((item) => item.type === 'm.room.member' && item.state_key === snapshot.actor)
            return { kind: 'state', leave: true, writes: [{ roomId: id, state: event('m.room.member', { ...wireContent(prior), membership: 'leave' }, snapshot.actor) }] }
        }
        if (Object.hasOwn(memberActions, capability)) return { kind: 'state', writes: memberWrites(read, id, snapshot.actor, capability as keyof typeof memberActions, input) }
    }
    if (operation.scope === 'personal') {
        if (capability === 'notification.roomPreferences' && typeof value === 'boolean') return { kind: 'mute', muted: value }
        if (capability === 'room.directMapping') {
            const { peer, enabled } = input as { peer: string; enabled: boolean }
            const members = snapshot.rooms[id]?.members
            if (!members || !Object.hasOwn(members, peer) || !['join', 'invite'].includes(members[peer]!)) return fail()
            return { kind: 'direct', peer, enabled }
        }
    }
    if (operation.scope === 'hierarchy' && receipt.state) {
        const target = relationTargets[capability]
        if (target) return { kind: 'state', writes: relationWrites(read, snapshot, id, target, receipt.state) }
    }
    if (operation.scope === 'moderation' && capability === 'room.upgrade' && typeof value === 'string' && value !== context.roomVersion && !singleton(read(id), 'm.room.tombstone')) return { kind: 'upgrade', version: value }
    return fail()
}

export function prepareMcrMemberBatch(registry: Registry, snapshot: McrSnapshot, intent: McrMemberBatchIntent, read: StateReader): PlannedWrite[] {
    if (!intent.target?.roomId || Object.keys(intent.target).some((key) => key !== 'roomId' && key !== 'kind') || !moderationCapabilities.includes(intent.capabilityId) || !Array.isArray(intent.targets) || intent.targets.length < 1 || intent.targets.length > memberBatchLimit) return fail()
    if (new Set(intent.targets.map((target) => target?.userId)).size !== intent.targets.length) return fail()
    return intent.targets.flatMap((target) => {
        if (!target || !userId(target.userId)) return fail()
        const single: McrIntent = {
            target: intent.target,
            generation: intent.generation,
            revision: intent.revision,
            values: { [intent.capabilityId]: target },
        }
        if (!evaluateIntent(registry, snapshot, single).keys.length) return fail()
        const plan = prepareMcrDetail(registry, snapshot, single, read, true)
        if (plan.kind !== 'state' || plan.leave || plan.writes.length !== 1) return fail()
        return plan.writes
    })
}
