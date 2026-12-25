<script setup lang="ts">
import { computed, onMounted, onUpdated, ref, watch } from 'vue'
import { Slider, type SliderValue } from 'tdesign-mobile-vue'
import { t } from '@/i18n'
import { sliderGestureValue, trackSliderGesture, type SliderGesture } from './slider-gesture'
import { forwardNativePointer } from '../widget/native-events'

const props = withDefaults(defineProps<{
    label: string
    indexedEndpoints?: boolean
    value: SliderValue
    min?: number
    max?: number
    step?: number
    disabled?: boolean
    busy?: boolean
}>(), { min: 0, max: 100, step: 1 })
const emit = defineEmits<{ commit: [SliderValue]; preview: [SliderValue]; dragstart: []; dragend: [string] }>()
const clone = (value: SliderValue) => (Array.isArray(value) ? [...value] : value)
const preview = ref(clone(props.value))
const range = computed(() => Array.isArray(props.value))
const host = ref<HTMLElement>()
let gesture: SliderGesture | undefined
let ignoreDragClick = false

function pointer(event: PointerEvent) {
    if (!props.disabled && !props.busy) forwardNativePointer(event, '.t-slider__dot')
}
function preventDragClick(event: MouseEvent) {
    if (!ignoreDragClick || event.detail === 0) return
    ignoreDragClick = false
    event.preventDefault()
    event.stopPropagation()
}

watch([() => props.value, () => props.busy, () => props.disabled], ([value, busy, disabled], [previous, wasBusy, wasDisabled]) => {
    if (value === previous && busy && !wasBusy && disabled === wasDisabled) return
    gesture = undefined
    preview.value = clone(props.value)
    emit('preview', clone(props.value))
})

function commit(value: SliderValue) {
    if (!props.disabled && !props.busy && String(value) !== String(props.value)) emit('commit', clone(value))
}

function change(value: SliderValue) {
    if (props.disabled || props.busy) return
    const next = gesture ? sliderGestureValue(gesture, value, preview.value) : value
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
    if (gesture) trackSliderGesture(gesture, event)
}
function end(_value: SliderValue, { e }: { e: TouchEvent }) {
    const current = gesture
    gesture = undefined
    ignoreDragClick = Boolean(current)
    emit('dragend', e.type)
    if (!current) return
    if (e.type === 'touchcancel' || current.direction !== 'x') {
        preview.value = clone(props.value)
        emit('preview', clone(props.value))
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
    const max = range.value && index === 0 ? values[1]! : props.max
    const value = event.key === 'Home' ? min : event.key === 'End' ? max : values[index]! + (delta ?? 0) * props.step
    values[index] = Math.max(min, Math.min(max, value))
    change(range.value ? values : values[0]!)
}

function nameThumbs() {
    const values = Array.isArray(preview.value) ? preview.value : [preview.value]
    host.value?.querySelectorAll<HTMLElement>('.t-slider__dot').forEach((thumb, index) => {
        const endpoint = index === 0 ? t('cdp.lowerBound') : t('cdp.upperBound')
        thumb.dataset.thumb = String(index)
        thumb.tabIndex = props.disabled && !props.busy ? -1 : 0
        thumb.setAttribute('role', 'slider')
        thumb.setAttribute('aria-label', props.label + (range.value ? (props.indexedEndpoints ? ' ' + (index + 1) : ' · ' + endpoint) : ''))
        thumb.setAttribute('aria-valuemin', String(index === 1 ? values[0] : props.min))
        thumb.setAttribute('aria-valuemax', String(range.value && index === 0 ? values[1] : props.max))
        thumb.setAttribute('aria-valuenow', String(values[index]))
        thumb.setAttribute('aria-disabled', String(Boolean(props.disabled || props.busy)))
        thumb.setAttribute('aria-busy', String(Boolean(props.busy)))
    })
}
onMounted(nameThumbs)
onUpdated(nameThumbs)
</script>

<template>
    <div ref="host" class="cdp-slider-track" @keydown="keyboard" @touchmove.capture="move">
        <Slider :value="preview" :range="range" :label="false" :show-extreme-value="false" :disabled="disabled || busy" :min="min" :max="max" :step="step" @change="change" @dragstart="start" @dragend="end" @click.capture="preventDragClick" @pointerdown.capture="ignoreDragClick = false" @pointerdown="pointer" @pointermove="pointer" @pointerup="pointer" @pointercancel="pointer" />
    </div>
</template>

<style scoped>
.cdp-slider-track {
    width: 100%;
    touch-action: pan-y;
}
</style>
