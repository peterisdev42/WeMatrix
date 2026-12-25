<template>
    <CdpSheet v-if="config.kind === 'textarea'" :title="title" :busy="busy" @opened="focus" @cancel="cancel" @confirm="commit">
        <p v-if="description" :id="descriptionId" class="cdp-text-dialog__description">{{ description }}</p>
        <CdpTextareaForm ref="sheetForm" :label="label" :value="draft" :maxlength="limit" :description-id="description ? descriptionId : undefined" :error="fieldError" :placeholder="resolveValue(config.editor?.placeholder ?? '')" :disabled="busy" @change="edit" @submit="commit" />
    </CdpSheet>
    <CdpAccessibleDialog v-else focus-editor :visible="true" :busy="busy" dismiss-on-overlay :title="title" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', disabled: busy }" :confirm-btn="{ content: t('cdp.confirm'), variant: 'text', loading: busy, disabled: busy }" @cancel="cancel" @confirm="commit">
        <div ref="dialogRoot" class="cdp-text-dialog" @compositionstart="composing = true" @compositionend="composing = false" @keydown.enter="enter">
            <p v-if="description" :id="descriptionId" class="cdp-text-dialog__description">{{ description }}</p>
            <Form ref="form" :show-error-message="true" class="cdp-form-surface" :data="{ value: draft }" @submit="commit">
                <CdpGroup class="cdp-text-dialog__card" :bordered="false">
                    <FormItem class="cdp-dialog-field" name="value" :label-width="0" :rules="editorFeedbackRules">
                        <CdpCell class="cdp-cell--field" :class="{ 'cdp-cell--untitled-field': title === label }" :title="title === label ? undefined : label" :bordered="false">
                            <template #note>
                                <CdpFieldInput :label="label" :kind="fieldKind" dialog :value="draft" :max-length="limit" :placeholder="resolveValue(config.editor?.placeholder ?? '')" :disabled="busy" :allow-reveal="config.kind === 'password' && config.editor?.allowReveal" autofocus @change="edit" />
                            </template>
                        </CdpCell>
                    </FormItem>
                </CdpGroup>
            </Form>
        </div>
    </CdpAccessibleDialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onScopeDispose, ref, useId, useTemplateRef, watch } from 'vue'
import { Form, FormItem, type FormInstanceFunctions } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { showToast } from '@/feedback'
import { useRuntime } from '../runtime/context'
import CdpAccessibleDialog from '../components/CdpAccessibleDialog.vue'
import { numericDraft } from './choices'
import CdpSheet from './CdpSheet.vue'
import CdpTextareaForm from './CdpTextareaForm.vue'
import CdpCell from './CdpCell.vue'
import CdpGroup from '../list/CdpGroup.vue'
import CdpFieldInput from '../form/CdpFieldInput.vue'
import { editorFeedbackRules, useEditorFeedback } from '../components/form-field-feedback'
import type { WidgetConfig } from './types'

export type TextWidget = WidgetConfig<'text' | 'textarea' | 'password' | 'number'>
const props = defineProps<{ config: TextWidget; label: string; value: unknown; pending: boolean; error?: string }>()
const emit = defineEmits<{ commit: [value: string | number | null]; cancel: []; edit: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => resolveValue(props.config.editor?.title ?? props.label))
const description = computed(() => resolveValue(props.config.editor?.description ?? '').trim())
const initial = String(props.value ?? '')
const draft = ref(initial)
const validationError = ref<string>()
const descriptionId = useId()
const errorId = useId()
const fieldError = computed(() => validationError.value || props.error)
let active = true
onScopeDispose(() => {
    active = false
})
const checking = ref(false)
const composing = ref(false)
const busy = computed(() => checking.value || props.pending)
const limit = computed(() => props.config.editor?.maxLength || undefined)
const sheetForm = useTemplateRef('sheetForm')
const dialogRoot = useTemplateRef<HTMLElement>('dialogRoot')
const form = useTemplateRef<FormInstanceFunctions>('form')
const root = computed(() => (sheetForm.value?.$el as HTMLElement | undefined) ?? dialogRoot.value)
const fieldKind = computed(() => (props.config.kind === 'textarea' ? 'text' : props.config.kind))

useEditorFeedback(
    form,
    () => fieldError.value,
    () => (description.value ? descriptionId : undefined),
    errorId,
)
watch(
    () => props.error,
    (error) => {
        if (error) focus()
    },
)

function focus() {
    void nextTick(() => root.value?.querySelector<HTMLElement>('input, textarea')?.focus())
}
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
function enter(event: KeyboardEvent) {
    if (!(event.target instanceof HTMLInputElement)) return
    event.preventDefault()
    if (!event.isComposing && !event.repeat) void commit()
}
async function commit() {
    if (busy.value || composing.value || sheetForm.value?.composing) return
    const config = props.config
    const value = config.kind === 'number' ? numericDraft(draft.value) : draft.value
    const badInput = config.kind === 'number' && root.value?.querySelector('input')?.validity.badInput
    if (badInput || value === undefined || (config.kind === 'number' && typeof value === 'number' && (value < (config.min ?? -Infinity) || value > (config.max ?? Infinity)))) {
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
.cdp-text-dialog {
    text-align: start;
}
.cdp-text-dialog__card :deep(.t-cell-group--card) {
    margin-inline: 0;
}
.cdp-text-dialog__description {
    margin: 0 0 var(--td-spacer, 8px);
    overflow-wrap: anywhere;
}
.cdp-text-dialog .cdp-text-dialog__description {
    margin-inline: var(--td-cell-horizontal-padding, 16px);
}
.cdp-text-dialog :deep(.t-form__item-tips) {
    line-height: normal;
    padding-inline: var(--td-cell-horizontal-padding, 16px);
    overflow-wrap: anywhere;
}
</style>
