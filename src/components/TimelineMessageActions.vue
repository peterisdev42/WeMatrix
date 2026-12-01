<template>
    <MessageActionPopover :anchor="anchor" :actions="actions" @close="closeMenu(true)" @select="select" />
    <t-action-sheet :visible="dialog === 'react'" :items="reactionItems" :description="$t('actions.react')" :cancel-text="$t('common.cancel')" @selected="react" @update:visible="!$event && closeDialog()" />
    <t-popup :visible="dialog === 'forward'" placement="bottom" @update:visible="!$event && closeDialog()">
        <section class="forward-sheet" :aria-label="$t('actions.forwardTo')">
            <AppHeader :title="$t('actions.forwardTo')" back :back-label="$t('common.close')" back-icon="close" @back="closeDialog" />
            <VirtualList :rows="forwardRooms" :label="$t('actions.forwardRooms')" :estimate="64" fixed>
                <template #default="{ row }"><RoomRow :identity="row" @select="forward(row.room_id)" /></template>
            </VirtualList>
        </section>
    </t-popup>
    <t-dialog :visible="dialog === 'edit' || dialog === 'redact' || dialog === 'report'" :title="dialogTitle" :cancel-btn="$t('common.cancel')" :confirm-btn="dialog === 'edit' ? { content: $t('common.save'), disabled: !matrix.canSend(roomId) || submitting } : $t('common.confirmAction')" @confirm="confirm" @close="closeDialog">
        <template #content>
            <t-textarea v-if="dialog === 'edit'" v-model="draft" :placeholder="$t('actions.editMessage')" :autosize="{ minRows: 2, maxRows: 5 }" bordered />
            <t-textarea v-else-if="dialog === 'report'" v-model="draft" :placeholder="$t('actions.reportReason')" :autosize="{ minRows: 2, maxRows: 5 }" bordered />
            <p v-else>{{ $t('actions.confirmRedact') }}</p>
        </template>
    </t-dialog>
</template>

<script setup lang="ts">
import { EventType } from 'matrix-js-sdk/lib/@types/event.js'
import { t } from '@/i18n'
import { computed, onMounted, onUnmounted, shallowRef, watch } from 'vue'
import { showToast } from '@/feedback'
import type { TimelineMessage } from '@/matrix/events'
import { messageActions, type MessageActionId } from '@/matrix/message-actions'
import { useMatrixStore } from '@/stores/matrix'
import AppHeader from './AppHeader.vue'
import MessageActionPopover from './MessageActionPopover.vue'
import RoomRow from './RoomRow.vue'
import VirtualList from './VirtualList.vue'

const props = defineProps<{ roomId: string; canPin: boolean }>()
const emit = defineEmits<{ reply: [message: TimelineMessage]; thread: [message: TimelineMessage] }>()
const matrix = useMatrixStore()
const anchor = shallowRef<{ rect: DOMRect; self: boolean; element: HTMLElement }>()
const target = shallowRef<TimelineMessage>()
const dialog = shallowRef<'react' | 'edit' | 'forward' | 'redact' | 'report'>()
const draft = shallowRef('')
const submitting = shallowRef(false)
let trigger: HTMLElement | undefined
let generation: string | undefined
watch(
    () => matrix.composerSession,
    () => {
        generation = undefined
        anchor.value = undefined
        target.value = undefined
        dialog.value = undefined
        draft.value = ''
    },
    { flush: 'sync' },
)
const reactionItems = ['👍', '❤️', '😂', '🎉', '😮', '😢', '🙏']
const forwardRooms = computed(() => matrix.joinedRooms.filter((room) => matrix.canSend(room.room_id) && matrix.maySendEvent(room.room_id, target.value?.kind === 'sticker' ? EventType.Sticker : EventType.RoomMessage)).map((room) => ({ ...room, id: room.room_id })))
const actions = computed(() =>
    target.value
        ? messageActions(target.value, {
              userId: matrix.session?.user_id,
              canSend: matrix.canSend(props.roomId),
              canPin: props.canPin,
              canReact: matrix.maySendEvent(props.roomId, EventType.Reaction),
              canRedact: matrix.maySendEvent(props.roomId, EventType.RoomRedaction),
              canReport: matrix.isJoined(props.roomId),
              canForward: forwardRooms.value.length > 0,
              canReply: matrix.composerFor(props.roomId).canEditDraft,
              pinned: matrix.pinnedMessages(props.roomId).includes(target.value.id),
              reported: matrix.isReported(props.roomId, target.value.id),
          })
        : [],
)
const dialogTitle = computed(() => (dialog.value === 'edit' ? t('actions.editMessage') : dialog.value === 'report' ? t('actions.reportMessage') : t('actions.redactMessage')))

function open(message: TimelineMessage, element: HTMLElement) {
    generation = matrix.composerSession
    trigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    target.value = message
    anchor.value = { rect: element.getBoundingClientRect(), self: message.sender === matrix.session?.user_id, element }
}

function closeMenu(restoreFocus = false) {
    if (!anchor.value) return
    anchor.value = undefined
    if (restoreFocus) trigger?.focus({ preventScroll: true })
}

function closeDialog() {
    if (dialog.value === undefined) return
    dialog.value = undefined
    trigger?.focus({ preventScroll: true })
}

function dismissOnScroll() {
    const active = anchor.value
    if (!active) return
    const current = active.element.getBoundingClientRect()
    if (!active.element.isConnected || Math.abs(current.top - active.rect.top) > 4 || Math.abs(current.left - active.rect.left) > 4) closeMenu()
}

function changedViewport() {
    closeMenu()
}

onMounted(() => {
    window.addEventListener('resize', changedViewport)
    window.visualViewport?.addEventListener('resize', changedViewport)
    window.visualViewport?.addEventListener('scroll', changedViewport)
})
onUnmounted(() => {
    window.removeEventListener('resize', changedViewport)
    window.visualViewport?.removeEventListener('resize', changedViewport)
    window.visualViewport?.removeEventListener('scroll', changedViewport)
})

async function copy(text: string, label: string) {
    try {
        await navigator.clipboard.writeText(text)
        showToast(label, 'success')
    } catch {
        showToast(t('actions.clipboardUnavailable'))
    }
}

async function select(id: MessageActionId) {
    const message = target.value
    if (!generation || generation !== matrix.composerSession || !message || !actions.value.some((item) => item.id === id)) return
    closeMenu()
    switch (id) {
        case 'reply':
            emit('reply', message)
            break
        case 'thread':
            emit('thread', message)
            break
        case 'copy':
            void copy(message.body, t('actions.copiedBody'))
            break
        case 'link':
            void copy(`https://matrix.to/#/${encodeURIComponent(props.roomId)}/${encodeURIComponent(message.id)}`, t('actions.copiedLink'))
            break
        case 'pin':
            {
                const result = await matrix.togglePinned(props.roomId, message.id)
                if (!result.ok) showToast(result.error)
            }
            break
        case 'download':
            if (message.media) {
                const link = document.createElement('a')
                link.href = message.media
                link.download = message.body
                link.click()
            }
            break
        default:
            draft.value = id === 'edit' ? message.body : ''
            dialog.value = id
    }
}

async function react(item: string | { label: string }) {
    if (!generation || generation !== matrix.composerSession || !target.value) return
    const result = await matrix.reactToMessage(props.roomId, target.value.id, typeof item === 'string' ? item : item.label)
    if (!result.ok) showToast(result.error)
}

async function forward(roomId: string) {
    if (!generation || generation !== matrix.composerSession || !target.value || submitting.value) return
    submitting.value = true
    const result = await matrix.forwardMessage(props.roomId, roomId, target.value.id).finally(() => {
        submitting.value = false
    })
    if (result.ok) showToast(t('actions.forwarded'), 'success')
    else showToast(result.error)
    if (result.ok) closeDialog()
}

async function confirm() {
    const message = target.value
    const operation = dialog.value
    if (!generation || generation !== matrix.composerSession || !message || !operation || submitting.value) return
    const submittedDraft = draft.value
    submitting.value = true
    const result = operation === 'edit' ? await matrix.editText(props.roomId, message.id, submittedDraft) : operation === 'redact' ? await matrix.redactMessage(props.roomId, message.id) : operation === 'report' ? await matrix.reportMessage(props.roomId, message.id, draft.value) : undefined
    submitting.value = false
    if (!result) return
    if (!result.ok) {
        showToast(result.error)
        return
    }
    if (operation === 'report') showToast(t('actions.reportRecorded'), 'success')
    if (target.value === message && dialog.value === operation && draft.value === submittedDraft) closeDialog()
}

defineExpose({ open, dismissOnScroll })
</script>

<style scoped>
.forward-sheet {
    display: flex;
    flex-direction: column;
    height: min(66dvh, 560px);
    background: var(--surface);
}
</style>
