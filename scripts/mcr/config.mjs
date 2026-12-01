export const schemaVersion = 1
export const extractorVersion = 2

export const discovery = {
    package: 'matrix-js-sdk',
    entries: ['matrix-js-sdk'],
    optionalEntries: ['matrix-js-sdk/crypto-api', 'matrix-js-sdk/lib/crypto-api/index.js'],
    budget: { depth: 12, nodes: 1800 },
    eventMaps: {
        StateEvents: 'state',
        TimelineEvents: 'timeline',
        RoomAccountDataEvents: 'room-account-data',
        AccountDataEvents: 'account-data',
    },
    enums: ['EventType', 'ClientEvent', 'Visibility', 'Preset', 'JoinRule', 'HistoryVisibility', 'GuestAccess', 'RoomType', 'KnownMembership', 'RestrictedAllowType'],
    toDeviceEventReferences: {
        'm.room_key': 'https://spec.matrix.org/v1.16/client-server-api/#mroom_key',
        'm.room_key_request': 'https://spec.matrix.org/v1.16/client-server-api/#mroom_key_request',
        'm.forwarded_room_key': 'https://spec.matrix.org/v1.16/client-server-api/#mforwarded_room_key',
        'm.dummy': 'https://spec.matrix.org/v1.16/client-server-api/#mdummy',
        'm.secret.request': 'https://spec.matrix.org/v1.16/client-server-api/#msecretrequest',
        'm.secret.send': 'https://spec.matrix.org/v1.16/client-server-api/#msecretsend',
    },
    api: ['MatrixClient', 'Room', 'RoomState'],
    createType: 'ICreateRoomOpts',
}

// Families are selected before disposition lookup so every new descendant is reviewed.
export const scope = {
    version: 1,
    events: {
        state: ['m.room.avatar', 'm.room.canonical_alias', 'm.room.create', 'm.room.encryption', 'm.room.guest_access', 'm.room.history_visibility', 'm.room.join_rules', 'm.room.member', 'm.room.name', 'm.room.pinned_events', 'm.room.power_levels', 'm.room.retention', 'org.matrix.msc1763.retention', 'm.room.server_acl', 'm.room.third_party_invite', 'm.room.tombstone', 'm.room.topic', 'm.space.child', 'm.space.parent'],
        'account-data': ['m.direct'],
    },
    enumRoots: discovery.enums.filter((name) => !['EventType', 'ClientEvent'].includes(name)),
    api: {
        MatrixClient: ['createRoom', 'setRoomName', 'setRoomTopic', 'uploadContent', 'getRoomDirectoryVisibility', 'setRoomDirectoryVisibility', 'getRoomIdForAlias', 'createAlias', 'deleteAlias', 'sendStateEvent', 'getStateEvent', 'invite', 'inviteByThreePid', 'kick', 'ban', 'unban', 'leave', 'upgradeRoom', 'reportRoom', 'getRoomHierarchy', 'setRoomMutePushRule', 'getRoomPushRule', 'getAccountData', 'setAccountData', 'getCapabilities'],
        Room: ['getMembers', 'getMyMembership', 'getVersion', 'getType', 'getJoinRule', 'isSpaceRoom'],
        RoomState: ['getMembers', 'getStateEvents', 'getJoinRule', 'maySendStateEvent', 'maySendEvent'],
    },
}

export const eventId = (category, wire) => `sdk:event:${category}/${encodeURIComponent(wire)}`
export const typeId = (symbol) => `sdk:type:${encodeURIComponent(symbol)}`
export const apiId = (owner, member) => `sdk:api:${owner}/${encodeURIComponent(member)}`

export function isPilot(id, roots = scope, settings = discovery) {
    const isFamily = (prefix) => id === prefix || id.startsWith(prefix + '/')
    return isFamily(typeId(settings.createType)) || Object.entries(roots.events).some(([category, keys]) => keys.some((wire) => isFamily(eventId(category, wire)))) || roots.enumRoots.some((name) => isFamily(`sdk:enum:${name}`)) || Object.entries(roots.api).some(([owner, keys]) => keys.some((member) => id === apiId(owner, member)))
}
