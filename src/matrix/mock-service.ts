import { locale, t } from '@/i18n'
import { localizeDemoEvent, localizeDemoText } from '@/i18n/demo'
import { watch, type WatchHandle } from 'vue'
import { EventType, RoomType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { JoinRule } from 'matrix-js-sdk/lib/@types/partials.js'
import { PushRuleActionName, RuleId } from 'matrix-js-sdk/lib/@types/PushRules.js'
import type { AccountDataEvents, IEventRelation, IJoinedRoom, IPresenceOpts, IPushRules, IStateEvent, ReceiptContent, RoomAccountDataEvents, StateEvents } from 'matrix-js-sdk'
import { projectTimeline, redactionTarget, type MatrixEvent, type TimelineMessage } from './events'
import { fixtureMedia, makeFixtures, noticeRoomId, ownSender, stickerContent } from './fixtures'
import { validateLogin } from './login'
import { createMockRtc } from './mock-rtc'
import { createMockNoticeProvider, directDemoRoom, groupDemoRoom, mockServerNoticeUpdate } from './notices/mock'
import { ready, type RoomNoticeData, type ServerNoticeRoom } from './notices/data'
import { currentEventPermissions, megolm, outgoingEventType, pollEnd, pollResponse } from './room-state'
import { canSendRoomEvent, composerEventType, selectRoomComposer } from './composer'
import { productionRegistry, type McrSnapshot } from '@/mcr-ui/model'
import { createMcrTransaction, refreshMcrMemberSummary } from './mcr-transaction'
import { mockMcrServer, projectMcrRoom } from './mcr-state'
import type { Registry } from '@/mcr'
import type { MatrixService, MatrixSession, MatrixSnapshot, MessageInput, MessageTarget, RoomSnapshot } from './service'

const sessionKey = 'wematrix.demo.session'
const demoDevice = 'WEMATRIX'
const initialCallRoom = '!weekend:matrix.example'
const emptyTimeline: readonly MatrixEvent[] = []

type WireFixture = Pick<ReturnType<typeof makeFixtures>, 'sync' | 'directory'>
export type MockMcrOptions = {
    registry?: Registry
    beforeMcrCommit?: () => Promise<void>
    setupFixture?: (fixture: WireFixture) => void
    observeWire?: (fixture: WireFixture) => void
}

function freezeProjection<T>(value: T): T {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        Object.values(value).forEach(freezeProjection)
        Object.freeze(value)
    }
    return value
}

function loadSession(): MatrixSession | null {
    try {
        const stored = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null') as Record<string, unknown> | null
        if (!stored) return null
        const userId = stored.user_id ?? stored.userId
        const server = stored.baseUrl ?? stored.homeserver
        const device = stored.device_id
        if (typeof userId !== 'string' || typeof server !== 'string') return null
        const baseUrl = new URL(/^https?:\/\//i.test(server) ? server : `https://${server}`).href
        return { user_id: userId, device_id: typeof device === 'string' ? device : demoDevice, baseUrl }
    } catch {
        return null
    }
}

function saveSession(session: MatrixSession | null) {
    try {
        if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session))
        else sessionStorage.removeItem(sessionKey)
    } catch {
        // The current session can operate without browser storage.
    }
}

function messageRelation(target?: MessageTarget): IEventRelation | undefined {
    if (target?.threadRoot) {
        return {
            rel_type: 'm.thread',
            event_id: target.threadRoot,
            'm.in_reply_to': { event_id: target.replyTo ?? target.threadRoot },
            is_falling_back: !target.replyTo,
        }
    }
    if (target?.replyTo) return { 'm.in_reply_to': { event_id: target.replyTo } }
}

export function createMockMatrixService(restoredSession = loadSession(), { registry = productionRegistry, beforeMcrCommit, setupFixture, observeWire }: MockMcrOptions = {}): MatrixService {
    const listeners = new Set<(snapshot: MatrixSnapshot) => void>()
    const urls = new Map<string, string>()
    const projections = new Map<string, { events: readonly MatrixEvent[]; messages: TimelineMessage[] }>()
    let session = restoredSession
    let fixture: ReturnType<typeof makeFixtures>
    let roomOrder: string[]
    let presence: IPresenceOpts['presence']
    let reports: Record<string, Map<string, { reason: string; score: number }>>
    let rtc: ReturnType<typeof createMockRtc>
    let snapshot: MatrixSnapshot
    let snapshotLocale = locale.value
    let stopLocaleWatch: WatchHandle | undefined
    let sequence = 0
    let revision = 0
    let sessionId: string
    let noticeProvider: ReturnType<typeof createMockNoticeProvider>

    function reset() {
        sessionId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
        for (const url of urls.values()) URL.revokeObjectURL(url)
        urls.clear()
        projections.clear()
        fixture = makeFixtures(session?.user_id ?? ownSender)
        setupFixture?.(fixture)
        const direct = account(EventType.Direct).content
        const demoPeer = Object.entries(direct).find(([id, rooms]) => id !== session?.user_id && rooms.includes(directDemoRoom))?.[0]
        noticeProvider = createMockNoticeProvider(demoPeer)
        roomOrder = Object.keys(fixture.sync.rooms.join)
        presence = 'offline'
        reports = {}
        const peer = '@lin:matrix.example'
        rtc = createMockRtc(stamp)
        if (session && session.user_id !== peer) rtc.seedPeer(initialCallRoom, peer, 'DEMO-LIN')
        publish()
    }

    function user() {
        if (!session) throw new Error(t('errors.signInFirst'))
        return session.user_id
    }

    function room(id: string) {
        return fixture.sync.rooms.join[id]
    }

    function roomState(id: string, direct = account(EventType.Direct).content) {
        const events = room(id)?.state?.events ?? []
        const peer = Object.entries(direct).find(([userId, rooms]) => userId !== session?.user_id && rooms.includes(id))?.[0]
        return session ? noticeProvider.roomState(events, id, session.user_id, peer) : events
    }

    function state<K extends keyof StateEvents>(data: IJoinedRoom | undefined, type: K, key = ''): StateEvents[K] | undefined {
        return data?.state?.events.find((event) => event.type === type && event.state_key === key)?.content as StateEvents[K] | undefined
    }

    function account<K extends keyof AccountDataEvents>(type: K) {
        const event = fixture.sync.account_data.events.find((event) => event.type === type)
        if (!event) throw new Error(t('errors.accountData'))
        return { event, content: event.content as AccountDataEvents[K] }
    }

    function resolveMedia(uri?: string) {
        return uri ? (urls.get(uri) ?? fixtureMedia(uri)) : undefined
    }

    function localizedEvents(events: readonly MatrixEvent[]) {
        return locale.value === 'zh-CN' ? events : events.map((event) => (fixture.isDemoEvent(event) ? localizeDemoEvent(event) : event))
    }

    function messages(id: string) {
        const events = room(id)?.timeline.events ?? emptyTimeline
        const cached = projections.get(id)
        if (cached?.events === events) return cached.messages
        const projected = projectTimeline(localizedEvents(events), resolveMedia, session?.user_id)
        projections.set(id, { events, messages: projected })
        return projected
    }

    function publish(protocolChanged = true) {
        if (protocolChanged) {
            revision += 1
            mcr.invalidate()
        }
        snapshotLocale = locale.value
        const directory = fixture.directory.map((entry) => ({ ...entry, name: entry.name && localizeDemoText(entry.name), topic: entry.topic && localizeDemoText(entry.topic) }))
        const rooms: Record<string, RoomSnapshot> = {}
        const spaces = []
        const direct = account(EventType.Direct).content
        const rules = account(EventType.PushRules).content.global
        const muteRules = rules.room
        const joinedRoomIds = []
        const noticeRooms: Record<string, RoomNoticeData> = {}
        const serverRooms: ServerNoticeRoom[] = []
        const mcrRooms: Record<string, ReturnType<typeof projectMcrRoom>> = {}
        const isSpace = (id: string) => state(room(id), EventType.RoomCreate)?.type === RoomType.Space
        const projected: Record<string, TimelineMessage[]> = {}
        for (const id of roomOrder) {
            const data = room(id)
            if (!data) continue
            const name = state(data, EventType.RoomName)?.name ?? id
            const topic = state(data, EventType.RoomTopic)?.topic ?? ''
            const events = roomState(id, direct)
            const encrypted = events.some((event) => event.type === EventType.RoomEncryption && event.state_key === '')
            const owner = session?.user_id
            const permissions = owner && currentEventPermissions(events, owner)
            const timelineEventTypes = [EventType.RoomMessage, EventType.Sticker, EventType.PollStart, pollResponse, pollEnd, EventType.Reaction, EventType.RoomRedaction, EventType.RTCMembership]
            const allowed = (type: string) => Boolean(permissions && permissions.canSend(outgoingEventType(type, encrypted && type !== EventType.RTCMembership)))
            const roomNotice = owner && data.state ? noticeProvider.room(id, owner, events, allowed(EventType.RoomMessage)) : undefined
            if (roomNotice) {
                roomNotice.outbound = {
                    // These operations are local fixture projections. No crypto or network transport is invoked.
                    crypto: roomNotice.cryptoEncryption.status === 'loading' ? 'unknown' : 'allowed',
                    eventPermissions: Object.fromEntries(timelineEventTypes.map((type) => [type, allowed(type)])),
                }
            }
            const summary = {
                room_id: id,
                name: fixture.isDemoRoom(id) ? localizeDemoText(name) : name,
                topic: fixture.isDemoRoom(id) ? localizeDemoText(topic) : topic,
                num_joined_members: data.summary['m.joined_member_count'] ?? 0,
                join_rule: roomNotice?.joinRule ?? state(data, EventType.RoomJoinRules)?.join_rule,
                membership: roomNotice?.membership,
                is_encrypted: roomNotice ? roomNotice.encryption?.algorithm === megolm : state(data, EventType.RoomEncryption)?.algorithm === megolm,
                unread_notifications: data.unread_notifications,
                can_pin: roomNotice?.membership === KnownMembership.Join && Boolean(permissions && permissions.canSendState(EventType.RoomPinnedEvents)),
                muted: muteRules?.some((rule) => rule.enabled && rule.rule_id === id && rule.actions.includes(PushRuleActionName.DontNotify)) ?? false,
                pinned: state(data, EventType.RoomPinnedEvents)?.pinned ?? [],
            } satisfies RoomSnapshot
            rooms[id] = summary
            if (roomNotice) noticeRooms[id] = roomNotice
            if (owner)
                mcrRooms[id] = structuredClone(
                    projectMcrRoom(
                        events,
                        owner,
                        isSpace,
                        {
                            directPeers: Object.entries(direct)
                                .filter(([, ids]) => ids.includes(id))
                                .map(([peer]) => peer),
                            muted: summary.muted,
                        },
                        directory.some((entry) => entry.room_id === id),
                        resolveMedia,
                    ),
                )
            if (isSpace(id)) {
                const children = (data.state?.events ?? []).filter((event) => event.type === EventType.SpaceChild && event.content.via?.length)
                if (!session || summary.membership === KnownMembership.Join) spaces.push({ ...summary, children: children.map((event) => event.state_key) })
            } else {
                if (!session || summary.membership === KnownMembership.Join) joinedRoomIds.push(id)
                projected[id] = messages(id)
                const tagEvent = data.account_data?.events.find((event) => event.type === EventType.Tag)
                const tags: RoomAccountDataEvents[EventType.Tag]['tags'] = tagEvent?.content.tags ?? {}
                if (summary.membership && Object.prototype.hasOwnProperty.call(tags, 'm.server_notice')) {
                    serverRooms.push(noticeProvider.serverRoom(id, summary.membership, tags, { pinned: [...summary.pinned] }, localizedEvents(data.timeline.events)))
                }
            }
        }
        for (const entry of directory) {
            rooms[entry.room_id] ??= {
                room_id: entry.room_id,
                name: entry.name ?? entry.room_id,
                topic: entry.topic ?? '',
                num_joined_members: entry.num_joined_members,
                join_rule: entry.join_rule,
                is_encrypted: false,
                can_pin: false,
                muted: false,
                pinned: [],
            }
        }
        snapshot = {
            mcr: session ? freezeProjection({ generation: sessionId, revision, actor: session.user_id, defaultVersion: mockMcrServer.defaultVersion, features: mockMcrServer.features, creation: mockMcrServer.creation, rooms: mcrRooms }) : undefined,
            session,
            noticeScenarios: session ? noticeProvider.scenarios() : undefined,
            noticeData: session ? { account: noticeProvider.account(session, sessionId, serverRooms), direct: ready(direct), rooms: noticeRooms } : undefined,
            rooms,
            joinedRoomIds,
            spaces,
            directory,
            profiles: Object.fromEntries(Object.entries(fixture.profiles).map(([id, profile]) => [id, { user_id: id, ...profile, displayname: fixture.isDemoProfile(id) ? localizeDemoText(profile.displayname) : profile.displayname }])),
            direct: { ...direct },
            presence,
            timelines: Object.fromEntries(Object.keys(projected).map((id) => [id, room(id)?.timeline.events ?? emptyTimeline])),
            messages: projected,
            notifications: !rules.override?.some((rule) => rule.rule_id === RuleId.Master && rule.enabled),
            reported: Object.fromEntries(Object.entries(reports).map(([id, entries]) => [id, [...entries.keys()]])),
            stickers: [{ uri: stickerContent.url, preview: resolveMedia(stickerContent.info.thumbnail_url) }],
            calls: rtc.snapshots(),
        }
        if (observeWire) observeWire(structuredClone({ sync: fixture.sync, directory: fixture.directory }))
        for (const listener of listeners) listener(snapshot)
    }

    function stamp(id: string, sender = user()) {
        return { room_id: id, event_id: `$mock-${++sequence}`, sender, origin_server_ts: Date.now() }
    }

    function append(event: MatrixEvent, bump = false) {
        const id = event.room_id
        const data = room(id)
        if (!data) throw new Error(t('details.roomNotFoundError'))
        data.timeline.events = [...data.timeline.events, event]
        if (bump) roomOrder = [id, ...roomOrder.filter((roomId) => roomId !== id)]
        publish()
    }

    function setState(event: IStateEvent) {
        const data = room(event.room_id ?? '')
        if (!data?.state) throw new Error(t('details.roomNotFoundError'))
        data.state.events = data.state.events.filter((entry) => entry.type !== event.type || entry.state_key !== event.state_key).concat(event)
    }

    function requirePermission(id: string, type: string) {
        const room = snapshot.noticeData?.rooms[id]
        const allowed = type === EventType.RoomPinnedEvents ? snapshot.rooms[id]?.can_pin : canSendRoomEvent(room, type)
        if (room?.membership !== KnownMembership.Join || !allowed) throw new Error(t('errors.permission'))
    }

    function requireMessageSend(id: string, type: string = EventType.RoomMessage) {
        if (!selectRoomComposer(snapshot, id).canSendMessage) throw new Error(t('errors.permission'))
        requirePermission(id, type)
    }

    function findMessage(id: string, eventId: string, allowRedacted = false) {
        const list = messages(id)
        const message = list.find((message) => message.id === eventId) ?? list.flatMap((message) => message.thread ?? []).find((message) => message.id === eventId)
        if (!message || (!allowRedacted && message.kind === 'redacted')) throw new Error(t('errors.messageMissing'))
        return message
    }

    function join(id: string) {
        user()
        if (room(id)) {
            const data = room(id)!
            const member = state(data, EventType.RoomMember, user())
            if (member?.membership === KnownMembership.Leave) {
                if (!fixture.directory.some((entry) => entry.room_id === id && entry.join_rule === JoinRule.Public)) throw new Error(t('errors.cannotJoin'))
                setState({ ...stamp(id), type: EventType.RoomMember, state_key: user(), content: { ...member, membership: KnownMembership.Join } })
                refreshMcrMemberSummary(data, user())
            }
            if (id === groupDemoRoom && snapshot.noticeData?.rooms[id]?.canAttemptJoin) noticeProvider.setScenario('group', 'normal')
            return
        }
        if (!fixture.directory.some((entry) => entry.room_id === id && entry.join_rule === JoinRule.Public)) throw new Error(t('errors.cannotJoin'))
        const data = fixture.roomData(id)
        if (!data) throw new Error(t('details.roomNotFoundError'))
        fixture.sync.rooms.join[id] = data
        roomOrder = [id, ...roomOrder]
    }

    function validateTarget(id: string, target?: MessageTarget) {
        const root = target?.threadRoot ? findMessage(id, target.threadRoot) : undefined
        const reply = target?.replyTo ? findMessage(id, target.replyTo) : undefined
        if (root?.threadRootId || (reply && (root ? reply.id !== root.id && reply.threadRootId !== root.id : reply.threadRootId))) {
            throw new Error(t('errors.replyMismatch'))
        }
    }

    function send(id: string, input: MessageInput, target?: MessageTarget) {
        requireMessageSend(id, composerEventType(input.kind))
        validateTarget(id, target)
        const base = stamp(id)
        const relation = messageRelation(target)
        const related = relation ? { 'm.relates_to': relation } : {}
        if (input.kind === 'text') {
            if (!input.body.trim()) throw new Error(t('errors.emptyMessage'))
            append({ ...base, type: 'm.room.message', content: { msgtype: 'm.text', body: input.body, ...related } }, true)
        } else if (input.kind === 'sticker') {
            if (input.uri !== stickerContent.url) throw new Error(t('errors.stickerMissing'))
            append({ ...base, type: 'm.sticker', content: { ...stickerContent, ...related } }, true)
        } else if (input.kind === 'location') {
            const { latitude, longitude, label } = input
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) throw new Error(t('errors.invalidCoordinates'))
            append({ ...base, type: 'm.room.message', content: { msgtype: 'm.location', body: label.trim() || t('composer.location'), geo_uri: `geo:${latitude},${longitude}`, info: {}, ...related } }, true)
        } else if (input.kind === 'poll') {
            const question = input.question.trim()
            const answers = input.answers.map((answer) => answer.trim())
            if (!question || answers.length < 2 || answers.length > 20 || answers.some((answer) => !answer) || new Set(answers).size !== answers.length) throw new Error(t('errors.invalidPoll'))
            append(
                {
                    ...base,
                    type: 'org.matrix.msc3381.poll.start',
                    content: {
                        'org.matrix.msc1767.text': question,
                        'org.matrix.msc3381.poll.start': {
                            kind: 'org.matrix.msc3381.poll.disclosed',
                            max_selections: 1,
                            question: { 'org.matrix.msc1767.text': question },
                            answers: answers.map((answer, index) => ({ id: `option-${index + 1}`, 'org.matrix.msc1767.text': answer })),
                        },
                        ...related,
                    },
                },
                true,
            )
        } else {
            const { file, width, height, duration } = input
            if (!file.size || (input.kind !== 'file' && !file.type.startsWith(`${input.kind}/`))) throw new Error(t('errors.invalidMedia'))
            const uri = `mxc://matrix.example/media-${base.event_id.slice(1)}`
            urls.set(uri, URL.createObjectURL(file))
            const msgtype = input.kind === 'image' ? 'm.image' : input.kind === 'audio' ? 'm.audio' : 'm.file'
            append(
                {
                    ...base,
                    type: 'm.room.message',
                    content: {
                        msgtype,
                        body: file.name,
                        url: uri,
                        info: {
                            mimetype: file.type || 'application/octet-stream',
                            size: file.size,
                            ...(width !== undefined ? { w: width } : {}),
                            ...(height !== undefined ? { h: height } : {}),
                            ...(duration !== undefined ? { duration } : {}),
                            ...(input.kind === 'image' ? { thumbnail_url: uri } : {}),
                        },
                        ...related,
                    },
                },
                true,
            )
        }
    }

    function setMuted(id: string, muted: boolean) {
        const { content, event } = account(EventType.PushRules)
        const rules = (content.global.room ?? []).filter((rule) => rule.rule_id !== id)
        if (muted) rules.push({ rule_id: id, enabled: true, default: false, actions: [PushRuleActionName.DontNotify] })
        event.content = { global: { ...content.global, room: rules } } satisfies IPushRules
    }

    function currentMcr(): McrSnapshot {
        user()
        return snapshot.mcr!
    }

    function nextMcrRoomId(kind: string) {
        return `!mock-${kind}-${sequence + 1}:${mockMcrServer.name}`
    }

    const mcr = createMcrTransaction(
        registry,
        {
            currentMcr,
            nextMcrRoomId,
            fixture: () => fixture,
            room,
            roomState,
            state,
            stamp,
            setState,
            setMuted,
            directAccount: () => account(EventType.Direct),
            insertRoom(id, data) {
                sequence += 1
                fixture.sync.rooms.join[id] = data
                roomOrder = [id, ...roomOrder]
            },
            publish,
        },
        beforeMcrCommit,
    )

    reset()

    function republishTranslations() {
        projections.clear()
        publish(false)
    }

    return {
        subscribe(listener) {
            listeners.add(listener)
            stopLocaleWatch ??= watch(locale, republishTranslations, { flush: 'sync' })
            if (snapshotLocale !== locale.value) republishTranslations()
            else listener(snapshot)
            return () => {
                listeners.delete(listener)
                if (!listeners.size) {
                    stopLocaleWatch?.()
                    stopLocaleWatch = undefined
                }
            }
        },
        async login({ baseUrl, request }) {
            const username = request.identifier?.type === 'm.id.user' ? request.identifier.user : undefined
            if (request.type !== 'm.login.password' || typeof username !== 'string') throw new Error(t('login.detailsRequired'))
            const validation = validateLogin(username, baseUrl, request.password ?? '')
            if (!validation.session) throw new Error(Object.values(validation.errors)[0] ?? t('login.detailsRequired'))
            session = { user_id: validation.session.userId, device_id: demoDevice, baseUrl: validation.session.homeserver }
            saveSession(session)
            reset()
        },
        async logout() {
            session = null
            saveSession(null)
            reset()
        },
        setNoticeScenario(scope, scenario) {
            user()
            noticeProvider.setScenario(scope, scenario)
            const serverRoom = room(noticeRoomId)
            if (scope === 'account' && serverRoom && noticeProvider.scenarios().account === scenario) {
                const update = mockServerNoticeUpdate(noticeRoomId, scenario, stamp)
                update.events.forEach(fixture.markDemoEvent)
                serverRoom.timeline.events = [...serverRoom.timeline.events.filter((event) => !update.replaces.has(event.event_id)), ...update.events]
                setState({
                    ...stamp(noticeRoomId, '@server:matrix.example'),
                    type: EventType.RoomPinnedEvents,
                    state_key: '',
                    content: { pinned: update.pinned },
                })
            }
            publish()
        },
        async retryBackupNotice() {
            user()
            if (noticeProvider.scenarios().account !== 'backup-query-failed') return
            // Explicit demo retry projects a successful read of the healthy backup fixture.
            noticeProvider.setScenario('account', 'normal')
            publish()
        },
        async joinFromNotice(id) {
            user()
            if (id !== groupDemoRoom || !snapshot.noticeData?.rooms[id]?.canAttemptJoin) throw new Error(t('errors.cannotJoin'))
            join(id)
            publish()
        },
        async unignoreUser(userId) {
            user()
            noticeProvider.unignore(userId)
            publish()
        },
        async joinRoom(id) {
            join(id)
            publish()
        },
        async createConversation({ kind, name, topic }) {
            user()
            if (!name.trim()) throw new Error(t('create.nameRequired'))
            const { generation, revision } = currentMcr()
            return (await mcr.commitMcr({ target: { kind }, generation, revision, values: { 'room.name': name, 'room.topic': topic } })).roomId
        },
        confirmMcr: mcr.confirmMcr,
        confirmMcrMemberBatch: mcr.confirmMcrMemberBatch,
        commitMcrMemberBatch: mcr.commitMcrMemberBatch,
        cancelMcr: mcr.cancelMcr,
        commitMcr: mcr.commitMcr,
        async openDirectChat(peer) {
            if (peer === user() || !fixture.profiles[peer]) throw new Error(t('errors.directChat'))
            const { event, content } = account(EventType.Direct)
            const existing = content[peer]?.find((id) => room(id))
            if (existing) return existing
            const { id, data } = fixture.directRoom(peer, `!mock-direct-${++sequence}:matrix.example`)
            if (!room(id)) {
                fixture.sync.rooms.join[id] = data
                roomOrder = [id, ...roomOrder]
            }
            event.content = { ...content, [peer]: [...(content[peer] ?? []), id] }
            publish()
            return id
        },
        async markRead(id, shareReceipt) {
            const userId = user()
            const data = room(id)
            if (snapshot.rooms[id]?.membership !== KnownMembership.Join) return
            const list = messages(id)
            const eventId = list[list.length - 1]?.id
            if (!data || !eventId) return
            const previous = data.account_data.events.find((event) => event.type === EventType.FullyRead)
            if (previous?.content.event_id === eventId) return
            data.unread_notifications = { notification_count: 0, highlight_count: 0 }
            data.account_data.events = data.account_data.events.filter((event) => event.type !== EventType.FullyRead).concat({ type: EventType.FullyRead, content: { event_id: eventId } })
            const receipt = { [eventId]: { [shareReceipt ? 'm.read' : 'm.read.private']: { [userId]: { ts: Date.now() } } } } satisfies ReceiptContent
            data.ephemeral.events = [{ type: EventType.Receipt, content: receipt }]
            publish()
        },
        async setDisplayName(name) {
            const id = user()
            const displayname = name.trim().slice(0, 32) || id.slice(1).split(':')[0]
            fixture.profiles[id] = { displayname: displayname ?? id }
            for (const roomId of roomOrder) {
                const member = state(room(roomId), EventType.RoomMember, id)
                if (member) setState({ ...stamp(roomId), type: EventType.RoomMember, state_key: id, content: { ...member, displayname } })
            }
            publish()
        },
        async setPresence(value) {
            user()
            presence = value
            publish()
        },
        async setNotifications(enabled) {
            user()
            const { content, event } = account(EventType.PushRules)
            const overrides = (content.global.override ?? []).map((rule) => (rule.rule_id === RuleId.Master ? { ...rule, enabled: !enabled } : rule))
            event.content = { global: { ...content.global, override: overrides } } satisfies IPushRules
            publish()
        },
        async setRoomMuted(id, muted) {
            const current = currentMcr()
            const target = Object.hasOwn(current.rooms, id) ? current.rooms[id] : undefined
            if (!target) throw new Error(t('errors.joinRoomFirst'))
            const { generation, revision } = current
            await mcr.commitMcr({ target: { kind: target.kind, roomId: id }, generation, revision, values: { 'notification.roomPreferences': muted } })
        },
        async sendMessage(id, input, target) {
            send(id, input, target)
        },
        async editMessage(id, eventId, body) {
            requireMessageSend(id)
            const message = findMessage(id, eventId)
            if (message.sender !== user() || message.kind !== 'text' || !body.trim()) throw new Error(t('errors.cannotEdit'))
            append({
                ...stamp(id),
                type: 'm.room.message',
                content: {
                    msgtype: 'm.text',
                    body: `* ${body}`,
                    'm.new_content': { msgtype: 'm.text', body },
                    'm.relates_to': { rel_type: 'm.replace', event_id: eventId },
                },
            })
        },
        async toggleReaction(id, eventId, key) {
            requirePermission(id, EventType.Reaction)
            findMessage(id, eventId)
            if (!key.trim()) throw new Error(t('errors.chooseEmoji'))
            const events = room(id)?.timeline.events ?? emptyTimeline
            const removed = new Set(events.map(redactionTarget))
            const userId = user()
            const prior = events.find((event) => event.type === 'm.reaction' && event.sender === userId && !removed.has(event.event_id) && event.content['m.relates_to'].event_id === eventId && event.content['m.relates_to'].key === key)
            if (prior) {
                requirePermission(id, EventType.RoomRedaction)
                append({ ...stamp(id), type: 'm.room.redaction', content: { redacts: prior.event_id } })
            } else append({ ...stamp(id), type: 'm.reaction', content: { 'm.relates_to': { rel_type: 'm.annotation', event_id: eventId, key } } })
        },
        async redactMessage(id, eventId) {
            requirePermission(id, EventType.RoomRedaction)
            if (findMessage(id, eventId).sender !== user()) throw new Error(t('errors.cannotRedact'))
            append({ ...stamp(id), type: 'm.room.redaction', content: { redacts: eventId } })
        },
        async forwardMessage(source, target, eventId) {
            const message = findMessage(source, eventId)
            const original = room(source)?.timeline.events.find((event) => event.event_id === eventId)
            if (original?.type === 'm.sticker') {
                requireMessageSend(target, EventType.Sticker)
                const { body, url, info } = original.content
                append({ ...stamp(target), type: 'm.sticker', content: { body, url, info } }, true)
            } else if (original?.type === 'm.room.message' && ['text', 'emote', 'notice', 'image', 'file', 'audio', 'video', 'location'].includes(message.kind)) {
                requireMessageSend(target)
                const content = { ...original.content, body: message.body }
                delete content['m.relates_to']
                delete content['m.new_content']
                append({ ...stamp(target), type: 'm.room.message', content }, true)
            } else throw new Error(t('errors.cannotForward'))
        },
        async togglePinned(id, eventId) {
            requirePermission(id, EventType.RoomPinnedEvents)
            const pinned = state(room(id), EventType.RoomPinnedEvents)?.pinned ?? []
            findMessage(id, eventId, pinned.includes(eventId))
            setState({
                ...stamp(id),
                type: EventType.RoomPinnedEvents,
                state_key: '',
                content: {
                    pinned: pinned.includes(eventId) ? pinned.filter((entry) => entry !== eventId) : [...pinned, eventId],
                },
            })
            publish()
        },
        async reportMessage(id, eventId, reason) {
            if (snapshot.noticeData?.rooms[id]?.membership !== KnownMembership.Join) throw new Error(t('errors.permission'))
            if (findMessage(id, eventId).sender === user()) throw new Error(t('errors.ownReport'))
            const entries = (reports[id] ??= new Map())
            entries.set(eventId, { score: -100, reason: reason.trim() })
            publish()
        },
        async vote(id, eventId, answerId) {
            requirePermission(id, pollResponse)
            const poll = findMessage(id, eventId).poll
            if (!poll || poll.closed || !poll.answers.some((answer) => answer.id === answerId)) throw new Error(t('errors.cannotVote'))
            append({
                ...stamp(id),
                type: 'org.matrix.msc3381.poll.response',
                content: {
                    'm.relates_to': { rel_type: 'm.reference', event_id: eventId },
                    'org.matrix.msc3381.poll.response': { answers: [answerId] },
                },
            })
        },
        async endPoll(id, eventId) {
            requirePermission(id, pollEnd)
            const message = findMessage(id, eventId)
            if (!message.poll || message.poll.closed || message.sender !== user()) throw new Error(t('errors.cannotEndPoll'))
            append({
                ...stamp(id),
                type: 'org.matrix.msc3381.poll.end',
                content: {
                    'm.relates_to': { rel_type: 'm.reference', event_id: eventId },
                    'org.matrix.msc1767.text': t('timeline.pollEnded'),
                    'org.matrix.msc3381.poll.end': {},
                },
            })
        },
        async joinCall(id, intent, stream) {
            requirePermission(id, EventType.RTCMembership)
            if (!session) throw new Error(t('errors.signInFirst'))
            rtc.join(id, session, intent, stream)
            publish()
        },
        async setCallMedia(id, kind, enabled) {
            rtc.setMedia(id, kind, enabled)
            publish()
        },
        async leaveCall(id) {
            rtc.leave(id)
            publish()
        },
    }
}
