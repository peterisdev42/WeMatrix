<template>
    <t-popup class="thread-popup" :visible="visible" placement="bottom" @visible-change="!$event && emit('close')" @opened="focusSheet">
        <template #content>
            <section ref="sheet" class="thread-sheet" role="dialog" aria-modal="true" :aria-label="$t('timeline.thread')" tabindex="-1" @keydown.esc.stop="emit('close')">
                <AppHeader :title="$t('timeline.thread')" back :back-label="$t('common.close')" back-icon="close" :menu="list?.atEnd === false ? $t('timeline.latest') : undefined" menu-icon="arrow-down" @back="emit('close')" @menu="list?.scrollToEnd()" />
                <PersistentNoticeBar v-if="visible" :room-id="roomId" />
                <VirtualList ref="list" :rows="messages" :estimate="76" :label="$t('timeline.threadMessages')" :padding-end="8" anchor-end @scroll="emit('scroll')">
                    <template #default="{ row }"><MessageBubble :message="row" :room-id="roomId" in-thread :pinned="pinned.includes(row.id)" @preview="emit('preview', $event)" @profile="emit('profile', $event)" @actions="(message, element) => emit('actions', message, element)" /></template>
                </VirtualList>
                <ChatComposer v-if="visible && decision.mode !== 'hidden' && draft" ref="composer" :decision="decision" :draft="draft" :allows="allows" :reply="reply" :sticker="sticker" :capture-send="captureThreadSend" @cancel-reply="emit('cancelReply')" @call="emit('call', $event)" />
            </section>
        </template>
    </t-popup>
</template>

<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import type { MessageInput, RtcIntent, StickerSnapshot } from '@/matrix/service'
import type { RoomComposerDecision } from '@/matrix/composer'
import type { ComposerDraft, SubmitDraft } from '@/composables/composer-draft'
import type { TimelineMessage } from '@/matrix/events'
import AppHeader from './AppHeader.vue'
import ChatComposer from './ChatComposer.vue'
import MessageBubble from './MessageBubble.vue'
import PersistentNoticeBar from './PersistentNoticeBar.vue'
import VirtualList from './VirtualList.vue'

const props = defineProps<{
    visible: boolean
    messages: TimelineMessage[]
    targetId?: string
    decision: RoomComposerDecision
    draft?: ComposerDraft
    allows: (kind: MessageInput['kind'] | RtcIntent) => boolean
    reply?: string
    pinned: readonly string[]
    roomId: string
    sticker?: StickerSnapshot
    captureSend: () => SubmitDraft
}>()
const emit = defineEmits<{ close: []; preview: [url: string]; profile: [userId: string]; actions: [message: TimelineMessage, element: HTMLElement]; scroll: []; call: [intent: RtcIntent]; cancelReply: [] }>()
const sheet = useTemplateRef<HTMLElement>('sheet')
const list = useTemplateRef<{ scrollToEnd: () => void; scrollToRow: (id: string) => void; atEnd: boolean }>('list')

const composer = useTemplateRef<{ focus: () => void }>('composer')
defineExpose({ focusComposer: () => composer.value?.focus() })

function captureThreadSend(): SubmitDraft {
    const send = props.captureSend()
    return async (input) => {
        const result = await send(input)
        if (result.ok && props.visible) {
            await nextTick()
            list.value?.scrollToEnd()
        }
        return result
    }
}

function focusSheet() {
    sheet.value?.querySelector('button')?.focus({ preventScroll: true })
    if (props.targetId) list.value?.scrollToRow(props.targetId)
}
</script>

<style scoped>
:global(.t-popup.thread-popup) {
    bottom: var(--app-viewport-bottom, 0px);
    --td-popup-border-radius: 0px;
    padding-bottom: 0;
}
.thread-sheet {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
    height: var(--app-viewport-height, 100dvh);
    background: var(--canvas);
    --safe-top: env(safe-area-inset-top, 0px);
    --safe-bottom: var(--app-popup-safe-bottom, env(safe-area-inset-bottom, 0px));
    padding: 0 env(safe-area-inset-right, 0px) 0 env(safe-area-inset-left, 0px);
    margin-top: 0;
}
</style>
