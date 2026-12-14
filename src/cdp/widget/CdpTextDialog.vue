<template>
    <Dialog :visible="true" :title="title" :close-on-overlay-click="!busy" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', size: 'large', disabled: busy }" :confirm-btn="{ content: t('cdp.confirm'), variant: 'text', size: 'large', loading: busy, disabled: busy }" @close="cancel" @confirm="commit">
        <div ref="root" class="cdp-text-dialog" @keydown.esc.stop.prevent="cancel">
            <p v-if="config.editor?.description" class="cdp-text-dialog__description">{{ resolveValue(config.editor.description) }}</p>
            <Textarea v-if="config.kind === 'textarea'" class="cdp-text-dialog__input" :aria-label="label" :value="draft" :maxlength="config.editor?.maxLength" :placeholder="resolveValue(config.editor?.placeholder ?? '')" :disabled="busy" autofocus @change="edit" />
            <Input v-else class="cdp-text-dialog__input" :aria-label="label" :type="config.kind === 'password' ? 'password' : config.kind === 'number' ? 'number' : 'text'" :inputmode="config.kind === 'number' ? 'decimal' : undefined" :value="draft" :maxlength="config.editor?.maxLength" :placeholder="resolveValue(config.editor?.placeholder ?? '')" :disabled="busy" autofocus @change="edit" @keydown.enter.prevent="commit" />
            <p v-if="validationError || props.error" role="alert" class="cdp-text-dialog__error">{{ validationError || props.error }}</p>
        </div>
    </Dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { Dialog, Input, Textarea } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import { numericDraft } from './choices'
import type { WidgetConfig } from './types'

export type TextWidget = WidgetConfig<'text' | 'textarea' | 'password' | 'number'>
const props = defineProps<{ config: TextWidget; label: string; value: unknown; pending: boolean; error?: string }>()
const emit = defineEmits<{ commit: [value: string | number | null]; cancel: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => resolveValue(props.config.editor?.title ?? props.label))
const draft = ref(props.value === null || props.value === undefined ? '' : String(props.value))
const validationError = ref<string>()
const checking = ref(false)
const busy = computed(() => checking.value || props.pending)
const root = useTemplateRef<HTMLElement>('root')

function focus() {
    void nextTick(() => root.value?.querySelector<HTMLElement>('input, textarea')?.focus())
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
    if (!busy.value) emit('cancel')
}
function edit(value: number | string) {
    draft.value = String(value)
    validationError.value = undefined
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
        if (!validationError.value) emit('commit', value)
    } catch (cause) {
        validationError.value = cause instanceof Error ? cause.message : String(cause)
    } finally {
        checking.value = false
        if (validationError.value) focus()
    }
}
</script>

<style scoped>
.cdp-text-dialog__description {
    margin: 0;
}
.cdp-text-dialog__input {
    margin-top: 8px;
    --td-input-vertical-padding: 12px;
    --td-bg-color-container: var(--td-bg-color-page);
    border-radius: 6px;
}
.cdp-text-dialog__description + .cdp-text-dialog__input {
    margin-top: 16px;
}
.cdp-text-dialog__error {
    color: var(--td-error-color);
}
</style>
