<script setup lang="ts">
import { computed, onUpdated, ref, useTemplateRef, watch } from 'vue'
import type { PickerValue } from 'tdesign-mobile-vue'
import { activate } from './navigation'
import { record } from './adapter'
import { labels, t } from './text'

const props = defineProps<{
    visible: boolean
    initial: string
    options: Array<{ value: string; label: string; disabled?: boolean }>
    busy?: boolean
}>()
const emit = defineEmits<{ cancel: []; confirm: [string] }>()
const picked = ref<string>()
const submitted = ref<{ value: string; options: typeof props.options }>()
const body = useTemplateRef<HTMLElement>('body')
const confirmControl = ref<HTMLElement>()
const noSelection = '__choose_interval__'
const title = t('提醒间隔', 'Reminder interval')
const pending = computed(() => Boolean(props.busy && submitted.value))
const available = computed(() => (pending.value ? submitted.value!.options : props.options).filter((option) => !option.disabled))
const selected = computed(() => available.value.find((option) => option.value === (pending.value ? submitted.value?.value : picked.value)))
const columns = computed(() => [selected.value ? (pending.value ? submitted.value!.options : props.options) : [{ value: noSelection, label: t('请选择', 'Choose an interval') }, ...props.options]])
const wheelValue = computed(() => [selected.value?.value ?? noSelection])

watch(
    () => props.visible,
    (visible) => {
        if (visible) picked.value = props.initial
        else submitted.value = undefined
    },
    { immediate: true },
)

function pick(value: PickerValue[]) {
    if (pending.value) return
    picked.value = String(value[0])
    record('interval.pick', [picked.value])
}
function confirm() {
    if (pending.value || !selected.value) return
    const value = selected.value.value
    submitted.value = { value, options: props.options }
    confirmControl.value?.focus({ preventScroll: true })
    record('interval.confirm', value)
    emit('confirm', value)
}
function enhanceToolbar() {
    for (const selector of ['.t-picker__cancel', '.t-picker__confirm']) {
        const button = body.value?.querySelector<HTMLElement>(selector)
        if (!button) continue
        button.tabIndex = 0
        button.setAttribute('role', 'button')
        button.setAttribute('aria-disabled', String(pending.value))
        button.onkeydown = activate
        if (selector === '.t-picker__confirm') {
            confirmControl.value = button
            button.setAttribute('aria-busy', String(pending.value))
        }
    }
    const wheel = body.value?.querySelector<HTMLElement>('.t-picker__main')
    if (wheel) wheel.inert = pending.value
}
function opened() {
    enhanceToolbar()
    body.value?.focus({ preventScroll: true })
}
function blockWhilePending(event: MouseEvent) {
    if (!pending.value) return
    event.preventDefault()
    event.stopPropagation()
}
function wheelKey(event: KeyboardEvent) {
    if (event.target !== body.value || pending.value) return
    const index = available.value.findIndex((option) => option.value === picked.value)
    if (event.key === 'Enter') {
        event.preventDefault()
        confirm()
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        const next = available.value[Math.max(0, Math.min(available.value.length - 1, index + (event.key === 'ArrowUp' ? -1 : 1)))]
        if (next) pick([next.value])
    }
}
onUpdated(enhanceToolbar)
</script>

<template>
    <t-popup :visible="visible" placement="bottom" class="reference-layer" destroy-on-close :close-on-overlay-click="!pending" @close="!pending && emit('cancel')" @opened="opened">
        <div ref="body" class="interval-picker" tabindex="0" role="dialog" aria-modal="true" :aria-label="title" :aria-description="selected?.label" @keydown="wheelKey" @pointerdown.capture="blockWhilePending" @click.capture="blockWhilePending">
            <t-picker :value="wheelValue" :columns="columns" :title="title" :cancel-btn="labels.cancel" :confirm-btn="selected ? labels.confirm : false" @pick="pick" @cancel="!pending && emit('cancel')" @confirm="confirm" />
            <Teleport v-if="pending && confirmControl?.isConnected" :to="confirmControl">
                <t-loading size="16px" class="picker-pending" />
            </Teleport>
            <p v-if="!selected" class="picker-hint">{{ t('原选项已不可用，请重新选择。', 'The previous option is unavailable. Choose another.') }}</p>
        </div>
    </t-popup>
</template>

<style scoped>
.interval-picker {
    container-type: inline-size;
    font-size: var(--td-font-size-body-large, 16px);
}
.interval-picker :deep(.t-picker__confirm) {
    display: flex;
    align-items: center;
    gap: 4px;
}
.interval-picker :deep([aria-disabled='true']) {
    color: var(--td-text-color-secondary);
}
@container (width < 13em) {
    .interval-picker :deep(.t-picker__toolbar) {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        height: auto;
        padding-block: var(--td-spacer, 8px);
        row-gap: var(--td-spacer, 8px);
    }
    .interval-picker :deep(.t-picker__title) {
        grid-area: 1 / 1 / 2 / -1;
        white-space: normal;
        text-align: center;
    }
    .interval-picker :deep(.t-picker__confirm) {
        justify-self: end;
    }
}
.picker-hint {
    margin: 0;
    text-align: center;
    padding: var(--td-spacer, 8px) var(--td-spacer-2, 16px);
}
</style>
