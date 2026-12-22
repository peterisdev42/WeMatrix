<template>
    <FormItem ref="wrapper" class="cdp-form-field--cell" :class="{ 'cdp-dialog-field': dialog }" @keydown="nativeButtonKey" :for="id" :label-width="0" :required-mark="false" :name="field.name" :help="help" :rules="field.rules ? [...field.rules] : undefined">
        <CdpCell ref="entry" :id="opensEditor ? id : undefined" :class="{ 'cdp-cell--field': textInput }" :bordered="false" :title="dialog && textInput ? undefined : title" :required="!dialog && required" :description="slider ? renderSlider : undefined" :note="cellNote" :aria-label="opensEditor ? title + ' ' + selectionNote : undefined" :interactive="opensEditor && !disabled" :arrow="opensEditor" :disabled="opensEditor && disabled" @activate="startSelection">
            <template v-if="direct && direct.kind !== 'segmented'" #note>
                <CdpDirectControl :config="direct" :value="value" :label="title" :disabled="disabled" @commit="fromControl" />
            </template>
            <template v-if="direct?.kind === 'segmented' || field.kind === 'upload'" #description>
                <CdpDirectControl v-if="direct" :config="direct" :value="value" :label="title" :disabled="disabled" @commit="fromControl" />
                <CdpUpload v-else-if="field.kind === 'upload'" :value="isFiles(value) ? value : []" :label="title" :accept="field.accept" :max-files="field.maxFiles" :max-size-bytes="field.maxSizeBytes" :disabled="disabled" @change="set" />
            </template>
        </CdpCell>
        <CdpSheet v-if="open && field.kind === 'textarea'" :title="title" @opened="multiline?.focus()" @confirm="finishSelection(multilineDraft)" @cancel="closeSelection">
            <Textarea ref="multilineControl" class="cdp-form-field__textarea" :aria-label="title" autofocus :value="multilineDraft" :maxlength="field.maxLength || undefined" :indicator="Boolean(field.maxLength)" :placeholder="resolveValue(field.placeholder ?? '')" :bordered="false" @change="multilineDraft = String($event)" />
        </CdpSheet>
        <CdpSelector v-else-if="open && selector" :config="selector" :value="value" :label="title" @cancel="closeSelection" @commit="finishSelection" />
    </FormItem>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, watchPostEffect, useId, useTemplateRef, watch } from 'vue'
import { FormItem, Textarea } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { FormFieldConfig, FormValue } from './types'
import { useRuntime } from '../runtime/context'
import { choiceSummary, dateDisplay, numericDraft, pickerSummary, treeSummary } from '../widget/choices'
import { isFiles, isNumber, isScalar, isSelection } from '../widget/models'
import type { EditorValue } from '../widget/models'
import CdpDirectControl from '../widget/CdpDirectControl.vue'
import CdpSelector from '../widget/CdpSelector.vue'
import CdpCell from '../widget/CdpCell.vue'
import CdpSheet from '../widget/CdpSheet.vue'
import CdpFieldInput from './CdpFieldInput.vue'
import CdpUpload from '../widget/CdpUpload.vue'
import { nativeButtonKey } from '../widget/native-events'
import { useCellDescription } from '../list/group-context'

const props = defineProps<{ field: FormFieldConfig; value: FormValue | undefined; dialog?: boolean; locked: boolean; required?: boolean }>()
const emit = defineEmits<{ change: [value: FormValue] }>()
const runtime = useRuntime()
const id = useId()
const t = (key: string) => runtime.adapters.value.translate(key)
const entry = useTemplateRef('entry')
const multilineControl = useTemplateRef<InstanceType<typeof Textarea>>('multilineControl')
const multilineDraft = ref('')
const multiline = computed<HTMLTextAreaElement | undefined>(() => multilineControl.value?.$el.querySelector('textarea') as HTMLTextAreaElement | undefined)
watchPostEffect(() => multiline.value?.setAttribute('aria-label', title.value))

function startSelection() {
    multilineDraft.value = typeof props.value === 'string' ? props.value : ''
    open.value = true
}
function closeSelection() {
    open.value = false
    void nextTick(() => {
        if (!disabled.value) (entry.value?.$el as HTMLElement | undefined)?.focus()
    })
}
const open = ref(false)
const wrapper = useTemplateRef('wrapper')
let feedbackObserver: MutationObserver | undefined
onMounted(() => {
    const root: unknown = wrapper.value?.$el
    if (!(root instanceof HTMLElement)) return
    const associateFeedback = () => {
        const error = root.querySelector<HTMLElement>('.t-form__item--error .t-form__item-extra')
        const help = root.querySelector<HTMLElement>('.t-form__item-help')
        if (error) error.id = id + '-error'
        if (help) help.id = id + '-help'
        const describedBy = [error?.id, help?.id].filter(Boolean).join(' ')
        for (const control of root.querySelectorAll<HTMLElement>('input, textarea, [role="button"], [role="slider"], [role="switch"], [role="checkbox"]')) {
            if (describedBy) control.setAttribute('aria-describedby', describedBy)
            else control.removeAttribute('aria-describedby')
            if (error) control.setAttribute('aria-invalid', 'true')
            else control.removeAttribute('aria-invalid')
        }
    }
    feedbackObserver = new MutationObserver(associateFeedback)
    feedbackObserver.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] })
    associateFeedback()
})
onBeforeUnmount(() => feedbackObserver?.disconnect())
const title = computed(() => runtime.title(props.field))
const describe = useCellDescription(() => (props.dialog && textInput.value ? '' : title.value))
const uneditable = computed(() => props.locked || resolveValue(props.field.disabled ?? false))
const readonly = computed(() => !uneditable.value && resolveValue(props.field.readonly ?? false))
const disabled = computed(() => uneditable.value || readonly.value)
const help = computed(() => describe(resolveValue(props.field.help ?? ''), readonly.value ? t('cdp.readOnly') : ''))
watch(disabled, (locked) => {
    if (locked) open.value = false
})

const textInput = computed(() => {
    const field = props.field
    return field.kind === 'text' || field.kind === 'number' || field.kind === 'password' ? field : undefined
})
const slider = computed(() => (props.field.kind === 'slider' || props.field.kind === 'range-slider' ? props.field : undefined))
const sliderPreview = ref<number | number[]>()
watch(
    () => props.value,
    () => {
        sliderPreview.value = undefined
    },
)
const sliderNote = computed(() => {
    const value = sliderPreview.value ?? props.value
    return Array.isArray(value) ? value.join(' – ') : typeof value === 'number' ? String(value) : undefined
})
function renderSlider() {
    if (!slider.value) return
    return h(CdpDirectControl, {
        config: slider.value,
        value: props.value,
        label: title.value,
        disabled: disabled.value,
        onCommit: fromControl,
        onPreview: (value) => {
            sliderPreview.value = value
        },
    })
}
function renderInput() {
    const field = textInput.value
    if (!field) return
    const value = props.value
    return h(CdpFieldInput, {
        id,
        label: title.value,
        name: field.name,
        kind: field.kind,
        dialog: props.dialog,
        value: typeof value === 'string' || isNumber(value) ? value : '',
        maxLength: field.maxLength,
        placeholder: resolveValue(field.placeholder ?? ''),
        allowReveal: field.kind === 'password' && field.allowReveal,
        disabled: uneditable.value,
        readonly: readonly.value,
        onChange: edit,
    })
}
const direct = computed(() => {
    switch (props.field.kind) {
        case 'switch':
        case 'checkbox':
        case 'stepper':
        case 'rate':
        case 'segmented':
            return props.field
        default:
            return undefined
    }
})
const selector = computed(() => {
    switch (props.field.kind) {
        case 'radio-group':
        case 'checkbox-group':
        case 'picker':
        case 'cascader':
        case 'tree-select':
        case 'calendar':
        case 'date-range':
        case 'date-picker':
        case 'time-picker':
        case 'datetime-picker':
        case 'color-picker':
            return props.field
        default:
            return undefined
    }
})
const note = computed(() => {
    const { field, value } = props
    if (field.kind === 'textarea') return typeof value === 'string' ? (value.split(/\r\n|\r|\n/u, 1)[0] ?? '') : ''
    if (field.kind === 'picker' && isSelection(value)) {
        return pickerSummary(resolveValue(field.columns), value, runtime.adapters.value.translate('cdp.unknownValue'))
    }
    if ((field.kind === 'cascader' || field.kind === 'tree-select') && isSelection(value)) {
        return treeSummary(resolveValue(field.options), value, runtime.adapters.value.translate('cdp.unknownValue'))
    }
    if (field.kind === 'radio-group' || field.kind === 'checkbox-group') return choiceSummary(resolveValue(field.options), value, t('cdp.unknownValue'))
    if (isScalar(props.value)) return ['calendar', 'date-picker', 'datetime-picker'].includes(field.kind) ? dateDisplay(String(props.value)) : String(props.value)
    if (props.value && 'start' in props.value && props.value.start && props.value.end) return dateDisplay(props.value.start) + ' – ' + dateDisplay(props.value.end)
    return ''
})

const opensEditor = computed(() => props.field.kind === 'textarea' || !!selector.value)
const selectionNote = computed(() => note.value || t('cdp.choose'))
const cellNote = computed(() => {
    if (textInput.value) return renderInput
    if (slider.value) return sliderNote.value
    if (opensEditor.value) return selectionNote.value
    if (props.field.kind === 'readonly') return note.value
})

function set(value: FormValue) {
    if (!disabled.value) emit('change', value)
}
function fromControl(value: EditorValue) {
    if (!(value instanceof File)) set(value)
}
function finishSelection(value: EditorValue) {
    fromControl(value)
    closeSelection()
}
function edit(value: string | number) {
    if (props.field.kind !== 'number') {
        set(String(value))
        return
    }
    const next = numericDraft(String(value))
    if (next !== undefined) set(next)
}
</script>

<style scoped>
.t-form .cdp-form-field--cell {
    padding: 0;
}
.cdp-form-field--cell :deep(.t-form__label) {
    display: none;
}
.cdp-form-field--cell :deep(.t-form__item-tips) {
    margin-inline: var(--td-cell-horizontal-padding, 16px);
}
.cdp-form-field--cell :deep(.t-form__controls) {
    min-width: 0;
}
.cdp-form-field--cell :deep(.cdp-cell) {
    width: 100%;
}
/* TDesign Form resets Cell padding. The field Cell provides the page row spacing. */
.cdp-form-field--cell:not(.cdp-dialog-field) :deep(.cdp-cell) {
    padding: var(--td-cell-vertical-padding, 16px) var(--td-cell-horizontal-padding, 16px);
}
.cdp-form-field--cell:not(.cdp-dialog-field):has(.t-form__item-tips) :deep(.cdp-cell) {
    padding-bottom: var(--td-spacer, 8px);
}
.cdp-form-field--cell:not(.cdp-dialog-field) :deep(.t-form__item-tips) {
    padding-bottom: var(--td-spacer, 8px);
}
.cdp-form-field__textarea {
    --td-textarea-background-color: transparent;
    flex: 1;
    min-height: 0;
}
.cdp-form-field__textarea :deep(.t-textarea__wrapper),
.cdp-form-field__textarea :deep(.t-textarea__wrapper-inner) {
    flex: 1;
    min-height: 0;
}
</style>
