<template>
    <ActionSheet v-if="config.kind === 'action-sheet'" :visible="visible" :description="error || title" :items="sheetItems" :cancel-text="t('cdp.cancel')" @selected="(_item, index) => options[index] && !resolveValue(options[index].disabled ?? false) && commit(options[index].value)" @cancel="cancel" @close="cancel" />
    <Cascader v-else-if="config.kind === 'cascader'" :visible="visible" :title="nativeTitle" :value="selection.at(-1)" :options="treeNative" @change="(_value, path) => cascadeChange(path)" @close="(trigger) => trigger !== 'finish' && cancel()" />
    <Calendar v-else-if="config.kind === 'calendar' || config.kind === 'date-range'" :visible="visible" :title="nativeTitle" :min-date="config.minDate" :max-date="config.maxDate" :type="config.kind === 'calendar' ? 'single' : 'range'" :value="date" :confirm-btn="{ content: t('cdp.confirm'), loading: pending, disabled: pending }" @confirm="calendarConfirm" @close="(trigger) => trigger !== 'confirm-btn' && trigger !== 'auto-close' && cancel()" />
    <Popup v-else :visible="visible" placement="bottom" :close-on-overlay-click="!pending" @opened="focusPanel" @update:visible="(visible) => !visible && cancel()">
        <section ref="content" class="cdp-selector" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1" @keydown="keyboard" @pointerup="pointerUp" @pointerdown="colorPointer" @pointermove="colorPointer" @pointercancel="colorPointer">
            <h2 v-if="withButtons">{{ title }}</h2>
            <Picker v-if="config.kind === 'picker' || config.kind === 'duration'" :title="title" :columns="columns.map((column) => column.map(present))" :value="selection" :cancel-btn="t('cdp.cancel')" :confirm-btn="t('cdp.confirm')" @confirm="pickerConfirm" @cancel="cancel" />
            <RadioGroup
                v-else-if="config.kind === 'radio-group'"
                :value="selectedKey"
                :disabled="pending"
                @change="
                    (key) => {
                        draft = findOption(options, key)?.value
                    }
                "
            >
                <Radio v-for="option in options" :key="option.id" :label="resolveValue(option.label)" :disabled="resolveValue(option.disabled ?? false)" :value="encode(option.value)" />
            </RadioGroup>
            <CheckboxGroup v-else-if="config.kind === 'checkbox-group'" :value="selection" :disabled="pending" @change="selectionChange">
                <Checkbox v-for="option in options" :key="option.id" :label="resolveValue(option.label)" :disabled="resolveValue(option.disabled ?? false)" :value="encode(option.value)" role="checkbox" :aria-label="resolveValue(option.label)" :aria-checked="selection.includes(encode(option.value))" :aria-disabled="pending || resolveValue(option.disabled ?? false)" :tabindex="pending || resolveValue(option.disabled ?? false) ? -1 : 0" />
            </CheckboxGroup>
            <TreeSelect v-else-if="config.kind === 'tree-select'" :options="treeNative" :value="selection" @change="treeChange" />
            <ColorPicker
                v-else-if="config.kind === 'color-picker'"
                :value="typeof draft === 'string' ? draft : undefined"
                @change="
                    (value) => {
                        draft = value
                    }
                "
            />
            <CdpDateTime v-else :kind="config.kind" :value="typeof draft === 'string' ? draft : undefined" :title="title" :start="config.start" :end="config.end" :confirm-label="t('cdp.confirm')" :cancel-label="t('cdp.cancel')" @confirm="commit" @cancel="cancel" />
            <p v-if="error" role="alert">{{ error }}</p>
            <div v-if="withButtons" class="cdp-selector__buttons">
                <Button variant="outline" :disabled="pending" @click="cancel">{{ t('cdp.cancel') }}</Button>
                <Button theme="primary" :disabled="pending" :loading="pending" @click="confirmSelection">{{ t('cdp.confirm') }}</Button>
            </div>
        </section>
    </Popup>
    <p v-if="error && (config.kind === 'calendar' || config.kind === 'date-range' || config.kind === 'cascader')" role="alert">{{ error }}</p>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onUpdated, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ActionSheet, Button, Calendar, Cascader, Checkbox, CheckboxGroup, ColorPicker, Picker, Popup, Radio, RadioGroup, TreeSelect } from 'tdesign-mobile-vue'
import { CheckIcon } from 'tdesign-icons-vue-next'
import type { CalendarValue } from 'tdesign-mobile-vue/es/calendar/type'
import type { TreeOptionData } from 'tdesign-mobile-vue/es/common'
import type { TreeSelectValue } from 'tdesign-mobile-vue/es/tree-select/type'
import type { Scalar } from '../core/values'
import { resolveValue } from '../core/values'
import type { FormFieldConfig } from '../form/types'
import { useRuntime } from '../runtime/context'
import { encode, findOption, present, treeOptions, treePath } from './choices'
import { isDateRange, isNumber, isScalar, isSelection } from './models'
import type { EditorValue } from './models'
import type { WidgetConfig } from './types'
import CdpDateTime from './CdpDateTime'
import { enhanceNativeButtons, forwardNativePointer, nativeButtonKey, nativePickerPointer } from './native-events'

type Shared = 'radio-group' | 'checkbox-group' | 'picker' | 'tree-select' | 'cascader' | 'calendar' | 'date-range' | 'color-picker' | 'date-picker' | 'time-picker' | 'datetime-picker'
export type SelectorWidget = WidgetConfig<Shared | 'action-sheet' | 'duration'>
export type SelectorField = FormFieldConfig<Shared>
const props = withDefaults(defineProps<{ config: SelectorWidget | SelectorField; label: string; value: unknown; pending?: boolean; error?: string; visible?: boolean }>(), { visible: true })
const emit = defineEmits<{ commit: [value: EditorValue]; cancel: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const draft = shallowRef<unknown>(props.value)
const title = computed(() => ('title' in props.config && props.config.title ? resolveValue(props.config.title) : props.label))
const content = useTemplateRef<HTMLElement>('content')
const nativePanel = shallowRef<HTMLElement | null>(null)
const panel = computed(() => content.value ?? nativePanel.value)
function findNativePanel(node: unknown) {
    nativePanel.value = node instanceof HTMLElement ? node.closest('.t-calendar, .t-cascader') : null
}
function nativeTitle() {
    return h('span', { ref: findNativePanel }, title.value)
}
watch(
    [nativePanel, () => props.visible, title],
    ([element, visible, name], _old, onCleanup) => {
        if (!element || !visible) return
        element.setAttribute('role', 'dialog')
        element.setAttribute('aria-modal', 'true')
        element.setAttribute('aria-label', name)
        element.tabIndex = -1
        enhanceNativeButtons(element)
        element.addEventListener('keydown', keyboard)
        element.addEventListener('click', refreshAccessibility)
        const focusFrame = requestAnimationFrame(focusPanel)
        onCleanup(() => {
            cancelAnimationFrame(focusFrame)
            element.removeEventListener('keydown', keyboard)
            element.removeEventListener('click', refreshAccessibility)
        })
    },
    { flush: 'post' },
)
watch(
    () => props.visible,
    (visible) => {
        if (visible) draft.value = props.value
    },
)

const options = computed(() => {
    const config = props.config
    return config.kind === 'action-sheet' || config.kind === 'radio-group' || config.kind === 'checkbox-group' ? resolveValue(config.options) : []
})
const sheetItems = computed(() =>
    options.value.map((option) => ({
        label: resolveValue(option.label),
        disabled: props.pending || resolveValue(option.disabled ?? false),
        suffixIcon: option.value === props.value ? () => h(CheckIcon, { 'aria-hidden': 'true' }) : undefined,
    })),
)
const tree = computed(() => {
    const config = props.config
    return config.kind === 'cascader' || config.kind === 'tree-select' ? resolveValue(config.options) : []
})
const treeNative = computed(() => treeOptions(tree.value))
const columns = computed(() => {
    const config = props.config
    if (config.kind === 'picker') return resolveValue(config.columns)
    if (config.kind === 'duration') return [config.amounts.map((amount) => ({ id: String(amount), value: amount, label: String(amount) })), config.units.map(({ id, label }) => ({ id, value: id, label }))]
    return []
})

const dateString = (value: Date) => [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-')

function parseDate(text: string) {
    const [year, month, day] = text.split('-').map(Number)
    if (!year || !month || !day) return
    const value = new Date(year, month - 1, day)
    return dateString(value) === text ? value : undefined
}

const date = computed(() => {
    const value = draft.value
    if (typeof value === 'string') return parseDate(value)
    if (isDateRange(value)) {
        const start = parseDate(value.start)
        const end = parseDate(value.end)
        if (start && end) return [start, end]
    }
    return undefined
})

const selection = computed(() => {
    if (props.config.kind === 'duration' && isNumber(draft.value)) {
        const duration = draft.value
        const unit = props.config.units.find(({ milliseconds }) => props.config.kind === 'duration' && props.config.amounts.includes(duration / milliseconds))
        if (unit) return [encode(duration / unit.milliseconds), encode(unit.id)]
    }
    return isSelection(draft.value) ? draft.value.map(encode) : []
})

function cancel() {
    if (!props.pending) emit('cancel')
}

function commit(value: EditorValue) {
    if (!props.pending) emit('commit', value)
}

function selectionChange(keys: unknown) {
    if (!Array.isArray(keys)) return
    const values: Scalar[] = []
    for (const key of keys) {
        const value = findOption(options.value, key)?.value
        if (value === undefined) return
        values.push(value)
    }
    draft.value = values
}

function treeChange(selected: TreeSelectValue) {
    if (!Array.isArray(selected)) return
    const path = treePath(tree.value, selected)
    if (path) draft.value = path
}

function cascadeChange(selected: TreeOptionData[]) {
    const path = treePath(
        tree.value,
        selected.map((option) => option.value),
    )
    if (path) commit(path)
}

function confirmSelection() {
    const value = draft.value
    switch (props.config.kind) {
        case 'radio-group':
            if (isScalar(value)) commit(value)
            break
        case 'checkbox-group':
        case 'tree-select':
            if (isSelection(value)) commit(value)
            break
        case 'color-picker':
            if (typeof value === 'string') commit(value)
            break
    }
}

function pickerConfirm(keys: Array<string | number>) {
    if (keys.length !== columns.value.length) return
    const values: Scalar[] = []
    for (let i = 0; i < keys.length; i++) {
        const column = columns.value[i]
        const value = column && findOption(column, keys[i])?.value
        if (value === undefined) return
        values.push(value)
    }
    const config = props.config
    if (config.kind !== 'duration') {
        commit(values)
        return
    }
    const [amount, unitId] = values
    const unit = config.units.find(({ id }) => id === unitId)
    if (isNumber(amount) && unit) commit(amount * unit.milliseconds)
}

function calendarConfirm(value: CalendarValue) {
    if (Array.isArray(value)) {
        const [left, right] = value
        if (left !== undefined && right !== undefined) commit({ start: dateString(new Date(left)), end: dateString(new Date(right)) })
    } else {
        commit(dateString(new Date(value)))
    }
}

const selectedKey = computed(() => (isScalar(draft.value) ? encode(draft.value) : undefined))
const withButtons = computed(() => ['radio-group', 'checkbox-group', 'tree-select', 'color-picker'].includes(props.config.kind))

function colorPointer(event: PointerEvent) {
    if (props.config.kind === 'color-picker' && !props.pending) {
        forwardNativePointer(event, '.t-color-picker__saturation, .t-color-picker__slider')
    }
}
function pointerUp(event: PointerEvent) {
    if (!props.pending) nativePickerPointer(event)
    colorPointer(event)
}
function keyboard(event: KeyboardEvent) {
    if (!props.pending) nativeButtonKey(event)
    if (event.key === 'Escape') {
        event.preventDefault()
        cancel()
    }
    if (event.key !== 'Tab' || !panel.value) return
    const focusable = [...panel.value.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]')]
    const first = focusable[0]
    const last = focusable.at(-1)
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
    }
}

function enhance() {
    if (panel.value) enhanceNativeButtons(panel.value)
}
function refreshAccessibility() {
    void nextTick(enhance)
}
function focusPanel() {
    const element = panel.value
    if (props.visible && element && !element.contains(document.activeElement)) element.focus()
}
onMounted(enhance)
onUpdated(enhance)
</script>

<style scoped>
.cdp-selector {
    padding-bottom: var(--safe-bottom, env(safe-area-inset-bottom));
}
.cdp-selector h2,
.cdp-selector p {
    margin: 12px 16px;
}
.cdp-selector__buttons {
    display: flex;
    justify-content: end;
    gap: 8px;
    padding: 12px 16px;
}
</style>
