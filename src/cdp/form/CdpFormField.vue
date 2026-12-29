<template>
    <FormItem ref="wrapper" class="cdp-form-field--cell" @keydown="nativeButtonKey" :for="id" :label-width="0" :required-mark="false" :name="field.name" :rules="field.rules ? [...field.rules] : undefined">
        <CdpCell ref="entry" :inert="open" :id="opensEditor ? id : undefined" :class="{ 'cdp-cell--slider': slider, 'cdp-cell--field': textInput, 'cdp-cell--password-field': field.kind === 'password', 'cdp-cell--single-line-note': field.kind === 'textarea' }" :bordered="false" :title="title" :required="required" :description="description" :right-content="direct?.kind === 'switch' ? renderDirect : undefined" :checked="field.kind === 'checkbox' ? value === true : undefined" :note="cellNote" :aria-label="opensEditor ? title + ' ' + selectionNote : field.kind === 'checkbox' ? title : undefined" :interactive="(opensEditor || field.kind === 'checkbox') && !disabled" :arrow="opensEditor" :disabled="(opensEditor || field.kind === 'checkbox') && disabled" @activate="activateField">
            <template v-if="direct && !trailingControl" #note>
                <CdpDirectControl :config="direct" :value="value" :label="title" :disabled="disabled" @commit="fromControl" />
            </template>
        </CdpCell>
        <CdpFileChooser v-if="field.kind === 'upload' && field.maxFiles === 1" ref="file" :accept="field.accept" :max-size-bytes="field.maxSizeBytes" :disabled="disabled" @choose="set([$event])" />
        <CdpUploadDialog v-if="open && field.kind === 'upload'" :title="title" :value="files" :accept="field.accept" :max-files="field.maxFiles" :max-size-bytes="field.maxSizeBytes" :preview="Boolean(field.accept?.startsWith('image/'))" @commit="finishSelection" @cancel="closeSelection" />
        <CdpSheet v-else-if="open && field.kind === 'textarea'" :title="title" :busy="checkingMultiline" @opened="focusMultiline" @confirm="confirmMultiline" @cancel="closeSelection">
            <CdpTextareaForm ref="multilineForm" :label="title" :value="multilineDraft" :maxlength="field.maxLength || undefined" :placeholder="resolveValue(field.placeholder ?? '')" :error="multilineError" :rules="editRules" :disabled="checkingMultiline" @change="editMultiline" @blur="multilineValidation.blur" @submit="confirmMultiline" />
        </CdpSheet>
        <CdpSelector v-else-if="open && selector" :config="selector" :value="value" :label="title" @cancel="closeSelection" @commit="finishSelection" />
    </FormItem>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { useFieldValidation, validationMessage } from '../components/field-validation'
import { FormItem, type FormRule } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { FormFieldConfig, FormValue } from './types'
import { useRuntime } from '../runtime/context'
import { canSelect, choiceSummary, dateDisplay, textareaSummary, numericDraft, pickerSummary, treeSummary } from '../widget/choices'
import { isFiles, isNumber, isScalar, isSelection } from '../widget/models'
import type { EditorValue } from '../widget/models'
import CdpDirectControl from '../widget/CdpDirectControl.vue'
import CdpSelector from '../widget/CdpSelector.vue'
import CdpCell from '../widget/CdpCell.vue'
import CdpSheet from '../widget/CdpSheet.vue'
import CdpTextareaForm from '../widget/CdpTextareaForm.vue'
import CdpFieldInput from './CdpFieldInput.vue'
import CdpUploadDialog from '../widget/CdpUploadDialog.vue'
import CdpFileChooser from '../widget/CdpFileChooser.vue'
import { nativeButtonKey } from '../widget/native-events'
import { useCellDescription } from '../list/group-context'

const props = defineProps<{ field: FormFieldConfig; value: FormValue | undefined; locked: boolean; required?: boolean; editRules?: readonly FormRule[] }>()
const emit = defineEmits<{ change: [value: FormValue]; blur: [] }>()
const runtime = useRuntime()
const id = useId()
const t = (key: string) => runtime.adapters.value.translate(key)
const entry = useTemplateRef('entry')
const file = useTemplateRef('file')
const files = computed(() => isFiles(props.value) ? props.value : [])
const multilineForm = useTemplateRef<{ composing: boolean; validate: () => Promise<string | undefined>; $el: HTMLElement }>('multilineForm')
const multilineDraft = ref('')
const multilineError = ref<string>()
const checkingMultiline = ref(false)
const multilineValidation = useFieldValidation(
    () => multilineForm.value?.validate(),
    (error) => { multilineError.value = error },
    validationMessage,
)
function editMultiline(value: string) {
    multilineDraft.value = value
    multilineValidation.change()
}
async function confirmMultiline() {
    if (checkingMultiline.value || multilineForm.value?.composing) return
    checkingMultiline.value = true
    try {
        const checked = await multilineValidation.flush()
        if (!checked || !open.value) return
        if (!checked.result) finishSelection(multilineDraft.value)
        else {
            checkingMultiline.value = false
            await nextTick()
            focusMultiline()
        }
    } finally {
        checkingMultiline.value = false
    }
}
function focusMultiline() {
    const root: unknown = multilineForm.value?.$el
    if (!(root instanceof HTMLElement)) return
    const input = root.querySelector('textarea')
    input?.setAttribute('aria-label', title.value)
    input?.focus()
}

function activateField() {
    if (props.field.kind === 'checkbox') {
        set(props.value !== true)
        return
    }
    if (props.field.kind === 'upload' && props.field.maxFiles === 1) {
        file.value?.open()
        return
    }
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
watch(open, (visible, _previous, cleanup) => {
    if (!visible) {
        multilineValidation.reset()
        multilineError.value = undefined
        return
    }
    runtime.formLayers.add(closeSelection)
    cleanup(() => runtime.formLayers.delete(closeSelection))
}, { flush: 'sync' })
const wrapper = useTemplateRef('wrapper')
let feedbackObserver: MutationObserver | undefined
onMounted(() => {
    const root: unknown = wrapper.value?.$el
    if (!(root instanceof HTMLElement)) return
    const associateFeedback = () => {
        const error = root.querySelector<HTMLElement>('.t-form__item--error .t-form__item-extra')
        const help = root.querySelector<HTMLElement>('.t-cell__description')
        if (help && !props.field.help && !readonly.value) help.removeAttribute('id')
        else if (help) help.id = helpId
        if (error) error.id = id + '-error'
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
const describe = useCellDescription(() => title.value)
const uneditable = computed(() => props.locked || resolveValue(props.field.disabled ?? false))
const readonly = computed(() => resolveValue(props.field.readonly ?? false))
const noOptions = computed(() => !canSelect(props.field))
const disabled = computed(() => uneditable.value || readonly.value || noOptions.value)
const helpId = id + '-help'
const help = computed(() => describe(resolveValue(props.field.help ?? ''), readonly.value ? t('cdp.readOnly') : '', noOptions.value ? t('cdp.noOptions') : ''))
watch(disabled, (locked) => {
    if (locked) closeSelection()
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
        value: typeof value === 'string' || isNumber(value) ? value : '',
        maxLength: field.maxLength,
        placeholder: resolveValue(field.placeholder ?? ''),
        revealLabel: t('cdp.showPassword'),
        allowReveal: field.kind === 'password' && field.allowReveal,
        disabled: uneditable.value,
        readonly: readonly.value,
        onChange: edit,
        onBlur: () => emit('blur'),
    })
}
const direct = computed(() => {
    switch (props.field.kind) {
        case 'switch':
        case 'checkbox':
        case 'stepper':
        case 'rate':
            return props.field
        default:
            return undefined
    }
})
const trailingControl = computed(() => direct.value?.kind === 'switch' || direct.value?.kind === 'checkbox')
function renderDirect() {
    if (direct.value) return h(CdpDirectControl, { config: direct.value, value: props.value, label: title.value, disabled: disabled.value, onCommit: fromControl })
}
const description = computed(() => {
    if (slider.value) return () => [help.value && h('span', help.value), renderSlider()]
    return help.value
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
    if (field.kind === 'upload') return files.value.map(({ name }) => name).join(', ')
    if (field.kind === 'textarea') return typeof value === 'string' ? textareaSummary(value) : ''
    if (field.kind === 'picker' && isSelection(value)) {
        return pickerSummary(resolveValue(field.columns), value, runtime.adapters.value.translate('cdp.unknownValue'))
    }
    if ((field.kind === 'cascader' || field.kind === 'tree-select') && isSelection(value)) {
        return treeSummary(resolveValue(field.options), value, runtime.adapters.value.translate('cdp.unknownValue'))
    }
    if (field.kind === 'radio-group' || field.kind === 'checkbox-group') return choiceSummary(resolveValue(field.options), value, t('cdp.unknownValue'))
    if (isScalar(props.value)) return ['calendar', 'date-picker', 'datetime-picker'].includes(field.kind) ? dateDisplay(String(props.value)) : String(props.value)
    if (props.value && typeof props.value === 'object' && 'start' in props.value && props.value.start && props.value.end) return dateDisplay(props.value.start) + ' – ' + dateDisplay(props.value.end)
    return ''
})

const opensEditor = computed(() => props.field.kind === 'textarea' || props.field.kind === 'upload' || !!selector.value)
const selectionNote = computed(() => note.value || (disabled.value ? '' : t('cdp.choose')))
const cellNote = computed(() => {
    if (textInput.value) return renderInput
    if (slider.value) return sliderNote.value
    if (opensEditor.value) return selectionNote.value
    if (props.field.kind === 'readonly') return note.value
    return undefined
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
    set(next ?? null)
}
</script>

<style scoped>
.t-form .cdp-form-field--cell {
    padding: 0;
    background: var(--td-cell-bg-color, var(--td-bg-color-container));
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
.cdp-form-field--cell :deep(.cdp-cell) {
    padding: var(--td-cell-vertical-padding, 16px) var(--td-cell-horizontal-padding, 16px);
}
/* Fit the accessible password control on the same track as a native Input line. */
.cdp-form-field--cell :deep(.cdp-cell--password-field) {
    --cdp-field-touch-target: 44px;
    --cdp-password-padding: max(
        0px,
        calc(var(--td-cell-vertical-padding, 16px) - (var(--cdp-field-touch-target) - var(--td-line-height-body-large, 24px)) / 2)
    );
    padding-block: var(--cdp-password-padding);
}
.cdp-form-field--cell :deep(.cdp-cell--password-field .t-cell__note) {
    /* Reserve an editable text track when large labels would consume the note. */
    flex-basis: min(50%, calc(var(--cdp-field-touch-target) + var(--td-spacer, 8px) + 64px));
    flex-shrink: 0;
}
.cdp-form-field--cell :deep(.cdp-cell--password-field .t-cell__title-text) {
    white-space: normal;
}
.cdp-form-field--cell:has(.t-form__item-tips) :deep(.cdp-cell:not(.cdp-cell--password-field)) {
    padding-bottom: var(--td-spacer, 8px);
}
.cdp-form-field--cell :deep(.t-form__item-tips) {
    padding-bottom: var(--td-spacer, 8px);
}
</style>
