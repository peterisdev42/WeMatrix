<template>
    <CdpSheet v-if="config.kind === 'textarea'" :title="title" :busy="busy" @opened="focus" @cancel="cancel" @confirm="commit">
        <p v-if="feedback" :id="feedbackId" class="cdp-text-dialog__description" :class="{ 'cdp-text-dialog__error': validationError || error }" :role="validationError || error ? 'alert' : undefined">{{ feedback }}</p>
        <CdpTextareaForm ref="sheetForm" :label="label" :value="draft" :maxlength="limit" :placeholder="resolveValue(config.editor?.placeholder ?? '')" :disabled="busy" @change="edit" @submit="commit" />
    </CdpSheet>
    <Dialog v-else :visible="true" :title="title" :content="dialogContent" :close-on-overlay-click="!busy" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', size: 'large', disabled: busy }" :confirm-btn="{ content: t('cdp.confirm'), variant: 'text', size: 'large', loading: busy, disabled: busy }" @close="cancel" @confirm="commit" />
</template>

<script setup lang="ts">
import { computed, h, nextTick, onMounted, onScopeDispose, ref, shallowRef, useId, useTemplateRef, watchPostEffect } from 'vue'
import { Dialog, Form, FormItem } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { showToast } from '@/feedback'
import { useRuntime } from '../runtime/context'
import { trapTab } from '../components/keyboard'
import { numericDraft } from './choices'
import CdpSheet from './CdpSheet.vue'
import CdpTextareaForm from './CdpTextareaForm.vue'
import CdpCell from './CdpCell.vue'
import CdpGroup from '../list/CdpGroup.vue'
import CdpFieldInput from '../form/CdpFieldInput.vue'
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
const formData = computed(() => ({ value: draft.value }))
const sheetForm = useTemplateRef('sheetForm')
const dialogRoot = shallowRef<HTMLElement>()
const root = computed(() => (sheetForm.value?.$el as HTMLElement | undefined) ?? dialogRoot.value)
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
    const error = Boolean(validationError.value || props.error)
    const message = validationError.value ? undefined : props.error
    const kind = props.config.kind
    return h(
        'div',
        {
            class: 'cdp-text-dialog',
            ref: (element) => {
                dialogRoot.value = element instanceof HTMLElement ? element : undefined
            },
        },
        [
            message && h('p', { id: feedbackId, class: ['cdp-text-dialog__description', { 'cdp-text-dialog__error': error }], role: error ? 'alert' : undefined }, message),
            h(
                Form,
                { data: formData.value, onSubmit: commit },
                {
                    default: () =>
                        h(
                            CdpGroup,
                            { class: 'cdp-text-dialog__card', bordered: false },
                            {
                                default: () =>
                                    h(
                                        FormItem,
                                        {
                                            name: 'value',
                                            labelWidth: 0,
                                            class: 'cdp-dialog-field',
                                            help: validationError.value ? () => h('span', { role: 'alert', id: feedbackId, class: 'cdp-text-dialog__error' }, validationError.value) : undefined,
                                        },
                                        {
                                            default: () =>
                                                h(CdpCell, {
                                                    bordered: false,
                                                    title: title.value === props.label ? undefined : props.label,
                                                    description: title.value !== props.label && description.value ? () => h('span', { id: error ? undefined : feedbackId }, description.value) : undefined,
                                                    class: title.value === props.label ? 'cdp-cell--untitled-field' : 'cdp-cell--field',
                                                    note: () => [
                                                        title.value === props.label && description.value
                                                            ? h('p', { class: 't-cell__description cdp-text-dialog__inline-help', id: error ? undefined : feedbackId }, description.value)
                                                            : null,
                                                        h(CdpFieldInput, {
                                                            label: props.label,
                                                            kind: kind === 'textarea' ? 'text' : kind,
                                                            dialog: true,
                                                            value: draft.value,
                                                            maxLength: limit.value,
                                                            placeholder: resolveValue(props.config.editor?.placeholder ?? ''),
                                                            disabled: busy.value,
                                                            allowReveal: props.config.kind === 'password' && props.config.editor?.allowReveal,
                                                            autofocus: true,
                                                            onChange: edit,
                                                        }),
                                                    ],
                                                }),
                                        },
                                    ),
                            },
                        ),
                },
            ),
        ],
    )
}

function focus() {
    void nextTick(() => {
        const input = root.value?.querySelector<HTMLElement>('input, textarea')
        input?.setAttribute('aria-label', props.label)
        input?.focus()
    })
}
onMounted(() => {
    if (props.config.kind !== 'textarea') focus()
    const input = root.value?.querySelector('input, textarea')
    input?.setAttribute('aria-label', props.label)
})
watchPostEffect((cleanup) => {
    const dialog = dialogRoot.value?.closest<HTMLElement>('.t-dialog')
    if (!dialog) return
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    dialog.setAttribute('aria-label', title.value)
    function key(event: KeyboardEvent) {
        if (event.key === 'Escape' && !event.isComposing) {
            event.preventDefault()
            event.stopPropagation()
            cancel()
        } else trapTab(event, dialog ?? null)
    }
    dialog.addEventListener('keydown', key)
    cleanup(() => dialog.removeEventListener('keydown', key))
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
:global(.cdp-text-dialog) {
    text-align: start;
}
:global(.cdp-text-dialog__card .t-cell-group--card) {
    margin-inline: 0;
}
:global(.cdp-text-dialog__description) {
    margin: 0;
}
:global(.cdp-text-dialog > .cdp-text-dialog__description) {
    margin-bottom: var(--td-spacer, 8px);
    padding-inline: var(--td-cell-horizontal-padding, 16px);
    text-align: start;
}
:global(.cdp-text-dialog__error) {
    color: var(--td-error-color);
}
:global(.cdp-text-dialog__inline-help) {
    margin: 0 0 var(--td-spacer, 8px);
    text-align: start;
    overflow-wrap: anywhere;
}
</style>
