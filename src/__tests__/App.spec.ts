import { ToastPlugin } from 'tdesign-mobile-vue'
import { showToast } from '@/feedback'
import { createPinia, disposePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { projectTimeline, standardMessageTypes, summarizeMessage } from '@/matrix/events'
import { fixtureMedia, makeFixtures, noticeRoomId, sampleRoomId } from '@/matrix/fixtures'
import { createMockMatrixService } from '@/matrix/mock-service'
import { createDebugControls, noticeDebugSettings, type Setting } from '@/settings'
import { validateLogin } from '@/matrix/login'
import { createMatrixStore } from '@/stores/matrix'

const demoUser = '@demo:matrix.example'
const weekendRoomId = '!weekend:matrix.example'
const fixture = makeFixtures(demoUser).sync.rooms.join
const roomEvents = (id: string) => fixture[id]?.timeline.events ?? []

function setupStore() {
    const pinia = createPinia()
    const service = createMockMatrixService(null)
    return { matrix: createMatrixStore(() => service)(pinia), pinia, service }
}

async function login(matrix: ReturnType<typeof setupStore>['matrix'], user = demoUser) {
    const result = await matrix.signIn({
        baseUrl: 'https://matrix.example/',
        request: { type: 'm.login.password', identifier: { type: 'm.id.user', user }, password: 'sample' },
    })
    expect(result.ok).toBe(true)
}

afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
})

describe('WeMatrix demo', () => {
    it('accepts @demo, a bare username or a full Matrix ID with a valid Homeserver', () => {
        expect(validateLogin('@demo:matrix.example', 'https://matrix.example', 'sample').session).toEqual({
            userId: '@demo:matrix.example',
            homeserver: 'https://matrix.example/',
        })
        expect(validateLogin('demo', 'https://chat.example/client', 'sample').session).toEqual({
            userId: '@demo:chat.example',
            homeserver: 'https://chat.example/client',
        })
        expect(validateLogin('@demo', 'matrix.example:8448/client', 'sample').session).toEqual({
            userId: '@demo:matrix.example:8448',
            homeserver: 'https://matrix.example:8448/client',
        })
        expect(validateLogin('demo', 'http://matrix.example:8008', 'sample').session).toHaveProperty('homeserver', 'http://matrix.example:8008/')
        expect(validateLogin('demo', '例子.中国', 'sample').session).toHaveProperty('homeserver', 'https://xn--fsqu00a.xn--fiqs8s/')
    })

    it('requires a domain name in the Homeserver URL and returns field-specific errors', () => {
        expect(validateLogin('', '', '').errors).toEqual({
            homeserver: '请填写 Homeserver URL。',
            account: '请输入 Matrix 账号。',
            password: '请输入演示密码。',
        })
        expect(validateLogin('@@demo', 'https://matrix.example', 'sample').errors).toHaveProperty('account')
        for (const invalid of ['hello', 'https://hello:8008/client', 'localhost', '1.1.', '127.1', '1.1.1.256', '01.1.1.1', '0x7f000001', '192.168.1.10:8008', '[::1]:8008', 'matrix..example']) {
            expect(validateLogin('@demo', invalid, 'sample').errors?.homeserver).toBe('请检查 Matrix Homeserver 地址，输入有效的域名，例如 matrix.example。')
        }
        for (const invalid of ['-bad.example', 'https:/matrix.example', 'https:///matrix.example', 'https://u:p@matrix.example', 'https://-bad.example', 'https://matrix.example?x=1', 'https://matrix.example:99999', 'ftp://chat.example']) {
            expect(validateLogin('@demo', invalid, 'sample').errors).toHaveProperty('homeserver')
        }
        const oversizedHostname = Array<string>(4).fill('a'.repeat(63)).join('.')
        expect(validateLogin('@demo', oversizedHostname, 'sample').errors).toHaveProperty('homeserver')
    })

    it('shows exactly one outgoing and one incoming example for every timeline message kind', () => {
        const events = roomEvents(sampleRoomId)
        expect(events.every(({ room_id }) => room_id === sampleRoomId)).toBe(true)
        const types = new Set(events.flatMap((event) => (event.type === 'm.room.message' ? [event.content.msgtype] : [])))
        expect(standardMessageTypes.every((type) => types.has(type))).toBe(true)
        const messages = projectTimeline(events, fixtureMedia)
        const kinds = ['text', 'emote', 'notice', 'image', 'file', 'audio', 'video', 'location', 'verification', 'server-notice', 'sticker', 'call', 'poll', 'encrypted', 'unknown', 'redacted']
        expect(messages).toHaveLength(2 * kinds.length)
        for (const user of [demoUser, '@xia:matrix.example', '@lin:matrix.example', '@server:matrix.example']) {
            const samples = projectTimeline(makeFixtures(user).sync.rooms.join[sampleRoomId]!.timeline.events, fixtureMedia)
            for (const kind of kinds) {
                expect(
                    samples
                        .filter((message) => message.kind === kind)
                        .map((message) => message.sender === user)
                        .sort(),
                ).toEqual([false, true])
            }
        }
        expect(messages.filter(({ media }) => media)).toHaveLength(10)
        expect(messages.find(({ id }) => id === '$file')?.media).toMatch(/\/mock\/itinerary\.txt$/)
        expect(projectTimeline(roomEvents(noticeRoomId), fixtureMedia)).toHaveLength(1)
    })

    it('projects relationship events into the visible messages and supplies summaries', () => {
        const messages = projectTimeline(roomEvents(sampleRoomId), fixtureMedia)
        const byId = new Map(messages.map((message) => [message.id, message]))
        expect(byId.get('$edit-target')).toMatchObject({
            body: '时间改到周六早上十点集合。',
            edited: true,
            reactions: [{ key: '👍', count: 2 }],
        })
        expect(byId.has('$edit')).toBe(false)
        expect(byId.has('$reaction-1')).toBe(false)
        expect(byId.get('$reply')?.reply).toMatchObject({ eventId: '$edit-target', summary: expect.stringContaining('时间改到周六早上十点集合') })
        expect(byId.get('$thread-root')?.thread).toHaveLength(2)
        expect(byId.has('$thread-reply-1')).toBe(false)
        expect(byId.get('$redaction-target')).toMatchObject({ kind: 'redacted', body: '消息已撤回' })
        expect(byId.get('$call')?.body).toContain('1 分 0 秒')
        expect(byId.get('$poll-open')?.poll?.closed).toBe(false)
        expect(byId.get('$poll-closed')?.poll).toMatchObject({ closed: true, answers: [{ votes: 1 }, { votes: 0 }] })
        expect(summarizeMessage(byId.get('$image'))).toBe('[图片] 西湖的清晨')
        expect(summarizeMessage(byId.get('$unknown'))).toBe('这是一条扩展类型消息的纯文本说明。')
        expect(summarizeMessage(byId.get('$unknown-empty'))).toBe('暂不支持此消息')
    })

    it('updates the joined room and preview locally, and clears changes on logout', async () => {
        const { matrix } = setupStore()
        const roomId = '!public-43:matrix.example'
        await login(matrix)
        await matrix.joinRoom(roomId)
        await matrix.joinRoom(roomId)
        await matrix.sendMessage(roomId, { kind: 'text', body: '演示消息' })
        expect(matrix.joinedIds.filter((id) => id === roomId)).toHaveLength(1)
        expect(summarizeMessage(matrix.messagePreview(roomId))).toBe('演示消息')
        await matrix.signOut()
        expect(matrix.session).toBeNull()
        expect(matrix.joinedIds).not.toContain(roomId)
    })

    it('stores notification content preferences locally for each signed-in account', async () => {
        const storage = new Map<string, string>()
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => storage.set(key, value),
        })
        const { matrix, pinia } = setupStore()
        const account = '@notification-preview:matrix.example'
        try {
            await login(matrix, account)
            expect(matrix.notificationContent).toBe('hidden')
            matrix.setNotificationContent('details')
            expect(matrix.notificationContent).toBe('details')
            matrix.setNotificationContent('unsupported')
            expect(matrix.notificationContent).toBe('details')

            await matrix.signOut()
            await login(matrix, '@other-notification-preview:matrix.example')
            expect(matrix.notificationContent).toBe('hidden')
            await login(matrix, account)
            expect(matrix.notificationContent).toBe('details')
            matrix.setNotificationContent('hidden')
        } finally {
            disposePinia(pinia)
        }
    })

    it('defines independent debug controls with explicit selection presentations', async () => {
        const { matrix } = setupStore()
        await login(matrix)
        const controls = createDebugControls()
        const items = [...controls.items, ...noticeDebugSettings().items]
        expect(new Set(items.map(({ id }) => id)).size).toBe(items.length)
        expect(items.every(({ id }) => id.startsWith('debug-') || id.startsWith('notice-'))).toBe(true)
        const supportedKinds = {
            readonly: true,
            link: true,
            input: true,
            file: true,
            switch: true,
            checkbox: true,
            choice: true,
            calendar: true,
            datetime: true,
            action: true,
        } satisfies Record<Setting['kind'], true>
        expect(new Set(controls.items.map(({ kind }) => kind))).toEqual(new Set(Object.keys(supportedKinds)))
        const widgets = controls.items.map((item) => {
            if (item.kind === 'choice') return item.presentation
            if (item.kind === 'input' && item.inputType === 'textarea') return 'textarea'
            return item.kind
        })
        expect(new Set(widgets).size).toBe(controls.items.length)
        expect(controls.items.flatMap((item) => (item.kind === 'choice' ? [[item.presentation, item.options.length]] : []))).toEqual([
            ['sheet', 5],
            ['picker', 5],
        ])

        const input = controls.items.find(({ id }) => id === 'debug-input')
        if (input?.kind !== 'input') throw new Error('Missing text input demo')
        await input.write(matrix, '控件文本')
        expect(input.read(matrix)).toBe('控件文本')
        expect(matrix.profileName).toBe('demo')
    })

    it.each([
        ['操作未完成。', '操作未完成'],
        ['Could not save. Try again. ', 'Could not save. Try again'],
        ['正在等待…', '正在等待…'],
        ['Loading...', 'Loading...'],
    ])('formats Toast text %j', (message, expected) => {
        showToast(message, 'error')
        try {
            expect(document.querySelector('.t-toast [role="alert"]')?.textContent).toBe(expected)
        } finally {
            ToastPlugin.clear()
        }
    })

    it('applies local Matrix relations to sample messages and preserves forwarded media', async () => {
        const { matrix } = setupStore()
        await login(matrix)
        const original = matrix.timeline(sampleRoomId).find(({ id }) => id === '$image')
        if (!original) throw new Error('Missing image message')
        const image = () => matrix.timeline(sampleRoomId).find(({ id }) => id === original.id)
        await matrix.reactToMessage(sampleRoomId, original.id, '👍')
        expect(image()?.reactions).toEqual([{ key: '👍', count: 1 }])
        await matrix.reactToMessage(sampleRoomId, original.id, '👍')
        expect(image()?.reactions).toBeUndefined()
        await matrix.sendMessage(sampleRoomId, { kind: 'text', body: '线程内容' }, { threadRoot: original.id })
        expect(image()?.thread?.[0]?.body).toBe('线程内容')
        await matrix.forwardMessage(sampleRoomId, weekendRoomId, original.id)
        expect(matrix.messagePreview(weekendRoomId)).toMatchObject({ kind: 'image', media: original.media, thumbnail: original.thumbnail })
        await matrix.togglePinned(sampleRoomId, original.id)
        expect(matrix.pinnedMessages(sampleRoomId)).toEqual([original.id])
        expect(await matrix.redactMessage(sampleRoomId, original.id)).toMatchObject({ ok: false })
        expect(image()?.kind).toBe('image')
    })

    it('consumes facade pushes and unsubscribes when Pinia is disposed', async () => {
        const { matrix, pinia, service } = setupStore()
        const userId = '@chun:example.test'
        await login(matrix, userId)
        expect(matrix.timeline(sampleRoomId).find(({ id }) => id === '$file')?.sender).toBe(userId)
        await service.setDisplayName('春')
        expect(matrix.profileName).toBe('春')
        expect(matrix.roomFor(sampleRoomId)?.can_pin).toBe(true)
        expect(matrix.canSend(noticeRoomId)).toBe(false)
        expect(await matrix.openDirectChat('@lin:matrix.example')).toMatchObject({ ok: true, value: '!direct-lin:matrix.example' })
        expect(matrix.snapshot?.direct['@lin:matrix.example']).toEqual(['!direct-lin:matrix.example'])
        disposePinia(pinia)
        await service.setDisplayName('另一次变更')
        expect(matrix.snapshot?.profiles[userId]?.displayname).toBe('春')
    })

    it('uses SDK event fields for media and polls and clears session resources on logout', async () => {
        const { matrix } = setupStore()
        const revoke = vi.fn<typeof URL.revokeObjectURL>()
        class MediaURL extends URL {}
        Object.assign(MediaURL, { createObjectURL: () => 'blob:fixture-attachment', revokeObjectURL: revoke })
        vi.stubGlobal('URL', MediaURL)
        await login(matrix)
        const file = new File(['内容'], '说明.txt', { type: 'text/plain' })
        expect(await matrix.sendMessage(sampleRoomId, { kind: 'file', file })).toMatchObject({ ok: true })
        expect(matrix.snapshot?.timelines[sampleRoomId]?.slice(-1)[0]).toMatchObject({
            type: 'm.room.message',
            content: { msgtype: 'm.file', url: expect.stringMatching(/^mxc:\/\//), info: { mimetype: 'text/plain' } },
        })
        expect(matrix.messagePreview(sampleRoomId)?.media).toBe('blob:fixture-attachment')
        await matrix.sendMessage(sampleRoomId, { kind: 'poll', question: '周末去哪里？', answers: ['植物园', '运河边'] })
        const pollId = matrix.messagePreview(sampleRoomId)?.id
        if (!pollId) throw new Error('Missing poll')
        await matrix.vote(sampleRoomId, pollId, 'option-1')
        await matrix.vote(sampleRoomId, pollId, 'option-2')
        expect(matrix.messagePreview(sampleRoomId)?.poll).toMatchObject({ selected: ['option-2'], answers: [{ votes: 0 }, { votes: 1 }] })
        await matrix.endPoll(sampleRoomId, pollId)
        expect(matrix.messagePreview(sampleRoomId)?.poll?.closed).toBe(true)
        expect(await matrix.vote(sampleRoomId, pollId, 'option-1')).toMatchObject({ ok: false })
        await matrix.signOut()
        expect(revoke).toHaveBeenCalledWith('blob:fixture-attachment')
    })

    it('uses a MatrixRTC room slot and updates local and peer membership independently', async () => {
        const { matrix } = setupStore()
        await login(matrix)
        const audio = { readyState: 'live', enabled: true }
        const video = { readyState: 'live', enabled: true }
        const stream = { getAudioTracks: () => [audio], getVideoTracks: () => [video] } as unknown as MediaStream
        expect(await matrix.joinCall(weekendRoomId, 'm.video', stream)).toMatchObject({ ok: true })
        expect(matrix.callFor(weekendRoomId)).toMatchObject({
            slot_id: 'm.call#ROOM',
            memberships: [{ member: { user_id: '@lin:matrix.example' } }, { member: { user_id: demoUser }, application: { intent: 'm.video' } }],
        })
        await matrix.setCallMedia(weekendRoomId, 'video', false)
        expect(video.enabled).toBe(false)
        expect(matrix.callFor(weekendRoomId)?.local?.camera_enabled).toBe(false)
        await matrix.leaveCall(weekendRoomId)
        expect(matrix.callFor(weekendRoomId)?.memberships).toHaveLength(1)
        expect(matrix.callFor(weekendRoomId)?.local).toBeUndefined()
    })
})
