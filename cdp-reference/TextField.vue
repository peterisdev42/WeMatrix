<script setup lang="ts">
import { h, ref, useId, withDirectives } from 'vue'
import { Button, Input } from 'tdesign-mobile-vue'
import { CloseCircleFilledIcon } from 'tdesign-icons-vue-next'
import { fieldRules, vFieldName } from './fields'
import { record } from './adapter'
import { t } from './text'

const value = defineModel<string>({ required: true })
const props = defineProps<{
    name: string
    label: string
    compactLabel?: string
    placeholder: string
    error?: string
    description?: string
    kind?: 'password' | 'number'
    untitled?: boolean
    required?: boolean
    last?: boolean
    readonly?: boolean
}>()
const emit = defineEmits<{ change: []; blur: []; confirm: [] }>()
const root = ref<HTMLElement | null>(null)
let composing = false
function compositionStart() {
    composing = true
}
function compositionEnd() {
    composing = false
}
const rules = fieldRules(() => props.error ?? '')

function editor() {
    return root.value?.querySelector('input')
}
function update(next: string | number) {
    value.value = String(next)
    changed()
}
function changed() {
    record('field.change', props.name)
    emit('change')
}
function blurred() {
    record('field.blur', props.name)
    emit('blur')
}
function keydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
        event.preventDefault()
        if (!event.isComposing && !composing && event.keyCode !== 229) emit('confirm')
    }
}
function clear() {
    if (props.readonly) return
    update('')
    editor()?.focus()
}
defineExpose({
    composing: () => composing,
    focus: () => {
        editor()?.scrollIntoView({ block: 'nearest' })
        editor()?.focus({ preventScroll: true })
    },
})
const inputId = useId()
const fieldLabel = () => h('label', { for: inputId }, [h('span', { class: 'field-label-full' }, props.label), props.compactLabel ? h('span', { class: 'field-label-compact' }, props.compactLabel) : null])
const errorId = props.name + '-error'
const clearIcon = () =>
    h(Button, {
        shape: 'square',
        variant: 'text',
        size: 'extra-small',
        icon: () => h(CloseCircleFilledIcon),
        class: 'reference-clear',
        'aria-label': t('清空', 'Clear') + ' ' + props.label,
        onMousedown: (event: MouseEvent) => event.preventDefault(),
        onClick: clear,
    })
const renderInput = () =>
    withDirectives(
        h(Input, {
            class: 'reference-input',
            name: props.name,
            modelValue: value.value,
            onChange: update,
            onBlur: blurred,
            borderless: true,
            align: props.untitled ? 'left' : 'right',
            readonly: props.readonly,
            suffixIcon: value.value && !props.readonly ? clearIcon : undefined,
            placeholder: props.placeholder,
        }),
        [[vFieldName, { label: props.label, error: props.error, errorId, inputId, required: props.required }]],
    )
</script>

<template>
    <div ref="root" class="reference-field-row" :class="{ 'field-with-title': !untitled, 'field-compact-label': compactLabel }" @keydown="keydown" @compositionstart="compositionStart" @compositionend="compositionEnd">
        <t-form-item :name="name" :rules="rules" class="reference-field" :label-width="0" :required-mark="false">
            <t-cell :title="untitled ? undefined : fieldLabel" :description="description" :required="required && !untitled" :bordered="!last && !error" :note="kind ? undefined : renderInput" class="reference-input-cell">
                <template v-if="kind" #default>
                    <input v-model="value" :id="inputId" :name="name" :type="kind === 'password' ? 'password' : 'text'" :inputmode="kind === 'number' ? 'numeric' : undefined" :autocomplete="kind === 'password' ? 'new-password' : 'off'" class="reference-input" :placeholder="placeholder" :readonly="readonly" :aria-label="label" :aria-required="required" :aria-invalid="error ? true : undefined" :aria-describedby="error ? errorId : undefined" @input="changed" @blur="blurred" />
                </template>
            </t-cell>
        </t-form-item>
    </div>
</template>

<style scoped>
.reference-field-row {
    --field-title-fraction: 0.4;
}
.reference-input-cell :deep(.t-cell__note) {
    display: flex;
    flex: 1 1 50%;
    min-width: 0;
    max-width: none;
    align-items: center;
}
.reference-input-cell :deep(.t-cell__title) {
    flex: 0 0 calc(var(--field-title-fraction) * 100%);
}
.reference-input-cell :deep(.t-cell__title + .t-cell__note) {
    margin-inline-start: 0;
}
.field-with-title :deep(.t-form__item-tips) {
    --cell-inset: var(--td-cell-horizontal-padding, 16px);
    padding-inline-start: calc((100% - 2 * var(--cell-inset)) * var(--field-title-fraction) + var(--cell-inset) + var(--td-spacer-2, 16px));
}
.field-with-title :deep(.t-cell) {
    align-items: center;
    --td-cell-vertical-padding: var(--td-spacer, 8px);
}
.field-with-title :deep(.t-input__control),
.field-with-title :deep(input.reference-input),
.field-with-title :deep(.reference-clear) {
    min-height: 44px;
}
.field-with-title :deep(.reference-clear) {
    min-width: 44px;
}
.reference-input-cell :deep(.t-cell__description) {
    overflow-wrap: normal;
}
.field-with-title :deep(label) {
    cursor: text;
}
.field-with-title :deep(.field-label-compact) {
    display: none;
}
@container (width < 13em) {
    .field-with-title {
        --field-title-fraction: 0.58;
    }
    .field-compact-label :deep(.field-label-full) {
        display: none;
    }
    .field-compact-label :deep(.field-label-compact) {
        display: inline;
    }
    .field-with-title :deep(.t-cell__title-text) {
        white-space: normal;
    }
}
</style>
