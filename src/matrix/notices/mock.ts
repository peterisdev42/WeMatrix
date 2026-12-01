import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { HistoryVisibility, JoinRule } from 'matrix-js-sdk/lib/@types/partials.js'
import type { AccountDataEvents, IStateEvent, Membership, StateEvents } from 'matrix-js-sdk'
import { redactionTarget, type MatrixEvent } from '../events'
import type { MatrixSession } from '../service'
import { normalizeUserTrust, QUERY_FAILURE_GRACE_MS, QUERY_FAILURE_MIN_ATTEMPTS, STARTUP_GRACE_MS, ready, type AccountNoticeData, type MemberEvent, type Read, type RoomNoticeData, type ServerNoticeRoom, type IdentityStatus, type WireEncryption } from './data'
import { megolm } from './resolve'

export const directDemoRoom = '!xia:matrix.example'
export const groupDemoRoom = '!studio:matrix.example'
export const replacementDemoRoom = '!reading:matrix.example'

export const accountScenarios = ['normal', 'initializing', 'device-unverified', 'device-verified', 'device-unknown', 'own-identity-changed', 'cross-signing', 'storage-missing', 'storage-incomplete', 'backup-missing', 'backup-inactive', 'backup-untrusted', 'backup-key-missing', 'backup-query-failed', 'server-notice', 'server-limit', 'server-unpinned', 'server-redacted', 'multiple', 'capacity-warning', 'capacity-and-identity'] as const

export const directScenarios = ['normal', 'identity-unknown', 'identity-unverified', 'identity-verified', 'identity-changed', 'verification-lost', 'unencrypted', 'unsupported-algorithm', 'ignored', 'peer-invited', 'peer-left'] as const

export const groupScenarios = ['normal', 'unencrypted', 'public-unencrypted', 'unsupported-algorithm', 'upgraded', 'read-only', 'kicked', 'banned', 'left', 'invited', 'knock', 'members-changed', 'group-identity-changed', 'single-verification-lost', 'membership-unknown', 'invite-revoked', 'knock-rejected'] as const

type AccountScenario = (typeof accountScenarios)[number]
type RoomScenario = (typeof directScenarios | typeof groupScenarios)[number]
export type NoticeScenarioScope = 'account' | 'direct' | 'group'

function identityFor(scenario: RoomScenario): Read<IdentityStatus> {
    const unknown = scenario === 'identity-unknown'
    const changed = scenario === 'identity-changed' || scenario === 'group-identity-changed'
    const lost = scenario === 'verification-lost' || scenario === 'members-changed' || scenario === 'single-verification-lost'
    const verified = !unknown && !changed && !lost && scenario !== 'identity-unverified'
    const trust = normalizeUserTrust({
        known: !unknown,
        needsUserApproval: changed || lost,
        isCrossSigningVerified: () => verified,
        wasCrossSigningVerified: () => verified || lost,
    })
    return trust === undefined ? { status: 'failed', failure: { reason: 'inconsistent', since: Date.now(), attempts: 1 } } : ready(trust)
}

function defaultAccount(session: MatrixSession, sessionId: string): AccountNoticeData {
    const backupInfo = { version: '1' }
    return {
        session,
        sessionId,
        source: 'demo',
        startedAt: Date.now() - STARTUP_GRACE_MS,
        serverRooms: [],
        device: ready('verified'),
        identity: ready('verified'),
        crossSigning: ready({
            ready: true,
            status: {
                publicKeysOnDevice: true,
                privateKeysInSecretStorage: true,
                privateKeysCachedLocally: { masterKey: true, selfSigningKey: true, userSigningKey: true },
            },
        }),
        secretStorage: ready({
            defaultKeyId: 'mock-4s',
            ready: true,
            secretStorageKeyValidityMap: {
                'm.cross_signing.master': true,
                'm.cross_signing.user_signing': true,
                'm.cross_signing.self_signing': true,
                'm.megolm_backup.v1': true,
            },
        }),
        backup: { info: ready(backupInfo), activeVersion: ready(backupInfo.version), trust: ready({ trusted: true, matchesDecryptionKey: true }) },
    }
}

function accountScenario(session: MatrixSession, sessionId: string, scenario: AccountScenario): AccountNoticeData {
    const baseline = defaultAccount(session, sessionId)
    const { backup, secretStorage } = baseline
    if (!backup || secretStorage?.status !== 'ready') return baseline
    const { 'm.megolm_backup.v1': backupSecret, ...crossSigningSecrets } = secretStorage.value.secretStorageKeyValidityMap
    const noBackupSecret = ready({ ...secretStorage.value, secretStorageKeyValidityMap: crossSigningSecrets })
    const missingStorage = ready({
        defaultKeyId: null,
        ready: false,
        secretStorageKeyValidityMap: {
            'm.cross_signing.master': false,
            'm.cross_signing.user_signing': false,
            'm.cross_signing.self_signing': false,
            ...(backupSecret ? { 'm.megolm_backup.v1': false } : {}),
        },
    })
    switch (scenario) {
        case 'initializing': {
            const initializing = { status: 'loading' } as const
            return { ...baseline, startedAt: Date.now(), device: initializing, identity: initializing, crossSigning: initializing, secretStorage: initializing, backup: { info: initializing }, serverRooms: [] }
        }
        case 'device-unverified':
            return { ...baseline, device: ready('unverified') }
        case 'device-unknown':
            return { ...baseline, device: ready('unknown') }
        case 'own-identity-changed':
        case 'capacity-and-identity':
            return {
                ...baseline,
                identity: ready('lost'),
                crossSigning: ready({
                    ready: false,
                    status: {
                        publicKeysOnDevice: true,
                        privateKeysInSecretStorage: true,
                        privateKeysCachedLocally: { masterKey: false, selfSigningKey: false, userSigningKey: false },
                    },
                }),
            }
        case 'cross-signing':
            return {
                ...baseline,
                crossSigning: ready({
                    ready: false,
                    status: {
                        publicKeysOnDevice: false,
                        privateKeysInSecretStorage: true,
                        privateKeysCachedLocally: { masterKey: false, selfSigningKey: false, userSigningKey: false },
                    },
                }),
                device: ready('unknown'),
                identity: identityFor('identity-unknown'),
                deviceDependsOnCrossSigning: true,
            }
        case 'storage-missing':
        case 'multiple':
            return {
                ...baseline,
                secretStorage: missingStorage,
                identity: scenario === 'multiple' ? ready('lost') : baseline.identity,
                device: scenario === 'multiple' ? ready('unverified') : baseline.device,
                crossSigning: ready({
                    ready: true,
                    status: {
                        publicKeysOnDevice: true,
                        privateKeysInSecretStorage: false,
                        privateKeysCachedLocally: { masterKey: true, selfSigningKey: true, userSigningKey: true },
                    },
                }),
                backup: scenario === 'multiple' ? { ...backup, trust: ready({ trusted: true, matchesDecryptionKey: false }) } : backup,
            }
        case 'storage-incomplete':
            return {
                ...baseline,
                secretStorage: ready({
                    ...secretStorage.value,
                    ready: false,
                    secretStorageKeyValidityMap: { ...secretStorage.value.secretStorageKeyValidityMap, 'm.megolm_backup.v1': false },
                }),
            }
        case 'backup-missing':
            return { ...baseline, backup: { info: ready(null), absenceConfirmed: true, activeVersion: ready(null) }, secretStorage: noBackupSecret }
        case 'backup-inactive':
            // The version read succeeded. Local enablement failed after the SDK cached the version.
            return { ...baseline, backup: { ...backup, activeVersion: ready(null) }, secretStorage: noBackupSecret }
        case 'backup-untrusted':
            return { ...baseline, backup: { ...backup, activeVersion: ready(null), inactiveBecauseUntrusted: true, trust: ready({ trusted: false, matchesDecryptionKey: false }) }, secretStorage: noBackupSecret }
        case 'backup-key-missing':
            return { ...baseline, backup: { ...backup, trust: ready({ trusted: true, matchesDecryptionKey: false }) } }
        case 'backup-query-failed':
            return { ...baseline, backup: { info: { status: 'failed', failure: { reason: 'query', attempts: QUERY_FAILURE_MIN_ATTEMPTS, since: Date.now() - QUERY_FAILURE_GRACE_MS } } }, secretStorage: noBackupSecret }
        default:
            return baseline
    }
}

function scenarioState(events: readonly IStateEvent[], scenario: RoomScenario, roomId: string, owner: string, peer?: string) {
    let result = [...events]
    const other = events.find((event) => event.type === EventType.RoomMember && event.state_key !== owner)?.state_key
    const moderator = other ?? '@moderator:matrix.example'
    function set<K extends keyof StateEvents>(type: K, content: K extends EventType.RoomEncryption ? WireEncryption : StateEvents[K], state_key = '', sender = owner, prev_content?: IStateEvent['prev_content']) {
        result = result
            .filter((event) => event.type !== type || event.state_key !== state_key)
            .concat({
                room_id: roomId,
                type,
                state_key,
                sender,
                content,
                event_id: `$mock-${scenario}-${type}-${state_key}`,
                origin_server_ts: 1780000000000,
                unsigned: prev_content && { prev_content },
            })
    }
    switch (scenario) {
        case 'unencrypted':
        case 'public-unencrypted':
            result = result.filter((event) => event.type !== EventType.RoomEncryption)
            if (scenario === 'public-unencrypted') set(EventType.RoomJoinRules, { join_rule: JoinRule.Public })
            break
        case 'unsupported-algorithm':
            set(EventType.RoomEncryption, { algorithm: 'org.example.experimental' })
            break
        case 'ignored':
        case 'normal':
            break
        case 'peer-invited':
            if (peer) set(EventType.RoomMember, { membership: KnownMembership.Invite, is_direct: true }, peer)
            break
        case 'peer-left':
            if (peer) set(EventType.RoomMember, { membership: KnownMembership.Leave }, peer, peer, { membership: KnownMembership.Join })
            break
        case 'upgraded':
            set(EventType.RoomPowerLevels, { users: { [moderator]: 100 }, events_default: 100 }, '', moderator)
            set(EventType.RoomTombstone, { body: 'This room has been upgraded.', replacement_room: replacementDemoRoom }, '', moderator)
            break
        case 'read-only':
            set(
                EventType.RoomPowerLevels,
                {
                    users: { [moderator]: 100 },
                    events: {
                        [EventType.RoomMessage]: 50,
                        [EventType.RoomMessageEncrypted]: 50,
                    },
                },
                '',
                moderator,
            )
            break
        case 'kicked':
        case 'banned':
            set(EventType.RoomPowerLevels, { users: { [moderator]: 100 } }, '', moderator)
            set(EventType.RoomMember, { membership: scenario === 'kicked' ? KnownMembership.Leave : KnownMembership.Ban }, owner, moderator, { membership: KnownMembership.Join })
            break
        case 'left':
            set(EventType.RoomMember, { membership: KnownMembership.Leave }, owner, owner, { membership: KnownMembership.Join })
            break
        case 'invited':
            set(EventType.RoomMember, { membership: KnownMembership.Invite }, owner, moderator)
            break
        case 'knock':
            set(EventType.RoomJoinRules, { join_rule: JoinRule.Knock }, '', moderator)
            set(EventType.RoomMember, { membership: KnownMembership.Knock }, owner)
            break
        case 'membership-unknown':
            set(EventType.RoomMember, { membership: KnownMembership.Leave }, owner)
            break
        case 'invite-revoked':
        case 'knock-rejected':
            set(EventType.RoomMember, { membership: KnownMembership.Leave }, owner, moderator, {
                membership: scenario === 'invite-revoked' ? KnownMembership.Invite : KnownMembership.Knock,
            })
            break
        case 'group-identity-changed':
        case 'single-verification-lost':
        case 'members-changed':
            set(EventType.RoomEncryption, { algorithm: megolm })
            break
    }
    return result
}

function membership(value: unknown): value is MemberEvent['content']['membership'] {
    return Object.values(KnownMembership).some((membership) => membership === value)
}

function memberEvents(events: readonly IStateEvent[]): Record<string, MemberEvent> {
    return Object.fromEntries(
        events.flatMap((event) => {
            const current: unknown = event.content.membership
            if (event.type !== EventType.RoomMember || !membership(current)) return []
            const previous: unknown = (event.unsigned?.prev_content ?? event.prev_content)?.membership
            const member: MemberEvent = {
                ...event,
                type: EventType.RoomMember,
                content: { ...event.content, membership: current },
                prev_content: membership(previous) ? { membership: previous } : undefined,
            }
            return [[event.state_key, member]]
        }),
    )
}

export function createMockNoticeProvider(directPeer?: string) {
    let scenarios: Record<NoticeScenarioScope, string> = { account: 'normal', direct: 'normal', group: 'normal' }
    let ignored: AccountDataEvents[EventType.IgnoredUserList] = { ignored_users: {} }

    function roomScenario(id: string): RoomScenario {
        return directScenarios.find((choice) => id === directDemoRoom && scenarios.direct === choice) ?? groupScenarios.find((choice) => id === groupDemoRoom && scenarios.group === choice) ?? 'normal'
    }

    return {
        scenarios: () => ({ ...scenarios }),
        setScenario(scope: NoticeScenarioScope, value: string) {
            const options: readonly string[] = { account: accountScenarios, direct: directScenarios, group: groupScenarios }[scope]
            if (!options.includes(value)) return
            scenarios = { ...scenarios, [scope]: value }
            if (scope === 'direct' && directPeer) {
                const ignored_users = { ...ignored.ignored_users }
                if (value === 'ignored') ignored_users[directPeer] = {}
                else delete ignored_users[directPeer]
                ignored = { ignored_users }
            }
        },
        unignore(userId: string) {
            const ignored_users = { ...ignored.ignored_users }
            delete ignored_users[userId]
            ignored = { ignored_users }
            if (scenarios.direct === 'ignored') scenarios = { ...scenarios, direct: 'normal' }
        },
        roomState(events: readonly IStateEvent[], id: string, owner: string, peer?: string) {
            const scenario = roomScenario(id)
            return scenario === 'normal' ? events : scenarioState(events, scenario, id, owner, peer)
        },
        room(id: string, owner: string, events: readonly IStateEvent[], maySend: boolean): RoomNoticeData {
            const members = memberEvents(events)
            const encryptionEvent = events.find((event) => event.type === EventType.RoomEncryption && event.state_key === '')
            const algorithm: unknown = encryptionEvent?.content.algorithm
            const joinRuleEvent = events.find((event) => event.type === EventType.RoomJoinRules && event.state_key === '')
            const joinRule = joinRuleEvent?.content.join_rule
            const historyVisibility = events.find((event) => event.type === EventType.RoomHistoryVisibility && event.state_key === '')?.content.history_visibility
            const replacement: unknown = events.find((event) => event.type === EventType.RoomTombstone && event.state_key === '')?.content.replacement_room
            const targets = Object.values(members)
                .filter(({ content }) => content.membership === KnownMembership.Join || (content.membership === KnownMembership.Invite && historyVisibility !== HistoryVisibility.Joined))
                .map(({ state_key }) => state_key)
            const initializing = scenarios.account === 'initializing'
            const otherMembers = targets.filter((userId) => userId !== owner)
            const scenario = roomScenario(id)
            const affected = new Set(otherMembers.slice(scenario === 'single-verification-lost' ? -1 : -2))
            return {
                roomId: id,
                isSpace: events.some((event) => event.type === EventType.RoomCreate && event.state_key === '' && event.content.type === 'm.space'),
                joinRuleEventId: joinRuleEvent?.event_id,
                canAttemptJoin: id === groupDemoRoom && (scenarios.group === 'invited' || (scenarios.group === 'left' && joinRule === JoinRule.Public)),
                joinRule: Object.values(JoinRule).find((rule) => rule === joinRule),
                hasEncryptionStateEvent: ready(Boolean(encryptionEvent)),
                encryption: typeof algorithm === 'string' ? { algorithm } : undefined,
                cryptoEncryption: initializing ? { status: 'loading' } : ready(algorithm === megolm),
                membership: members[owner]?.content.membership,
                myMemberEvent: members[owner],
                maySend: ready(maySend),
                members: ready(members),
                encryptionTargets: ready(targets),
                identities: Object.fromEntries(
                    otherMembers.map((userId): [string, Read<IdentityStatus>] => {
                        const trust = affected.has(userId) ? identityFor(scenario) : ready<IdentityStatus>('verified')
                        return [userId, initializing ? { status: 'loading' } : trust]
                    }),
                ),
                tombstone: typeof replacement === 'string' ? { body: 'This room has been upgraded.', replacement_room: replacement } : undefined,
            }
        },
        serverRoom(roomId: string, membership: Membership, tags: ServerNoticeRoom['tags'], pinned: ServerNoticeRoom['pinned'], timeline: readonly MatrixEvent[]): ServerNoticeRoom {
            const redactedIds = new Set(timeline.flatMap((event) => redactionTarget(event) ?? []))
            return {
                roomId,
                membership,
                tags,
                pinned,
                events: timeline
                    .filter((event) => event.type === EventType.RoomMessage && event.content.msgtype === 'm.server_notice')
                    .map((event) => ({
                        ...event,
                        redacted: Boolean(event.unsigned?.redacted_because) || redactedIds.has(event.event_id),
                    })),
            }
        },
        account(session: MatrixSession, sessionId: string, serverRooms: readonly ServerNoticeRoom[]): AccountNoticeData {
            const scenario = accountScenarios.find((value) => value === scenarios.account) ?? 'normal'
            const blockedRoom = ['server-limit', 'multiple'].includes(scenario) ? serverRooms.find(({ pinned }) => pinned.pinned.includes('$server')) : undefined
            const serviceLimit = blockedRoom && { roomId: blockedRoom.roomId, eventId: '$server', affectedRoomIds: [], sendBlockedRoomIds: scenario === 'multiple' ? [directDemoRoom, groupDemoRoom] : [groupDemoRoom] }
            return { ...accountScenario(session, sessionId, scenario), serviceLimit, ignoredUsers: ready(Object.keys(ignored.ignored_users)), serverRooms }
        },
    }
}

/** Simulated server updates in the tagged room. Replacing a scenario also clears its demo events. */
export function mockServerNoticeUpdate(roomId: string, scenario: string, stamp: (id: string, sender: string) => Pick<MatrixEvent, 'room_id' | 'event_id' | 'origin_server_ts' | 'sender'>) {
    const sender = '@server:matrix.example'
    const announcementId = '$server-general'
    const redactionId = '$server-general-redaction'
    const isAnnouncement = ['server-notice', 'server-unpinned', 'server-redacted'].includes(scenario)
    const events: MatrixEvent[] = []
    if (isAnnouncement) {
        events.push({
            ...stamp(roomId, sender),
            event_id: announcementId,
            type: EventType.RoomMessage,
            content: { msgtype: 'm.server_notice', body: '服务器将于周日维护。', server_notice_type: 'org.example.maintenance' },
        })
    }
    if (scenario === 'server-redacted') {
        events.push({ ...stamp(roomId, sender), event_id: redactionId, type: EventType.RoomRedaction, content: { redacts: announcementId } })
    }
    const pinned = ['server-limit', 'multiple', 'capacity-warning', 'capacity-and-identity'].includes(scenario) ? ['$server'] : scenario === 'server-notice' || scenario === 'server-redacted' ? [announcementId] : []
    return { events, pinned, replaces: new Set([announcementId, redactionId]) }
}
