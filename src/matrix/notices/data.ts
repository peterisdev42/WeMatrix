import type { AccountDataEvents, EventType, IRoomEvent, IStateEvent, MatrixClient, Membership, Room, StateEvents } from 'matrix-js-sdk'
import type { CryptoApi, UserVerificationStatus } from 'matrix-js-sdk/lib/crypto-api/index.js'
import type { RoomOutboundFacts } from '../composer'
import type { MatrixSession } from '../service'

export const STARTUP_GRACE_MS = 15_000
export const QUERY_FAILURE_GRACE_MS = 30_000
export const QUERY_FAILURE_MIN_ATTEMPTS = 2

type Failure = { reason: 'query' | 'inconsistent'; since: number; attempts: number; terminal?: boolean }
export type Read<T> = { status: 'ready'; value: T; observedAt: number } | { status: 'stale'; value: T; observedAt: number; failure: Failure } | { status: 'loading' } | { status: 'unavailable'; reason: 'unsupported' | 'no-source' } | { status: 'failed'; failure: Failure }

export const ready = <T>(value: T, observedAt = 0): Read<T> => ({ status: 'ready', value, observedAt })

export function valueOf<T>(read?: Read<T>): T | undefined {
    return read?.status === 'ready' ? read.value : undefined
}

export function lastKnown<T>(read?: Read<T>): T | undefined {
    return read?.status === 'stale' ? read.value : valueOf(read)
}

export function queryFailed(read: Read<unknown> | undefined, now: number) {
    if (read?.status !== 'failed' && read?.status !== 'stale') return false
    const { since, attempts, terminal } = read.failure
    return terminal === true || (attempts >= QUERY_FAILURE_MIN_ATTEMPTS && now - since >= QUERY_FAILURE_GRACE_MS)
}

export type IdentityStatus = 'verified' | 'lost' | 'changed' | 'unknown' | 'unverified'

export function normalizeUserTrust(status: Pick<UserVerificationStatus, 'known' | 'needsUserApproval' | 'isCrossSigningVerified' | 'wasCrossSigningVerified'>): IdentityStatus | undefined {
    const verified = status.isCrossSigningVerified()
    const previouslyVerified = status.wasCrossSigningVerified()
    if (!status.known) return verified || previouslyVerified || status.needsUserApproval ? undefined : 'unknown'
    if (verified) return 'verified'
    if (previouslyVerified) return 'lost'
    return status.needsUserApproval ? 'changed' : 'unverified'
}

type CryptoResult<K extends keyof CryptoApi> = CryptoApi[K] extends (...args: never[]) => infer Result ? Awaited<Result> : never
export type MemberEvent = Omit<IStateEvent, 'content' | 'prev_content' | 'type'> & {
    type: EventType.RoomMember
    content: StateEvents[EventType.RoomMember]
    prev_content?: Partial<StateEvents[EventType.RoomMember]>
}

export interface BackupData {
    info: Read<{ version: string } | null>
    /** v45.2.0 also returns null on fetch failure. Require the protocol's M_NOT_FOUND evidence. */
    absenceConfirmed?: boolean
    /** Publish only after the initial backup check has settled and for the same info version. */
    activeVersion?: Read<CryptoResult<'getActiveSessionBackupVersion'>>
    trust?: Read<CryptoResult<'isKeyBackupTrusted'>>
    inactiveBecauseUntrusted?: boolean
}

export interface AccountNoticeData {
    session: MatrixSession
    source: 'demo' | 'matrix'
    startedAt: number
    sessionBlocked?: boolean
    /** Opaque login lifetime, renewed even when logging in with the same user and device. */
    sessionId: string
    device?: Read<'verified' | 'unverified' | 'unknown'>
    deviceDependsOnCrossSigning?: boolean
    identity?: Read<IdentityStatus>
    crossSigning?: Read<{ ready: CryptoResult<'isCrossSigningReady'>; status: CryptoResult<'getCrossSigningStatus'> }>
    secretStorage?: Read<CryptoResult<'getSecretStorageStatus'>>
    backup?: BackupData
    ignoredUsers?: Read<ReturnType<MatrixClient['getIgnoredUsers']>>
    serverRooms: readonly ServerNoticeRoom[]
    serviceLimit?: { roomId: string; eventId: string; affectedRoomIds: readonly string[]; sendBlockedRoomIds?: readonly string[] }
}

export interface ServerNoticeRoom {
    roomId: string
    membership: Membership
    tags: Room['tags']
    pinned: StateEvents[EventType.RoomPinnedEvents]
    /** Current MatrixEvent snapshots from this room, including redaction state. */
    events: readonly (Pick<IRoomEvent, 'event_id' | 'type' | 'content' | 'origin_server_ts'> & { room_id: string; redacted: boolean; state_key?: string })[]
}

// The SDK type enumerates Megolm. Remote wire events can carry other algorithms.
export type WireEncryption = Omit<StateEvents[EventType.RoomEncryption], 'algorithm'> & { algorithm: string }

export interface RoomNoticeData {
    roomId: string
    isSpace?: boolean
    joinRuleEventId?: string
    joinRule?: StateEvents[EventType.RoomJoinRules]['join_rule']
    hasEncryptionStateEvent: Read<ReturnType<Room['hasEncryptionStateEvent']>>
    encryption?: WireEncryption
    cryptoEncryption: Read<CryptoResult<'isEncryptionEnabledInRoom'>>
    membership?: ReturnType<Room['getMyMembership']>
    myMemberEvent?: MemberEvent
    canAttemptJoin?: boolean
    outbound?: RoomOutboundFacts
    maySend?: Read<ReturnType<Room['maySendMessage']>>
    members: Read<Readonly<Record<string, MemberEvent>>>
    encryptionTargets?: Read<readonly string[]>
    identities: Readonly<Partial<Record<string, Read<IdentityStatus>>>>
    tombstone?: StateEvents[EventType.RoomTombstone]
}

export interface MatrixNoticeData {
    account: AccountNoticeData
    direct?: Read<AccountDataEvents[EventType.Direct]>
    rooms: Readonly<Partial<Record<string, RoomNoticeData>>>
}
