import type { AccountNoticeData } from './data'

export const policies = {
    SERVER_USAGE_LIMIT: ['warning', 550],
    OWN_IDENTITY_VERIFICATION_LOST: ['error', 950],
    CROSS_SIGNING_NOT_READY: ['warning', 700],
    DEVICE_UNVERIFIED: ['warning', 690],
    DEVICE_VERIFICATION_UNKNOWN: ['warning', 685],
    BACKUP_UNTRUSTED: ['warning', 650],
    BACKUP_KEY_MISSING: ['warning', 640],
    SECRET_STORAGE_INCOMPLETE: ['warning', 631],
    SECRET_STORAGE_MISSING: ['warning', 630],
    BACKUP_MISSING: ['warning', 620],
    BACKUP_DISABLED: ['warning', 610],
    BACKUP_QUERY_FAILED: ['warning', 600],
    SERVER_ANNOUNCEMENT: ['info', 300],
    ROOM_SERVICE_BLOCKED: ['error', 1000],
    ROOM_ENCRYPTION_UNSUPPORTED: ['error', 950],
    ROOM_IDENTITY_VERIFICATION_LOST: ['error', 920],
    ROOM_UPGRADED: ['info', 790],
    ROOM_BANNED: ['warning', 780],
    ROOM_KICKED: ['warning', 770],
    ROOM_INVITE_REVOKED: ['warning', 765],
    ROOM_KNOCK_REJECTED: ['warning', 765],
    ROOM_LEFT: ['info', 760],
    ROOM_NOT_JOINED: ['info', 760],
    ROOM_INVITED: ['info', 750],
    ROOM_KNOCK_PENDING: ['info', 740],
    ROOM_IDENTITY_CHANGED: ['warning', 700],
    DM_IDENTITY_UNKNOWN: ['warning', 690],
    DM_IDENTITY_UNVERIFIED: ['warning', 680],
    ROOM_UNENCRYPTED_PRIVATE: ['warning', 670],
    DM_PEER_LEFT: ['warning', 650],
    ROOM_READ_ONLY: ['info', 600],
    DM_PEER_IGNORED: ['info', 500],
    DM_PEER_INVITED: ['info', 490],
    ROOM_UNENCRYPTED_PUBLIC: ['info', 300],
} as const

export type NoticeType = keyof typeof policies
type Severity = (typeof policies)[NoticeType][0]
export type NoticeAction = { kind: 'openRoom' | 'roomSettings' | 'unignore' | 'joinRoom' | 'acceptInvite'; target: string } | { kind: 'announcement'; target: string; eventId: string } | { kind: 'retryBackup' }
type DismissPolicy = 'never' | 'session' | 'until-state-change'

export interface Notice {
    id: string
    type: NoticeType
    scope: 'account' | 'server' | 'room'
    accountKey: string
    roomId?: string
    userIds?: readonly string[]
    theme: Severity
    priority: number
    message: { key: string; params?: Record<string, string | number> }
    action?: NoticeAction
    dismissPolicy: DismissPolicy
    fingerprint?: string
    announcementTime?: number
}

export function accountStorageKey({ session, source }: AccountNoticeData) {
    return JSON.stringify([source, session.baseUrl, session.user_id, session.device_id])
}

export function accountKey(account: AccountNoticeData) {
    return JSON.stringify([accountStorageKey(account), account.sessionId])
}

type NoticeOptions = Partial<Pick<Notice, 'userIds' | 'action' | 'fingerprint' | 'dismissPolicy' | 'announcementTime' | 'priority' | 'theme' | 'scope'>> & {
    entity?: string
    variant?: 'direct'
    params?: Record<string, string | number>
}

export function noticeFactory(account: AccountNoticeData, roomId?: string) {
    const key = accountKey(account)
    return (type: NoticeType, { params, entity, variant, ...options }: NoticeOptions = {}): Notice => ({
        id: JSON.stringify([key, roomId, type, entity]),
        type,
        scope: roomId ? 'room' : 'account',
        accountKey: key,
        roomId,
        theme: policies[type][0],
        priority: policies[type][1],
        message: { key: `notices.${variant ?? 'messages'}.${type}`, params },
        dismissPolicy: 'never',
        ...options,
    })
}
