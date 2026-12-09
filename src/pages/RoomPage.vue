<template>
    <PageShell :inert="threadVisible || Boolean(preview)" :footer="showComposer">
        <template #header>
            <AppHeader :title="room?.name ?? $t('timeline.room')" :subtitle="roomSubtitle" back :menu="room ? $t('settings.roomSettings') : undefined" @back="navigation.backTo('message')" @menu="openSettings">
                <template v-if="room?.is_encrypted" #title-suffix>
                    <span class="room-encryption" role="img" :aria-label="$t('timeline.encryptionEnabled')" :title="$t('timeline.encryptionEnabled')">
                        <AppIcon name="lock-checked" size="16px" />
                    </span>
                </template>
            </AppHeader>
            <PersistentNoticeBar :room-id="roomId" />
        </template>
        <VirtualList v-if="room" ref="roomList" :rows="rows" :estimate="estimate" :label="$t('timeline.title')" restore-key="timeline" anchor-end :padding-start="8" :padding-end="8" :empty-text="$t('timeline.empty')" @scroll="loadOlder">
            <template #default="{ row }">
                <MessageBubble v-if="row.type === 'message'" :message="row.message" :room-id="roomId" :pinned="pinned.includes(row.message.id)" @actions="openMessageActions" @preview="openPreview" @profile="openProfile" @thread="openThread" @jump-to-original="jumpToOriginal" />
                <div v-else-if="row.type === 'date'" class="timeline-marker">
                    <span>{{ row.text }}</span>
                </div>
                <t-divider v-else :content="$t('timeline.historyStart')" />
            </template>
        </VirtualList>
        <t-empty v-else class="room-empty" :description="$t('details.roomNotFound')">
            <template #action
                ><t-button theme="primary" variant="outline" @click="navigation.backTo('message')">{{ $t('timeline.backToMessages') }}</t-button></template
            >
        </t-empty>
        <template v-if="showComposer" #footer>
            <ChatComposer :key="matrix.composerSession" ref="composer" :decision="decision" :draft="mainDraft" :allows="allows" :reply="replySummary" :capture-send="captureMainSend" :sticker="matrix.stickers[0]" @cancel-reply="reply = undefined" @call="openCall" />
        </template>
        <Teleport to="body">
            <div v-if="preview" class="room-image-preview">
                <t-image-viewer :visible="true" :images="[preview]" close-btn :show-index="false" @close="preview = undefined" />
            </div>
        </Teleport>
        <ThreadPopup ref="threadPopup" :visible="threadVisible" :messages="thread" :target-id="threadTargetId" :pinned="pinned" :decision="threadDecision" :draft="activeThreadDraft?.draft" :allows="allows" :reply="threadReplySummary" :room-id="roomId" :capture-send="captureThreadSend" :sticker="matrix.stickers[0]" @cancel-reply="setThreadReply()" @call="openCall" @scroll="messageMenu?.dismissOnScroll()" @actions="openMessageActions" @close="closeThread" @preview="openPreview" @profile="openProfile" />
        <RoomCall v-if="showComposer" ref="roomCall" :room-id="roomId" />
        <TimelineMessageActions ref="messageMenu" :room-id="roomId" :can-pin="Boolean(room?.can_pin)" @reply="startReply" @thread="openThread" />
    </PageShell>
</template>

<script setup lang="ts">
import { locale, t } from '@/i18n'
import { computed, nextTick, onBeforeUnmount, onMounted, onUnmounted, shallowRef, shallowReactive, useTemplateRef, watch } from 'vue'
import { showToast } from '@/feedback'
import type { MessageInput, MessageTarget, RtcIntent } from '@/matrix/service'
import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { createComposerDraft, type SubmitDraft } from '@/composables/composer-draft'
import { composerEventType } from '@/matrix/composer'
import { summarizeMessage, type TimelineMessage } from '@/matrix/events'
import { useMatrixStore } from '@/stores/matrix'
import { useNavigation } from '@/router/navigation'
import AppHeader from '@/components/AppHeader.vue'
import AppIcon from '@/components/AppIcon.vue'
import ChatComposer from '@/components/ChatComposer.vue'
import MessageBubble from '@/components/MessageBubble.vue'
import PageShell from '@/components/PageShell.vue'
import PersistentNoticeBar from '@/components/PersistentNoticeBar.vue'
import RoomCall from '@/components/RoomCall.vue'
import TimelineMessageActions from '@/components/TimelineMessageActions.vue'
import ThreadPopup from '@/components/ThreadPopup.vue'
import VirtualList from '@/components/VirtualList.vue'

const props = defineProps<{ roomId: string }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const room = computed(() => matrix.roomFor(props.roomId))
const roomSubtitle = computed(() => {
    if (!room.value || matrix.isDirectRoom(props.roomId)) return undefined
    return t('navigation.members', { count: room.value.num_joined_members })
})
const decision = computed(() => matrix.composerFor(props.roomId, { replyTo: reply.value?.id }))
const showComposer = computed(() => decision.value.mode !== 'hidden')
const allows = (kind: MessageInput['kind'] | RtcIntent) => matrix.maySendEvent(props.roomId, kind === 'm.audio' || kind === 'm.video' ? EventType.RTCMembership : composerEventType(kind))
const timeline = computed(() => matrix.timeline(props.roomId))
const historyBatchSize = 30
const entryState = navigation.getEntryState()
type TimelineState = { shown: number; firstMessage?: string; atEnd: boolean }
const savedTimeline = entryState?.get('room-history') as TimelineState | undefined
const firstSavedIndex = savedTimeline?.firstMessage ? timeline.value.findIndex(({ id }) => id === savedTimeline.firstMessage) : -1
const shown = shallowRef(Math.max(savedTimeline?.shown ?? historyBatchSize, firstSavedIndex < 0 ? 0 : timeline.value.length - firstSavedIndex))
const preview = shallowRef<string>()
const threadRoot = shallowRef<string>()
const threadTargetId = shallowRef<string>()
const thread = computed(() => {
    const root = timeline.value.find((message) => message.id === threadRoot.value)
    return root ? [root, ...(root.thread ?? [])] : []
})
const roomCall = useTemplateRef('roomCall')
const pinned = computed(() => matrix.pinnedMessages(props.roomId))
const reply = shallowRef<TimelineMessage>()
const mainDraft = shallowRef(createComposerDraft())
const threadDrafts = new Map<string, { draft: ReturnType<typeof createComposerDraft>; reply?: TimelineMessage }>()
const activeThreadDraft = shallowRef<ReturnType<typeof getThreadDraft>>()
const threadDecision = computed(() => matrix.composerFor(props.roomId, { threadRoot: threadRoot.value, replyTo: activeThreadDraft.value?.reply?.id }))

function getThreadDraft(id: string) {
    const saved = threadDrafts.get(id)
    if (saved) return saved
    const entry = shallowReactive<{ draft: ReturnType<typeof createComposerDraft>; reply?: TimelineMessage }>({ draft: createComposerDraft() })
    threadDrafts.set(id, entry)
    return entry
}

function setThreadReply(message?: TimelineMessage) {
    if (activeThreadDraft.value) activeThreadDraft.value.reply = message
}

watch(
    () => matrix.composerSession,
    () => {
        mainDraft.value = createComposerDraft()
        reply.value = undefined
        threadDrafts.clear()
        activeThreadDraft.value = undefined
        threadRoot.value = undefined
        threadVisible.value = false
    },
    { flush: 'sync' },
)
let active = true
const replySummary = computed(() => reply.value && replyLabel(reply.value))
const threadReplySummary = computed(() => activeThreadDraft.value?.reply && replyLabel(activeThreadDraft.value.reply))
const composer = useTemplateRef<{ focus: () => void }>('composer')
const threadPopup = useTemplateRef<{ focusComposer: () => void }>('threadPopup')
const messageMenu = useTemplateRef<{ open: (message: TimelineMessage, element: HTMLElement) => void; dismissOnScroll: () => void }>('messageMenu')
const threadVisible = shallowRef(false)
let threadTrigger: HTMLElement | undefined
const list = useTemplateRef<{ atEnd: boolean; scrollToEnd: () => void; scrollToRow: (id: string) => void }>('roomList')
let started = false
let paginating = false
let startingFrame = 0
let paginationFrame = 0
let latestOffset = 0
const date = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'long', day: 'numeric' }))

type Row = { id: string; type: 'date'; text: string } | { id: string; type: 'start' } | { id: string; type: 'message'; message: TimelineMessage }

const rows = computed<Row[]>(() => {
    const all = timeline.value
    const start = Math.max(0, all.length - shown.value)
    let previousDay = start ? new Date(all[start - 1]?.timestamp ?? 0).toDateString() : ''
    const result: Row[] = start === 0 && all.length > 1 ? [{ id: 'history-start', type: 'start' }] : []
    for (const message of all.slice(start)) {
        const day = new Date(message.timestamp).toDateString()
        if (day !== previousDay) {
            previousDay = day
            result.push({ id: `date-${day}`, type: 'date', text: date.value.format(message.timestamp) })
        }
        result.push({ id: message.id, type: 'message', message })
    }
    return result
})

function estimate(index: number) {
    const row = rows.value[index]
    if (row?.type !== 'message') return 32
    if (row.message.kind === 'image' || row.message.kind === 'video') return 260
    if (row.message.kind === 'sticker' || row.message.kind === 'location' || row.message.kind === 'poll') return 155
    return 75
}

onMounted(() => {
    if (!room.value) return
    void matrix.openRoom(props.roomId)
    startingFrame = requestAnimationFrame(() => {
        if (!savedTimeline || savedTimeline.atEnd) list.value?.scrollToEnd()
        started = true
    })
})
onBeforeUnmount(() => {
    active = false
    if (list.value) {
        entryState?.set('room-history', {
            shown: shown.value,
            firstMessage: timeline.value[Math.max(0, timeline.value.length - shown.value)]?.id,
            atEnd: list.value.atEnd,
        } satisfies TimelineState)
    }
})
onUnmounted(() => {
    cancelAnimationFrame(startingFrame)
    cancelAnimationFrame(paginationFrame)
})

function loadOlder(offset: number) {
    messageMenu.value?.dismissOnScroll()
    latestOffset = offset
    if (!started || offset > 72 || paginating || shown.value >= timeline.value.length) return
    paginating = true
    // Let TanStack observe the scroll position before using it as the prepend anchor.
    paginationFrame = requestAnimationFrame(async () => {
        if (latestOffset <= 72) {
            shown.value += historyBatchSize
            await nextTick()
        }
        paginating = false
    })
}

async function jumpToOriginal(id: string) {
    const messages = timeline.value
    const index = messages.findIndex((message) => message.id === id)
    if (index >= 0) {
        const required = messages.length - index
        if (required > shown.value) shown.value = Math.ceil(required / historyBatchSize) * historyBatchSize
        await nextTick()
        list.value?.scrollToRow(id)
        return
    }

    const root = messages.find((message) => message.thread?.some((reply) => reply.id === id))
    if (root) openThread(root, id)
    else showToast(t('timeline.unavailable'), 'warning', 2000)
}

function captureSend(target: MessageTarget, stillSelected: () => boolean, afterSend: () => void): SubmitDraft {
    const roomId = props.roomId
    const generation = matrix.composerSession
    return async (input) => {
        const route = navigation.router.currentRoute.value
        if (!active || route.name !== 'room' || route.params.roomId !== roomId || !generation || generation !== matrix.composerSession || roomId !== props.roomId || !stillSelected()) {
            return { ok: false, error: t('timeline.unavailable') }
        }
        const result = await matrix.sendMessage(roomId, input, target, generation)
        if (result.ok && active && generation === matrix.composerSession && stillSelected()) afterSend()
        return result
    }
}

function captureMainSend() {
    const target = reply.value
    return captureSend(
        { replyTo: target?.id },
        () => !threadVisible.value,
        () => {
            if (reply.value === target) reply.value = undefined
            void nextTick(() => list.value?.scrollToEnd())
        },
    )
}

function openCall(intent: RtcIntent) {
    if (!decision.value.canSendMessage || !allows(intent)) return
    closeThread()
    void roomCall.value?.open(intent)
}

function openSettings() {
    void navigation.router.push({ name: 'setting', params: { category: 'room' }, query: { id: props.roomId } })
}

function openMessageActions(message: TimelineMessage, element: HTMLElement) {
    messageMenu.value?.open(message, element)
}

function replyLabel(message: TimelineMessage) {
    return t('timeline.replyPreview', { name: matrix.nameFor(message.sender), summary: summarizeMessage(message) })
}

function startReply(message: TimelineMessage) {
    if (threadVisible.value) {
        if (threadDecision.value.mode === 'hidden') return
        setThreadReply(message)
        threadPopup.value?.focusComposer()
    } else {
        if (!showComposer.value) return
        reply.value = message
        composer.value?.focus()
    }
}

function captureThreadSend() {
    const root = threadRoot.value
    const entry = activeThreadDraft.value
    const target = entry?.reply
    return captureSend(
        { threadRoot: root, replyTo: target?.id },
        () => Boolean(root && threadVisible.value && threadRoot.value === root),
        () => {
            if (entry?.reply === target) setThreadReply()
        },
    )
}

function openThread(message: TimelineMessage, targetId?: string) {
    if (threadVisible.value) return
    threadTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    threadRoot.value = message.threadRootId ?? message.id
    threadTargetId.value = targetId
    activeThreadDraft.value = getThreadDraft(threadRoot.value)
    threadVisible.value = true
}

function closeThread() {
    if (!threadVisible.value) return
    threadVisible.value = false
    void nextTick(() => threadTrigger?.focus({ preventScroll: true }))
}

function openProfile(userId: string) {
    threadVisible.value = false
    void navigation.router.push({
        name: 'user',
        params: { userId },
        query: { room: props.roomId },
    })
}

function openPreview(url: string) {
    preview.value = url
}
</script>

<style scoped>
.room-encryption {
    display: inline-flex;
    flex: none;
}
.room-image-preview {
    position: fixed;
    inset: 0;
    z-index: 1600;
}
.timeline-marker {
    display: grid;
    place-items: center;
    min-height: 31px;
    text-align: center;
    color: var(--muted);
    font-size: 12px;
}
.timeline-marker span {
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--line);
    padding: 2px 9px;
}
.room-empty {
    flex: 1;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 10px;
}
</style>
