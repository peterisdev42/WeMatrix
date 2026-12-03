<template>
    <div v-if="config.widget === 'duration'">
        <Stepper :aria-label="label" :value="finite(value) ? value : 0" :disabled="disabled || !finite(value)" :min="typeof limits.min === 'number' ? limits.min : 0" :max="typeof limits.max === 'number' ? limits.max : undefined" :step="1000" @change="emit('change', Number($event))" />
        <Checkbox :checked="!finite(value)" :disabled="disabled" :label="$t('widgets.unlimited')" @change="emit('change', $event ? { unlimited: true } : 0)" />
    </div>
    <template v-else>
        <section v-for="side in sides" :key="side" :inert="disabled" tabindex="0" :aria-label="range ? $t('widgets.' + side) : label" @click="pickByMouse(side, $event)" @keydown="adjustByKey(side, $event)">
            <h3 v-if="range">{{ $t('widgets.' + side) }}</h3>
            <DateTimePicker class="widget-temporal-wheel" :value="wheelInput(side)" :mode="wheelMode" :format="wheelFormat" :start="typeof limits.min === 'string' ? wheelText(limits.min) : undefined" :end="typeof limits.max === 'string' ? wheelText(limits.max) : undefined" :render-label="renderLabel" @pick="chooseWheel(side, $event)" />
        </section>
    </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Checkbox, DateTimePicker, Stepper } from 'tdesign-mobile-vue'
import type { DateTimePickerMode } from 'tdesign-mobile-vue/es/date-time-picker'
import type { FieldProps } from './field'
import { finite, object, string } from '../core/values'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [value: string] }>()
const range = computed(() => props.config.widget.endsWith('-range'))
const kind = computed(() => props.config.widget.replace(/-range$/, ''))
const limits = computed(() => ('min' in props.config.props || 'max' in props.config.props ? props.config.props : {}))
const current = computed(() => (string(props.value) ? props.value : ''))
const endpoints = computed(() => (object(props.value) && string(props.value.start) && string(props.value.end) ? { start: props.value.start, end: props.value.end } : { start: '', end: '' }))
const sides = computed<readonly ('start' | 'end')[]>(() => (range.value ? ['start', 'end'] : ['start']))
const wheelMode = computed(() => {
    // The official hour-minute demo uses [null, 'minute']; the shipped union omits null.
    if (kind.value === 'time') return [null, 'minute'] as DateTimePickerMode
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
function wheelText(value: string) {
    return kind.value === 'datetime' ? value.slice(0, 16) : value
}
function wheelInput(side: 'start' | 'end') {
    return wheelText(range.value ? endpoints.value[side] : current.value)
}
function chooseWheel(side: 'start' | 'end', value: string | number) {
    if (!string(value)) return
    const previous = range.value ? endpoints.value[side] : current.value
    const zone = previous.match(/(?:Z|[+-]\d{2}:\d{2})$/)?.[0] ?? 'Z'
    const next = kind.value === 'datetime' ? value + ':00' + zone : value
    emit('change', range.value ? { ...endpoints.value, [side]: next } : next)
}
type Part = 'year' | 'month' | 'date' | 'hour' | 'minute'
const parts = computed<Part[]>(() => {
    switch (kind.value) {
        case 'year':
            return ['year']
        case 'month':
            return ['year', 'month']
        case 'date':
            return ['year', 'month', 'date']
        case 'time':
            return ['hour', 'minute']
        default:
            return ['year', 'month', 'date', 'hour', 'minute']
    }
})
const pad = (value: number) => String(value).padStart(2, '0')
function renderLabel(_part: string, value: number) {
    return pad(value)
}
function selectPart(side: 'start' | 'end', part: Part, next: number) {
    const value = wheelInput(side)
    const [year = 2028, month = 1, day = 1] = kind.value === 'time' ? [] : value.slice(0, 10).split('-').filter(Boolean).map(Number)
    const [hour = 0, minute = 0] = (kind.value === 'time' ? value : value.slice(11)).split(':').filter(Boolean).map(Number)
    const fields = { year, month, date: day, hour, minute, [part]: next }
    fields.date = Math.min(fields.date, new Date(Date.UTC(fields.year, fields.month, 0)).getUTCDate())
    const datePart = [String(fields.year).padStart(4, '0'), pad(fields.month), pad(fields.date)]
    const timePart = [pad(fields.hour), pad(fields.minute)].join(':')
    const datum = kind.value === 'time' ? timePart : kind.value === 'datetime' ? datePart.join('-') + 'T' + timePart : datePart.slice(0, parts.value.length).join('-')
    chooseWheel(side, datum)
}
function pickByMouse(side: 'start' | 'end', event: MouseEvent) {
    if (event instanceof PointerEvent && event.pointerType === 'touch') return
    if (!(event.target instanceof Element) || !(event.currentTarget instanceof HTMLElement)) return
    const item = event.target.closest('.t-picker-item__item')
    const column = item?.parentElement
    const part = parts.value[[...event.currentTarget.querySelectorAll('.t-picker-item')].findIndex((element) => element === column)]
    const number = Number(item?.textContent)
    if (part && Number.isInteger(number)) selectPart(side, part, number)
}
function adjustByKey(side: 'start' | 'end', event: KeyboardEvent) {
    if (!(event.currentTarget instanceof HTMLElement) || event.target !== event.currentTarget) return
    const part = parts.value[parts.value.length - 1]
    if (!part || !['ArrowUp', 'ArrowDown'].includes(event.key)) return
    const items = [...event.currentTarget.querySelectorAll('.t-picker-item')].slice(-1)[0]?.querySelectorAll('.t-picker-item__item')
    const value = wheelInput(side)
    const end = Number(part === 'year' ? value : value.slice(-2))
    const available = [...(items ?? [])].map((item) => Number(item.textContent))
    const next = available[available.indexOf(end) + (event.key === 'ArrowUp' ? 1 : -1)]
    if (next === undefined) return
    event.preventDefault()
    selectPart(side, part, next)
}
</script>

<style scoped>
/* 1.17.2 DateTimePicker overrides empty button labels with locale defaults. The host owns confirmation for a date or range. */
.widget-temporal-wheel :deep(.t-picker__toolbar) {
    display: none;
}
</style>
