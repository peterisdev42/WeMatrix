<template>
    <div v-if="config.widget === 'duration'">
        <Stepper :aria-label="label" :value="finite(value) ? value : 0" :disabled="disabled || !finite(value)" :min="typeof limits.min === 'number' ? limits.min : 0" :max="typeof limits.max === 'number' ? limits.max : undefined" :step="1000" @change="emit('change', Number($event))" />
        <Checkbox :checked="!finite(value)" :disabled="disabled" :label="$t('widgets.unlimited')" @change="emit('change', $event ? { unlimited: true } : 0)" />
    </div>
    <div v-else>
        <Calendar v-if="calendar" :value="calendarValue" :use-popup="false" :readonly="disabled" :type="range ? 'range' : 'single'" :min-date="typeof limits.min === 'string' && date(limits.min) ? localDate(limits.min) : localDate('1900-01-01')" :max-date="typeof limits.max === 'string' && date(limits.max) ? localDate(limits.max) : localDate('2100-12-31')" switch-mode="year-month" @change="chooseCalendar" />
        <DateTimePicker v-else-if="wheel && !disabled" :value="kind === 'datetime' ? current.slice(0, 16) : current" :mode="wheelMode" :format="wheelFormat" :start="typeof limits.min === 'string' ? limits.min : undefined" :end="typeof limits.max === 'string' ? limits.max : undefined" @pick="chooseWheel">
            <template #header><span /></template>
        </DateTimePicker>
        <div v-if="range">
            <Input :label="$t('widgets.start')" :value="endpoints.start" :disabled="disabled" @change="onEndpoint('start', $event)" />
            <Input :label="$t('widgets.end')" :value="endpoints.end" :disabled="disabled" @change="onEndpoint('end', $event)" />
        </div>
        <Input v-else :label="label" :value="current" :disabled="disabled" @change="emit('change', String($event))" />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Calendar, Checkbox, DateTimePicker, Input, Stepper } from 'tdesign-mobile-vue'
import type { CalendarValue } from 'tdesign-mobile-vue/es/calendar'
import type { FieldProps } from './field'
import { date, finite, object, string } from '../core/values'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [value: string] }>()
const range = computed(() => props.config.widget.endsWith('-range'))
const kind = computed(() => props.config.widget.replace(/-range$/, ''))
const limits = computed(() => ('min' in props.config.props || 'max' in props.config.props ? props.config.props : {}))
const current = computed(() => (string(props.value) ? props.value : ''))
const endpoints = computed(() => (object(props.value) && string(props.value.start) && string(props.value.end) ? { start: props.value.start, end: props.value.end } : { start: '', end: '' }))
const calendar = computed(() => props.combo.variant === 'calendar' || props.config.widget === 'date-range')
const wheel = computed(() => props.combo.variant === 'wheel' || ['month', 'year', 'time', 'datetime'].includes(props.config.widget))
const wheelMode = computed(() => {
    if (kind.value === 'time') return 'minute' as const
    if (kind.value === 'month') return 'month' as const
    if (kind.value === 'year') return 'year' as const
    if (kind.value === 'datetime') return ['date', 'minute'] as ['date', 'minute']
    return 'date' as const
})
const wheelFormat = computed(
    () =>
        ({
            time: 'HH:mm',
            date: 'YYYY-MM-DD',
            month: 'YYYY-MM',
            year: 'YYYY',
            datetime: 'YYYY-MM-DDTHH:mm',
        })[kind.value] ?? 'YYYY-MM-DD',
)
const localDate = (value: string) => new Date(value + 'T12:00:00')
const calendarValue = computed(() => (range.value ? [endpoints.value.start, endpoints.value.end].filter(date).map(localDate) : date(current.value) ? localDate(current.value) : undefined))
function isoDay(value: Date) {
    return [value.getFullYear().toString().padStart(4, '0'), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-')
}
function chooseCalendar(value: CalendarValue) {
    if (Array.isArray(value) && value[0] instanceof Date && value[1] instanceof Date) {
        emit('change', { start: isoDay(value[0]), end: isoDay(value[1]) })
    } else if (value instanceof Date) emit('change', isoDay(value))
}
function chooseWheel(value: string | number) {
    if (!string(value)) return
    const zone = current.value.match(/(?:Z|[+-]\d{2}:\d{2})$/)?.[0] ?? 'Z'
    emit('change', kind.value === 'datetime' ? value + ':00' + zone : value)
}
function onEndpoint(side: 'start' | 'end', value: string | number) {
    emit('change', { ...endpoints.value, [side]: String(value) })
}
</script>
