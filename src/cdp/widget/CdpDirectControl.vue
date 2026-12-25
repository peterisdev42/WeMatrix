<template>
    <Stepper v-if="config.kind === 'stepper'" v-bind="numeric" :value="value" :disabled :aria-label="label" @change="step" />
    <Switch v-else-if="config.kind === 'switch'" :loading="pending" :aria-busy="pending || undefined" :value="props.value === true" :disabled :aria-label="label" role="switch" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :aria-checked="props.value === true" @keydown="toggle" @change="change" />
    <Checkbox v-else-if="config.kind === 'checkbox'" icon="rectangle" :checked="props.value === true" :disabled :aria-label="label" role="checkbox" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :aria-checked="props.value === true" @keydown="toggle" @change="change" />
    <Segmented v-else-if="config.kind === 'segmented'" block :options="optionsNative" :value="encoded" :disabled :aria-label="label" :tabindex="disabled ? -1 : 0" @keydown="segmentKey" @change="choice($event.value)" />
    <Rate v-else-if="config.kind === 'rate'" class="cdp-rate" placement="" :gap="config.allowHalf ? 0 : undefined" :value="ratePreview ?? value" :count="config.count" :allow-half="config.allowHalf" :disabled :aria-label="label" role="slider" :aria-valuenow="ratePreview ?? value" :aria-valuemin="0" :aria-valuemax="config.count ?? 5" :tabindex="disabled ? -1 : 0" @keydown="rateKey" @touchstart.capture="startRate" @touchmove.capture="moveRate" @touchend="endRate" @touchcancel="cancelRate" @change="rateChange" />
    <div v-else class="cdp-slider-track" @touchmove.capture="moveSlider">
        <Slider ref="slider" :label="false" :show-extreme-value="false" @keydown="sliderKey" v-bind="numeric" :range="config.kind === 'range-slider'" :value="sliderValue" :disabled :aria-label="label" @change="sliderChange" @click.capture="preventDragClick" @pointerdown.capture="startPointer" @pointerdown="pointer" @pointermove="pointer" @pointerup="pointer" @pointercancel="pointer" @dragstart="beginSlider" @dragend="(_value, { e }) => dragEnd(e)" />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, shallowRef, useTemplateRef, watch } from 'vue'
import { Checkbox, Rate, Segmented, Slider, Stepper, Switch } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { WidgetConfig } from './types'
import type { FormFieldConfig } from '../form/types'
import { sliderGestureValue, trackSliderGesture, type SliderGesture } from '../components/slider-gesture'
import { forwardNativePointer } from './native-events'
import { encode, findOption, present } from './choices'
import { isNumber, isRange, isScalar } from './models'
import type { EditorValue } from './models'

type DirectKind = 'stepper' | 'switch' | 'checkbox' | 'slider' | 'range-slider' | 'rate' | 'segmented'

const props = defineProps<{
    config: WidgetConfig<DirectKind> | FormFieldConfig<DirectKind>
    value: unknown
    label: string
    disabled: boolean
    pending?: boolean
}>()
const emit = defineEmits<{ commit: [value: EditorValue]; preview: [value?: number | number[]] }>()

const options = computed(() => (props.config.kind === 'segmented' ? resolveValue(props.config.options) : []))
const optionsNative = computed(() => options.value.map(present))
const encoded = computed(() => (isScalar(props.value) ? encode(props.value) : undefined))
const value = computed(() => (isNumber(props.value) ? props.value : undefined))
const numeric = computed(() => {
    const config = props.config
    if (config.kind !== 'stepper' && config.kind !== 'slider' && config.kind !== 'range-slider') return {}
    return { min: config.min, max: config.max, step: config.step }
})
const sliderValue = shallowRef<number | number[]>()
let gesture: SliderGesture | undefined
let ignoreDragClick = false

function startPointer() {
    ignoreDragClick = false
}

function preventDragClick(event: MouseEvent) {
    // A pointer drag can also generate a track click after TDesign emits dragend.
    if (!ignoreDragClick || event.detail === 0) return
    ignoreDragClick = false
    event.preventDefault()
    event.stopPropagation()
}

watch(
    () => props.value,
    (value) => {
        gesture = undefined
        sliderValue.value = isNumber(value) || isRange(value) ? value : undefined
    },
    { immediate: true },
)
watch(
    () => props.disabled,
    (disabled) => {
        if (!disabled) return
        emit('preview')
        gesture = undefined
        const value = props.value
        sliderValue.value = isNumber(value) || isRange(value) ? value : undefined
    },
)

function change(next: unknown) {
    if (props.disabled) return
    if (isScalar(next)) emit('commit', next)
}

function choice(key: unknown) {
    const selected = findOption(options.value, key)
    if (selected) change(selected.value)
}

function toggle(event: KeyboardEvent) {
    if (props.disabled || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    if (event.currentTarget instanceof HTMLElement) event.currentTarget.click()
}

function segmentKey(event: KeyboardEvent) {
    if (props.disabled || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
    const enabled = options.value.filter((option) => !resolveValue(option.disabled ?? false))
    const index = enabled.findIndex((option) => option.value === props.value)
    const next = enabled[index + (event.key === 'ArrowLeft' ? -1 : 1)]
    if (next) {
        event.preventDefault()
        change(next.value)
    }
}

function step(next: string | number) {
    const value = Number(next)
    if (isNumber(value)) change(value)
}

const slider = useTemplateRef('slider')

function ariaSlider() {
    const host: unknown = slider.value?.$el
    if (!(host instanceof HTMLElement)) return
    const current = isRange(sliderValue.value) ? sliderValue.value : [isNumber(sliderValue.value) ? sliderValue.value : (numeric.value.min ?? 0)]
    const thumbs = host.querySelectorAll<HTMLElement>('.t-slider__dot')
    thumbs.forEach((thumb, index) => {
        thumb.dataset.thumb = String(index)
        thumb.tabIndex = props.disabled ? -1 : 0
        thumb.setAttribute('role', 'slider')
        thumb.setAttribute('aria-label', thumbs.length === 1 ? props.label : props.label + ' ' + (index + 1))
        thumb.setAttribute('aria-valuenow', String(current[index] ?? 0))
        thumb.setAttribute('aria-valuemin', String(index === 0 ? (numeric.value.min ?? 0) : (current[0] ?? 0)))
        thumb.setAttribute('aria-valuemax', String(index === 0 && thumbs.length > 1 ? (current[1] ?? 100) : (numeric.value.max ?? 100)))
    })
}
onMounted(ariaSlider)
onUpdated(ariaSlider)

function increment(key: string, current: number, min: number, max: number, by: number) {
    if (key === 'Home') return min
    if (key === 'End') return max
    if (key === 'ArrowLeft' || key === 'ArrowDown') return Math.max(min, current - by)
    if (key === 'ArrowRight' || key === 'ArrowUp') return Math.min(max, current + by)
}

function sliderKey(event: KeyboardEvent) {
    if (props.disabled || !(event.target instanceof HTMLElement) || !event.target.matches('.t-slider__dot')) return
    const { min = 0, max = 100, step = 1 } = numeric.value
    const current = sliderValue.value
    if (isRange(current)) {
        const first = event.currentTarget instanceof HTMLElement && event.currentTarget.querySelector('.t-slider__dot') === event.target
        const next = first ? increment(event.key, current[0], min, current[1], step) : increment(event.key, current[1], current[0], max, step)
        if (next === undefined) return
        event.preventDefault()
        sliderChange(first ? [next, current[1]] : [current[0], next])
    } else if (isNumber(current)) {
        const next = increment(event.key, current, min, max, step)
        if (next === undefined) return
        event.preventDefault()
        sliderChange(next)
    }
}

function rateKey(event: KeyboardEvent) {
    if (props.disabled || props.config.kind !== 'rate') return
    const next = increment(event.key, value.value ?? 0, 0, props.config.count ?? 5, props.config.allowHalf ? 0.5 : 1)
    if (next === undefined) return
    event.preventDefault()
    change(next)
}

const ratePreview = shallowRef<number>()
let rateStart: { x: number; y: number; direction?: 'x' | 'y' } | undefined

function startRate(event: TouchEvent) {
    const touch = event.touches[0]
    if (touch) rateStart = { x: touch.clientX, y: touch.clientY }
}

function moveRate(event: TouchEvent) {
    const touch = event.touches[0]
    if (!rateStart || !touch) return
    const x = Math.abs(touch.clientX - rateStart.x)
    const y = Math.abs(touch.clientY - rateStart.y)
    if (!rateStart.direction && Math.max(x, y) >= 5) rateStart.direction = x >= y ? 'x' : 'y'
    if (rateStart.direction !== 'x') event.stopPropagation()
}

function rateChange(next: number) {
    if (rateStart) ratePreview.value = next
    else change(next)
}

function cancelRate() {
    rateStart = undefined
    ratePreview.value = undefined
}

function endRate() {
    const next = ratePreview.value
    cancelRate()
    if (next !== undefined && next !== value.value) change(next)
}

function pointer(event: PointerEvent) {
    if (!props.disabled) forwardNativePointer(event, '.t-slider__dot')
}

function beginSlider({ e }: { e: TouchEvent }) {
    const touch = e.changedTouches[0]
    const value = sliderValue.value
    if (!touch || props.disabled || value === undefined || !(e.target instanceof Element)) return
    const thumb = e.target.closest<HTMLElement>('.t-slider__dot')
    const nativeThumb = thumb?.dataset.thumb === '1' ? 1 : 0
    gesture = { x: touch.clientX, y: touch.clientY, initial: Array.isArray(value) ? [...value] : value, nativeThumb }
}

function moveSlider(event: TouchEvent) {
    if (gesture) trackSliderGesture(gesture, event)
}

function sliderChange(value: number | number[]) {
    if (props.disabled) return
    const next = gesture && sliderValue.value !== undefined ? sliderGestureValue(gesture, value, sliderValue.value) : value
    if (!isRange(next) && !isNumber(next)) return
    if (String(sliderValue.value) === String(next)) return
    sliderValue.value = next
    if (gesture) emit('preview', Array.isArray(next) ? [...next] : next)
    else emit('commit', next)
}

function dragEnd(event: TouchEvent) {
    const current = gesture
    if (!current) return
    gesture = undefined
    ignoreDragClick = true
    const previous = props.value
    const next = sliderValue.value
    if (props.disabled || event.type === 'touchcancel' || current.direction !== 'x') {
        sliderValue.value = isRange(previous) || isNumber(previous) ? previous : undefined
    } else if ((isRange(next) || isNumber(next)) && String(next) !== String(previous)) {
        emit('commit', Array.isArray(next) ? [...next] : next)
    }
    emit('preview')
}
</script>

<style scoped>
.cdp-slider-track {
    touch-action: pan-y;
}

/* Both star layers use the same SVG size. The overlay clips the selected half. */
.cdp-rate :deep(.t-rate__icon-left > svg) {
    max-width: none;
}
</style>
