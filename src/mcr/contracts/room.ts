import { contextFact, validContext, validRoomId } from '../core/runtime.ts'
import { acceptsRoomVersion, joinRuleVersions } from '../domains/room-versions.ts'
import type { Json, RuntimeContext } from '../core/types.ts'

export interface StateEvent {
    readonly type: string
    readonly state_key: string
    readonly content: { readonly [key: string]: Json }
}
export interface SpaceRelation {
    readonly roomId: string
    readonly via: readonly string[]
    readonly canonical?: boolean
    readonly order?: string
    readonly suggested?: boolean
}
export interface JoinRuleInput {
    readonly value: string
    readonly allow?: readonly string[]
}
export interface RoomDraft {
    readonly name?: string
    readonly topic?: string
    readonly alias?: string
    readonly avatar?: string
    readonly version?: string
    readonly federate?: boolean
    readonly visibility?: 'public' | 'private'
    readonly preset?: 'public_chat' | 'private_chat' | 'trusted_private_chat'
    readonly joinRules?: JoinRuleInput
    readonly historyVisibility?: string
    readonly guestAccess?: string
    readonly encrypted?: boolean
    readonly direct?: boolean
    readonly invite?: readonly string[]
    readonly powerLevels?: Readonly<Record<string, number>>
    readonly serverAcl?: { readonly allow: readonly string[]; readonly deny: readonly string[]; readonly allowIpLiterals: boolean }
    readonly state?: readonly StateEvent[]
    readonly parent?: SpaceRelation
    readonly children?: readonly { readonly target: 'room' | 'space'; readonly relation: SpaceRelation }[]
}
export interface CreatePayload {
    readonly name?: string
    readonly topic?: string
    readonly room_alias_name?: string
    readonly room_version?: string
    readonly visibility?: RoomDraft['visibility']
    readonly preset?: RoomDraft['preset']
    readonly creation_content: { readonly type?: 'm.space'; readonly 'm.federate'?: boolean }
    readonly power_level_content_override?: RoomDraft['powerLevels']
    readonly is_direct?: boolean
    readonly invite?: readonly string[]
    readonly initial_state: readonly StateEvent[]
}
export interface RelationIntent {
    readonly location: 'new-room'
    readonly target: 'parent' | 'childRoom' | 'childSpace'
    readonly state: StateEvent
}

const singleton = new Set(['m.room.name', 'm.room.topic', 'm.room.avatar', 'm.room.canonical_alias', 'm.room.join_rules', 'm.room.history_visibility', 'm.room.guest_access', 'm.room.encryption', 'm.room.server_acl', 'm.room.power_levels'])
const reservedRawState = new Set(['m.room.create', 'm.room.member', 'm.room.third_party_invite', 'm.room.pinned_events', 'm.room.retention', 'org.matrix.msc1763.retention', 'm.room.tombstone', 'm.space.parent', 'm.space.child'])
const stateEvent = (type: string, content: StateEvent['content'], state_key = ''): StateEvent => ({ type, state_key, content })
const server = (name: unknown): name is string => typeof name === 'string' && /^(?:[a-z\d][a-z\d.-]*|\[[a-f\d:]+\])(?::\d{1,5})?$/i.test(name)
export const userId = (value: unknown): value is string => typeof value === 'string' && /^@[^\s:]+:[^\s]+$/.test(value)
export const mediaUri = (value: unknown): value is string => typeof value === 'string' && /^mxc:\/\/[^\s/]+\/[^\s/]+$/.test(value)
const strings = (value: unknown, match: (item: unknown) => boolean): value is string[] => Array.isArray(value) && value.length > 0 && Array.from(value).every(match)

export function fields(value: unknown, allowed: readonly string[]): value is Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    return Object.keys(value).every((key) => allowed.includes(key))
}

export function relationValid(value: unknown): value is SpaceRelation {
    if (!fields(value, ['roomId', 'via', 'canonical', 'order', 'suggested'])) return false
    return validRoomId(value.roomId) && strings(value.via, server) && (value.canonical === undefined || typeof value.canonical === 'boolean') && (value.suggested === undefined || typeof value.suggested === 'boolean') && (value.order === undefined || (typeof value.order === 'string' && /^[ -~]{0,50}$/.test(value.order)))
}

export function parentLinkFailure(context: RuntimeContext, parentId: string): string | undefined {
    const key = `hierarchy.linkParent:${parentId}`
    const evidence = contextFact(context.permissions, key)
    if (evidence === 'yes') return
    return `PERMISSION:${key}${evidence === 'no' ? '' : '_UNKNOWN'}`
}

export function relationEvent(kind: 'parent' | 'child', relation: SpaceRelation): StateEvent {
    if (!relationValid(relation) || (kind === 'parent' && (relation.order !== undefined || relation.suggested !== undefined)) || (kind === 'child' && relation.canonical !== undefined)) throw new Error('INVALID_RELATION')
    return stateEvent(
        `m.space.${kind}`,
        {
            via: [...relation.via],
            ...(relation.canonical !== undefined ? { canonical: relation.canonical } : {}),
            ...(relation.order !== undefined ? { order: relation.order } : {}),
            ...(relation.suggested !== undefined ? { suggested: relation.suggested } : {}),
        },
        relation.roomId,
    )
}

export const powerFields = Object.freeze(['ban', 'events_default', 'invite', 'kick', 'redact', 'state_default', 'users_default'])
export const powerLevelsValid = (value: unknown) => fields(value, powerFields) && Object.keys(value).length > 0 && Object.values(value).every((level) => Number.isSafeInteger(level))
export const aclValid = (value: unknown) => fields(value, ['allow', 'deny', 'allowIpLiterals']) && strings(value.allow, (item) => typeof item === 'string' && /^[a-z0-9*?.:-]+$/i.test(item)) && Array.isArray(value.deny) && value.deny.every((item) => typeof item === 'string' && /^[a-z0-9*?.:-]+$/i.test(item)) && typeof value.allowIpLiterals === 'boolean'

export function joinRuleValid(value: unknown, version: string | undefined): value is JoinRuleInput {
    if (!fields(value, ['value', 'allow']) || typeof value.value !== 'string') return false
    if (['public', 'invite'].includes(value.value)) return value.allow === undefined
    const supportedVersions = Object.hasOwn(joinRuleVersions, value.value) ? joinRuleVersions[value.value] : undefined
    if (!version || !supportedVersions?.includes(version)) return false
    return value.value === 'knock' ? value.allow === undefined : strings(value.allow, validRoomId)
}

function validateDraft(draft: RoomDraft, context: RuntimeContext) {
    const input: unknown = draft
    if (!fields(input, ['name', 'topic', 'alias', 'avatar', 'version', 'federate', 'visibility', 'preset', 'joinRules', 'historyVisibility', 'guestAccess', 'encrypted', 'direct', 'invite', 'powerLevels', 'serverAcl', 'state', 'parent', 'children'])) throw new Error('INVALID_DRAFT')
    if ([draft.name, draft.topic].some((value) => value !== undefined && typeof value !== 'string') || [draft.federate, draft.encrypted, draft.direct].some((value) => value !== undefined && typeof value !== 'boolean') || (draft.alias !== undefined && (typeof draft.alias !== 'string' || !/^[^\s:#]+$/.test(draft.alias))) || (draft.avatar !== undefined && !mediaUri(draft.avatar)) || (draft.invite !== undefined && !strings(draft.invite, userId)) || (draft.preset !== undefined && !['public_chat', 'private_chat', 'trusted_private_chat'].includes(draft.preset)) || (draft.visibility !== undefined && !['public', 'private'].includes(draft.visibility)) || (draft.historyVisibility !== undefined && !['invited', 'joined', 'shared', 'world_readable'].includes(draft.historyVisibility)) || (draft.guestAccess !== undefined && !['can_join', 'forbidden'].includes(draft.guestAccess))) {
        throw new Error('INVALID_DRAFT_VALUE')
    }
    if (context.target === 'space' && [draft.encrypted, draft.historyVisibility, draft.direct].some((value) => value !== undefined)) {
        throw new Error('SURFACE_HIDDEN')
    }
    if ((draft.state !== undefined && !Array.isArray(draft.state)) || (draft.children !== undefined && !Array.isArray(draft.children))) {
        throw new Error('INVALID_DRAFT_VALUE')
    }
    if (draft.preset === 'trusted_private_chat' && contextFact(context.confirmations, 'room.preset.trusted') !== 'yes') {
        throw new Error('TRUSTED_PRESET_REJECTED')
    }
    if (draft.joinRules !== undefined && !joinRuleValid(draft.joinRules, draft.version ?? context.roomVersion)) {
        throw new Error('INVALID_JOIN_RULE')
    }
    if (draft.version !== undefined && (typeof draft.version !== 'string' || !acceptsRoomVersion(draft.version, context.serverFeatures))) {
        throw new Error('UNSUPPORTED_ROOM_VERSION')
    }
    if (draft.powerLevels !== undefined && (!powerLevelsValid(draft.powerLevels) || contextFact(context.confirmations, 'permission.powerLevels') !== 'yes')) {
        throw new Error('POWER_LEVELS_REJECTED')
    }
    if (draft.serverAcl !== undefined && (!aclValid(draft.serverAcl) || contextFact(context.serverFeatures, 'serverAcl') !== 'yes' || contextFact(context.confirmations, 'moderation.serverAcl') !== 'yes')) throw new Error('ACL_REJECTED')
    if (draft.encrypted && (contextFact(context.serverFeatures, 'encryption') !== 'yes' || contextFact(context.confirmations, 'room.encryption') !== 'yes')) {
        throw new Error('ENCRYPTION_REJECTED')
    }
}

// Raw fixture events preserve arbitrary keys and content. Reserved singleton fields must use typed draft properties.
export function compileRoomDraft(
    draft: RoomDraft,
    context: RuntimeContext,
): {
    payload: CreatePayload
    postCreate: readonly RelationIntent[]
} {
    if (!validContext(context) || context.mode !== 'create' || context.environment !== 'mock' || (context.target !== 'room' && context.target !== 'space') || contextFact(context.permissions, `create.${context.target}`) !== 'yes') throw new Error('CREATION_CONTEXT')
    validateDraft(draft, context)
    const initial: StateEvent[] = []
    const seen = new Set<string>()
    const append = (event: StateEvent) => {
        const id = JSON.stringify([event.type, event.state_key])
        if (seen.has(id) || (singleton.has(event.type) && event.state_key !== '')) throw new Error('DUPLICATE_OR_KEYED_SINGLETON')
        seen.add(id)
        initial.push(structuredClone(event))
    }
    const postCreate: RelationIntent[] = []
    if (draft.parent !== undefined) {
        if (!relationValid(draft.parent)) throw new Error('INVALID_RELATION')
        if (contextFact(context.serverFeatures, 'spaces') !== 'yes' || contextFact(context.permissions, 'hierarchy.linkParent') !== 'yes') throw new Error('PARENT_PERMISSION')
        const failure = parentLinkFailure(context, draft.parent.roomId)
        if (failure) throw new Error(failure)
        postCreate.push({ location: 'new-room', target: 'parent', state: relationEvent('parent', draft.parent) })
    }
    if (draft.children?.length) {
        if (context.target !== 'space' || contextFact(context.serverFeatures, 'spaces') !== 'yes' || contextFact(context.permissions, 'hierarchy.linkChild') !== 'yes') throw new Error('CHILD_PERMISSION')
        const childKeys = new Set<string>()
        for (const child of draft.children) {
            if (!fields(child, ['target', 'relation']) || !['room', 'space'].includes(child.target)) throw new Error('INVALID_CHILD')
            const state = relationEvent('child', child.relation)
            if (childKeys.has(state.state_key)) throw new Error('DUPLICATE_CHILD')
            childKeys.add(state.state_key)
            postCreate.push({ location: 'new-room', target: child.target === 'room' ? 'childRoom' : 'childSpace', state })
        }
    }
    for (const event of draft.state ?? []) {
        if (!fields(event, ['type', 'state_key', 'content']) || typeof event.type !== 'string' || !event.type || typeof event.state_key !== 'string' || !event.content || typeof event.content !== 'object' || Array.isArray(event.content) || reservedRawState.has(event.type) || singleton.has(event.type)) throw new Error('RAW_STATE_REJECTED')
        append(event)
    }
    if (draft.avatar) append(stateEvent('m.room.avatar', { url: draft.avatar }))
    if (draft.joinRules)
        append(
            stateEvent('m.room.join_rules', {
                join_rule: draft.joinRules.value,
                ...(draft.joinRules.allow ? { allow: draft.joinRules.allow.map((room_id) => ({ type: 'm.room_membership', room_id })) } : {}),
            }),
        )
    if (draft.historyVisibility) append(stateEvent('m.room.history_visibility', { history_visibility: draft.historyVisibility }))
    if (draft.guestAccess) append(stateEvent('m.room.guest_access', { guest_access: draft.guestAccess }))
    if (draft.encrypted) append(stateEvent('m.room.encryption', { algorithm: 'm.megolm.v1.aes-sha2' }))
    if (draft.serverAcl)
        append(
            stateEvent('m.room.server_acl', {
                allow: [...draft.serverAcl.allow],
                deny: [...draft.serverAcl.deny],
                allow_ip_literals: draft.serverAcl.allowIpLiterals,
            }),
        )

    return {
        payload: {
            name: draft.name,
            topic: draft.topic,
            room_alias_name: draft.alias,
            room_version: draft.version,
            visibility: draft.visibility,
            preset: draft.preset,
            is_direct: draft.direct,
            creation_content: {
                ...(context.target === 'space' ? { type: 'm.space' } : {}),
                ...(draft.federate !== undefined ? { 'm.federate': draft.federate } : {}),
            },
            power_level_content_override: draft.powerLevels ? { ...draft.powerLevels } : undefined,
            invite: draft.invite ? [...draft.invite] : undefined,
            initial_state: initial,
        },
        postCreate,
    }
}

export function simulateCreationState(payload: CreatePayload, aliasServer?: string): readonly StateEvent[] {
    const preset = payload.preset ?? (payload.visibility === 'public' ? 'public_chat' : 'private_chat')
    const publicChat = preset === 'public_chat'
    const events = new Map<string, StateEvent>()
    const assign = (event: StateEvent) => events.set(JSON.stringify([event.type, event.state_key]), structuredClone(event))
    if (payload.room_alias_name) {
        if (!server(aliasServer)) throw new Error('ALIAS_SERVER_REQUIRED')
        assign(stateEvent('m.room.canonical_alias', { alias: `#${payload.room_alias_name}:${aliasServer}` }))
    }
    assign(stateEvent('m.room.join_rules', { join_rule: publicChat ? 'public' : 'invite' }))
    assign(stateEvent('m.room.history_visibility', { history_visibility: 'shared' }))
    assign(stateEvent('m.room.guest_access', { guest_access: publicChat ? 'forbidden' : 'can_join' }))
    payload.initial_state.forEach(assign)
    if (payload.name !== undefined) assign(stateEvent('m.room.name', { name: payload.name }))
    if (payload.topic !== undefined) assign(stateEvent('m.room.topic', { topic: payload.topic }))
    return [...events.values()]
}
