<template>
    <FormItem ref="wrapper" @keydown="nativeButtonKey" :for="id" :label="title" :name="field.name" :help="help" :rules="field.rules ? [...field.rules] : undefined" :arrow="Boolean(selector)">
        <span v-if="field.kind === 'readonly'">{{ note }}</span>
        <Textarea v-else-if="field.kind === 'textarea'" :id="id" :aria-label="title" :name="field.name" :value="typeof value === 'string' ? value : ''" :maxlength="field.maxLength || undefined" :indicator="Boolean(field.maxLength)" :placeholder="resolveValue(field.placeholder ?? '')" :disabled="uneditable" :readonly="readonly" @change="edit" />
        <Input v-else-if="field.kind === 'number' || field.kind === 'password' || field.kind === 'text'" :id="id" :aria-label="title" :name="field.name" :type="field.kind" :inputmode="field.kind === 'number' ? 'decimal' : undefined" :value="typeof value === 'string' || isNumber(value) ? value : ''" :maxlength="field.maxLength" :placeholder="resolveValue(field.placeholder ?? '')" :disabled="uneditable" :readonly="readonly" @change="edit" />
        <CdpDirectControl v-else-if="direct" :config="direct" :value="value" :label="title" :disabled="disabled" @commit="fromControl" />
        <RadioGroup v-else-if="field.kind === 'radio-group'" :value="radioValue" :disabled="disabled" @change="select">
            <Radio v-for="option in entries" :key="option.id" :label="resolveValue(option.label)" :disabled="resolveValue(option.disabled ?? false)" :value="encode(option.value)" />
        </RadioGroup>
        <CheckboxGroup v-else-if="field.kind === 'checkbox-group'" :value="checkboxValue" :disabled="disabled" @change="select">
            <Checkbox icon="rectangle" v-for="option in entries" :key="option.id" :label="resolveValue(option.label)" :disabled="resolveValue(option.disabled ?? false)" :value="encode(option.value)" role="checkbox" :aria-label="resolveValue(option.label)" :aria-checked="Boolean(checkboxValue?.includes(encode(option.value)))" :aria-disabled="disabled || resolveValue(option.disabled ?? false)" :tabindex="disabled || resolveValue(option.disabled ?? false) ? -1 : 0" />
        </CheckboxGroup>
        <CdpUpload v-else-if="field.kind === 'upload'" :value="isFiles(value) ? value : []" :label="title" :accept="field.accept" :max-files="field.maxFiles" :max-size-bytes="field.maxSizeBytes" :disabled="disabled" @change="set" />
        <template v-else-if="selector">
            <button :id="id" type="button" class="cdp-form-field__open" :disabled="disabled" :aria-label="title + ' ' + note" @click="open = true">
                {{ note || runtime.adapters.value.translate('cdp.choose') }}
            </button>
            <CdpSelector v-if="open" :config="selector" :value="value" :label="title" @cancel="open = false" @commit="finishSelection" />
        </template>
    </FormItem>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, ref, useId, useTemplateRef, watch } from 'vue'
import { Checkbox, CheckboxGroup, FormItem, Input, Radio, RadioGroup, Textarea } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { FormFieldConfig, FormValue } from './types'
import { useRuntime } from '../runtime/context'
import { dateDisplay, encode, findOption, numericDraft, pickerSummary, treeSummary } from '../widget/choices'
import { isFiles, isNumber, isScalar, isSelection } from '../widget/models'
import type { EditorValue } from '../widget/models'
import CdpDirectControl from '../widget/CdpDirectControl.vue'
import CdpSelector from '../widget/CdpSelector.vue'
import CdpUpload from '../widget/CdpUpload.vue'
import { labelNativeRadios, nativeButtonKey } from '../widget/native-events'

const props = defineProps<{ field: FormFieldConfig; value: FormValue | undefined; locked: boolean }>()
const emit = defineEmits<{ change: [value: FormValue] }>()
const runtime = useRuntime()
const id = useId()
const open = ref(false)
const wrapper = useTemplateRef('wrapper')
function labelChoices() {
    if (props.field.kind !== 'radio-group') return
    const root: unknown = wrapper.value?.$el
    if (root instanceof HTMLElement) labelNativeRadios(root)
}
onMounted(labelChoices)
onUpdated(labelChoices)
const title = computed(() => runtime.title(props.field))
const uneditable = computed(() => props.locked || resolveValue(props.field.disabled ?? false))
const readonly = computed(() => !uneditable.value && resolveValue(props.field.readonly ?? false))
const disabled = computed(() => uneditable.value || readonly.value)
const help = computed(() => [resolveValue(props.field.help ?? ''), readonly.value ? runtime.adapters.value.translate('cdp.readOnly') : ''].filter(Boolean).join(' '))
watch(disabled, (locked) => {
    if (locked) open.value = false
})

const direct = computed(() => {
    switch (props.field.kind) {
        case 'switch':
        case 'checkbox':
        case 'stepper':
        case 'slider':
        case 'range-slider':
        case 'rate':
        case 'segmented':
            return props.field
        default:
            return undefined
    }
})
const selector = computed(() => {
    switch (props.field.kind) {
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
const entries = computed(() => (props.field.kind === 'radio-group' || props.field.kind === 'checkbox-group' ? resolveValue(props.field.options) : []))
const radioValue = computed(() => (isScalar(props.value) ? encode(props.value) : undefined))
const checkboxValue = computed(() => (isSelection(props.value) ? props.value.map(encode) : undefined))
const note = computed(() => {
    const { field, value } = props
    if (field.kind === 'picker' && isSelection(value)) {
        return pickerSummary(resolveValue(field.columns), value, runtime.adapters.value.translate('cdp.unknownValue'))
    }
    if ((field.kind === 'cascader' || field.kind === 'tree-select') && isSelection(value)) {
        return treeSummary(resolveValue(field.options), value, runtime.adapters.value.translate('cdp.unknownValue'))
    }
    if (isScalar(props.value)) return ['calendar', 'date-picker', 'datetime-picker'].includes(field.kind) ? dateDisplay(String(props.value)) : String(props.value)
    if (props.value && 'start' in props.value && props.value.start && props.value.end) return dateDisplay(props.value.start) + ' – ' + dateDisplay(props.value.end)
    return ''
})

function set(value: FormValue) {
    if (!disabled.value) emit('change', value)
}
function fromControl(value: EditorValue) {
    if (!(value instanceof File)) set(value)
}
function finishSelection(value: EditorValue) {
    fromControl(value)
    open.value = false
}
function select(value: unknown) {
    if (props.field.kind === 'radio-group') {
        const item = findOption(entries.value, value)
        if (item) set(item.value)
    } else if (Array.isArray(value)) {
        const values = value.flatMap((key) => {
            const option = findOption(entries.value, key)
            return option ? [option.value] : []
        })
        if (values.length === value.length) set(values)
    }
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
.cdp-form-field__open {
    font: inherit;
    border: 0;
    background: transparent;
    color: inherit;
    min-width: 44px;
    min-height: 32px;
    text-align: end;
}
.cdp-form-field__open:focus-visible {
    outline: 2px solid var(--td-brand-color);
}
</style>
