import type { McrMemberBatchIntent, McrIntent } from '@/mcr-ui/model'
import { t } from '@/i18n'
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { createMatrixService } from '@/matrix'
import type { CreateConversation, MatrixLogin, MatrixService, MatrixSnapshot, MessageInput, MessageTarget, RtcIntent } from '@/matrix/service'
import { isNotificationContent, settingDefaults } from '@/settings'
import { createNoticeStore } from './notices'
import type { NoticeScenarioScope } from '@/matrix/notices/mock'
import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { KnownMembership } from 'matrix-js-sdk/lib/@types/membership.js'
import { canSendRoomEvent, composerEventType, selectRoomComposer } from '@/matrix/composer'
import { accountKey } from '@/matrix/notices/model'
import { valueOf } from '@/matrix/notices/data'
import { activeServerNotices } from '@/matrix/notices/resolve'

const themeKey = 'wematrix.theme'

export type MatrixActionResult<T = void> = { ok: true; value: T } | { ok: false; error: string }

export type Theme = 'system' | 'light' | 'dark'
export type HomeTab = 'message' | 'space' | 'discover' | 'me'

function loadTheme(): Theme {
    try {
        const saved = localStorage.getItem(themeKey)
        if (saved === 'system' || saved === 'light' || saved === 'dark') return saved
    } catch {
        // Fall back to the system theme when storage is unavailable.
    }
    return settingDefaults.theme
}

export function createMatrixStore(serviceFactory: () => MatrixService) {
    return defineStore('matrix', () => {
        const service = serviceFactory()
        const snapshot = shallowRef<MatrixSnapshot>()
        const unsubscribe = service.subscribe((value) => {
            snapshot.value = value
        })
        onScopeDispose(unsubscribe)
        const unignore = service.unignoreUser?.bind(service)
        const retryBackup = service.retryBackupNotice?.bind(service)
        const joinFromNotice = service.joinFromNotice?.bind(service)
        const pendingNoticeIds = shallowRef<ReadonlySet<string>>(new Set())
        const notices = createNoticeStore(() => snapshot.value?.noticeData)

        const theme = shallowRef<Theme>(loadTheme())
        const notificationSound = shallowRef(settingDefaults['notification-sound'])
        const notificationContent = shallowRef(settingDefaults['notification-content'])
        const readReceipts = shallowRef(settingDefaults['read-receipts'])
        const activeSpaceId = shallowRef<string>()
        const offsets = shallowRef<Record<string, number>>({})
        const pendingActions = shallowRef(0)

        const session = computed(() => snapshot.value?.session ?? null)
        const notificationContentKey = computed(() => {
            const current = session.value
            return current ? `wematrix.notification-content.${JSON.stringify([current.baseUrl, current.user_id])}` : undefined
        })
        watch(
            notificationContentKey,
            (key) => {
                notificationContent.value = settingDefaults['notification-content']
                if (!key) return
                try {
                    const saved = localStorage.getItem(key)
                    if (isNotificationContent(saved)) notificationContent.value = saved
                } catch {
                    // Keep the privacy-preserving default when storage is unavailable.
                }
            },
            { immediate: true, flush: 'sync' },
        )
        const profileName = computed(() => (session.value ? nameFor(session.value.user_id) : t('common.demoUser')))
        const homeserver = computed(() => (session.value ? new URL(session.value.baseUrl).host : ''))
        const joinedIds = computed(() => snapshot.value?.joinedRoomIds ?? [])
        const joinedRooms = computed(() =>
            joinedIds.value.flatMap((id) => {
                const room = roomFor(id)
                return room ? [room] : []
            }),
        )
        const spaces = computed(() => snapshot.value?.spaces ?? [])
        const directory = computed(() => snapshot.value?.directory ?? [])
        const stickers = computed(() => snapshot.value?.stickers ?? [])
        const notifications = computed(() => snapshot.value?.notifications ?? settingDefaults['message-notifications'])
        const showPresence = computed(() => snapshot.value?.presence === 'online')

        function roomFor(id: string) {
            return snapshot.value?.rooms[id]
        }
        function isDirectRoom(id: string) {
            return Object.values(snapshot.value?.direct ?? {}).some((rooms) => rooms.includes(id))
        }
        function unread(id: string) {
            return roomFor(id)?.unread_notifications?.notification_count ?? 0
        }
        function timeline(id: string) {
            return snapshot.value?.messages[id] ?? []
        }
        function messagePreview(id: string) {
            const list = timeline(id)
            return list[list.length - 1]
        }
        const composerSession = computed(() => {
            const account = snapshot.value?.noticeData?.account
            return account && accountKey(account)
        })
        const offline = shallowRef(typeof navigator !== 'undefined' && navigator.onLine === false)
        function updateConnectivity() {
            offline.value = navigator.onLine === false
        }
        if (typeof window !== 'undefined') {
            window.addEventListener('online', updateConnectivity)
            window.addEventListener('offline', updateConnectivity)
            onScopeDispose(() => {
                window.removeEventListener('online', updateConnectivity)
                window.removeEventListener('offline', updateConnectivity)
            })
        }

        function composerFor(id: string, target?: MessageTarget) {
            return selectRoomComposer(snapshot.value, id, {
                offline: offline.value,
                targetUnavailable: target ? !validMessageTarget(id, target) : false,
            })
        }
        function canSend(id: string) {
            return composerFor(id).canSendMessage
        }
        function maySendEvent(id: string, type: string) {
            return !offline.value && !snapshot.value?.noticeData?.account.sessionBlocked && canSendRoomEvent(snapshot.value?.noticeData?.rooms[id], type)
        }
        function isJoined(id: string) {
            return snapshot.value?.noticeData?.rooms[id]?.membership === KnownMembership.Join
        }
        function currentMessage(id: string, eventId: string) {
            for (const root of timeline(id)) {
                if (root.id === eventId) return root
                const reply = root.thread?.find((message) => message.id === eventId)
                if (reply) return reply
            }
        }
        function validMessageTarget(id: string, target: MessageTarget) {
            const root = target.threadRoot && currentMessage(id, target.threadRoot)
            if (target.threadRoot && (!root || root.threadRootId || root.kind === 'redacted')) return false
            if (!target.replyTo) return true
            const reply = currentMessage(id, target.replyTo)
            return Boolean(reply && reply.kind !== 'redacted' && (root ? reply.id === root.id || reply.threadRootId === root.id : !reply.threadRootId))
        }
        function sendGuard(id: string, type: string, target?: MessageTarget): MatrixActionResult<void> {
            if (target && !validMessageTarget(id, target)) return { ok: false, error: t('timeline.unavailable') }
            if (!canSend(id) || !maySendEvent(id, type)) return { ok: false, error: t('errors.permission') }
            return { ok: true, value: undefined }
        }
        async function sendMessage(id: string, input: MessageInput, target?: MessageTarget, generation = composerSession.value): Promise<MatrixActionResult<void>> {
            if (!generation || generation !== composerSession.value) return { ok: false, error: t('errors.permission') }
            const guard = sendGuard(id, composerEventType(input.kind), target)
            return guard.ok ? invoke(() => service.sendMessage(id, input, target)) : guard
        }
        async function editText(id: string, eventId: string, body: string): Promise<MatrixActionResult<void>> {
            const guard = sendGuard(id, EventType.RoomMessage)
            if (!guard.ok) return guard
            const message = currentMessage(id, eventId)
            if (message?.kind !== 'text' || message.sender !== session.value?.user_id) return { ok: false, error: t('errors.cannotEdit') }
            return invoke(() => service.editMessage(id, eventId, body))
        }
        async function forwardMessage(source: string, target: string, eventId: string): Promise<MatrixActionResult<void>> {
            const message = currentMessage(source, eventId)
            if (!message || message.kind === 'redacted') return { ok: false, error: t('errors.cannotForward') }
            const guard = sendGuard(target, message.kind === 'sticker' ? EventType.Sticker : EventType.RoomMessage)
            return guard.ok ? invoke(() => service.forwardMessage(source, target, eventId)) : guard
        }
        function nameFor(userId: string, roomId?: string) {
            const current = snapshot.value
            const profileName = current?.profiles[userId]?.displayname?.trim()
            const room = roomId ? current?.noticeData?.rooms[roomId] : undefined
            const memberName = valueOf(room?.members)?.[userId]?.content.displayname?.trim()
            return profileName || memberName || userId
        }
        function hasProfile(userId: string) {
            return Boolean(snapshot.value?.profiles[userId])
        }
        function pinnedMessages(id: string) {
            const pinned = roomFor(id)?.pinned ?? []
            const serverRoom = snapshot.value?.noticeData?.account.serverRooms.find(({ roomId }) => roomId === id)
            if (!serverRoom || !pinned.length) return pinned
            const announcements = new Set(activeServerNotices(serverRoom).map(({ eventId }) => eventId))
            return pinned.filter((eventId) => !announcements.has(eventId))
        }
        function isReported(id: string, eventId: string) {
            return snapshot.value?.reported[id]?.includes(eventId) ?? false
        }
        function callFor(id: string) {
            return snapshot.value?.calls[id]
        }

        function openSpace(id?: string) {
            activeSpaceId.value = id
        }
        function rememberOffset(key: string, offset: number) {
            offsets.value = { ...offsets.value, [key]: offset }
        }
        function setTheme(value: Theme) {
            theme.value = value
            try {
                localStorage.setItem(themeKey, value)
            } catch {
                // Keep the selected theme for this page.
            }
        }
        function setNotificationSound(value: boolean) {
            notificationSound.value = value
        }
        function setNotificationContent(value: string) {
            const key = notificationContentKey.value
            if (!key || !isNotificationContent(value)) return
            notificationContent.value = value
            try {
                localStorage.setItem(key, value)
            } catch {
                // Keep the selected preference for the current login.
            }
        }
        function setReadReceipts(value: boolean) {
            readReceipts.value = value
        }

        async function invoke<T>(action: () => Promise<T>): Promise<MatrixActionResult<T>> {
            pendingActions.value++
            try {
                return { ok: true as const, value: await action() }
            } catch (error) {
                const message = error instanceof Error ? error.message : t('common.operationFailed')
                return { ok: false as const, error: message }
            } finally {
                pendingActions.value--
            }
        }

        async function runNoticeAction(id: string, action: () => Promise<void>) {
            if (pendingNoticeIds.value.has(id)) return
            pendingNoticeIds.value = new Set([...pendingNoticeIds.value, id])
            try {
                return await invoke(action)
            } finally {
                pendingNoticeIds.value = new Set([...pendingNoticeIds.value].filter((pending) => pending !== id))
            }
        }

        async function signOut() {
            const result = await invoke(() => service.logout())
            if (result.ok) {
                notificationSound.value = settingDefaults['notification-sound']
                readReceipts.value = settingDefaults['read-receipts']
                activeSpaceId.value = undefined
                offsets.value = {}
            }
            return result
        }

        return {
            snapshot,
            ...notices,
            noticeScenarios: computed(() => snapshot.value?.noticeScenarios),
            setNoticeScenario: (scope: NoticeScenarioScope, scenario: string) => service.setNoticeScenario?.(scope, scenario),
            pendingNoticeIds,
            runNoticeAction,
            retryBackup,
            joinFromNotice,
            unignoreFromNotice: unignore,
            unignoreUser: (userId: string) => unignore && invoke(() => unignore(userId)),
            session,
            profileName,
            theme,
            notifications,
            notificationSound,
            notificationContent,
            readReceipts,
            showPresence,
            homeserver,
            joinedRooms,
            joinedIds,
            spaces,
            directory,
            stickers,
            activeSpaceId,
            offsets,
            pendingActions,
            roomFor,
            isDirectRoom,
            unread,
            timeline,
            messagePreview,
            nameFor,
            hasProfile,
            canSend,
            composerFor,
            composerSession,
            maySendEvent,
            isJoined,
            pinnedMessages,
            isReported,
            callFor,
            openSpace,
            rememberOffset,
            setTheme,
            setNotificationSound,
            setNotificationContent,
            setReadReceipts,
            signOut,
            signIn: (input: MatrixLogin) => invoke(() => service.login(input)),
            openRoom: (id: string) => invoke(() => service.markRead(id, readReceipts.value)),
            joinRoom: (id: string) => invoke(() => service.joinRoom(id)),
            mcr: computed(() => snapshot.value?.mcr),
            mcrMemberBatchSupported: Boolean(service.confirmMcrMemberBatch && service.commitMcrMemberBatch),
            confirmMcrMemberBatch: (intent: McrMemberBatchIntent) =>
                invoke(() => {
                    if (!service.confirmMcrMemberBatch) throw new Error(t('errors.permission'))
                    return Promise.resolve(service.confirmMcrMemberBatch(intent))
                }),
            commitMcrMemberBatch: (intent: McrMemberBatchIntent, token: string, signal: AbortSignal) =>
                invoke(() => {
                    if (!service.commitMcrMemberBatch) throw new Error(t('errors.permission'))
                    return service.commitMcrMemberBatch(intent, token, signal)
                }),
            confirmMcr: (intent: McrIntent) =>
                invoke(() => {
                    if (!service.confirmMcr) throw new Error(t('errors.permission'))
                    return Promise.resolve(service.confirmMcr(intent))
                }),
            cancelMcr: (token: string) => service.cancelMcr?.(token),
            commitMcr: (intent: McrIntent, token?: string, signal?: AbortSignal) =>
                invoke(() => {
                    if (!service.commitMcr) throw new Error(t('errors.permission'))
                    return service.commitMcr(intent, token, signal)
                }),
            createConversation: (input: CreateConversation) => invoke(() => service.createConversation(input)),
            openDirectChat: (userId: string) => invoke(() => service.openDirectChat(userId)),
            setDisplayName: (name: string) => invoke(() => service.setDisplayName(name)),
            setPresence: (visible: boolean) => invoke(() => service.setPresence(visible ? 'online' : 'offline')),
            setNotifications: (value: boolean) => invoke(() => service.setNotifications(value)),
            setRoomMuted: (id: string, muted: boolean) => invoke(() => service.setRoomMuted(id, muted)),
            sendMessage,
            editText,
            reactToMessage: (id: string, eventId: string, key: string) => invoke(() => service.toggleReaction(id, eventId, key)),
            redactMessage: (id: string, eventId: string) => invoke(() => service.redactMessage(id, eventId)),
            forwardMessage,
            togglePinned: (id: string, eventId: string) => invoke(() => service.togglePinned(id, eventId)),
            reportMessage: (id: string, eventId: string, reason: string) => invoke(() => service.reportMessage(id, eventId, reason)),
            vote: (id: string, eventId: string, answerId: string) => invoke(() => service.vote(id, eventId, answerId)),
            endPoll: (id: string, eventId: string) => invoke(() => service.endPoll(id, eventId)),
            joinCall: (id: string, intent: RtcIntent, stream: MediaStream) => invoke(() => service.joinCall(id, intent, stream)),
            setCallMedia: (id: string, kind: 'audio' | 'video', enabled: boolean) => invoke(() => service.setCallMedia(id, kind, enabled)),
            leaveCall: (id: string) => invoke(() => service.leaveCall(id)),
        }
    })
}

export const useMatrixStore = createMatrixStore(createMatrixService)
