<template>
    <Popup class="cdp-textarea-popup" :visible="true" placement="bottom" :show-overlay="!suspended" :close-on-overlay-click="!busy && !suspended" @opened="emit('opened')" @close="cancel">
        <section ref="sheetRoot" class="cdp-textarea-sheet" :class="{ 'cdp-sheet--form': formSheet, 'cdp-sheet--dragging': dragHeight !== undefined }" :inert="suspended" :style="{ '--cdp-sheet-height': height / 100 }" role="dialog" aria-modal="true" :aria-busy="busy || undefined" :aria-label="title" @keydown.esc.stop.prevent="cancel" @keydown.tab="cycleFocus">
            <button type="button" class="cdp-textarea-sheet__handle" :aria-label="t(expanded ? 'cdp.collapseEditor' : 'cdp.expandEditor')" :aria-expanded="expanded" @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="cancelDrag" @click="toggleHeight" @keydown.up.prevent="expanded = true" @keydown.down.prevent="expanded = false" />
            <header class="cdp-textarea-sheet__header">
                <Button variant="text" :disabled="busy" :content="t('cdp.cancel')" @click="cancel" />
                <h2>{{ title }}</h2>
                <Button class="cdp-textarea-sheet__confirm" theme="primary" variant="text" :aria-label="t('cdp.confirm')" :aria-busy="busy || undefined" :loading="busy" :disabled="busy" :content="t('cdp.confirm')" @click="emit('confirm')" />
            </header>
            <div class="cdp-textarea-sheet__body">
                <slot />
            </div>
        </section>
    </Popup>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { Button, Popup } from 'tdesign-mobile-vue'
import { useRuntime } from '../runtime/context'
import { wrapOverlayFocus } from './native-events'

const { title, busy = false, initialHeight = 75, suspended = false } = defineProps<{ title: string; busy?: boolean; initialHeight?: number; suspended?: boolean; formSheet?: boolean }>()
const emit = defineEmits<{ opened: []; cancel: []; confirm: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const root = useTemplateRef<HTMLElement>('sheetRoot')
const cancel = () => {
    if (!busy && !suspended) emit('cancel')
}

const expanded = ref(false)
const dragHeight = ref<number>()
const height = computed(() => dragHeight.value ?? (expanded.value ? 100 : initialHeight))
let gesture: { id: number; y: number; height: number; viewport: number } | undefined
let moved = false

function startDrag(event: PointerEvent) {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
    moved = false
    gesture = { id: event.pointerId, y: event.clientY, height: height.value, viewport: window.visualViewport?.height ?? window.innerHeight }
    event.currentTarget.setPointerCapture(event.pointerId)
}
function moveDrag(event: PointerEvent) {
    if (!gesture || gesture.id !== event.pointerId) return
    const delta = gesture.y - event.clientY
    if (Math.abs(delta) < 5 && !moved) return
    moved = true
    dragHeight.value = Math.max(initialHeight, Math.min(100, gesture.height + (delta / gesture.viewport) * 100))
}
function cancelDrag() {
    gesture = undefined
    dragHeight.value = undefined
}
function endDrag(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    if (dragHeight.value !== undefined) expanded.value = height.value >= (100 + initialHeight) / 2
    cancelDrag()
}
function toggleHeight(event: MouseEvent) {
    if (!moved || event.detail === 0) expanded.value = !expanded.value
    moved = false
}

function cycleFocus(event: KeyboardEvent) {
    if (root.value) wrapOverlayFocus(event, root.value)
}
</script>

<style scoped>
:global(.t-popup.cdp-textarea-popup) {
    bottom: var(--app-viewport-bottom, 0px);
    padding-bottom: 0;
}
.cdp-textarea-sheet {
    container-type: inline-size;
    font-size: var(--td-font-size-body-large);
    display: flex;
    flex-direction: column;
    height: calc(var(--app-viewport-height, 100dvh) * var(--cdp-sheet-height));
    max-height: var(--app-viewport-height, 100dvh);
    transition: height 180ms ease-out;
    --td-button-padding-horizontal: 12px;
}
.cdp-sheet--dragging {
    transition: none;
}
@media (prefers-reduced-motion: reduce) {
    .cdp-textarea-sheet {
        transition: none;
    }
}
.cdp-textarea-sheet__handle {
    display: grid;
    place-items: center;
    flex: 0 0 28px;
    width: 100%;
    border: 0;
    background: transparent;
    cursor: ns-resize;
    touch-action: none;
}
.cdp-textarea-sheet__handle::before {
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--td-text-color-placeholder);
    content: '';
}
.cdp-textarea-sheet__header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    border-bottom: 1px solid var(--td-component-stroke);
}
.cdp-textarea-sheet__header h2 {
    margin: 0;
    overflow-wrap: anywhere;
    text-align: center;
    font: var(--td-font-title-medium);
}
.cdp-textarea-sheet__confirm {
    display: inline-grid;
    place-items: center;
}
.cdp-textarea-sheet__confirm :deep(.t-button__content),
.cdp-textarea-sheet__confirm :deep(.t-loading) {
    grid-area: 1 / 1;
    margin: 0;
}
.cdp-textarea-sheet__confirm[aria-busy=true] :deep(.t-button__content) {
    visibility: hidden;
}
@container (width < 14em) {
    .cdp-textarea-sheet__header {
        grid-template-columns: 1fr 1fr;
    }
    .cdp-textarea-sheet__header button:first-child {
        grid-row: 1;
        justify-self: start;
    }
    .cdp-textarea-sheet__confirm {
        grid-row: 1;
        grid-column: 2;
        justify-self: end;
    }
    .cdp-textarea-sheet__header h2 {
        grid-row: 2;
        grid-column: 1 / -1;
        padding-inline: var(--td-spacer-2, 16px);
    }
}
.cdp-textarea-sheet__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--td-spacer, 8px);
    min-height: 0;
    overflow: auto;
    background: var(--td-bg-color-container);
    padding-block-end: var(--app-popup-safe-bottom, env(safe-area-inset-bottom, 0px));
}
.cdp-sheet--form .cdp-textarea-sheet__body {
    background: var(--td-bg-color-page);
    padding-block-start: var(--td-spacer-2, 16px);
}
</style>
