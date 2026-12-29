<template>
    <!-- TDesign 1.17.2 always inserts a pointer-only eye in password mode. -->
    <div v-keyboard-focus v-if="kind === 'password'" class="cdp-keyboard-focus cdp-field-input cdp-field-input--password" :class="{ 'cdp-field-input--dialog': dialog }">
        <input :id="id" :name="name" :aria-label="label" :type="revealed && canReveal ? 'text' : 'password'" :value="value" :maxlength="maxLength" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :autofocus="autofocus" @input="passwordInput" @compositionend="passwordInput" @blur="emit('blur')" />
        <Button v-if="canReveal" type="button" shape="square" variant="text" class="cdp-password-eye" :icon="eye" @mousedown.prevent :aria-label="revealed ? t('cdp.hidePassword') : revealLabel ?? t('cdp.showPassword')" :aria-pressed="revealed" @click="revealed = !revealed" />
    </div>
    <Input v-else v-keyboard-focus ref="native" class="cdp-keyboard-focus cdp-field-input" :class="{ 'cdp-field-input--dialog': dialog }" :name="name" :type="kind" :inputmode="kind === 'number' ? 'decimal' : undefined" :value="value" :maxlength="maxLength" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :autofocus="autofocus" :suffix-icon="suffixIcon" :align="dialog ? 'left' : 'right'" borderless @change="emit('change', $event)" @blur="emit('blur')" />
</template>

<script setup lang="ts">
import { computed, h, ref, watch, watchPostEffect } from 'vue'
import type { TdInputProps } from 'tdesign-mobile-vue/es/input/type'
import { Button, Input } from 'tdesign-mobile-vue'
import { icons } from '@/icons'
import { vKeyboardFocus } from '../components/keyboard-focus'
import { t } from '@/i18n'

const props = withDefaults(defineProps<{
    id?: string
    name?: string
    label: string
    kind: 'text' | 'number' | 'password'
    value: string | number
    dialog?: boolean
    maxLength?: number
    placeholder?: string
    disabled?: boolean
    readonly?: boolean
    allowReveal?: boolean
    revealLabel?: string
    autofocus?: boolean
    suffixIcon?: TdInputProps['suffixIcon']
}>(), { allowReveal: true })
const emit = defineEmits<{ change: [value: string | number]; blur: [] }>()
const revealed = ref(false)
const eye = () => h(revealed.value ? icons['browse-off'] : icons.browse, { 'aria-hidden': 'true' })
const canReveal = computed(() => props.allowReveal !== false && !props.disabled && !props.readonly)
watch(canReveal, (allowed) => {
    if (!allowed) revealed.value = false
})
let lastPasswordValue = String(props.value)
watch(() => props.value, (value) => { lastPasswordValue = String(value) })

function passwordInput(event: Event) {
    if (event instanceof InputEvent && (event.isComposing || event.inputType === 'insertCompositionText')) return
    if (!(event.target instanceof HTMLInputElement) || event.target.value === lastPasswordValue) return
    lastPasswordValue = event.target.value
    emit('change', lastPasswordValue)
}
const native = ref<InstanceType<typeof Input>>()
watchPostEffect(() => {
    const input = native.value?.$el.querySelector('input') as HTMLInputElement | null | undefined
    if (!input) return
    input.setAttribute('aria-label', props.label)
    if (props.id) input.id = props.id
})
</script>

<style scoped>
:global(.t-form .t-form__item.cdp-dialog-field) {
    padding: 0;
}
:global(.cdp-dialog-field .t-form__label) {
    display: none;
}
:global(.t-form .cdp-dialog-field .t-cell) {
    padding: var(--td-spacer, 8px) var(--td-cell-horizontal-padding, 16px);
}
.cdp-field-input {
    width: 100%;
    min-width: 0;
    --td-input-bg-color: transparent;
    --td-input-horizontal-padding: 0px;
    --td-input-vertical-padding: 0px;
}
.cdp-field-input--password {
    display: flex;
    align-items: center;
    gap: var(--td-spacer, 8px);
    --cdp-password-target: var(--cdp-field-touch-target, 44px);
}
.cdp-field-input--password:not(.cdp-field-input--dialog) {
    min-block-size: var(--cdp-password-target);
}
.cdp-field-input--password input {
    flex: 1;
    min-width: 0;
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--td-input-default-text-color, var(--td-text-color-primary));
    font-family: revert;
    font-size: var(--td-font-size-body-large, 16px);
    line-height: var(--td-line-height-body-large, 24px);
    text-align: end;
}
.cdp-field-input--password .cdp-password-eye {
    flex: none;
    min-inline-size: var(--cdp-password-target);
    min-block-size: var(--cdp-password-target);
    padding: 0;
    color: var(--td-input-suffix-icon-color, var(--td-text-color-placeholder));
    --td-button-medium-icon-size: 24px;
}
.cdp-field-input--dialog :deep(input) {
    min-block-size: 32px;
    margin: 0;
    text-align: start;
}
.cdp-field-input--password input:disabled {
    color: var(--td-input-disabled-text-color, var(--td-text-color-disabled));
}
.cdp-field-input :deep(.t-input__wrap--prefix:has(> .t-input__label:only-child:empty)) {
    display: none;
}
.cdp-field-input :deep(.t-input__control) {
    font-family: revert;
}
.cdp-field-input :deep(input:not(:focus)) {
    text-overflow: ellipsis;
}
</style>
