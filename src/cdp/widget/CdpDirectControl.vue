<template>
    <Stepper v-if="config.kind === 'stepper'" v-bind="numeric" :value="value" :disabled :aria-label="label" @change="step" />
    <Switch v-else-if="config.kind === 'switch'" :loading="pending" :aria-busy="pending || undefined" :value="props.value === true" :disabled :aria-label="label" role="switch" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :aria-checked="props.value === true" @keydown="toggle" @change="change" />
    <Checkbox v-else-if="config.kind === 'checkbox'" icon="rectangle" :checked="props.value === true" :disabled :aria-label="label" role="checkbox" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :aria-checked="props.value === true" @keydown="toggle" @change="change" />
    <Segmented v-else-if="config.kind === 'segmented'" block :options="optionsNative" :value="encoded" :disabled :aria-label="label" :tabindex="disabled ? -1 : 0" @keydown="segmentKey" @change="choice($event.value)" />
    <Rate v-else-if="config.kind === 'rate'" class="cdp-rate" placement="" :value="value" :count="config.count" :allow-half="config.allowHalf" :disabled :aria-label="label" role="slider" :aria-valuenow="value" :aria-valuemin="0" :aria-valuemax="config.count ?? 5" :tabindex="disabled ? -1 : 0" @keydown="rateKey" @click.capture="rateClick" @touchstart.capture="rateTouchStart" @touchmove.capture="rateTouchMove" @change="change" />
    <div v-else>
        <Slider ref="slider" :label="false" :show-extreme-value="false" @keydown="sliderKey" v-bind="numeric" :range="config.kind === 'range-slider'" :value="sliderValue" :disabled :aria-label="label" @change="sliderChange" @click.capture="preventDragClick" @pointerdown.capture="startPointer" @pointerdown="pointer" @pointermove="pointer" @pointerup="pointer" @pointercancel="pointer" @dragstart="dragging = true" @dragend="(value, { e }) => dragEnd(value, e)" />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, shallowRef, useTemplateRef, watch } from 'vue'
import { Checkbox, Rate, Segmented, Slider, Stepper, Switch } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { WidgetConfig } from './types'
import type { FormFieldConfig } from '../form/types'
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
let dragging = false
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
        dragging = false
        sliderValue.value = isNumber(value) || isRange(value) ? value : undefined
    },
    { immediate: true },
)
watch(
    () => props.disabled,
    (disabled) => {
        if (!disabled) return
        emit('preview')
        dragging = false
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

const halfRate = computed(() => props.config.kind === 'rate' && props.config.allowHalf)
let rateTouchStarted = 0

function rateClick(event: MouseEvent) {
    if (!halfRate.value || !(event.target instanceof Element) || !event.target.closest('.t-rate__icon')) return
    event.stopPropagation()
    selectHalfRate(event.currentTarget, event.clientX)
}

function rateTouchStart(event: TouchEvent) {
    if (halfRate.value) rateTouchStarted = event.timeStamp
}

function rateTouchMove(event: TouchEvent) {
    if (!halfRate.value) return
    event.stopPropagation()
    const touch = event.touches[0]
    // Match the native Rate drag delay so scrolling past the control stays possible.
    if (touch && event.timeStamp - rateTouchStarted > 200) selectHalfRate(event.currentTarget, touch.clientX)
}

function selectHalfRate(target: EventTarget | null, x: number) {
    if (props.disabled || !(target instanceof HTMLElement)) return
    // The native hit test includes the gap in the half-star boundary.
    let distance = Infinity
    let next = 0
    target.querySelectorAll('.t-rate__icon').forEach((star, index) => {
        const { left, width } = star.getBoundingClientRect()
        const middle = left + width / 2
        const candidate = Math.abs(middle - x)
        if (candidate >= distance) return
        distance = candidate
        next = index + (x <= middle ? 0.5 : 1)
    })
    if (next && next !== value.value) change(next)
}

function pointer(event: PointerEvent) {
    if (!props.disabled) forwardNativePointer(event, '.t-slider__dot')
}

function sliderChange(next: number | number[]) {
    if (props.disabled || (!isRange(next) && !isNumber(next))) return
    sliderValue.value = next
    if (dragging) emit('preview', next)
    if (!dragging) emit('commit', next)
}

function dragEnd(next: number | number[], event: TouchEvent) {
    const dirty = dragging
    dragging = false
    emit('preview')
    if (dirty) ignoreDragClick = true
    if (props.disabled || !dirty || (!isRange(next) && !isNumber(next))) return
    if (event.type === 'touchcancel') {
        sliderValue.value = isNumber(props.value) || isRange(props.value) ? props.value : undefined
        return
    }
    emit('commit', next)
}
</script>

<style scoped>
/* Both star layers use the same SVG size. The overlay clips the selected half. */
.cdp-rate :deep(.t-rate__icon-left > svg) {
    max-width: none;
}
</style>
