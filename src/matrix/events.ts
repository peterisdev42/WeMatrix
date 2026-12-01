import { t } from '@/i18n'
import { M_MESSAGE, M_TEXT } from 'matrix-js-sdk/lib/@types/extensible_events.js'
import { M_POLL_RESPONSE, M_POLL_START } from 'matrix-js-sdk/lib/@types/polls.js'
import type { AudioInfo, ImageInfo } from 'matrix-js-sdk/lib/@types/media.js'
import type { EventType, ExtensibleAnyMessageEventContent, IEvent, IEventRelation, PollEndEventContent, PollResponseEventContent, PollStartEventContent, StateEvents, TimelineEvents } from 'matrix-js-sdk'

export const standardMessageTypes = ['m.text', 'm.emote', 'm.notice', 'm.image', 'm.file', 'm.audio', 'm.video', 'm.location', 'm.key.verification.request', 'm.server_notice'] as const

export type StandardMessageType = (typeof standardMessageTypes)[number]

type Content = Pick<TimelineEvents[EventType.RoomMessage], 'body'> & {
    msgtype: StandardMessageType | 'com.example.message'
    url?: string
    geo_uri?: string
    info?: Pick<ImageInfo, 'w' | 'h' | 'size' | 'mimetype' | 'thumbnail_url'> & Pick<AudioInfo, 'duration'>
    from_device?: string
    methods?: string[]
    to?: string
    server_notice_type?: string
    limit_type?: string
    admin_contact?: string
    'm.relates_to'?: IEventRelation
    'm.new_content'?: Content
}

export type RoomEvent<Type extends string, Payload> = Omit<IEvent, 'type' | 'content' | 'room_id' | 'unsigned'> & {
    type: Type
    content: Payload
    room_id: string
    unsigned?: IEvent['unsigned']
}

type StickerContent = TimelineEvents[EventType.Sticker] & { 'm.relates_to'?: IEventRelation }
type ReactionContent = Omit<TimelineEvents[EventType.Reaction], 'm.relates_to'> & {
    'm.relates_to': Omit<TimelineEvents[EventType.Reaction]['m.relates_to'], 'rel_type'> & { rel_type: 'm.annotation' }
}

export type MatrixEvent = RoomEvent<'m.room.message', Content> | RoomEvent<'m.sticker', StickerContent> | RoomEvent<'m.reaction', ReactionContent> | RoomEvent<'m.room.redaction', { redacts?: string; reason?: string }> | (RoomEvent<'m.room.pinned_events', StateEvents[EventType.RoomPinnedEvents]> & { state_key: '' }) | RoomEvent<'m.room.encrypted', { algorithm: 'm.megolm.v1.aes-sha2'; ciphertext: string; session_id: string }> | RoomEvent<'m.call.invite', TimelineEvents[EventType.CallInvite]> | RoomEvent<'m.call.answer', TimelineEvents[EventType.CallAnswer]> | RoomEvent<'m.call.hangup', TimelineEvents[EventType.CallHangup]> | RoomEvent<'org.matrix.msc3381.poll.start' | 'm.poll.start', PollStartEventContent & { 'm.relates_to'?: IEventRelation }> | RoomEvent<'org.matrix.msc3381.poll.response' | 'm.poll.response', PollResponseEventContent> | RoomEvent<'org.matrix.msc3381.poll.end' | 'm.poll.end', PollEndEventContent> | RoomEvent<'com.example.unknown', Record<string, never>>

const messageKinds = {
    'm.text': 'text',
    'm.emote': 'emote',
    'm.notice': 'notice',
    'm.image': 'image',
    'm.file': 'file',
    'm.audio': 'audio',
    'm.video': 'video',
    'm.location': 'location',
    'm.key.verification.request': 'verification',
    'm.server_notice': 'server-notice',
} as const

export type MessageKind = (typeof messageKinds)[StandardMessageType] | 'encrypted' | 'unknown' | 'sticker' | 'call' | 'poll' | 'redacted'
export interface TimelineMessage {
    id: string
    sender: string
    timestamp: number
    kind: MessageKind
    body: string
    media?: string
    thumbnail?: string
    geo?: string
    info?: Content['info']
    edited?: boolean
    threadRootId?: string
    reply?: { eventId: string; sender: string; summary: string }
    reactions?: { key: string; count: number }[]
    thread?: TimelineMessage[]
    poll?: { closed: boolean; selected: readonly string[]; answers: { id: string; label: string; votes: number }[] }
}

const summaryLabels: Partial<Record<MessageKind, string>> = {
    image: 'timeline.image',
    file: 'composer.file',
    audio: 'timeline.voice',
    video: 'timeline.video',
    location: 'composer.location',
    sticker: 'composer.sticker',
    verification: 'timeline.verification',
    'server-notice': 'timeline.serverNotice',
    call: 'timeline.call',
    poll: 'composer.poll',
}

export function summarizeMessage(message: TimelineMessage | undefined) {
    if (!message) return t('timeline.none')
    const label = summaryLabels[message.kind]
    return label ? `[${t(label)}] ${message.body}`.trim() : message.body
}

function pollText(content: ExtensibleAnyMessageEventContent) {
    if (M_TEXT.name in content) return content[M_TEXT.name]
    if (M_TEXT.altName in content) return content[M_TEXT.altName]
    const renderings = M_MESSAGE.name in content ? content[M_MESSAGE.name] : M_MESSAGE.altName in content ? content[M_MESSAGE.altName] : []
    return renderings.find((entry) => !entry.mimetype || entry.mimetype === 'text/plain')?.body ?? ''
}

export function redactionTarget(event: MatrixEvent) {
    return event.type === 'm.room.redaction' ? (event.content.redacts ?? event.redacts) : undefined
}

export function projectTimeline(events: readonly MatrixEvent[], resolveMedia: (uri?: string) => string | undefined, userId?: string): TimelineMessage[] {
    const redacted = new Set(events.flatMap((event) => redactionTarget(event) ?? (event.unsigned?.redacted_because ? event.event_id : [])))
    const visibleEvents = events.filter((event) => !redacted.has(event.event_id))
    const originals = new Map(events.map((event) => [event.event_id, event]))
    const edits = new Map<string, Content>()
    const reactions = new Map<string, Map<string, Set<string>>>()
    const references = new Map<string, string>()
    const threadParents = new Map<string, string>()
    const polls = new Map<string, Extract<MatrixEvent, { content: PollResponseEventContent }>[]>()
    const pollEnds = new Map<string, number>()
    const calls = new Map<string, { answered?: number; ended?: number }>()

    for (const event of visibleEvents) {
        if (event.type === 'm.room.message') {
            const relation = event.content['m.relates_to']
            if (relation?.rel_type === 'm.replace' && relation.event_id && event.content['m.new_content'] && originals.get(relation.event_id)?.sender === event.sender) {
                edits.set(relation.event_id, event.content['m.new_content'])
            }
        } else if (event.type === 'm.reaction') {
            const { event_id, key } = event.content['m.relates_to']
            const keys = reactions.get(event_id) ?? new Map<string, Set<string>>()
            const senders = keys.get(key) ?? new Set<string>()
            senders.add(event.sender)
            keys.set(key, senders)
            reactions.set(event_id, keys)
        } else if (event.type === 'org.matrix.msc3381.poll.response' || event.type === 'm.poll.response') {
            const id = event.content['m.relates_to'].event_id
            const votes = polls.get(id) ?? []
            votes.push(event)
            polls.set(id, votes)
        } else if (event.type === 'org.matrix.msc3381.poll.end' || event.type === 'm.poll.end') {
            const id = event.content['m.relates_to'].event_id
            if (originals.get(id)?.sender === event.sender && !pollEnds.has(id)) pollEnds.set(id, event.origin_server_ts)
        } else if (event.type === 'm.call.answer' || event.type === 'm.call.hangup') {
            const state = calls.get(event.content.call_id) ?? {}
            if (event.type === 'm.call.answer') state.answered = event.origin_server_ts
            else state.ended = event.origin_server_ts
            calls.set(event.content.call_id, state)
        }
    }

    const messages = new Map<string, TimelineMessage>()
    for (const event of events) {
        const id = event.event_id
        const base = { id, sender: event.sender, timestamp: event.origin_server_ts }
        if (event.type === 'm.room.message' || event.type === 'm.sticker' || event.type === 'org.matrix.msc3381.poll.start' || event.type === 'm.poll.start') {
            const relation = event.content['m.relates_to']
            if (relation?.rel_type === 'm.replace') continue
            if (relation?.rel_type === 'm.thread' && relation.event_id) threadParents.set(id, relation.event_id)
            const reply = relation?.['m.in_reply_to']?.event_id
            if (reply && !relation?.is_falling_back) references.set(id, reply)
        }
        if (redacted.has(id)) {
            if (event.type === 'm.room.message' || event.type === 'm.sticker' || event.type === 'm.room.encrypted' || event.type === 'org.matrix.msc3381.poll.start' || event.type === 'm.poll.start') {
                messages.set(id, { ...base, kind: 'redacted', body: t('timeline.redacted') })
            }
            continue
        }
        if (event.type === 'm.room.message') {
            const content = edits.get(id) ?? event.content
            const kind = content.msgtype === 'com.example.message' ? 'unknown' : messageKinds[content.msgtype]
            messages.set(id, { ...base, kind, body: content.body || t('timeline.unsupported'), media: resolveMedia(content.url), thumbnail: resolveMedia(content.info?.thumbnail_url), geo: content.geo_uri, info: content.info, edited: edits.has(id) })
        } else if (event.type === 'm.sticker') {
            messages.set(id, { ...base, kind: 'sticker', body: event.content.body, media: resolveMedia(event.content.url), thumbnail: resolveMedia(event.content.info?.thumbnail_url), info: event.content.info })
        } else if (event.type === 'm.room.encrypted') {
            messages.set(id, { ...base, kind: 'encrypted', body: t('timeline.encrypted') })
        } else if (event.type === 'm.call.invite') {
            const state = calls.get(event.content.call_id)
            const medium = /^m=video /m.test(event.content.description?.sdp ?? event.content.offer?.sdp ?? '') ? t('composer.videoCall') : t('composer.audioCall')
            const duration = state?.ended && state.answered ? Math.round((state.ended - state.answered) / 1000) : null
            const detail = duration !== null ? t('timeline.callDuration', { minutes: Math.floor(duration / 60), seconds: duration % 60 }) : state?.ended ? t('timeline.unanswered') : state?.answered ? t('timeline.answered') : t('timeline.incomingCall')
            messages.set(id, { ...base, kind: 'call', body: `${medium} · ${detail}` })
        } else if (event.type === 'org.matrix.msc3381.poll.start' || event.type === 'm.poll.start') {
            const poll = M_POLL_START.name in event.content ? event.content[M_POLL_START.name] : event.content[M_POLL_START.altName]
            if (!poll) continue
            const ended = pollEnds.get(id)
            const latestVotes = new Map<string, string[]>()
            for (const vote of polls.get(id) ?? []) {
                if (ended === undefined || vote.origin_server_ts <= ended) {
                    const response = M_POLL_RESPONSE.name in vote.content ? vote.content[M_POLL_RESPONSE.name] : vote.content[M_POLL_RESPONSE.altName]
                    if (response) latestVotes.set(vote.sender, response.answers)
                }
            }
            const answers = poll.answers.map((answer) => ({
                id: answer.id,
                label: pollText(answer),
                votes: [...latestVotes.values()].filter((selection) => selection.includes(answer.id)).length,
            }))
            messages.set(id, { ...base, kind: 'poll', body: pollText(poll.question), poll: { closed: ended !== undefined, selected: userId ? (latestVotes.get(userId) ?? []) : [], answers } })
        } else if (event.type === 'com.example.unknown') {
            messages.set(id, { ...base, kind: 'unknown', body: t('timeline.unsupported') })
        }
    }

    for (const message of messages.values()) {
        if (message.kind === 'redacted') continue
        const replyId = references.get(message.id)
        if (replyId) {
            const target = messages.get(replyId)
            message.reply = { eventId: replyId, sender: target?.sender ?? '', summary: target ? summarizeMessage(target) : t('timeline.unavailable') }
        }
        const relatedReactions = reactions.get(message.id)
        if (relatedReactions) {
            message.reactions = [...relatedReactions].map(([key, senders]) => ({ key, count: senders.size }))
        }
    }

    const timeline: TimelineMessage[] = []
    for (const message of messages.values()) {
        const rootId = threadParents.get(message.id)
        const root = rootId ? messages.get(rootId) : undefined
        if (root && root !== message && !threadParents.has(root.id)) {
            message.threadRootId = root.id
            root.thread ??= []
            root.thread.push(message)
        } else {
            timeline.push(message)
        }
    }
    return timeline
}
