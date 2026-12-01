<template>
    <Teleport to="body">
        <div v-if="positionedAnchor" ref="layer" class="message-actions-layer" :class="{ 'is-closed': !anchor }" :aria-hidden="!anchor" :style="style" @keydown="onKeydown">
            <t-popover :visible="Boolean(anchor)" :placement="placement" theme="light" show-arrow @update:visible="!$event && emit('close')">
                <span class="message-actions-anchor" aria-hidden="true" />
                <template #content>
                    <div class="message-actions" role="menu" :aria-label="$t('actions.menu')">
                        <t-button v-for="item in actions" :key="item.id" role="menuitem" variant="text" size="small" :theme="item.danger ? 'danger' : 'default'" @click="emit('select', item.id)">
                            <template #icon><AppIcon :name="item.icon" size="18px" /></template>
                            {{ item.label }}
                        </t-button>
                    </div>
                </template>
            </t-popover>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import type { MessageAction, MessageActionId } from '@/matrix/message-actions'

const props = defineProps<{ anchor?: { rect: DOMRect; self: boolean }; actions: MessageAction[] }>()
const emit = defineEmits<{ close: []; select: [id: MessageActionId] }>()
const layer = useTemplateRef<HTMLDivElement>('layer')
const positionedAnchor = shallowRef(props.anchor)
watch(
    () => props.anchor,
    (anchor) => {
        if (anchor) positionedAnchor.value = anchor
    },
    { flush: 'sync' },
)
const position = computed(() => {
    const anchor = positionedAnchor.value
    if (!anchor) return undefined
    const visual = window.visualViewport
    const top = visual?.offsetTop ?? 0
    const bottom = top + (visual?.height ?? window.innerHeight)
    const rect = anchor.rect
    const above = rect.top - top
    const below = bottom - rect.bottom
    const menuHeight = Math.ceil(props.actions.length / 2) * 40 + 30
    const openAbove = above >= menuHeight || above >= below
    return { openAbove, maxHeight: Math.max(64, (openAbove ? above : below) - 20) }
})
const placement = computed(() => (position.value?.openAbove ? (positionedAnchor.value?.self ? 'top-right' : 'top-left') : positionedAnchor.value?.self ? 'bottom-right' : 'bottom-left'))
const style = computed(
    () =>
        positionedAnchor.value && {
            left: `${positionedAnchor.value.rect.left}px`,
            top: `${positionedAnchor.value.rect.top}px`,
            width: `${positionedAnchor.value.rect.width}px`,
            height: `${positionedAnchor.value.rect.height}px`,
            '--message-menu-height': `${position.value?.maxHeight}px`,
        },
)

watch(
    () => props.anchor,
    async (anchor) => {
        if (!anchor) return
        await nextTick()
        if (props.anchor === anchor) layer.value?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true })
    },
)

function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
        event.stopPropagation()
        emit('close')
    }
    const step = { ArrowDown: 2, ArrowUp: -2, ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    const buttons = [...(layer.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const current = buttons.indexOf(document.activeElement as HTMLElement)
    event.preventDefault()
    buttons[(current + step + buttons.length) % buttons.length]?.focus()
}
</script>

<style scoped>
.message-actions-layer {
    position: fixed;
    z-index: 1590;
    pointer-events: none;
}
.message-actions-layer :deep(.t-popover__wrapper) {
    display: block;
    width: 100%;
    height: 100%;
}
.message-actions-anchor {
    display: block;
    width: 100%;
    height: 100%;
}
.message-actions-layer:not(.is-closed) :deep(.t-popover) {
    pointer-events: auto;
}
.message-actions-layer :deep(.t-popover__content) {
    --td-popover-padding: 5px;
}
.message-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2px;
    width: min(262px, calc(100vw - 34px));
    max-height: var(--message-menu-height);
    overflow-y: auto;
    overscroll-behavior: contain;
}
.message-actions :deep(.t-button) {
    justify-content: flex-start;
    height: 38px;
    padding-inline: 7px;
}
</style>
