<template>
    <div class="message-row" :class="{ 'message-row--self': self }" :data-message-kind="message.kind">
        <t-button class="message-avatar" variant="text" shape="circle" :aria-label="$t('timeline.viewProfile', { name })" @click="emit('profile', message.sender)">
            <DemoAvatar :text="name.charAt(0).toUpperCase()" size="32px" shape="circle" />
        </t-button>
        <div class="message-row__main">
            <div class="message-row__meta">
                <span>{{ self ? $t('timeline.self') : name }}</span>
                <time :datetime="new Date(message.timestamp).toISOString()">{{ formatTime.format(message.timestamp) }}</time>
                <t-tag v-if="pinned" size="small" theme="primary" variant="light">
                    <template #icon><AppIcon name="pin" size="12px" /></template>
                    {{ $t('timeline.pinned') }}
                </t-tag>
            </div>
            <div ref="bubble" class="message-bubble" role="group" tabindex="0" :aria-label="$t('timeline.bubbleLabel')" :class="{ 'message-bubble--clear': message.kind === 'sticker' }" @pointerdown="startPress" @pointermove="movePress" @pointerup="endPress" @pointercancel="endPress" @pointerleave="endPress" @click.capture="suppressLongPressClick" @contextmenu.prevent="contextMenu" @keydown="keyboardMenu">
                <t-button v-if="!inThread && message.reply" class="message-reply" type="button" variant="text" :aria-label="$t('timeline.jumpToOriginal', { summary: message.reply.summary })" @pointerdown.stop @click.stop="emit('jumpToOriginal', message.reply.eventId)">
                    <span class="message-reply__content">
                        <strong v-if="message.reply.sender">{{ matrix.nameFor(message.reply.sender) }}</strong>
                        <span>{{ message.reply.summary }}</span>
                    </span>
                </t-button>
                <MessageContent :message="message" :room-id="roomId" @preview="emit('preview', $event)" />
                <div v-if="message.edited">
                    <t-tag size="small" variant="light">{{ $t('timeline.edited') }}</t-tag>
                </div>
            </div>
            <div v-if="message.reactions?.length || (!inThread && message.thread?.length)" class="message-extras">
                <t-tag v-for="reaction in message.reactions" :key="reaction.key" size="small" shape="round" variant="outline">{{ reaction.key }} {{ reaction.count }}</t-tag>
                <t-button v-if="!inThread && message.thread?.length" type="button" shape="round" size="small" variant="outline" @click="emit('thread', message)">
                    <template #icon><AppIcon name="chat-bubble" size="14px" /></template>
                    {{ $t('timeline.replies', { count: message.thread.length }) }}
                </t-button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { locale } from '@/i18n'
import AppIcon from './AppIcon.vue'
import { computed, onUnmounted, useTemplateRef } from 'vue'
import type { TimelineMessage } from '@/matrix/events'
import { useMatrixStore } from '@/stores/matrix'
import DemoAvatar from './DemoAvatar.vue'
import MessageContent from './MessageContent.vue'

const props = defineProps<{ message: TimelineMessage; roomId: string; pinned?: boolean; inThread?: boolean }>()
const emit = defineEmits<{ preview: [url: string]; thread: [root: TimelineMessage]; profile: [userId: string]; actions: [message: TimelineMessage, element: HTMLElement]; jumpToOriginal: [eventId: string] }>()
const matrix = useMatrixStore()
const self = computed(() => props.message.sender === matrix.session?.user_id)
const name = computed(() => matrix.nameFor(props.message.sender))
const formatTime = computed(() => new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit', hour12: false }))
const bubble = useTemplateRef<HTMLElement>('bubble')
let timer: ReturnType<typeof setTimeout> | undefined
let start: { x: number; y: number; pointer: number } | undefined
let fired = false

function showActions() {
    if (bubble.value) emit('actions', props.message, bubble.value)
}

function endPress(event?: PointerEvent) {
    if (event && start?.pointer !== event.pointerId) return
    clearTimeout(timer)
    start = undefined
}

function startPress(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    endPress()
    fired = false
    start = { x: event.clientX, y: event.clientY, pointer: event.pointerId }
    timer = setTimeout(() => {
        fired = true
        showActions()
    }, 460)
}

function movePress(event: PointerEvent) {
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) endPress(event)
}

function contextMenu() {
    endPress()
    if (!fired) showActions()
}

function suppressLongPressClick(event: MouseEvent) {
    if (!fired) return
    fired = false
    event.preventDefault()
    event.stopImmediatePropagation()
}

function keyboardMenu(event: KeyboardEvent) {
    if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
    event.preventDefault()
    showActions()
}

onUnmounted(() => endPress())
</script>

<style scoped>
.message-avatar {
    flex: none;
    width: 36px;
    min-width: 36px;
    height: 36px;
    padding: 0;
}
.message-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 5px 15px 8px;
}
.message-row--self {
    flex-direction: row-reverse;
}
.message-row__main {
    display: grid;
    justify-items: start;
    gap: 4px;
    min-width: 0;
    max-width: min(calc(100% - 40px), 420px);
}
.message-row--self .message-row__main {
    justify-items: end;
}
.message-row__meta {
    display: flex;
    align-items: baseline;
    gap: 7px;
    color: var(--muted);
    font-size: 11px;
}
.message-bubble {
    touch-action: pan-y;
    -webkit-touch-callout: none;
    user-select: none;
    width: fit-content;
    max-width: 100%;
    min-width: 0;
    color: var(--ink);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 4px 12px 12px;
    padding: 8px 10px;
    font-size: 14px;
    line-height: 1.55;
}
.message-row--self .message-bubble {
    border-radius: 12px 4px 12px 12px;
}
.message-bubble.message-bubble--clear {
    background: transparent;
    border-color: transparent;
    padding: 0;
}
.message-reply.t-button {
    display: block;
    height: auto;
    max-width: 100%;
    border-inline-start: 2px solid var(--accent);
    padding: 3px 6px;
    margin-bottom: 6px;
    border-radius: 3px;
    background: var(--accent-soft);
    color: var(--muted);
    font-size: 12px;
    text-align: start;
    white-space: normal;
}
.message-reply__content {
    display: grid;
    overflow-wrap: anywhere;
}
.message-reply strong {
    color: var(--accent);
}
.message-extras {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
}
</style>
