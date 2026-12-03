<template>
    <Calendar
        v-if="isCalendar"
        visible
        :value="calendarValue"
        :type="config.widget === 'date-range' ? 'range' : 'single'"
        :min-date="calendarBounds.min"
        :max-date="calendarBounds.max"
        switch-mode="year-month"
        @confirm="selectDates"
        @close="
            (trigger) => {
                if (trigger !== 'confirm-btn') emit('cancel')
            }
        "
    >
        <template #title
            ><span ref="title">{{ config.label }}</span></template
        >
    </Calendar>
    <ActionSheet
        v-else-if="menu || config.widget === 'single-select'"
        visible
        :description="config.label"
        :items="items"
        :cancel-text="$t('widgets.cancel')"
        :popup-props="popupProps"
        @selected="(_, index) => emit('select', index)"
        @update:visible="
            (visible) => {
                if (!visible) emit('cancel')
            }
        "
    />
    <Cascader
        v-else-if="config.widget === 'cascade-select'"
        visible
        :title="config.label"
        :options="options"
        :value="lastValue"
        close-btn
        @change="
            (_, path) =>
                emit(
                    'path',
                    path.map((item) => item.value),
                )
        "
        @close="
            (trigger) => {
                if (trigger !== 'finish') emit('cancel')
            }
        "
        ><template #title
            ><span ref="title">{{ config.label }}</span></template
        ></Cascader
    >
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { ActionSheet, Calendar, Cascader } from 'tdesign-mobile-vue'
import { useI18n } from 'vue-i18n'
import type { Choice, Scalar } from '../core/contracts'
import type { CalendarValue } from 'tdesign-mobile-vue/es/calendar'
import { date } from '../core/values'
import type { WidgetConfig } from '../core/registry'

const props = defineProps<{ config: WidgetConfig; menu: boolean; requestId: string }>()
const emit = defineEmits<{ select: [index: number]; path: [value: unknown]; cancel: [] }>()
const { t } = useI18n()
const scope = computed(() => 'widget-native-' + props.requestId.replace(/[^\w-]/g, '-'))
const popupProps = computed(() => ({ showOverlay: true, class: scope.value }))
const title = useTemplateRef<HTMLElement>('title')
const isCalendar = computed(() => props.config.widget === 'date' || props.config.widget === 'date-range')
const localDate = (value: string) => new Date(value + 'T12:00:00')
const calendarValue = computed(() => {
    const config = props.config
    if (config.widget === 'date' && config.value) return localDate(config.value)
    if (config.widget === 'date-range' && config.value) return [localDate(config.value.start), localDate(config.value.end)]
    return undefined
})
const calendarBounds = computed(() => {
    const properties = props.config.props
    const min = 'min' in properties ? properties.min : undefined
    const max = 'max' in properties ? properties.max : undefined
    return { min: localDate(date(min) ? min : '1900-01-01'), max: localDate(date(max) ? max : '2100-12-31') }
})
function isoDay(value: Date) {
    return [value.getFullYear().toString().padStart(4, '0'), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-')
}
function selectDates(value: CalendarValue) {
    if (value instanceof Date) emit('path', isoDay(value))
    else if (Array.isArray(value) && value[0] instanceof Date && value[1] instanceof Date) emit('path', { start: isoDay(value[0]), end: isoDay(value[1]) })
    else emit('cancel')
}
const active = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
const items = computed(() => {
    if (props.config.widget === 'action-menu') return (props.config.value ?? []).map((item) => ({ label: t('widgets.actions.' + item.actionId.split('.').pop()) }))
    if (props.config.widget === 'single-select') return props.config.props.options.map((item) => ({ label: item.label, description: item.description ?? item.reason, disabled: item.disabled }))
    return []
})
type CascaderNode = Omit<Choice, 'children'> & { children?: CascaderNode[] }
function children(options: readonly Choice[]): CascaderNode[] {
    return options.map(({ children: nested, ...item }) => ({ ...item, ...(nested?.length ? { children: children(nested) } : {}) }))
}
const options = computed(() => (props.config.widget === 'cascade-select' ? children(props.config.props.options) : []))
const lastValue = computed<Scalar | undefined>(() => {
    const value = props.config.widget === 'cascade-select' ? props.config.value : undefined
    return value?.[value.length - 1]
})
function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') emit('cancel')
}
onMounted(async () => {
    document.addEventListener('keydown', escape)
    await nextTick()
    const surface = title.value?.closest<HTMLElement>('.t-popup') ?? document.querySelector<HTMLElement>('.' + scope.value)
    if (!surface) return
    surface.setAttribute('role', 'dialog')
    surface.setAttribute('aria-modal', 'true')
    surface.setAttribute('aria-label', props.config.label)
    surface.tabIndex = -1
    surface.focus()
})
onBeforeUnmount(() => {
    document.removeEventListener('keydown', escape)
    if (active?.isConnected) active.focus()
})
</script>
