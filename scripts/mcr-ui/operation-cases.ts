import type { Json } from '../../src/mcr/index'

export const actor = '@demo:matrix.example'
export const peer = '@test-peer:matrix.example'

type OperationCase = {
    id: string
    surfaces: string[]
    value: string | string[]
    wire: [type: string, field: string, expected: Json]
    requiresConfirmation?: boolean
}

const every = ['room.create', 'space.create', 'room.detail', 'space.detail']
const details = ['room.detail', 'space.detail']
const creates = ['room.create', 'space.create']
const spaces = ['space.create', 'space.detail']

// Independent UI inputs and wire expectations. The Registry supplies runtime availability and layout.
export const operationCases: OperationCase[] = [
    { id: 'room.name', surfaces: every, value: 'Edited title', wire: ['m.room.name', 'name', 'Edited title'] },
    { id: 'room.topic', surfaces: every, value: 'Edited description', wire: ['m.room.topic', 'topic', 'Edited description'] },
    { id: 'room.avatar', surfaces: every, value: 'mxc://matrix.example/avatar', wire: ['m.room.avatar', 'url', 'mxc://matrix.example/avatar'] },
    { id: 'room.alias', surfaces: every, value: 'chosen', wire: ['m.room.canonical_alias', 'alias', '#chosen:matrix.example'] },
    { id: 'room.directory.visibility', surfaces: every, value: 'public', wire: ['directory', 'room_id', '@room'] },
    { id: 'room.joinRules', surfaces: every, value: 'public', wire: ['m.room.join_rules', 'join_rule', 'public'] },
    { id: 'room.historyVisibility', surfaces: ['room.create', 'room.detail'], value: 'joined', wire: ['m.room.history_visibility', 'history_visibility', 'joined'] },
    { id: 'room.guestAccess', surfaces: every, value: 'forbidden', wire: ['m.room.guest_access', 'guest_access', 'forbidden'] },
    { id: 'room.encryption', surfaces: ['room.create', 'room.detail'], value: 'enable', wire: ['m.room.encryption', 'algorithm', 'm.megolm.v1.aes-sha2'], requiresConfirmation: true },
    { id: 'room.version', surfaces: creates, value: '11', wire: ['m.room.create', 'room_version', '11'] },
    { id: 'room.federation', surfaces: creates, value: 'false', wire: ['m.room.create', 'm.federate', false] },
    { id: 'room.preset', surfaces: creates, value: 'public_chat', wire: ['m.room.join_rules', 'join_rule', 'public'] },
    { id: 'room.directMarker', surfaces: ['room.create'], value: 'true', wire: ['member', 'is_direct', true] },
    { id: 'room.directMapping', surfaces: ['room.detail'], value: peer, wire: ['direct', 'rooms', ['@room']] },
    { id: 'permission.powerLevels', surfaces: every, value: '66', wire: ['m.room.power_levels', 'ban', 66], requiresConfirmation: true },
    { id: 'membership.invite', surfaces: every, value: peer, wire: ['member', 'membership', 'invite'] },
    { id: 'membership.kick', surfaces: details, value: [peer, 'testing removal'], wire: ['member', 'membership', 'leave'], requiresConfirmation: true },
    { id: 'membership.ban', surfaces: details, value: [peer, 'testing ban'], wire: ['member', 'membership', 'ban'], requiresConfirmation: true },
    { id: 'membership.unban', surfaces: details, value: [peer, 'testing unban'], wire: ['member', 'membership', 'leave'], requiresConfirmation: true },
    { id: 'moderation.serverAcl', surfaces: every, value: ['*', 'denied.example'], wire: ['m.room.server_acl', 'deny', ['denied.example']], requiresConfirmation: true },
    { id: 'space.parent', surfaces: every, value: 'parent', wire: ['m.space.parent', 'via', ['matrix.example']] },
    { id: 'space.childRoom', surfaces: spaces, value: 'childRoom', wire: ['m.space.child', 'via', ['matrix.example']] },
    { id: 'space.childSpace', surfaces: spaces, value: 'childSpace', wire: ['m.space.child', 'via', ['matrix.example']] },
    { id: 'notification.roomPreferences', surfaces: details, value: 'true', wire: ['push', 'actions', ['dont_notify']] },
    { id: 'room.upgrade', surfaces: details, value: '11', wire: ['m.room.tombstone', 'replacement_room', '@room'], requiresConfirmation: true },
    { id: 'membership.leave', surfaces: details, value: 'leave', wire: ['self', 'membership', 'leave'], requiresConfirmation: true },
]
