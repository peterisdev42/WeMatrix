import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { shouldUseHydraForRoomVersion } from 'matrix-js-sdk/lib/utils/roomVersion.js'
import type { IStateEvent } from 'matrix-js-sdk'

export const megolm = 'm.megolm.v1.aes-sha2'

export function replacementRoomId(roomId: string, replacement: unknown) {
    return typeof replacement === 'string' && /^![^\s:]+(?::[^\s]+)?$/.test(replacement) && replacement !== roomId ? replacement : undefined
}

export const pollResponse = 'org.matrix.msc3381.poll.response'
export const pollEnd = 'org.matrix.msc3381.poll.end'

/** Wire type projected by the current SDK's encryption path for these timeline events. */
export function outgoingEventType(type: string, encrypted: boolean) {
    return encrypted && type !== EventType.Reaction && type !== EventType.RoomRedaction ? EventType.RoomMessageEncrypted : type
}

/** Project the locked SDK's RoomState permissions for the mock's complete current state. */
export function currentEventPermissions(events: readonly IStateEvent[], userId: string) {
    const create = events.find((event) => event.type === EventType.RoomCreate && event.state_key === '')
    const levels = events.find((event) => event.type === EventType.RoomPowerLevels && event.state_key === '')?.content
    const version = create?.content.room_version
    const additionalCreators: unknown = create?.content.additional_creators
    const creator = typeof version === 'string' && shouldUseHydraForRoomVersion(version) && (create?.sender === userId || (Array.isArray(additionalCreators) && additionalCreators.includes(userId)))
    const explicit: unknown = levels?.users && Object.hasOwn(levels.users, userId) ? levels.users[userId] : undefined
    const power = creator ? Infinity : typeof explicit === 'number' && Number.isInteger(explicit) ? explicit : (levels?.users_default ?? 0)
    const required = (type: string, state: boolean) => {
        const threshold: unknown = levels?.events && Object.hasOwn(levels.events, type) ? levels.events[type] : undefined
        if (typeof threshold === 'number' && Number.isSafeInteger(threshold)) return threshold
        const fallback: unknown = state ? levels?.state_default : levels?.events_default
        if (typeof fallback === 'number' && Number.isSafeInteger(fallback)) return fallback
        return state && levels ? 50 : 0
    }
    return {
        power,
        canSend: (type: string) => power >= required(type, false),
        canSendState: (type: string) => power >= required(type, true),
    }
}
