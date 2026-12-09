import { draftKeys, relationTargets, type Operation } from '@/mcr'

export const stateBindings = {
    'room.name': ['m.room.name', 'name'],
    'room.topic': ['m.room.topic', 'topic'],
    'room.avatar': ['m.room.avatar', 'url'],
    'room.joinRules': ['m.room.join_rules', 'join_rule'],
    'room.historyVisibility': ['m.room.history_visibility', 'history_visibility'],
    'room.guestAccess': ['m.room.guest_access', 'guest_access'],
    'room.encryption': ['m.room.encryption', 'algorithm'],
    'permission.powerLevels': ['m.room.power_levels', ''],
    'moderation.serverAcl': ['m.room.server_acl', ''],
} as const

export const memberActions = {
    'membership.invite': 'invite',
    'membership.kick': 'leave',
    'membership.ban': 'ban',
    'membership.unban': 'leave',
} as const

/** A wire binding associates an executable operation with the code that transports it. */
export function operationIsBound(capability: string, operation: Operation): boolean {
    if (operation.implementation === 'unimplemented') return true
    if (operation.phase === 'draft') return operation.scope === 'creation' && Object.hasOwn(draftKeys, capability)
    if (operation.phase === 'post-create') return operation.scope === 'hierarchy' && Object.hasOwn(relationTargets, capability)
    switch (operation.scope) {
        case 'state':
            return Object.hasOwn(stateBindings, capability)
        case 'membership':
            return capability === 'membership.leave' || Object.hasOwn(memberActions, capability)
        case 'directory':
            return capability === 'room.alias' || capability === 'room.directory.visibility'
        case 'personal':
            return capability === 'room.directMapping' || capability === 'notification.roomPreferences'
        case 'hierarchy':
            return Object.hasOwn(relationTargets, capability)
        case 'moderation':
            return capability === 'room.upgrade'
        default:
            return false
    }
}
