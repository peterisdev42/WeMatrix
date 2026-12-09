import type { McrCommit, McrIntent, McrMemberBatchIntent, McrMemberBatchResult, McrSnapshot } from '@/mcr-ui/model'
import type { EventType, IJoinedRoom, IRoomEvent, IPresenceOpts, IPublicRoomsChunkRoom, LoginRequest, LoginResponse, MatrixClient, Membership, StateEvents, TimelineEvents } from 'matrix-js-sdk'
import type { TimelineMessage } from './events'
import type { MatrixNoticeData } from './notices/data'
import type { NoticeScenarioScope } from './notices/mock'

export type MatrixSession = Pick<LoginResponse, 'user_id' | 'device_id'> & { baseUrl: string }
export type MatrixLogin = { baseUrl: string; request: LoginRequest }
export type CreateConversation = { kind: 'room' | 'space'; name: string; topic: string }
export type MessageTarget = { replyTo?: string; threadRoot?: string }
export type RoomSnapshot = Readonly<{
    room_id: string
    name: string
    topic: string
    num_joined_members: number
    join_rule?: StateEvents[EventType.RoomJoinRules]['join_rule']
    membership?: Membership
    is_encrypted: boolean
    unread_notifications?: IJoinedRoom['unread_notifications']
    can_pin: boolean
    muted: boolean
    pinned: readonly string[]
}>

export type SpaceSnapshot = RoomSnapshot & { readonly children: readonly string[] }
export type StickerSnapshot = { uri: string; preview?: string }
export type ProfileSnapshot = Readonly<{ user_id: string } & Awaited<ReturnType<MatrixClient['getProfileInfo']>>>
export type RtcMembership = Extract<TimelineEvents[EventType.RTCMembership], { application: object }>
export type RtcIntent = 'm.audio' | 'm.video'
export type RtcSnapshot = {
    room_id: string
    slot_id: string
    memberships: readonly RtcMembership[]
    local?: { member_id: string; microphone_enabled: boolean; camera_enabled: boolean }
}

export interface MatrixSnapshot {
    readonly mcr?: McrSnapshot
    readonly session: MatrixSession | null
    readonly noticeData?: MatrixNoticeData
    readonly noticeScenarios?: Readonly<Record<NoticeScenarioScope, string>>
    readonly rooms: Readonly<Record<string, RoomSnapshot>>
    readonly joinedRoomIds: readonly string[]
    readonly spaces: readonly SpaceSnapshot[]
    readonly directory: readonly IPublicRoomsChunkRoom[]
    readonly profiles: Readonly<Record<string, ProfileSnapshot>>
    readonly direct: Readonly<Record<string, readonly string[]>>
    readonly presence: IPresenceOpts['presence']
    readonly notifications: boolean
    readonly timelines: Readonly<Record<string, readonly Readonly<IRoomEvent>[]>>
    readonly messages: Readonly<Record<string, readonly TimelineMessage[]>>
    readonly reported: Readonly<Record<string, readonly string[]>>
    readonly stickers: readonly StickerSnapshot[]
    readonly calls: Readonly<Record<string, RtcSnapshot>>
}

export type MessageInput = { kind: 'text'; body: string } | { kind: 'image' | 'file' | 'audio'; file: File; duration?: number; width?: number; height?: number } | { kind: 'sticker'; uri: string } | { kind: 'location'; latitude: number; longitude: number; label: string } | { kind: 'poll'; question: string; answers: string[] }

export interface MatrixService {
    /** Delivers the current snapshot immediately and later commits until unsubscribed. */
    subscribe(listener: (snapshot: MatrixSnapshot) => void): () => void
    login(input: MatrixLogin): Promise<void>
    logout(): Promise<void>
    setNoticeScenario?(scope: NoticeScenarioScope, scenario: string): void
    retryBackupNotice?(): Promise<void>
    joinFromNotice?(roomId: string): Promise<void>
    unignoreUser?(userId: string): Promise<void>
    joinRoom(roomId: string): Promise<void>
    createConversation(input: CreateConversation): Promise<string>
    confirmMcrMemberBatch?(intent: McrMemberBatchIntent): string
    commitMcrMemberBatch?(intent: McrMemberBatchIntent, token: string, signal?: AbortSignal): Promise<McrMemberBatchResult>
    confirmMcr?(intent: McrIntent): string
    cancelMcr?(token: string): void
    commitMcr?(intent: McrIntent, token?: string, signal?: AbortSignal): Promise<McrCommit>
    openDirectChat(userId: string): Promise<string>
    markRead(roomId: string, shareReceipt: boolean): Promise<void>
    setDisplayName(name: string): Promise<void>
    setPresence(presence: IPresenceOpts['presence']): Promise<void>
    setNotifications(enabled: boolean): Promise<void>
    setRoomMuted(roomId: string, muted: boolean): Promise<void>
    sendMessage(roomId: string, input: MessageInput, target?: MessageTarget): Promise<void>
    editMessage(roomId: string, eventId: string, body: string): Promise<void>
    toggleReaction(roomId: string, eventId: string, key: string): Promise<void>
    redactMessage(roomId: string, eventId: string): Promise<void>
    forwardMessage(sourceRoomId: string, targetRoomId: string, eventId: string): Promise<void>
    togglePinned(roomId: string, eventId: string): Promise<void>
    reportMessage(roomId: string, eventId: string, reason: string): Promise<void>
    vote(roomId: string, eventId: string, answerId: string): Promise<void>
    endPoll(roomId: string, eventId: string): Promise<void>
    joinCall(roomId: string, intent: RtcIntent, stream: MediaStream): Promise<void>
    setCallMedia(roomId: string, kind: 'audio' | 'video', enabled: boolean): Promise<void>
    leaveCall(roomId: string): Promise<void>
}
