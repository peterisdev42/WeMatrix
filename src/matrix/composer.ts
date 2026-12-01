import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { lastKnown, valueOf, type RoomNoticeData } from './notices/data'
import { megolm, outgoingEventType, replacementRoomId } from './room-state'
import type { MessageInput, MatrixSnapshot } from './service'

export type Capability = 'allowed' | 'blocked' | 'unknown'
export interface RoomOutboundFacts {
    version?: Capability
    crypto?: Capability
    trust?: Capability
    service?: Capability
    draftStorage?: Capability
    leaving?: boolean
    sendBackoff?: boolean
    eventPermissions: Readonly<Partial<Record<string, boolean>>>
}

export function composerEventType(kind: MessageInput['kind']) {
    if (kind === 'sticker') return EventType.Sticker
    if (kind === 'poll') return EventType.PollStart
    return EventType.RoomMessage
}

export type ComposerMode = 'hidden' | 'draft-only' | 'ready'
export interface RoomComposerDecision {
    mode: ComposerMode
    canEditDraft: boolean
    canSendMessage: boolean
    primaryReason: string
    reasons: readonly string[]
}

export function selectRoomComposer(snapshot: MatrixSnapshot | undefined, roomId: string, options: { offline?: boolean; targetUnavailable?: boolean } = {}): RoomComposerDecision {
    const session = snapshot?.session
    const account = snapshot?.noticeData?.account
    const sameSession = session && account && session.baseUrl === account.session.baseUrl && session.user_id === account.session.user_id && session.device_id === account.session.device_id
    const room = sameSession ? snapshot?.noticeData?.rooms[roomId] : undefined
    const outbound = room?.outbound
    const encryptionState = valueOf(room?.hasEncryptionStateEvent)
    const cryptoState = valueOf(room?.cryptoEncryption)
    const encrypted = encryptionState === true || cryptoState === true || Boolean(room?.encryption)
    const stateUnknown = encryptionState === undefined || (!encrypted && cryptoState === undefined)
    const permission = lastKnown(room?.maySend)
    const hidden = [
        [!session || account?.sessionBlocked, 'SESSION_BLOCKED'],
        [!snapshot?.rooms[roomId] || room?.isSpace, 'NOT_CHAT_SURFACE'],
        [room?.membership && room.membership !== KnownMembership.Join, 'MEMBERSHIP_NOT_JOINED'],
        [!room?.membership, 'MEMBERSHIP_UNKNOWN'],
        [outbound?.version === 'blocked', 'ROOM_VERSION_UNSUPPORTED'],
        [room?.encryption && room.encryption.algorithm !== megolm, 'ROOM_ENCRYPTION_UNSUPPORTED'],
        [replacementRoomId(roomId, room?.tombstone?.replacement_room), 'ROOM_UPGRADED'],
        [permission === false, 'MESSAGE_PERMISSION_DENIED'],
    ] as const
    const draftOnly = [
        [outbound?.leaving, 'LEAVING'],
        [(permission !== false && valueOf(room?.maySend) !== true) || stateUnknown || outbound?.version === 'unknown' || (encrypted && outbound?.trust === 'unknown'), 'REQUIRED_STATE_UNKNOWN'],
        [options.targetUnavailable, 'TARGET_UNAVAILABLE'],
        [(encrypted && outbound?.crypto !== 'allowed') || (encryptionState === true && !room?.encryption), 'OUTBOUND_CRYPTO_UNAVAILABLE'],
        [encrypted && outbound?.trust === 'blocked', 'TRUST_POLICY_BLOCKED'],
        [options.offline, 'OFFLINE'],
        [outbound?.service === 'blocked' || account?.serviceLimit?.sendBlockedRoomIds?.includes(roomId), 'SERVICE_SEND_BLOCKED'],
        [outbound?.sendBackoff, 'SEND_BACKOFF'],
        [outbound?.draftStorage === 'blocked', 'STORAGE_BLOCKED'],
    ] as const
    const structural = hidden.flatMap(([blocked, reason]) => (blocked ? [reason] : []))
    const temporary = draftOnly.flatMap(([blocked, reason]) => (blocked ? [reason] : []))
    const reasons = [...structural, ...temporary]
    const mode = structural.length ? 'hidden' : temporary.length ? 'draft-only' : 'ready'
    return { mode, canSendMessage: mode === 'ready', canEditDraft: mode !== 'hidden' && outbound?.draftStorage !== 'blocked', primaryReason: reasons[0] ?? 'READY', reasons }
}

export function canSendRoomEvent(room: RoomNoticeData | undefined, eventType: string) {
    if (room?.membership !== KnownMembership.Join || room.outbound?.eventPermissions[eventType] !== true) return false
    if (outgoingEventType(eventType, true) !== EventType.RoomMessageEncrypted || eventType === EventType.RTCMembership) return true
    const state = valueOf(room.hasEncryptionStateEvent)
    const crypto = valueOf(room.cryptoEncryption)
    if (state === false && crypto === false && !room.encryption) return true
    const supported = room.encryption?.algorithm === megolm || (state === false && crypto === true && !room.encryption)
    return state !== undefined && supported && room.outbound.crypto === 'allowed' && room.outbound.trust !== 'blocked' && room.outbound.trust !== 'unknown'
}
