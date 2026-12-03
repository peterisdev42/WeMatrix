import { EventType, RoomType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { JoinRule } from 'matrix-js-sdk/lib/@types/partials.js'
import { PushRuleActionName, RuleId } from 'matrix-js-sdk/lib/@types/PushRules.js'
import type { AccountDataEvents, IJoinedRoom, IPublicRoomsChunkRoom, IMinimalEvent, IStateEvent, ISyncResponse, StateEvents } from 'matrix-js-sdk'
import type { MatrixEvent } from './events'
import type { CreateConversation } from './service'

export const ownSender = '@demo:matrix.example'
const xia = '@xia:matrix.example'
const lin = '@lin:matrix.example'
const zhou = '@zhou:matrix.example'

const people: Record<string, { displayname: string }> = {
    [xia]: { displayname: '夏禾' },
    [lin]: { displayname: '林照' },
    [zhou]: { displayname: '周也' },
    '@server:matrix.example': { displayname: '服务器' },
}

interface RoomSeed {
    id: string
    name: string
    topic: string
    memberCount: number
    unread?: number
    public?: boolean
    encrypted?: boolean
    canPinMessages?: boolean
    tag?: 'm.server_notice'
    ownerOnly?: boolean
    type?: RoomType.Space
}

export const sampleRoomId = '!message-samples:matrix.example'
export const noticeRoomId = '!server-notices:matrix.example'

const starters: RoomSeed[] = [
    { id: sampleRoomId, name: '消息样例', canPinMessages: true, topic: '每种消息各展示一条发送样式和一条接收样式', memberCount: 5, unread: 3 },
    { id: '!weekend:matrix.example', name: '周末计划', topic: '一起去湖边走走', memberCount: 8, unread: 2 },
    { id: '!xia:matrix.example', name: '夏禾', topic: '私聊', memberCount: 2, encrypted: true },
    { id: '!studio:matrix.example', name: '设计工作室', topic: '分享设计进行时', memberCount: 16, encrypted: true, unread: 1 },
    { id: noticeRoomId, name: '服务器通知', topic: '演示 Homeserver 的系统通知', memberCount: 2, tag: 'm.server_notice' },
    { id: '!reading:matrix.example', name: '夜读俱乐部', topic: '每月一起读一本书', memberCount: 21 },
]

const publicNames = ['城市漫步', '日常摄影', '开放源代码', '独立游戏地图', '声音日记', '桌面植物', '咖啡实验室', '每周一首歌', '旧书交换', '周末露营']
const publicTopics = ['分享街角、步道和附近的小店。', '记录被日常忽略的光线。', '讨论开源项目，交换工具与经验。', '推荐独立游戏，聊聊玩法与设计。', '收集环境声、音乐和播客。', '交流养护心得和种植记录。', '交换冲煮配方和豆单。', '用一首歌记录这一周。', '让读完的书遇到下一位读者。', '分享路线、营地和装备。']

const publicRooms: RoomSeed[] = Array.from({ length: 72 }, (_, index) => {
    const name = publicNames[index % publicNames.length] ?? ''
    return {
        id: `!public-${index + 1}:matrix.example`,
        name: index < publicNames.length ? name : `${name} · ${Math.floor(index / publicNames.length) + 1} 组`,
        topic: publicTopics[index % publicTopics.length] ?? '',
        memberCount: 168 - index * 2,
        public: true,
    }
})

const joinedRooms = [...starters, ...publicRooms.slice(10, 42)]
const directRoomIds: Record<string, string> = {
    [xia]: '!xia:matrix.example',
    [lin]: '!direct-lin:matrix.example',
    [zhou]: '!direct-zhou:matrix.example',
}
const extraDirectRooms: RoomSeed[] = [lin, zhou].map((id) => {
    const name = people[id]?.displayname ?? id
    return { id: directRoomIds[id]!, name, topic: '私聊', memberCount: 2 }
})
const rooms = new Map([...starters, ...publicRooms, ...extraDirectRooms].map((room) => [room.id, room]))

const spaceNames = ['WeMatrix 工作台', '周末出发', '创作交流', '城市生活', '读书角', '开放社区', '摄影手帐', '听见日常']
const spaces = Array.from({ length: 40 }, (_, index) => {
    const name = spaceNames[index % spaceNames.length] ?? ''
    const children = index === 0 ? starters.slice(0, 4) : [joinedRooms[(index + 1) % joinedRooms.length], joinedRooms[(index + 7) % joinedRooms.length]].filter((room): room is RoomSeed => Boolean(room))
    return {
        id: `!space-${index}:matrix.example`,
        name: index < spaceNames.length ? name : `${name} · ${Math.floor(index / spaceNames.length) + 1}`,
        children,
    }
})

const reference = Date.now() - 65 * 60_000
const base = (id: string, sender: string, minute: number) => ({
    event_id: `$${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
    room_id: sampleRoomId,
    sender,
    origin_server_ts: reference + minute * 60_000,
})
const message = (id: string, sender: string, minute: number, content: Extract<MatrixEvent, { type: 'm.room.message' }>['content']): MatrixEvent => ({ ...base(id, sender, minute), type: 'm.room.message', content })

const pollType = 'org.matrix.msc3381.poll.start'
const pollReference = (id: string) => ({ event_id: `$${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`, rel_type: 'm.reference' as const })
const demoSdp = 'v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=audio 0 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\n'
const sampleEvents: MatrixEvent[] = [
    message('emote', lin, 1, { msgtype: 'm.emote', body: '端来了一壶桂花茶 ☕' }),
    message('emote-self', ownSender, 1, { msgtype: 'm.emote', body: '挥手打招呼 👋' }),
    message('image', xia, 3, { msgtype: 'm.image', body: '西湖的清晨', url: 'mxc://matrix.example/lake-photo', info: { w: 700, h: 466, thumbnail_url: 'mxc://matrix.example/lake-thumb' } }),
    message('image-self', ownSender, 3, { msgtype: 'm.image', body: '我拍的湖景', url: 'mxc://matrix.example/lake-photo', info: { w: 700, h: 466, thumbnail_url: 'mxc://matrix.example/lake-thumb' } }),
    message('video', lin, 4, { msgtype: 'm.video', body: '湖面短片', url: 'mxc://matrix.example/lake-video', info: { duration: 4000, w: 640, h: 426 } }),
    message('video-self', ownSender, 4, { msgtype: 'm.video', body: '我拍的湖面短片', url: 'mxc://matrix.example/lake-video', info: { duration: 4000, w: 640, h: 426 } }),
    message('audio', zhou, 5, { msgtype: 'm.audio', body: '语音留言', url: 'mxc://matrix.example/voice-note', info: { duration: 4000 } }),
    message('audio-self', ownSender, 5, { msgtype: 'm.audio', body: '我的语音留言', url: 'mxc://matrix.example/voice-note', info: { duration: 4000 } }),
    message('file-peer', xia, 6, { msgtype: 'm.file', body: '活动资料.txt', url: 'mxc://matrix.example/itinerary' }),
    message('file', ownSender, 6, { msgtype: 'm.file', body: '周末路线.txt', url: 'mxc://matrix.example/itinerary' }),
    message('location', xia, 7, { msgtype: 'm.location', body: '杭州西湖 · 湖滨步行街', geo_uri: 'geo:30.2510,120.1576', info: {} }),
    message('location-self', ownSender, 7, { msgtype: 'm.location', body: '我的集合点 · 湖滨步行街', geo_uri: 'geo:30.2510,120.1576', info: {} }),
    message('verification', lin, 8, { msgtype: 'm.key.verification.request', body: '林照邀请你验证设备', from_device: 'DEMO-LIN', methods: ['m.sas.v1'], to: ownSender }),
    message('verification-self', ownSender, 8, { msgtype: 'm.key.verification.request', body: '我邀请夏禾验证设备', from_device: 'DEMO', methods: ['m.sas.v1'], to: xia }),
    { ...base('sticker', zhou, 9), type: 'm.sticker', content: { body: '给你一片好心情', url: 'mxc://matrix.example/sticker', info: { w: 256, h: 256, mimetype: 'image/png', thumbnail_url: 'mxc://matrix.example/sticker-thumb' } } },
    { ...base('sticker-self', ownSender, 9), type: 'm.sticker', content: { body: '我送出的贴纸', url: 'mxc://matrix.example/sticker', info: { w: 256, h: 256, mimetype: 'image/png', thumbnail_url: 'mxc://matrix.example/sticker-thumb' } } },
    { ...base('call', xia, 10), type: 'm.call.invite', content: { call_id: 'lake-call', version: '1', party_id: 'XIA', lifetime: 60_000, description: { type: 'offer', sdp: demoSdp }, offer: { type: 'offer', sdp: demoSdp } } },
    { ...base('call-answer', ownSender, 11), type: 'm.call.answer', content: { call_id: 'lake-call', version: '1', party_id: 'DEMO', answer: { type: 'answer', sdp: demoSdp } } },
    { ...base('call-end', xia, 12), type: 'm.call.hangup', content: { call_id: 'lake-call', version: '1', party_id: 'XIA' } },
    { ...base('call-self', ownSender, 12), type: 'm.call.invite', content: { call_id: 'outgoing-call', version: '1', party_id: 'DEMO', lifetime: 60_000, description: { type: 'offer', sdp: demoSdp }, offer: { type: 'offer', sdp: demoSdp } } },
    { ...base('call-self-end', ownSender, 13), type: 'm.call.hangup', content: { call_id: 'outgoing-call', version: '1', party_id: 'DEMO' } },
    serverNotice('server-peer', 13, '@server:matrix.example', '服务器通知样例 · 来自服务器'),
    serverNotice('server-self', 13, ownSender, '服务器通知样例 · 本人样式'),
    message('edit-target', lin, 14, { msgtype: 'm.notice', body: '周六早上九点集合。' }),
    message('edit', lin, 15, { msgtype: 'm.notice', body: '* 周六早上十点集合。', 'm.relates_to': { rel_type: 'm.replace', event_id: '$edit-target' }, 'm.new_content': { msgtype: 'm.notice', body: '时间改到周六早上十点集合。' } }),
    { ...base('reaction-1', xia, 16), type: 'm.reaction', content: { 'm.relates_to': { rel_type: 'm.annotation', event_id: '$edit-target', key: '👍' } } },
    { ...base('reaction-2', zhou, 16), type: 'm.reaction', content: { 'm.relates_to': { rel_type: 'm.annotation', event_id: '$edit-target', key: '👍' } } },
    message('thread-root', ownSender, 17, { msgtype: 'm.notice', body: '大家想带什么零食？在这条线程里聊。' }),
    message('thread-reply-1', xia, 18, { msgtype: 'm.text', body: '我带桂花糕。', 'm.relates_to': { rel_type: 'm.thread', event_id: '$thread-root' } }),
    message('thread-reply-2', ownSender, 19, { msgtype: 'm.text', body: '我带两壶茶。', 'm.relates_to': { rel_type: 'm.thread', event_id: '$thread-root' } }),
    message('redaction-target', lin, 20, { msgtype: 'm.text', body: '撤回前的演示内容' }),
    message('redaction-target-self', ownSender, 20, { msgtype: 'm.text', body: '我撤回前的演示内容' }),
    { ...base('redaction', lin, 21), type: 'm.room.redaction', content: { redacts: '$redaction-target' } },
    { ...base('redaction-self', ownSender, 21), type: 'm.room.redaction', content: { redacts: '$redaction-target-self' } },
    { ...base('encrypted', zhou, 22), type: 'm.room.encrypted', content: { algorithm: 'm.megolm.v1.aes-sha2', ciphertext: 'bW9jay1jaXBoZXJ0ZXh0', session_id: 'demo-session' } },
    { ...base('encrypted-self', ownSender, 22), type: 'm.room.encrypted', content: { algorithm: 'm.megolm.v1.aes-sha2', ciphertext: 'bW9jay1jaXBoZXJ0ZXh0', session_id: 'demo-session' } },
    message('unknown', lin, 23, { msgtype: 'com.example.message', body: '这是一条扩展类型消息的纯文本说明。' }),
    { ...base('unknown-empty', ownSender, 23), type: 'com.example.unknown', content: {} },
    ...(['open', 'closed'] as const).flatMap((state, index): MatrixEvent[] => {
        const id = `poll-${state}`
        const minute = 25 + index * 4
        const sender = state === 'open' ? xia : ownSender
        const events: MatrixEvent[] = [
            {
                ...base(id, sender, minute),
                type: pollType,
                content: {
                    'org.matrix.msc1767.text': state === 'open' ? '下一次去哪里散步？' : '周末带什么饮料？',
                    [pollType]: {
                        kind: 'org.matrix.msc3381.poll.disclosed',
                        max_selections: 1,
                        question: { 'org.matrix.msc1767.text': state === 'open' ? '下一次去哪里散步？' : '周末带什么饮料？' },
                        answers: [
                            { id: 'one', 'org.matrix.msc1767.text': state === 'open' ? '植物园' : '桂花茶' },
                            { id: 'two', 'org.matrix.msc1767.text': state === 'open' ? '运河边' : '气泡水' },
                        ],
                    },
                },
            },
            {
                ...base(`${id}-vote`, lin, minute + 1),
                type: 'org.matrix.msc3381.poll.response',
                content: {
                    'm.relates_to': pollReference(id),
                    'org.matrix.msc3381.poll.response': { answers: ['one'] },
                },
            },
        ]
        if (state === 'closed') events.push({ ...base(`${id}-end`, sender, minute + 2), type: 'org.matrix.msc3381.poll.end', content: { 'm.relates_to': pollReference(id), 'org.matrix.msc1767.text': '投票已结束', 'org.matrix.msc3381.poll.end': {} } })
        return events
    }),
    message('reply', ownSender, 33, { msgtype: 'm.text', body: '好呀，一起走。', 'm.relates_to': { 'm.in_reply_to': { event_id: '$edit-target' } } }),
    message('welcome-end', xia, 34, { msgtype: 'm.text', body: '消息样例都在上面，往上滑就能看到。' }),
]

const historyLines = ['天气刚刚好，适合出去走走。', '我把路线记下来了。', '我们在桥边碰头吧。', '那条小路人少一点。', '好，下回我们再去附近转转。']
const roomOpeners: Record<string, string> = {
    '!weekend:matrix.example': '周六十点在湖边见！',
    '!xia:matrix.example': '我把照片整理好啦。',
    '!studio:matrix.example': '新的设计稿已经放在共享文件里。',
    '!reading:matrix.example': '这次读书会周日晚上见。',
}

function serverNotice(id: string, minute: number, sender = '@server:matrix.example', body = '这是一条演示服务器通知。演示数据仅保存在当前浏览器。') {
    return message(id, sender, minute, {
        msgtype: 'm.server_notice',
        body,
        server_notice_type: 'm.server_notice.usage_limit_reached',
        limit_type: 'monthly_active_user',
        admin_contact: 'mailto:admin@matrix.example',
    })
}

function makeRoomEvents(room: RoomSeed): MatrixEvent[] {
    if (room.id === sampleRoomId) return sampleEvents
    if (room.tag === 'm.server_notice') return [{ ...serverNotice('server', 23), room_id: room.id }]
    const peer = Object.keys(directRoomIds).find((userId) => directRoomIds[userId] === room.id)
    const senders = peer ? [peer, ownSender] : [xia, lin, zhou, ownSender]
    const history = Array.from({ length: 126 }, (_, index) => message(`${room.id}-history-${index}`, senders[index % senders.length] ?? xia, (index - 126) * 46, { msgtype: 'm.text', body: historyLines[index % historyLines.length] ?? '' }))
    return [...history, message(`${room.id}-intro`, peer ?? xia, 1, { msgtype: 'm.text', body: roomOpeners[room.id] ?? `欢迎来到${room.name}。` })].map((event) => ({ ...event, room_id: room.id }))
}

const mediaFiles: Record<string, string> = {
    'mxc://matrix.example/lake-photo': 'lake.jpg',
    'mxc://matrix.example/lake-thumb': 'lake-thumb.jpg',
    'mxc://matrix.example/lake-video': 'lake.mp4',
    'mxc://matrix.example/voice-note': 'voice.wav',
    'mxc://matrix.example/itinerary': 'itinerary.txt',
    'mxc://matrix.example/sticker': 'sticker.png',
    'mxc://matrix.example/sticker-thumb': 'sticker-thumb.png',
}

export function fixtureMedia(uri?: string) {
    const file = uri && mediaFiles[uri]
    return file ? `${import.meta.env.BASE_URL}mock/${file}` : undefined
}

export const stickerContent = {
    body: '给你一片好心情',
    url: 'mxc://matrix.example/sticker',
    info: { w: 256, h: 256, mimetype: 'image/png', thumbnail_url: 'mxc://matrix.example/sticker-thumb' },
} satisfies Extract<MatrixEvent, { type: 'm.sticker' }>['content']

type JoinedRoom = Omit<IJoinedRoom, 'timeline'> & { timeline: Omit<IJoinedRoom['timeline'], 'events'> & { events: MatrixEvent[] } }

export function makeFixtures(userId: string) {
    const remap = (sender: string) => (sender === ownSender ? userId : sender)
    const demoRooms = new Set([...rooms.keys(), ...spaces.map(({ id }) => id)])
    const demoEvents = new WeakSet<MatrixEvent>()
    const profiles = { ...people, [userId]: { displayname: userId.slice(1).split(':')[0] || '演示用户' } }
    const direct: AccountDataEvents[EventType.Direct] = Object.fromEntries(
        Object.entries(directRoomIds)
            .filter(([peer, id]) => peer !== userId && joinedRooms.some((room) => room.id === id))
            .map(([peer, id]) => [peer, [id]]),
    )
    function roomState<K extends keyof StateEvents>(roomId: string, type: K, content: StateEvents[K], stateKey = '', sender = userId) {
        return { room_id: roomId, type, content, state_key: stateKey, event_id: `$${`state-${roomId}-${type}-${stateKey}`.replace(/[^a-zA-Z0-9_-]/g, '-')}`, sender, origin_server_ts: reference } satisfies IStateEvent
    }
    function roomData(seed: RoomSeed, withHistory = true, invitedUser?: string): JoinedRoom {
        const id = seed.id
        const eventUser = (sender: string) => (id === sampleRoomId && sender !== ownSender && sender === userId ? (userId === xia ? lin : xia) : remap(sender))
        const peer = Object.keys(directRoomIds).find((id) => directRoomIds[id] === seed.id)
        const members = new Set(invitedUser || seed.ownerOnly ? [userId] : peer ? [userId, peer] : [userId, xia, lin, zhou])
        if (seed.tag) {
            members.clear()
            members.add(userId).add('@server:matrix.example')
        }
        if (id === sampleRoomId) members.add('@server:matrix.example')
        return {
            summary: { 'm.heroes': [...members].filter((id) => id !== userId), 'm.joined_member_count': seed.memberCount },
            state: {
                events: [
                    roomState(id, EventType.RoomCreate, { room_version: '11', ...(seed.type ? { type: seed.type } : {}) }),
                    roomState(id, EventType.RoomName, { name: seed.name }),
                    roomState(id, EventType.RoomTopic, { topic: seed.topic }),
                    roomState(id, EventType.RoomJoinRules, { join_rule: seed.public ? JoinRule.Public : JoinRule.Invite }),
                    ...(seed.encrypted ? [roomState(id, EventType.RoomEncryption, { algorithm: 'm.megolm.v1.aes-sha2' })] : []),
                    roomState(id, EventType.RoomPowerLevels, {
                        users: { [userId]: seed.ownerOnly ? 100 : seed.canPinMessages ? 50 : 0, ...(seed.tag ? { '@server:matrix.example': 100 } : {}) },
                        events_default: seed.tag ? 100 : 0,
                        events: { [EventType.RoomPinnedEvents]: 50 },
                        redact: 100,
                    }),
                    ...[...members].map((member) => roomState(id, EventType.RoomMember, { membership: KnownMembership.Join, displayname: profiles[member]?.displayname }, member, member)),
                    ...(invitedUser ? [roomState(id, EventType.RoomMember, { membership: KnownMembership.Invite, is_direct: true }, invitedUser)] : []),
                ],
            },
            timeline: {
                events: withHistory
                    ? makeRoomEvents(seed).map((event) => {
                          const sender = eventUser(event.sender)
                          const sample = event.type === 'm.room.message' && event.content.to ? { ...event, sender, content: { ...event.content, to: eventUser(event.content.to) } } : { ...event, sender }
                          demoEvents.add(sample)
                          return sample
                      })
                    : [],
                prev_batch: null,
            },
            ephemeral: { events: [] },
            account_data: { events: seed.tag ? [{ type: EventType.Tag, content: { tags: { [seed.tag]: {} } } }] : [] },
            unread_notifications: { notification_count: seed.unread ?? 0 },
        }
    }
    const accountData: IMinimalEvent[] = [
        { type: EventType.Direct, content: direct },
        { type: EventType.PushRules, content: { global: { content: [], override: [{ rule_id: RuleId.Master, default: true, enabled: false, conditions: [], actions: [PushRuleActionName.DontNotify] }], room: [], sender: [], underride: [] } } },
    ]
    const sync = {
        next_batch: 'mock-initial',
        rooms: {
            join: Object.fromEntries([
                ...joinedRooms.map((room) => [room.id, roomData(room, true)] as const),
                ...spaces.map((space) => {
                    const data = roomData({ ...space, topic: '', memberCount: 4, type: RoomType.Space }, false)
                    data.state!.events.push(...space.children.map((room, index) => roomState(space.id, EventType.SpaceChild, { via: ['matrix.example'], order: String(index) }, room.id)))
                    return [space.id, data] as const
                }),
            ]),
            invite: {},
            knock: {},
            leave: {},
        },
        account_data: { events: accountData },
    } satisfies ISyncResponse
    const directory: IPublicRoomsChunkRoom[] = publicRooms.map(
        (room) =>
            ({
                room_id: room.id,
                name: room.name,
                topic: room.topic,
                world_readable: false,
                guest_can_join: false,
                num_joined_members: room.memberCount,
                join_rule: JoinRule.Public,
            }) satisfies IPublicRoomsChunkRoom,
    )

    return {
        sync,
        directory,
        profiles,
        isDemoEvent: (event: MatrixEvent) => demoEvents.has(event),
        markDemoEvent: (event: MatrixEvent) => demoEvents.add(event),
        isDemoRoom: (id: string) => demoRooms.has(id),
        isDemoProfile: (id: string) => id !== userId && Object.prototype.hasOwnProperty.call(people, id),
        createdRoom: (id: string, { kind, name, topic }: CreateConversation) => roomData({ id, name, topic, memberCount: 1, ownerOnly: true, ...(kind === 'space' ? { type: RoomType.Space } : {}) }, false),
        directRoom: (peer: string, newRoomId: string) => {
            const seededId = directRoomIds[peer]
            const seed = seededId ? rooms.get(seededId) : undefined
            if (seed) return { id: seed.id, data: roomData(seed) }
            const name = profiles[peer]?.displayname ?? peer
            demoRooms.add(newRoomId)
            return { id: newRoomId, data: roomData({ id: newRoomId, name, topic: '私聊', memberCount: 1 }, false, peer) }
        },
        roomData: (id: string) => {
            const seed = rooms.get(id)
            if (seed) return roomData(seed)
        },
    }
}
