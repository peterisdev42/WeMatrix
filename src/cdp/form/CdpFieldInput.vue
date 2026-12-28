<template>
    <!-- TDesign 1.17.2 always inserts a pointer-only eye in password mode. -->
    <div v-keyboard-focus v-if="kind === 'password'" class="cdp-keyboard-focus cdp-field-input cdp-field-input--password" :class="{ 'cdp-field-input--dialog': dialog }">
        <input :id="id" :name="name" :aria-label="label" :type="revealed && canReveal ? 'text' : 'password'" :value="value" :maxlength="maxLength" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :autofocus="autofocus" @input="passwordInput" @compositionend="passwordInput" @blur="emit('blur')" />
        <button v-if="canReveal" type="button" :aria-label="revealed ? t('cdp.hidePassword') : revealLabel ?? t('cdp.showPassword')" :aria-pressed="revealed" @click="revealed = !revealed">
            <component :is="revealed ? icons['browse-off'] : icons.browse" aria-hidden="true" />
        </button>
    </div>
    <Input v-else v-keyboard-focus ref="native" class="cdp-keyboard-focus cdp-field-input" :class="{ 'cdp-field-input--dialog': dialog }" :name="name" :type="kind" :inputmode="kind === 'number' ? 'decimal' : undefined" :value="value" :maxlength="maxLength" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :autofocus="autofocus" :suffix-icon="suffixIcon" :align="dialog ? 'left' : 'right'" borderless @change="emit('change', $event)" @blur="emit('blur')" />
</template>

<script setup lang="ts">
import { computed, ref, watch, watchPostEffect } from 'vue'
import type { TdInputProps } from 'tdesign-mobile-vue/es/input/type'
import { Input } from 'tdesign-mobile-vue'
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
    gap: 8px;
}
.cdp-field-input--password input {
    flex: 1;
    min-width: 0;
    border: 0;
    padding: 0;
    background: transparent;
    color: inherit;
    font: var(--td-font-body-large);
    text-align: end;
}
.cdp-field-input--password button {
    background: transparent;
    color: inherit;
    border: 0;
    display: grid;
    place-items: center;
    min-width: 32px;
    min-height: 32px;
}
.cdp-field-input--dialog :deep(input) {
    min-block-size: 32px;
    margin: 0;
    text-align: start;
}
.cdp-field-input--dialog.cdp-field-input--password input {
    color: var(--td-text-color-primary);
}
.cdp-field-input--dialog.cdp-field-input--password input:disabled {
    color: var(--td-text-color-disabled);
}
.cdp-field-input :deep(.t-input__wrap--prefix:has(> .t-input__label:only-child:empty)) {
    display: none;
}
.cdp-field-input :deep(input:not(:focus)) {
    text-overflow: ellipsis;
}
</style>
