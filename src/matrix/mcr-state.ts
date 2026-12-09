import type { IStateEvent } from 'matrix-js-sdk'
import { acceptsRoomVersion, powerFields, userId, type Json, type Tri } from '@/mcr'
import { stateBindings, memberActions } from '@/mcr-ui/bindings'
import { moderationCapabilities, type McrMember, type McrRoom, type MemberEligibility } from '@/mcr-ui/model'
import { currentEventPermissions, megolm } from './room-state'

export const mockMcrServer = {
    name: 'matrix.example',
    defaultVersion: '12',
    creation: { room: 'yes', space: 'yes' },
    features: {
        spaces: 'yes',
        encryption: 'yes',
        serverAcl: 'yes',
        roomVersions: 'yes',
        'roomVersion:1': 'yes',
        'roomVersion:2': 'yes',
        'roomVersion:3': 'yes',
        'roomVersion:4': 'yes',
        'roomVersion:5': 'yes',
        'roomVersion:6': 'yes',
        'roomVersion:7': 'yes',
        'roomVersion:8': 'yes',
        'roomVersion:9': 'yes',
        'roomVersion:10': 'yes',
        'roomVersion:11': 'yes',
        'roomVersion:12': 'yes',
        thirdPartyInvites: 'no',
        retention: 'no',
        roomReporting: 'no',
    },
} as const

export function singleton(events: readonly IStateEvent[], type: string) {
    return events.find((event) => event.type === type && event.state_key === '')?.content
}

export function wireContent(event: IStateEvent | undefined): Record<string, Json> | undefined {
    // Matrix state content is a JSON object. The SDK's indexed event type is broader.
    return event?.content as unknown as Record<string, Json> | undefined
}

export function roomMembers(events: readonly IStateEvent[]) {
    return Object.fromEntries(events.filter((event) => event.type === 'm.room.member' && typeof event.content.membership === 'string').map((event) => [event.state_key, event.content.membership as string]))
}

function linkValues(events: readonly IStateEvent[], type: string, match: (id: string) => boolean): Json {
    return events.filter((event) => event.type === type && match(event.state_key) && Array.isArray(event.content.via) && event.content.via.length).map((event) => ({ roomId: event.state_key, ...wireContent(event) }))
}

const tri = (condition: boolean): Tri => (condition ? 'yes' : 'no')

export function memberPolicy(events: readonly IStateEvent[], actor: string) {
    const created = singleton(events, 'm.room.create')
    const levels = singleton(events, 'm.room.power_levels')
    const known = typeof created?.room_version === 'string' && acceptsRoomVersion(created.room_version, mockMcrServer.features) && Boolean(levels)
    const memberEvents = new Map(events.filter(({ type }) => type === 'm.room.member').map((event) => [event.state_key, event]))
    const powerEvents = events.filter(({ type }) => type === 'm.room.create' || type === 'm.room.power_levels')
    const power = (id: string): number | undefined => {
        if (!known) return undefined
        const explicit: unknown = levels?.users && Object.hasOwn(levels.users, id) ? levels.users[id] : undefined
        const fallback: unknown = levels?.users_default
        const effective = currentEventPermissions(powerEvents, id).power
        if (effective === Infinity) return effective
        if (explicit !== undefined ? !Number.isSafeInteger(explicit) : fallback !== undefined && !Number.isSafeInteger(fallback)) return undefined
        return Number.isSafeInteger(effective) ? effective : undefined
    }
    const actorPower = power(actor)
    const permission = (capability: keyof typeof memberActions): Tri => {
        const state = memberEvents.get(actor)?.content.membership
        if (state !== 'join') return state ? 'no' : 'unknown'
        const action = capability === 'membership.unban' ? 'ban' : capability.split('.')[1]!
        const threshold: unknown = levels && Object.hasOwn(levels, action) ? levels[action] : undefined
        if (actorPower === undefined || (threshold !== undefined && !Number.isSafeInteger(threshold))) return 'unknown'
        return tri(actorPower >= (typeof threshold === 'number' ? threshold : action === 'invite' ? 0 : 50))
    }
    const eligibility = (capability: keyof typeof memberActions, target: unknown): MemberEligibility => {
        if (!userId(target)) return { status: 'no', reason: 'state' }
        if (target === actor) return { status: 'no', reason: 'self' }
        const allowed = permission(capability)
        if (allowed !== 'yes') return { status: allowed, reason: allowed === 'no' ? 'scope' : 'unknown' }
        const prior = memberEvents.get(target)
        const state: unknown = prior?.content.membership
        if (prior && !['join', 'invite', 'knock', 'ban', 'leave'].some((item) => item === state)) return { status: 'unknown', reason: 'unknown' }
        const invalidState = capability === 'membership.invite' ? ['join', 'ban', 'invite'].some((item) => item === state) : capability === 'membership.kick' ? !['join', 'invite', 'knock'].some((item) => item === state) : capability === 'membership.unban' ? state !== 'ban' : state === 'ban'
        if (invalidState) return { status: 'no', reason: 'state' }
        if (capability !== 'membership.invite') {
            const targetPower = power(target)
            if (actorPower === undefined || targetPower === undefined) return { status: 'unknown', reason: 'unknown' }
            if (actorPower <= targetPower) return { status: 'no', reason: 'power' }
        }
        return { status: 'yes' }
    }
    return { memberEvents, power, permission, eligibility }
}

export function projectMcrRoom(events: readonly IStateEvent[], actor: string, isSpace: (id: string) => boolean, personal: { directPeers: string[]; muted: boolean }, listed: boolean, resolveAvatar: (uri: string) => string | undefined = () => undefined): McrRoom {
    const create = singleton(events, 'm.room.create')
    const levels = singleton(events, 'm.room.power_levels')
    const knownPolicy = typeof create?.room_version === 'string' && acceptsRoomVersion(create.room_version, mockMcrServer.features) && Boolean(levels)
    const auth = currentEventPermissions(events, actor)
    const members = roomMembers(events)
    const membership = Object.hasOwn(members, actor) ? members[actor] : undefined
    const joined = membership === 'join'
    const statePermission = (check: () => boolean): Tri => (!membership || (joined && !knownPolicy) ? 'unknown' : joined ? tri(check()) : 'no')
    const canState = (type: string): Tri => statePermission(() => auth.canSendState(type))
    const policy = memberPolicy(events, actor)
    const memberDetails: McrMember[] = Array.from(policy.memberEvents, ([id, { content }]): McrMember => {
        const power = policy.power(id)
        return {
            id,
            membership: typeof content.membership === 'string' ? content.membership : undefined,
            displayName: typeof content.displayname === 'string' && content.displayname.trim() ? content.displayname : undefined,
            avatarUrl: typeof content.avatar_url === 'string' ? resolveAvatar(content.avatar_url) : undefined,
            authority: power === Infinity || (knownPolicy && create?.room_version !== '12' && create?.creator === id) ? { kind: 'creator' } : power === undefined ? undefined : { kind: 'power', value: power },
            actions: {
                [moderationCapabilities[0]]: policy.eligibility(moderationCapabilities[0], id),
                [moderationCapabilities[1]]: policy.eligibility(moderationCapabilities[1], id),
                [moderationCapabilities[2]]: policy.eligibility(moderationCapabilities[2], id),
            },
        }
    }).filter((member) => userId(member.id))
    const values: Record<string, Json> = {}
    const permissions: Record<string, Tri> = {}
    for (const [id, [type, field]] of Object.entries(stateBindings)) {
        permissions[id] = canState(type)
        const content = singleton(events, type)
        const value = field ? content?.[field] : content
        if (value !== undefined) values[id] = value
    }
    const kind = create?.type === 'm.space' ? 'space' : 'room'
    const encryption = !create ? 'unknown' : values['room.encryption'] === undefined ? 'disabled' : values['room.encryption'] === megolm ? 'enabled' : 'unknown'
    if (encryption !== 'unknown') values['room.encryption'] = encryption === 'enabled'
    else delete values['room.encryption']
    const join = singleton(events, 'm.room.join_rules')
    if (typeof join?.join_rule === 'string') {
        values['room.joinRules'] = {
            value: join.join_rule,
            ...(Array.isArray(join.allow) ? { allow: join.allow.filter((rule) => rule?.type === 'm.room_membership' && typeof rule.room_id === 'string').map((rule) => rule.room_id) } : {}),
        }
    }
    if (levels) values['permission.powerLevels'] = Object.fromEntries(powerFields.flatMap((key) => (Number.isSafeInteger(levels[key]) && Object.hasOwn(levels, key) ? [[key, levels[key]]] : [])))
    const acl = singleton(events, 'm.room.server_acl')
    if (acl) values['moderation.serverAcl'] = { allow: acl.allow, deny: acl.deny, allowIpLiterals: acl.allow_ip_literals }
    const alias = singleton(events, 'm.room.canonical_alias')?.alias
    if (typeof alias === 'string') values['room.alias'] = alias
    if (create) {
        values['room.type'] = create.type ?? null
        values['room.federation'] = create['m.federate'] ?? true
        values['room.version'] = create.room_version
    }
    return {
        kind,
        membership,
        version: create?.room_version,
        avatarUrl: typeof values['room.avatar'] === 'string' ? resolveAvatar(values['room.avatar']) : undefined,
        encryption,
        members,
        memberDetails,
        values: {
            ...values,
            'room.directory.visibility': listed ? 'public' : 'private',
            'room.directMapping': personal.directPeers,
            'notification.roomPreferences': personal.muted,
            'membership.list': Object.entries(members).map(([userId, membership]) => ({ userId, membership })),
            'space.parent': linkValues(events, 'm.space.parent', () => true),
            'space.childRoom': linkValues(events, 'm.space.child', (id) => !isSpace(id)),
            'space.childSpace': linkValues(events, 'm.space.child', isSpace),
        },
        permissions: {
            ...permissions,
            'room.alias': canState('m.room.canonical_alias'),
            'room.directory.visibility': statePermission(() => auth.power >= 50),
            'room.directMapping': tri(joined),
            'notification.roomPreferences': tri(joined),
            'membership.invite': policy.permission('membership.invite'),
            'membership.kick': policy.permission('membership.kick'),
            'membership.ban': policy.permission('membership.ban'),
            'membership.unban': policy.permission('membership.unban'),
            'membership.leave': tri(Boolean(membership && ['join', 'invite', 'knock'].includes(membership))),
            'space.parent': canState('m.space.parent'),
            'space.childRoom': canState('m.space.child'),
            'space.childSpace': canState('m.space.child'),
            'hierarchy.linkParent': canState('m.space.parent'),
            'hierarchy.linkChild': canState('m.space.child'),
            'room.upgrade': canState('m.room.tombstone'),
        },
    }
}
