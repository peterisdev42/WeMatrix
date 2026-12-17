<template>
    <Popup v-if="config.kind === 'textarea'" class="cdp-textarea-popup" :visible="true" placement="bottom" :close-on-overlay-click="!busy" @opened="focus" @close="cancel">
        <section ref="sheetRoot" class="cdp-textarea-sheet" :style="{ '--cdp-sheet-height': height / 100 }" role="dialog" aria-modal="true" :aria-label="title" @keydown.esc.stop.prevent="cancel" @keydown.tab="cycleFocus">
            <button type="button" class="cdp-textarea-sheet__handle" :aria-label="t(expanded ? 'cdp.collapseEditor' : 'cdp.expandEditor')" :aria-expanded="expanded" @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="cancelDrag" @click="toggleHeight" @keydown.up.prevent="expanded = true" @keydown.down.prevent="expanded = false" />
            <header class="cdp-textarea-sheet__header">
                <Button variant="text" :disabled="busy" :content="t('cdp.cancel')" @click="cancel" />
                <h2>{{ title }}</h2>
                <Button theme="primary" variant="text" :loading="busy" :disabled="busy" :content="t('cdp.confirm')" @click="commit" />
            </header>
            <div class="cdp-textarea-sheet__body">
                <p v-if="feedback" :id="feedbackId" class="cdp-text-dialog__description" :class="{ 'cdp-text-dialog__error': validationError || error }" :role="validationError || error ? 'alert' : undefined">{{ feedback }}</p>
                <Textarea class="cdp-textarea-sheet__input" :aria-label="label" :value="draft" :maxlength="limit" :indicator="Boolean(limit)" :placeholder="resolveValue(config.editor?.placeholder ?? '')" :disabled="busy" @change="edit" />
            </div>
        </section>
    </Popup>
    <Dialog v-else :visible="true" :title="title" :content="dialogContent" :close-on-overlay-click="!busy" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', size: 'large', disabled: busy }" :confirm-btn="{ content: t('cdp.confirm'), variant: 'text', size: 'large', loading: busy, disabled: busy }" @close="cancel" @confirm="commit" />
</template>

<script setup lang="ts">
import { computed, h, nextTick, onMounted, onScopeDispose, ref, shallowRef, useId, useTemplateRef, watchPostEffect } from 'vue'
import { Button, Dialog, Input, Popup, Textarea } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { showToast } from '@/feedback'
import { useRuntime } from '../runtime/context'
import { numericDraft } from './choices'
import { wrapOverlayFocus } from './native-events'
import type { WidgetConfig } from './types'

export type TextWidget = WidgetConfig<'text' | 'textarea' | 'password' | 'number'>
const props = defineProps<{ config: TextWidget; label: string; value: unknown; pending: boolean; error?: string }>()
const emit = defineEmits<{ commit: [value: string | number | null]; cancel: []; edit: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => resolveValue(props.config.editor?.title ?? props.label))
const description = computed(() => resolveValue(props.config.editor?.description ?? ''))
const initial = String(props.value ?? '')
const draft = ref(initial)
const validationError = ref<string>()
const feedbackId = useId()
const feedback = computed(() => validationError.value || props.error || description.value)
let active = true
onScopeDispose(() => {
    active = false
})
const checking = ref(false)
const busy = computed(() => checking.value || props.pending)
const limit = computed(() => props.config.editor?.maxLength || undefined)
const sheetRoot = useTemplateRef<HTMLElement>('sheetRoot')
const dialogRoot = shallowRef<HTMLElement>()
const root = computed(() => sheetRoot.value ?? dialogRoot.value)
watchPostEffect(() => {
    const input = root.value?.querySelector('input, textarea')
    const hasFeedback = Boolean(feedback.value)
    const invalid = Boolean(validationError.value)
    if (!input) return
    if (hasFeedback) input.setAttribute('aria-describedby', feedbackId)
    else input.removeAttribute('aria-describedby')
    if (invalid) input.setAttribute('aria-invalid', 'true')
    else input.removeAttribute('aria-invalid')
})

function dialogContent() {
    const error = validationError.value || props.error
    const kind = props.config.kind
    const message = error || description.value
    return h(
        'div',
        {
            class: 'cdp-text-dialog',
            ref: (element) => {
                dialogRoot.value = element instanceof HTMLElement ? element : undefined
            },
            onKeydown(event: KeyboardEvent) {
                if (event.key !== 'Escape') return
                event.stopPropagation()
                event.preventDefault()
                cancel()
            },
        },
        [
            message && h('p', { id: feedbackId, class: ['cdp-text-dialog__description', { 'cdp-text-dialog__error': error }], role: error ? 'alert' : undefined }, message),
            h(Input, {
                class: 'cdp-text-dialog__input',
                'aria-label': props.label,
                type: kind === 'password' || kind === 'number' ? kind : 'text',
                inputmode: kind === 'number' ? 'decimal' : undefined,
                value: draft.value,
                maxlength: limit.value,
                placeholder: resolveValue(props.config.editor?.placeholder ?? ''),
                disabled: busy.value,
                autofocus: true,
                onChange: edit,
                onKeydown(event: KeyboardEvent) {
                    if (event.key !== 'Enter') return
                    event.preventDefault()
                    void commit()
                },
            }),
        ],
    )
}

const expanded = ref(false)
const dragHeight = ref<number>()
const height = computed(() => dragHeight.value ?? (expanded.value ? 100 : 75))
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
    dragHeight.value = Math.max(75, Math.min(100, gesture.height + (delta / gesture.viewport) * 100))
}
function cancelDrag() {
    gesture = undefined
    dragHeight.value = undefined
}
function endDrag(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    if (dragHeight.value !== undefined) expanded.value = height.value >= 87.5
    cancelDrag()
}
function toggleHeight(event: MouseEvent) {
    if (!moved || event.detail === 0) expanded.value = !expanded.value
    moved = false
}

function cycleFocus(event: KeyboardEvent) {
    if (root.value) wrapOverlayFocus(event, root.value)
}

function focus() {
    void nextTick(() => {
        const input = root.value?.querySelector<HTMLElement>('input, textarea')
        input?.setAttribute('aria-label', props.label)
        input?.focus()
    })
}
onMounted(() => {
    const input = root.value?.querySelector('input, textarea')
    input?.setAttribute('aria-label', props.label)
    const dialog = root.value?.closest('.t-dialog')
    dialog?.setAttribute('role', 'dialog')
    dialog?.setAttribute('aria-modal', 'true')
    dialog?.setAttribute('aria-label', title.value)
})
function cancel() {
    if (busy.value) return
    if (props.config.kind === 'textarea' && draft.value !== initial) showToast(t('cdp.draftDiscarded'), 'warning', 1400)
    emit('cancel')
}
function edit(value: number | string) {
    draft.value = String(value)
    validationError.value = undefined
    emit('edit')
}
async function commit() {
    if (busy.value) return
    const config = props.config
    const value = config.kind === 'number' ? numericDraft(draft.value) : draft.value
    if (value === undefined || (config.kind === 'number' && typeof value === 'number' && (value < (config.min ?? -Infinity) || value > (config.max ?? Infinity)))) {
        validationError.value = t('cdp.invalidNumber')
        focus()
        return
    }
    checking.value = true
    try {
        validationError.value = config.kind === 'number' ? await config.editor?.validate?.(typeof value === 'number' ? value : null) : await config.editor?.validate?.(String(value))
        if (active && !validationError.value) emit('commit', value)
    } catch (cause) {
        validationError.value = cause instanceof Error ? cause.message : String(cause)
    } finally {
        checking.value = false
        if (active && validationError.value) focus()
    }
}
</script>

<style scoped>
:global(.t-popup.cdp-textarea-popup) {
    bottom: var(--app-viewport-bottom, 0px);
    padding-bottom: 0;
}
.cdp-textarea-sheet {
    display: flex;
    flex-direction: column;
    height: calc(var(--app-viewport-height, 100dvh) * var(--cdp-sheet-height));
    max-height: var(--app-viewport-height, 100dvh);
    --td-button-padding-horizontal: 12px;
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
.cdp-textarea-sheet__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--td-spacer, 8px);
    min-height: 0;
    padding: 16px 16px max(16px, var(--app-popup-safe-bottom, env(safe-area-inset-bottom, 0px)));
}
.cdp-textarea-sheet__input {
    display: flex;
    flex: 1;
    min-height: 0;
    --td-textarea-padding: 0px;
}
.cdp-textarea-sheet__input :deep(.t-textarea__wrapper),
.cdp-textarea-sheet__input :deep(.t-textarea__wrapper-inner) {
    flex: 1;
    min-height: 0;
}

:global(.cdp-text-dialog__description) {
    margin: 0;
}
:global(.cdp-text-dialog__input) {
    margin-top: 8px;
    --td-input-vertical-padding: 12px;
    --td-bg-color-container: var(--td-bg-color-page);
    border-radius: 6px;
}
:global(.cdp-text-dialog__description + .cdp-text-dialog__input) {
    margin-top: 16px;
}
:global(.cdp-text-dialog__error) {
    color: var(--td-error-color);
}
</style>
