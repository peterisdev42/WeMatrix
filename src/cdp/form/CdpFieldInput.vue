<template>
    <!-- TDesign 1.17.2 always inserts a pointer-only eye in password mode. -->
    <div v-if="kind === 'password'" class="cdp-field-input cdp-field-input--password" :class="{ 'cdp-field-input--dialog': dialog }">
        <input :id="id" :name="name" :aria-label="label" :type="revealed && canReveal ? 'text' : 'password'" :value="value" :maxlength="maxLength" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :autofocus="autofocus" @input="passwordInput" @compositionend="passwordInput" />
        <button v-if="canReveal" type="button" :aria-label="runtime.adapters.value.translate('cdp.showPassword')" :aria-pressed="revealed" @click="revealed = !revealed">
            <component :is="revealed ? icons['browse-off'] : icons.browse" aria-hidden="true" />
        </button>
    </div>
    <Input v-else ref="native" class="cdp-field-input" :class="{ 'cdp-field-input--dialog': dialog }" :name="name" :type="kind" :inputmode="kind === 'number' ? 'decimal' : undefined" :value="value" :maxlength="maxLength" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :autofocus="autofocus" borderless @change="emit('change', $event)" />
</template>

<script setup lang="ts">
import { computed, ref, watch, watchPostEffect } from 'vue'
import { Input } from 'tdesign-mobile-vue'
import { icons } from '@/icons'
import { useRuntime } from '../runtime/context'

const props = defineProps<{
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
    autofocus?: boolean
}>()
const emit = defineEmits<{ change: [value: string | number] }>()
const runtime = useRuntime()
const revealed = ref(false)
const canReveal = computed(() => !!props.allowReveal && !props.disabled && !props.readonly)
watch(canReveal, (allowed) => {
    if (!allowed) revealed.value = false
})
function passwordInput(event: Event) {
    if (event instanceof InputEvent && (event.isComposing || event.inputType === 'insertCompositionText')) return
    if (event.target instanceof HTMLInputElement) emit('change', event.target.value)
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
    font: inherit;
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
    font: var(--td-font-body-large);
    text-align: start;
}
.cdp-field-input--dialog.cdp-field-input--password input {
    color: var(--td-text-color-primary);
}
.cdp-field-input--dialog.cdp-field-input--password input:disabled {
    color: var(--td-text-color-disabled);
}
</style>
