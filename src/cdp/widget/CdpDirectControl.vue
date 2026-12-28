<template>
    <Stepper v-if="config.kind === 'stepper'" v-bind="numeric" :value="value" :disabled :aria-label="label" @change="step" />
    <CdpSwitchControl v-else-if="config.kind === 'switch'" :value="props.value === true" :disabled="disabled && !pending" :busy="pending" :label="label" @change="change" />
    <Checkbox v-else-if="config.kind === 'checkbox'" icon="rectangle" :checked="props.value === true" :disabled :aria-label="label" role="checkbox" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :aria-checked="props.value === true" @keydown="toggle" @change="change" />
    <Segmented v-else-if="config.kind === 'segmented'" block :options="optionsNative" :value="encoded" :disabled :aria-label="label" :tabindex="disabled ? -1 : 0" @keydown="segmentKey" @change="choice($event.value)" />
    <Rate v-else-if="config.kind === 'rate'" class="cdp-rate" placement="" :gap="rateGap" :value="ratePreview ?? value" :count="config.count" :allow-half="config.allowHalf" :disabled :aria-label="label" role="slider" :aria-valuenow="ratePreview ?? value" :aria-valuemin="0" :aria-valuemax="config.count ?? 5" :tabindex="disabled ? -1 : 0" @keydown="rateKey" @click.capture="alignRatePointer" @touchstart.capture="startRate" @touchmove.capture="moveRate" @touchend="endRate" @touchcancel="cancelRate" @change="rateChange" />
    <CdpSliderTrack v-else :label="label" :value="sliderValue" :disabled="disabled && !pending" :busy="pending" v-bind="numeric" indexed-endpoints @preview="emit('preview', $event)" @commit="commitSlider" />
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Checkbox, Rate, Segmented, Stepper } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { WidgetConfig } from './types'
import type { FormFieldConfig } from '../form/types'
import CdpSliderTrack from '../components/CdpSliderTrack.vue'
import CdpSwitchControl from '../components/CdpSwitchControl.vue'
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
const sliderValue = computed(() => isRange(props.value) || isNumber(props.value) ? props.value : numeric.value.min ?? 0)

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

function increment(key: string, current: number, min: number, max: number, by: number) {
    if (key === 'Home') return min
    if (key === 'End') return max
    if (key === 'ArrowLeft' || key === 'ArrowDown') return Math.max(min, current - by)
    if (key === 'ArrowRight' || key === 'ArrowUp') return Math.min(max, current + by)
}

function rateKey(event: KeyboardEvent) {
    if (props.disabled || props.config.kind !== 'rate') return
    const next = increment(event.key, value.value ?? 0, 0, props.config.count ?? 5, props.config.allowHalf ? 0.5 : 1)
    if (next === undefined) return
    event.preventDefault()
    change(next)
}

const rateGap = 8
const ratePreview = shallowRef<number>()

function alignRatePointer(point: MouseEvent | Touch) {
    if (props.disabled || props.config.kind !== 'rate' || !props.config.allowHalf) return
    // Rate 1.17.2 adds the entire gap before dividing by the star stride.
    // Center that allowance so its half-step boundary crosses the visible midpoint.
    Object.defineProperty(point, 'pageX', { configurable: true, value: point.pageX - rateGap / 2 })
}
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
    else alignRatePointer(touch)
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

function commitSlider(value: number | number[]) {
    if (isRange(value) || isNumber(value)) emit('commit', value)
}
</script>

<style scoped>

/* Both star layers use the same SVG size. The overlay clips the selected half. */
.cdp-rate :deep(.t-rate__icon-left > svg) {
    max-width: none;
}
</style>
