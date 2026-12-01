import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { JoinRule } from 'matrix-js-sdk/lib/@types/partials.js'
import { lastKnown, queryFailed, STARTUP_GRACE_MS, valueOf, type AccountNoticeData, type MatrixNoticeData, type RoomNoticeData, type ServerNoticeRoom } from './data'
import { noticeFactory, type Notice, type NoticeType } from './model'

import { megolm, replacementRoomId } from '../room-state'

export { megolm } from '../room-state'
const usageLimit = 'm.server_notice.usage_limit_reached'

function nonempty(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0
}

export function activeServerNotices({ roomId, membership, tags, pinned, events }: ServerNoticeRoom) {
    if (membership !== KnownMembership.Join || !Object.prototype.hasOwnProperty.call(tags, 'm.server_notice')) return []
    const pinnedIds = new Set(pinned.pinned)
    return events.flatMap(({ event_id, room_id, redacted, state_key, type, content, origin_server_ts }) => {
        if (room_id !== roomId || redacted || state_key !== undefined || type !== EventType.RoomMessage || !pinnedIds.has(event_id)) return []
        const { msgtype, server_notice_type, limit_type, admin_contact, body } = content
        if (msgtype !== 'm.server_notice' || !nonempty(server_notice_type) || !nonempty(body)) return []
        if (limit_type !== undefined && !nonempty(limit_type)) return []
        if (admin_contact !== undefined && (!nonempty(admin_contact) || !URL.canParse(admin_contact))) return []
        const limited = server_notice_type === usageLimit
        if (limited && (limit_type === undefined || admin_contact === undefined)) return []
        return [{ eventId: event_id, time: origin_server_ts, body, limited, adminContact: admin_contact, limitType: limit_type }]
    })
}

export function resolveAccountNotices(account: AccountNoticeData, now: number): Notice[] {
    const make = noticeFactory(account)
    const notices = account.serverRooms.flatMap((room) =>
        activeServerNotices(room).map(({ eventId, time, body, limited }) => {
            const blocked = limited && account.serviceLimit?.eventId === eventId && account.serviceLimit.roomId === room.roomId
            return make(limited ? 'SERVER_USAGE_LIMIT' : 'SERVER_ANNOUNCEMENT', {
                scope: 'server',
                params: limited ? undefined : { body },
                entity: JSON.stringify([room.roomId, eventId]),
                announcementTime: time,
                action: { kind: 'announcement', target: room.roomId, eventId },
                dismissPolicy: limited ? 'never' : 'session',
                ...(blocked ? { theme: 'error', priority: 980 } : {}),
            })
        }),
    )
    if (lastKnown(account.identity) === 'lost') notices.push(make('OWN_IDENTITY_VERIFICATION_LOST'))

    const crossSigning = lastKnown(account.crossSigning)
    if (crossSigning?.ready === false) notices.push(make('CROSS_SIGNING_NOT_READY'))
    const device = lastKnown(account.device)
    const startupSettled = now - account.startedAt >= STARTUP_GRACE_MS
    if (!(crossSigning?.ready === false && account.deviceDependsOnCrossSigning)) {
        if (device === 'unverified') notices.push(make('DEVICE_UNVERIFIED'))
        else if ((startupSettled && valueOf(account.device) === 'unknown') || queryFailed(account.device, now)) notices.push(make('DEVICE_VERIFICATION_UNKNOWN'))
    }

    const storage = lastKnown(account.secretStorage)
    if (startupSettled && storage?.defaultKeyId === null) notices.push(make('SECRET_STORAGE_MISSING'))
    else if (startupSettled && storage?.defaultKeyId && Object.values(storage.secretStorageKeyValidityMap).includes(false)) notices.push(make('SECRET_STORAGE_INCOMPLETE'))

    const backup = account.backup
    const info = lastKnown(backup?.info)
    if (startupSettled && info === null && backup?.absenceConfirmed) notices.push(make('BACKUP_MISSING'))
    if (info) {
        const trust = lastKnown(backup?.trust)
        if (trust?.trusted === false) notices.push(make('BACKUP_UNTRUSTED'))
        if (startupSettled && lastKnown(backup?.activeVersion) === null && !(trust?.trusted === false && backup?.inactiveBecauseUntrusted)) notices.push(make('BACKUP_DISABLED'))
        if (trust?.matchesDecryptionKey === false) notices.push(make('BACKUP_KEY_MISSING'))
    }
    if (queryFailed(backup?.info, now)) notices.push(make('BACKUP_QUERY_FAILED', { action: { kind: 'retryBackup' } }))
    return notices
}

export function publicEncryptionFingerprint(room: RoomNoticeData) {
    if (room.isSpace) return null
    const state = valueOf(room.hasEncryptionStateEvent)
    const crypto = valueOf(room.cryptoEncryption)
    if (state === true || crypto === true || room.encryption || (room.joinRule && room.joinRule !== JoinRule.Public)) return null
    if (room.joinRule === JoinRule.Public && state === false && crypto === false) return room.joinRuleEventId ?? JoinRule.Public
    return undefined
}

function leaveNotice({ membership, myMemberEvent }: RoomNoticeData, ownId: string): NoticeType {
    if (membership === KnownMembership.Ban) return 'ROOM_BANNED'
    if (membership !== KnownMembership.Leave || myMemberEvent?.type !== EventType.RoomMember || myMemberEvent.state_key !== ownId || myMemberEvent.content.membership !== membership || !nonempty(myMemberEvent.sender)) return 'ROOM_NOT_JOINED'
    const previous = myMemberEvent.prev_content?.membership
    if (previous === KnownMembership.Join) return myMemberEvent.sender === ownId ? 'ROOM_LEFT' : 'ROOM_KICKED'
    if (myMemberEvent.sender !== ownId && previous === KnownMembership.Invite) return 'ROOM_INVITE_REVOKED'
    if (myMemberEvent.sender !== ownId && previous === KnownMembership.Knock) return 'ROOM_KNOCK_REJECTED'
    return 'ROOM_NOT_JOINED'
}

export function resolveRoomNotices(data: MatrixNoticeData, roomId: string, now: number): Notice[] {
    const room = data.rooms[roomId]
    if (!room || room.roomId !== roomId) return []
    const { account } = data
    const ownId = account.session.user_id
    const make = noticeFactory(account, roomId)
    const roomSettings = { kind: 'roomSettings', target: roomId } as const
    const notices: Notice[] = []
    const add = (type: NoticeType, options: Parameters<typeof make>[1] = {}) => notices.push(make(type, { action: roomSettings, ...options }))
    const membership = room.membership
    const joined = membership === KnownMembership.Join
    const replacement = replacementRoomId(roomId, room.tombstone?.replacement_room)
    if (membership !== KnownMembership.Ban && replacement) {
        add('ROOM_UPGRADED', { action: { kind: 'openRoom', target: replacement } })
    }
    if (membership && !joined) {
        if (membership === KnownMembership.Invite) add('ROOM_INVITED', { action: room.canAttemptJoin ? { kind: 'acceptInvite', target: roomId } : undefined })
        else if (membership === KnownMembership.Knock) add('ROOM_KNOCK_PENDING', { action: undefined })
        else {
            const type = leaveNotice(room, ownId)
            add(type, type === 'ROOM_LEFT' ? { action: room.canAttemptJoin ? { kind: 'joinRoom', target: roomId } : undefined } : {})
        }
    }

    const service = account.serviceLimit
    if (service?.affectedRoomIds.includes(roomId) && account.serverRooms.some((serverRoom) => serverRoom.roomId === service.roomId && activeServerNotices(serverRoom).some((event) => event.limited && event.eventId === service.eventId))) {
        add('ROOM_SERVICE_BLOCKED', { action: { kind: 'announcement', target: service.roomId, eventId: service.eventId } })
    }
    if (!joined || room.isSpace) return notices

    const stateEncrypted = valueOf(room.hasEncryptionStateEvent)
    const cryptoEncrypted = valueOf(room.cryptoEncryption)
    const encrypted = stateEncrypted === true || cryptoEncrypted === true
    const unsupported = stateEncrypted === true && room.encryption?.algorithm !== megolm
    if (unsupported) add('ROOM_ENCRYPTION_UNSUPPORTED')
    if (encrypted && lastKnown(account.identity) === 'lost') notices.push({ ...noticeFactory(account)('OWN_IDENTITY_VERIFICATION_LOST'), priority: 930 })

    const members = valueOf(room.members)
    const participants = members && Object.values(members).filter(({ state_key, content }) => state_key !== ownId && (content.membership === KnownMembership.Join || content.membership === KnownMembership.Invite))
    const direct = valueOf(data.direct)
    const peers = Object.entries(direct ?? {}).filter(([id, rooms]) => id !== ownId && rooms.includes(roomId))
    const mappedPeer = peers.length === 1 ? peers[0]?.[0] : undefined
    const peer = mappedPeer && participants?.every(({ state_key }) => state_key === mappedPeer) ? mappedPeer : undefined

    if (stateEncrypted === false && cryptoEncrypted === false && !room.encryption) {
        const fingerprint = publicEncryptionFingerprint(room)
        const knownGroup = (direct && peers.length === 0) || (participants && participants.length > 1)
        if (knownGroup && fingerprint) add('ROOM_UNENCRYPTED_PUBLIC', { dismissPolicy: 'until-state-change', fingerprint })
        else add('ROOM_UNENCRYPTED_PRIVATE', { variant: peer ? 'direct' : undefined })
    }

    if (encrypted) {
        const lost: string[] = []
        const changed: string[] = []
        const targets = new Set(valueOf(room.encryptionTargets))
        for (const id of [...targets].sort()) {
            if (id === ownId || members?.[id]?.content.membership !== KnownMembership.Join) continue
            const fact = room.identities[id]
            const status = lastKnown(fact)
            if (status === 'lost') lost.push(id)
            else if (!unsupported && status === 'changed') changed.push(id)
            else if (!unsupported && id === peer) {
                if (valueOf(fact) === 'unknown' || queryFailed(fact, now)) add('DM_IDENTITY_UNKNOWN', { userIds: [id] })
                else if (valueOf(fact) === 'unverified') add('DM_IDENTITY_UNVERIFIED', { userIds: [id], action: undefined })
            }
        }
        if (lost.length) add('ROOM_IDENTITY_VERIFICATION_LOST', { userIds: lost, params: { count: lost.length }, variant: peer ? 'direct' : undefined })
        if (changed.length) add('ROOM_IDENTITY_CHANGED', { userIds: changed, params: { count: changed.length }, variant: peer ? 'direct' : undefined })
    }

    if (peer) {
        const userIds = [peer]
        const peerMembership = members?.[peer]?.content.membership
        if (valueOf(account.ignoredUsers)?.includes(peer)) add('DM_PEER_IGNORED', { userIds, action: { kind: 'unignore', target: peer } })
        if (peerMembership === KnownMembership.Invite) add('DM_PEER_INVITED', { userIds, action: undefined })
        if (peerMembership === KnownMembership.Leave) add('DM_PEER_LEFT', { userIds })
    }

    if (valueOf(room.maySend) === false) add('ROOM_READ_ONLY')
    return notices
}
