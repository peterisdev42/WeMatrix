<script setup lang="ts">
import { h, ref, useId, withDirectives } from 'vue'
import { Button } from 'tdesign-mobile-vue'
import { CloseCircleFilledIcon } from 'tdesign-icons-vue-next'
import { fieldRules, vFieldName } from './field-accessibility'
import { t } from '@/i18n'
import CdpFieldInput from '../form/CdpFieldInput.vue'
import { vKeyboardFocus } from './keyboard-focus'

const value = defineModel<string>({ required: true })
const props = defineProps<{
    name: string
    label: string
    compactLabel?: string
    placeholder: string
    error?: string
    errorId?: string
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
    emit('change')
}
function blurred() {
    emit('blur')
}
function keydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && event.target === editor()) {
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
const fieldLabel = () => h('label', { for: inputId }, props.compactLabel ? [h('span', { class: 'field-label-full' }, props.label), h('span', { class: 'field-label-compact' }, props.compactLabel)] : props.label)
const errorId = props.errorId ?? inputId + '-error'
const clearIcon = () =>
    h(Button, {
        shape: 'square',
        variant: 'text',
        size: 'extra-small',
        icon: () => h(CloseCircleFilledIcon),
        class: 'reference-clear',
        'aria-label': t('cdp.clear') + ' ' + props.label,
        onMousedown: (event: MouseEvent) => event.preventDefault(),
        onClick: clear,
    })
const renderInput = () =>
    withDirectives(
        h(CdpFieldInput, {
            class: 'reference-input',
            name: props.name,
            value: value.value,
            kind: props.kind === 'password' ? 'password' : 'text',
            id: inputId,
            label: props.label,
            onChange: update,
            onBlur: blurred,
            dialog: props.untitled,
            readonly: props.readonly,
            suffixIcon: value.value && !props.readonly ? clearIcon : undefined,
            placeholder: props.placeholder,
        }),
        [[vFieldName, { label: props.label, error: props.error, errorId, inputId, required: props.required }]],
    )
</script>

<template>
    <div ref="root" v-keyboard-focus class="reference-field-row cdp-keyboard-focus" :class="{ 'field-with-title': !untitled }" @keydown="keydown" @compositionstart="compositionStart" @compositionend="compositionEnd">
        <t-form-item :name="name" :rules="rules" class="reference-field" :label-width="0" :required-mark="false">
            <t-cell :title="untitled ? undefined : fieldLabel" :description="description" :required="required && !untitled" :bordered="!last && !error" :note="kind ? undefined : renderInput" class="reference-input-cell">
                <template v-if="kind" #default>
                    <component v-if="kind === 'password'" :is="renderInput" />
                    <input v-else v-model="value" :id="inputId" :name="name" type="text" :inputmode="kind === 'number' ? 'numeric' : undefined" autocomplete="off" v-field-name="{ label, error, errorId, inputId, required }" class="reference-input" :placeholder="placeholder" :readonly="readonly" @input="!composing && changed()" @compositionend="changed" @blur="blurred" />
                </template>
            </t-cell>
        </t-form-item>
    </div>
</template>

<style scoped>
.reference-input-cell :deep(.t-cell__note) {
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    max-width: none;
    align-items: center;
}
.field-with-title :deep(.t-cell__left:empty) {
    display: none;
}
.field-with-title :deep(.t-cell__title) {
    display: contents;
}
.field-with-title :deep(.t-cell__title-text) {
    grid-area: 1 / 1;
    display: flex;
    align-items: baseline;
    min-width: 0;
}
.field-with-title :deep(.t-cell__note) {
    grid-area: 1 / 2;
}
.field-with-title :deep(label) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.field-with-title :deep(.t-cell--required) {
    flex: none;
}
.field-with-title :deep(.t-form__item-extra) {
    overflow-wrap: break-word;
}
.field-with-title :deep(.t-cell) {
    display: grid;
    grid-template-columns: fit-content(58%) minmax(0, 1fr);
    column-gap: var(--td-spacer-2, 16px);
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
    grid-area: 2 / 1 / 3 / -1;
    overflow-wrap: break-word;
}
.field-with-title :deep(label) {
    cursor: text;
}
:deep(.field-label-compact) {
    display: none;
}
@container (width < 13em) {
    :deep(.field-label-full) {
        display: none;
    }
    :deep(.field-label-compact) {
        display: inline;
    }
}
</style>

<style>
.t-form .reference-field.t-form__item {
    padding: 0;
}
.t-form .reference-field.t-form__item::after {
    display: none;
}
.reference-field .t-form__label:has(label:empty) {
    display: none;
}
.reference-field .t-form__controls,
.reference-field .t-form__controls-content {
    min-width: 0;
    width: 100%;
}
.reference-field .t-form__item-tips {
    padding: 0 var(--td-cell-horizontal-padding, 16px) var(--td-spacer, 8px);
    text-align: start;
    overflow-wrap: anywhere;
}
.reference-field .t-form__item-extra {
    text-align: start;
    line-height: normal;
}
.reference-input.t-input {
    width: 100%;
    min-width: 0;
    --td-input-vertical-padding: 0;
    --td-input-horizontal-padding: 0;
}
.reference-input .t-input__control:not(:focus),
input.reference-input:not(:focus) {
    text-overflow: ellipsis;
}
input.reference-input {
    width: 100%;
    min-width: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--td-text-color-primary);
    /* TDesign Input's inner control inherits its native form-control family. */
    font: var(--td-font-body-large);
    font-family: revert;
    text-align: right;
}
/* Input 1.17.2 emits an empty prefix and label even when neither prop is set. */
.reference-input .t-input__wrap--prefix:has(> .t-input__label:only-child:empty) {
    display: none;
}

/* Native Form suppresses padding on descendant Cells. The Card Cell owns it here. */
.t-form .reference-field .t-cell {
    padding: var(--td-cell-vertical-padding, 16px) var(--td-cell-horizontal-padding, 16px);
}
.reference-field-row:not(:last-child) .t-cell:not(.t-cell--borderless)::after,
.reference-field:not(:last-child) .t-cell:not(.t-cell--borderless)::after {
    display: block;
}
.t-cell-group--card > .reference-field,
.t-cell-group--card > .reference-field-row {
    background: var(--td-bg-color-container);
}
</style>
