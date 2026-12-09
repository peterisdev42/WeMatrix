<template>
    <t-action-sheet v-if="presentation === 'sheet'" :visible="visible" :description="error ? label + ' · ' + error : label" :items="sheetItems" :popup-props="sheetPopup" align="left" :cancel-text="$t('common.cancel')" @selected="chooseSheet" @update:visible="!$event && emit('close')" />
    <t-popup v-else :id="popupId" :visible="visible" role="dialog" aria-modal="true" :aria-label="label" placement="bottom" destroy-on-close @opened="focusPicker" @keydown="handleKey" @update:visible="!$event && emit('close')">
        <div ref="wheel" role="group" tabindex="0" :aria-label="pickerLabel" @pointerup="pickWithPointer" @keydown.up.prevent="step(-1)" @keydown.down.prevent="step(1)" @keydown.enter.prevent="choose(currentPick)">
            <t-picker :title="label" :columns="[pickerOptions]" :value="pickerValue" :cancel-btn="$t('common.cancel')" :confirm-btn="$t('common.confirm')" @pick="recordPick" @confirm="choosePicker" @cancel="emit('close')" />
            <InlineFeedback :message="error" />
        </div>
    </t-popup>
</template>

<script setup lang="ts">
import { computed, h, onMounted, shallowRef, useId, useTemplateRef, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import InlineFeedback from './InlineFeedback.vue'
import { pickWithPointer } from './settings-picker'

type ChoiceValue = string | number
type Option = { value: ChoiceValue; label: string; disabled?: boolean }

const props = defineProps<{ label: string; presentation: 'sheet' | 'picker'; visible: boolean; value?: ChoiceValue; options: readonly Option[]; requireSelection?: boolean; error?: string }>()
const emit = defineEmits<{ close: []; select: [value: ChoiceValue] }>()

const popupId = useId()
const wheel = useTemplateRef<HTMLElement>('wheel')
const keyboardPick = shallowRef<ChoiceValue>()
const currentPick = shallowRef<ChoiceValue>()
const sheetPopup = computed(() => ({
    id: popupId,
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': props.label,
    onOpened: focusSheet,
    onKeydown: handleKey,
}))
onMounted(() => {
    if (props.visible && props.presentation === 'sheet') requestAnimationFrame(focusSheet)
})
watch(
    wheel,
    (element) => {
        if (element) requestAnimationFrame(focusPicker)
    },
    { flush: 'post' },
)
watch(
    () => [props.visible, props.value],
    () => {
        keyboardPick.value = undefined
        currentPick.value = props.options.find((option) => option.value === props.value && !option.disabled)?.value ?? (props.requireSelection ? undefined : props.options.find((option) => !option.disabled)?.value)
    },
    { immediate: true },
)

const sheetItems = computed(() =>
    props.options.map(({ label, value, disabled }) => ({
        label,
        disabled,
        suffixIcon: props.value === value ? () => h(AppIcon, { name: 'check' }) : undefined,
    })),
)
const pickerOptions = computed(() => [...props.options])
const pickerValue = computed(() => {
    const value = keyboardPick.value ?? props.value
    return value === undefined ? [] : [value]
})
const pickerLabel = computed(() => {
    const selected = props.options.find((option) => option.value === currentPick.value)
    return selected ? `${props.label} · ${selected.label}` : props.label
})

function focusSheet() {
    const popup = document.getElementById(popupId)
    if (props.visible && popup && !popup.contains(document.activeElement)) popup.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus()
}

function focusPicker() {
    const element = wheel.value
    if (props.visible && element && !element.contains(document.activeElement)) element.focus()
}

function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
        event.preventDefault()
        emit('close')
        return
    }
    if (event.key !== 'Tab' || !(event.currentTarget instanceof HTMLElement)) return
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]'))
    const edge = event.shiftKey ? controls[0] : controls.at(-1)
    if (document.activeElement !== edge) return
    event.preventDefault()
    const target = event.shiftKey ? controls.at(-1) : controls[0]
    target?.focus()
}

function recordPick([value]: ChoiceValue[]) {
    currentPick.value = value
}

function step(direction: -1 | 1) {
    const options = props.options.filter((option) => !option.disabled)
    const index = options.findIndex((option) => option.value === currentPick.value)
    const next = index < 0 && direction < 0 ? options.at(-1) : options[index + direction]
    if (next) {
        keyboardPick.value = next.value
        currentPick.value = next.value
    }
}

function chooseSheet(_item: unknown, index: number) {
    choose(props.options[index]?.value)
}

function choosePicker([value]: ChoiceValue[]) {
    if (!props.requireSelection || currentPick.value === value) choose(value)
}

function choose(value: ChoiceValue | undefined) {
    const option = props.options.find((option) => option.value === value)
    if (option && !option.disabled) emit('select', option.value)
}
</script>
