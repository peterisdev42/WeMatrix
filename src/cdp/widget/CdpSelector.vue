<template>
    <ActionSheet v-if="config.kind === 'action-sheet'" :visible="visible" :description="title" :items="sheetItems" :show-cancel="!pending" :cancel-text="t('cdp.cancel')" @selected="(_item, index) => selectSheet(index)" @cancel="cancel" @close="closeSheet" />
    <Cascader v-else-if="config.kind === 'cascader'" :visible="visible" :title="nativeTitle" :value="selection.at(-1)" :options="treeNative" @change="(_value, path) => cascadeChange(path)" @close="(trigger) => trigger !== 'finish' && cancel()" />
    <template v-else-if="config.kind === 'calendar' || config.kind === 'date-range'">
        <Calendar v-if="visible" :visible="visible" :title="nativeTitle" :min-date="config.minDate" :max-date="config.maxDate" :type="config.kind === 'calendar' ? 'single' : 'range'" :value="date" :format="formatCalendarDay" :confirm-btn="{ content: t('cdp.confirm'), loading: pending, disabled: pending || (!date && !calendarHasSelection) }" @select="selectCalendarDay" @confirm="calendarConfirm" @close="(trigger) => trigger !== 'confirm-btn' && trigger !== 'auto-close' && cancel()" />
    </template>
    <Popup v-else :visible="visible" placement="bottom" :close-on-overlay-click="!pending" @opened="focusPanel" @update:visible="(visible) => !visible && cancel()">
        <section ref="content" class="cdp-selector" :class="{ 'cdp-selector--pending': pending, 'cdp-selector--choices': config.kind === 'radio-group' || config.kind === 'checkbox-group' }" role="dialog" aria-modal="true" :aria-label="title" :aria-busy="pending || undefined" tabindex="-1" @keydown="keyboard" @pointerup="pointerUp" @pointerdown="colorPointer" @pointermove="colorPointer" @pointercancel="colorPointer">
            <h2 v-if="withButtons">{{ title }}</h2>
            <Picker v-if="config.kind === 'picker' || config.kind === 'duration'" :title="title" :columns="wheelColumns" :value="wheelSelection" @pick="rememberPick" :cancel-btn="t('cdp.cancel')" :confirm-btn="t('cdp.confirm')" @confirm="pickerConfirm" @cancel="cancel" />
            <TreeSelect v-else-if="config.kind === 'tree-select'" :options="treeNative" :value="selection" @change="treeChange" />
            <ColorPicker
                v-else-if="config.kind === 'color-picker'"
                :value="typeof draft === 'string' ? draft : undefined"
                :swatch-colors="config.swatchColors === null ? [] : config.swatchColors?.slice()"
                @change="
                    (value) => {
                        draft = value
                    }
                "
            />
            <template v-else-if="config.kind === 'radio-group' || config.kind === 'checkbox-group'">
                <CdpChoiceGroup v-if="visible" :multiple="config.kind === 'checkbox-group'" :label="title" :options="choiceOptions" :value="draft" :disabled="pending" @change="draft = $event" />
            </template>
            <CdpDateTime v-else :kind="config.kind" :value="typeof draft === 'string' ? draft : undefined" :title="title" :start="config.start" :end="config.end" :confirm-label="t('cdp.confirm')" :cancel-label="t('cdp.cancel')" @confirm="commit" @cancel="cancel" />
            <div v-if="withButtons" class="cdp-selector__buttons">
                <Button size="large" variant="text" :disabled="pending" :content="t('cdp.cancel')" @click="cancel" />
                <Button size="large" theme="primary" variant="text" :disabled="pending || !choiceValid" :loading="pending" :content="t('cdp.confirm')" @click="confirmSelection" />
            </div>
        </section>
    </Popup>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onUpdated, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ActionSheet, Button, Calendar, Cascader, ColorPicker, Picker, Popup, TreeSelect } from 'tdesign-mobile-vue'
import { CheckIcon, LoadingIcon } from 'tdesign-icons-vue-next'
import type { CalendarValue, TDate } from 'tdesign-mobile-vue/es/calendar/type'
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
import CdpChoiceGroup from './CdpChoiceGroup.vue'
import { enhanceNativeButtons, forwardNativePointer, isActionSheetSelection, nativeButtonKey, nativePickerPointer, wrapOverlayFocus } from './native-events'

type Shared = 'radio-group' | 'checkbox-group' | 'picker' | 'tree-select' | 'cascader' | 'calendar' | 'date-range' | 'color-picker' | 'date-picker' | 'time-picker' | 'datetime-picker'
export type SelectorWidget = WidgetConfig<Shared | 'action-sheet' | 'duration'>
export type SelectorField = FormFieldConfig<Shared>
const props = withDefaults(defineProps<{ config: SelectorWidget | SelectorField; label: string; value: unknown; pending?: boolean; visible?: boolean }>(), { visible: true })
const emit = defineEmits<{ commit: [value: EditorValue]; cancel: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const draft = shallowRef<unknown>(props.value)
const sheetDraft = shallowRef<Scalar>()
const calendarHasSelection = shallowRef(false)
const calendarSelectedByUser = shallowRef(false)
const title = computed(() => ('title' in props.config && props.config.title ? resolveValue(props.config.title) : props.label))
const content = useTemplateRef<HTMLElement>('content')
const nativePanel = shallowRef<HTMLElement | null>(null)
const panel = computed(() => content.value ?? nativePanel.value)
function findNativePanel(node: unknown) {
    if (!(node instanceof HTMLElement)) return
    const locate = () => (node.isConnected ? node.closest<HTMLElement>('.t-calendar, .t-cascader') : null)
    const mounted = locate()
    if (mounted) nativePanel.value = mounted
    else
        void nextTick(() => {
            const inside = locate()
            if (inside && props.visible) nativePanel.value = inside
        })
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
        if (visible) {
            draft.value = props.value
            sheetDraft.value = undefined
            calendarHasSelection.value = false
            calendarSelectedByUser.value = false
        }
    },
)

const options = computed(() => {
    const config = props.config
    return config.kind === 'action-sheet' ? resolveValue(config.options) : []
})
const choiceOptions = computed(() => {
    const config = props.config
    return config.kind === 'radio-group' || config.kind === 'checkbox-group' ? resolveValue(config.options) : []
})
const singleChoice = computed(() => (isScalar(draft.value) ? findOption(choiceOptions.value, encode(draft.value)) : undefined))
const choiceValid = computed(() => {
    if (props.config.kind === 'radio-group') return Boolean(singleChoice.value)
    if (props.config.kind === 'checkbox-group') return isSelection(draft.value)
    if (props.config.kind === 'tree-select') return Boolean(validTree.value)
    return true
})

const sheetItems = computed(() =>
    options.value.map((option) => ({
        label: resolveValue(option.label),
        disabled: props.pending || resolveValue(option.disabled ?? false),
        suffixIcon: props.pending ? (option.value === sheetDraft.value ? () => h(LoadingIcon, { class: 'cdp-loading-icon', 'aria-hidden': 'true' }) : undefined) : option.value === props.value ? () => h(CheckIcon, { 'aria-hidden': 'true' }) : undefined,
    })),
)

function selectSheet(index: number) {
    const option = options.value[index]
    if (!option || props.pending || resolveValue(option.disabled ?? false)) return
    if (option.value === props.value) {
        cancel()
        return
    }
    sheetDraft.value = option.value
    commit(option.value)
}

function closeSheet(event: unknown) {
    if (!isActionSheetSelection(event)) cancel()
}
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
    const normalized = text.replaceAll('/', '-')
    const [year, month, day] = normalized.split('-').map(Number)
    if (!year || !month || !day) return
    const value = new Date(year, month - 1, day)
    return dateString(value) === normalized ? value : undefined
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

const validTree = computed(() => selection.value.length ? treePath(tree.value, selection.value) : undefined)
const unselected = ''
const pickedKeys = shallowRef<Array<string | number>>()
watch(() => props.visible, () => { pickedKeys.value = undefined })
const wheelSelection = computed(() => columns.value.map((column, index) => {
    const key = pickedKeys.value?.[index] ?? selection.value[index]
    return findOption(column, key) && key !== undefined ? key : unselected
}))
const wheelColumns = computed(() => columns.value.map((column, index) => {
    const options = column.map(present)
    return wheelSelection.value[index] === unselected ? [{ label: t('cdp.choose'), value: unselected, disabled: false }, ...options] : options
}))
function rememberPick(keys: Array<string | number>) {
    if (!props.pending) pickedKeys.value = keys
}

function cancel() {
    if (!props.pending) emit('cancel')
}

function commit(value: EditorValue) {
    if (!props.pending) emit('commit', value)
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
            if (singleChoice.value) commit(singleChoice.value.value)
            break
        case 'checkbox-group':
            if (isSelection(value)) commit(value)
            break
        case 'tree-select':
            if (validTree.value) commit(validTree.value)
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

function selectCalendarDay(value: CalendarValue) {
    calendarSelectedByUser.value = true
    calendarHasSelection.value = Array.isArray(value) ? value.length === 2 : value !== undefined
}

function formatCalendarDay(day: TDate): TDate {
    // The native Calendar initializes an omitted value to a day or range at minDate.
    // Until the first selection, keep the approved empty CDP draft authoritative.
    if (date.value || calendarSelectedByUser.value || !['selected', 'start', 'centre', 'end', 'start-end'].includes(day.type)) return day
    const config = props.config
    if (config.kind !== 'calendar' && config.kind !== 'date-range') return day
    const name = dateString(day.date)
    const outside = (config.minDate && name < dateString(config.minDate)) || (config.maxDate && name > dateString(config.maxDate))
    return { ...day, type: outside ? 'disabled' : '' }
}

function calendarConfirm(value: CalendarValue | undefined) {
    if (!date.value && !calendarHasSelection.value) return
    function canonicalDate(day?: Date | number) {
        if (day === undefined) return
        const date = new Date(day)
        if (Number.isNaN(date.getTime())) return
        return dateString(date)
    }
    if (props.config.kind === 'date-range') {
        if (!Array.isArray(value)) return
        const start = canonicalDate(value[0])
        const end = canonicalDate(value[1])
        if (start && end && start <= end) commit({ start, end })
    } else if (!Array.isArray(value)) {
        const day = canonicalDate(value)
        if (day) commit(day)
    }
}

const withButtons = computed(() => ['tree-select', 'color-picker', 'radio-group', 'checkbox-group'].includes(props.config.kind))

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
    if (event.key === 'Tab' && panel.value) wrapOverlayFocus(event, panel.value)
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
.cdp-selector--choices {
    display: flow-root;
    background: var(--td-bg-color-page);
}
.cdp-selector h2 {
    margin: 12px 16px;
}
.cdp-selector__buttons {
    display: flex;
    justify-content: center;
    padding: 12px 16px;
}
.cdp-selector__buttons > * {
    flex: 1 1 0;
    max-width: 180px;
}
.cdp-selector--pending :deep(.t-picker__main) {
    pointer-events: none;
}
.cdp-selector--pending :deep(.t-picker__confirm) {
    position: relative;
    color: transparent;
    pointer-events: none;
}
.cdp-selector--pending :deep(.t-picker__confirm)::after {
    position: absolute;
    inset: 0;
    width: 20px;
    height: 20px;
    margin: auto;
    background: var(--td-brand-color);
    mask: var(--wematrix-loading-icon) center / contain no-repeat;
    animation: t-spin 1s linear infinite;
    content: '';
}
</style>
