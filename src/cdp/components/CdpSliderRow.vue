<script setup lang="ts">
import { onMounted, onUpdated, ref, watch } from 'vue'
import { Cell, Loading, Slider, type SliderValue } from 'tdesign-mobile-vue'
import { t } from '@/i18n'

const props = withDefaults(defineProps<{
    title: string
    value: SliderValue
    description?: string
    min?: number
    max?: number
    step?: number
    disabled?: boolean
    busy?: boolean
    formatValue?: (value: SliderValue) => string
}>(), { min: 0, max: 100, step: 1 })
const emit = defineEmits<{ commit: [SliderValue]; preview: [SliderValue]; dragstart: []; dragend: [string] }>()
const clone = (value: SliderValue) => (Array.isArray(value) ? [...value] : value)
const preview = ref(clone(props.value))
const range = Array.isArray(props.value)
const host = ref<HTMLElement>()
let gesture: { x: number; y: number; initial: SliderValue; nativeThumb: number; endpoint?: number; direction?: 'x' | 'y' } | undefined

watch(
    () => props.value,
    (next) => {
        preview.value = clone(next)
    },
)

function commit(value: SliderValue) {
    if (!props.disabled && !props.busy && String(value) !== String(props.value)) emit('commit', clone(value))
}

watch(() => props.busy, (busy) => {
    if (!busy) preview.value = clone(props.value)
})

function change(value: SliderValue) {
    if (props.disabled || props.busy) return
    let next = value
    if (gesture && Array.isArray(gesture.initial) && Array.isArray(value) && Array.isArray(preview.value)) {
        if (gesture.endpoint === undefined) return
        // The library supplies the stepped value, but sorts the emitted pair when its thumb crosses
        // the other one. Recover the moving value and retain the fixed endpoint for this gesture.
        const untouched = preview.value[1 - gesture.nativeThumb]
        const moved = value[0] === untouched ? value[1]! : value[0]!
        const [lower, upper] = gesture.initial as [number, number]
        next = gesture.endpoint === 0 ? [Math.min(moved, upper), upper] : [lower, Math.max(lower, moved)]
    }
    if (String(next) === String(preview.value)) return
    preview.value = clone(next)
    emit('preview', clone(next))
    if (!gesture) void commit(next)
}

function start({ e }: { e: TouchEvent }) {
    const touch = e.changedTouches[0]
    if (touch && !props.disabled && !props.busy) {
        const nativeThumb = Number((e.target as Element).closest<HTMLElement>('[data-thumb]')?.dataset.thumb ?? 0)
        gesture = { x: touch.clientX, y: touch.clientY, initial: clone(preview.value), nativeThumb }
    }
    emit('dragstart')
}
function move(event: TouchEvent) {
    const touch = event.changedTouches[0]
    if (!gesture || !touch) return
    const x = Math.abs(touch.clientX - gesture.x)
    const y = Math.abs(touch.clientY - gesture.y)
    if (!gesture.direction && Math.max(x, y) >= 5) {
        gesture.direction = x >= y ? 'x' : 'y'
        if (gesture.direction === 'x') {
            const initial = gesture.initial
            gesture.endpoint = Array.isArray(initial) && initial[0] === initial[1] ? Number(touch.clientX > gesture.x) : gesture.nativeThumb
        }
    }
    // The native thumb prevents vertical default on every touchmove. Let the
    // browser scroll until a horizontal gesture has been established.
    if (gesture.direction !== 'x') event.stopPropagation()
}
function end(_value: SliderValue, { e }: { e: TouchEvent }) {
    const current = gesture
    gesture = undefined
    emit('dragend', e.type)
    if (!current) return
    if (e.type === 'touchcancel' || current.direction !== 'x') {
        preview.value = clone(props.value)
        return
    }
    void commit(preview.value)
}

function keyboard(event: KeyboardEvent) {
    if (props.disabled || props.busy || !(event.target instanceof HTMLElement)) return
    const index = Number(event.target.dataset.thumb)
    if (!Number.isInteger(index)) return
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }
    const delta = deltas[event.key]
    if (delta === undefined && !['Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const values = Array.isArray(preview.value) ? [...preview.value] : [preview.value]
    const min = index === 1 ? values[0]! : props.min
    const max = range && index === 0 ? values[1]! : props.max
    const value = event.key === 'Home' ? min : event.key === 'End' ? max : values[index]! + (delta ?? 0) * props.step
    values[index] = Math.max(min, Math.min(max, value))
    change(range ? values : values[0]!)
}

function nameThumbs() {
    const values = Array.isArray(preview.value) ? preview.value : [preview.value]
    host.value?.querySelectorAll<HTMLElement>('.t-slider__dot').forEach((thumb, index) => {
        const endpoint = index === 0 ? t('cdp.lowerBound') : t('cdp.upperBound')
        thumb.dataset.thumb = String(index)
        thumb.tabIndex = 0
        thumb.setAttribute('role', 'slider')
        thumb.setAttribute('aria-label', props.title + (range ? ' · ' + endpoint : ''))
        thumb.setAttribute('aria-valuemin', String(index === 1 ? values[0] : props.min))
        thumb.setAttribute('aria-valuemax', String(range && index === 0 ? values[1] : props.max))
        thumb.setAttribute('aria-valuenow', String(values[index]))
        thumb.setAttribute('aria-disabled', String(Boolean(props.disabled || props.busy)))
        thumb.setAttribute('aria-busy', String(Boolean(props.busy)))
    })
}
onMounted(nameThumbs)
onUpdated(nameThumbs)
</script>

<template>
    <Cell class="reference-slider-cell" :title="title" :note="formatValue?.(preview) ?? (Array.isArray(preview) ? preview.join('–') : String(preview))" :aria-busy="busy">
        <template #description>
            <div v-if="description">{{ description }}</div>
            <div ref="host" class="reference-track" @keydown="keyboard" @touchmove.capture="move">
                <Slider :value="preview" :range="range" :disabled="disabled || busy" :min="min" :max="max" :step="step" @change="change" @dragstart="start" @dragend="end" />
                <Loading v-if="busy" class="reference-slider-loading" size="16px" :aria-label="t('cdp.saving')" role="status" />
            </div>
        </template>
    </Cell>
</template>

<style scoped>
.reference-slider-cell {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--td-spacer-2, 16px);
    align-items: baseline;
}
.reference-slider-cell :deep(.t-cell__left:empty) {
    display: none;
}
.reference-slider-cell :deep(.t-cell__title) {
    display: contents;
}
.reference-slider-cell :deep(.t-cell__description) {
    grid-column: 1 / -1;
    grid-row: 2;
    min-width: 0;
}
.reference-slider-cell :deep(.t-cell__note) {
    grid-column: 2;
    grid-row: 1;
    max-width: none;
}
.reference-track {
    position: relative;
    width: 100%;
    touch-action: pan-y;
}
.reference-slider-loading {
    position: absolute;
    inset-inline-end: 0;
    inset-block-start: 2px;
    pointer-events: none;
}
</style>
