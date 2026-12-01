import { t } from '@/i18n'
import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import type { RtcLeftMembershipData, RtcSlotEventContent } from 'matrix-js-sdk/lib/matrixrtc/index.js'
import type { RoomEvent } from './events'
import type { MatrixSession, RtcIntent, RtcMembership, RtcSnapshot } from './service'

const slotId = 'm.call#ROOM'
const stickyDuration = 60 * 60 * 1000
type SlotEvent = RoomEvent<EventType.RTCSlot, RtcSlotEventContent> & { state_key: string }
type MembershipEvent = RoomEvent<EventType.RTCMembership, RtcMembership | RtcLeftMembershipData>
type EventStamp = Pick<MembershipEvent, 'room_id' | 'event_id' | 'origin_server_ts' | 'sender'>

export function createMockRtc(stamp: (roomId: string, sender: string) => EventStamp) {
    const slots = new Map<string, { event: SlotEvent; memberships: Map<string, MembershipEvent> }>()
    let local: { roomId: string; memberId: string; stream: MediaStream } | undefined

    function joinMember(roomId: string, userId: string, deviceId: string, intent: RtcIntent) {
        let slot = slots.get(roomId)
        if (!slot) {
            slot = {
                event: { ...stamp(roomId, userId), type: EventType.RTCSlot, state_key: slotId, content: { status: 'open', application: { type: 'm.call' } } },
                memberships: new Map(),
            }
            slots.set(roomId, slot)
        }
        const base = stamp(roomId, userId)
        const memberId = base.event_id.slice(1)
        slot.memberships.set(memberId, {
            ...base,
            type: EventType.RTCMembership,
            msc4354_sticky: { duration_ms: stickyDuration },
            content: {
                slot_id: slotId,
                member: { user_id: userId, device_id: deviceId, id: memberId, membership: 'join' },
                application: { type: 'm.call', intent },
                transports: { published: [], can_subscribe: [] },
                msc4354_sticky_key: memberId,
            },
        })
        return memberId
    }

    return {
        seedPeer(roomId: string, peerId: string, deviceId: string) {
            joinMember(roomId, peerId, deviceId, 'm.video')
        },
        join(roomId: string, identity: MatrixSession, intent: RtcIntent, stream: MediaStream) {
            const audio = stream.getAudioTracks().some((track) => track.readyState === 'live')
            const video = stream.getVideoTracks().some((track) => track.readyState === 'live')
            if (!audio || (intent === 'm.video' && !video)) throw new Error(t('device.callNeedsMedia'))
            if (local) throw new Error(t('device.endCurrentCall'))
            const memberId = joinMember(roomId, identity.user_id, identity.device_id, intent)
            local = { roomId, memberId, stream }
        },
        setMedia(roomId: string, kind: 'audio' | 'video', enabled: boolean) {
            const stream = local?.roomId === roomId ? local.stream : undefined
            const tracks = kind === 'audio' ? stream?.getAudioTracks() : stream?.getVideoTracks()
            if (!tracks?.some((track) => track.readyState === 'live')) throw new Error(t('device.callMediaUnavailable'))
            for (const track of tracks) track.enabled = enabled
        },
        leave(roomId: string) {
            if (local?.roomId !== roomId) return
            const slot = slots.get(roomId)
            const memberId = local.memberId
            const original = slot?.memberships.get(memberId)
            if (original)
                slot?.memberships.set(memberId, {
                    ...stamp(roomId, original.sender),
                    type: EventType.RTCMembership,
                    msc4354_sticky: { duration_ms: stickyDuration },
                    content: { slot_id: slotId, member: { id: memberId, membership: 'leave' }, msc4354_sticky_key: memberId },
                })
            local = undefined
        },
        snapshots(): Record<string, RtcSnapshot> {
            const calls: Record<string, RtcSnapshot> = {}
            for (const [roomId, slot] of slots) {
                const memberships = [...slot.memberships.values()].flatMap((event) => ('transports' in event.content ? [event.content] : []))
                if (!memberships.length) continue
                const own = local?.roomId === roomId ? local : undefined
                calls[roomId] = {
                    room_id: roomId,
                    slot_id: slot.event.state_key,
                    memberships,
                    local: own && {
                        member_id: own.memberId,
                        microphone_enabled: own.stream.getAudioTracks().some((track) => track.enabled),
                        camera_enabled: own.stream.getVideoTracks().some((track) => track.enabled),
                    },
                }
            }
            return calls
        },
    }
}
