<template>
    <div ref="host" @keydown="adjust">
        <Slider :value="value" :range="range" :disabled="disabled" :min="min" :max="max" :step="step" label @change="emit('change', $event)" />
    </div>
</template>

<script setup lang="ts">
import { useTemplateRef, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Slider } from 'tdesign-mobile-vue'

const props = withDefaults(defineProps<{ value: number | number[]; range: boolean; disabled: boolean; label: string; min?: number; max?: number; step?: number }>(), { min: 0, max: 100, step: 1 })
const emit = defineEmits<{ change: [value: number | number[]] }>()
const host = useTemplateRef<HTMLElement>('host')
const { t } = useI18n()
// 1.17.2 has no thumb slot or keyboard semantics. Add them to the existing indicators.
const thumbs = () => [...(host.value?.querySelectorAll<HTMLElement>('.t-slider__dot') ?? [])]
const values = () => (Array.isArray(props.value) ? props.value : [props.value])
function bounds(index: number, current: number[]) {
    return [index === 1 ? (current[0] ?? props.min) : props.min, index === 0 && props.range ? (current[1] ?? props.max) : props.max]
}
watchEffect(
    () => {
        const current = values()
        thumbs().forEach((thumb, index) => {
            const [min, max] = bounds(index, current)
            thumb.tabIndex = props.disabled ? -1 : 0
            thumb.setAttribute('role', 'slider')
            thumb.setAttribute('aria-label', props.range ? props.label + ' · ' + t(index === 0 ? 'widgets.start' : 'widgets.end') : props.label)
            thumb.setAttribute('aria-valuemin', String(min))
            thumb.setAttribute('aria-valuemax', String(max))
            thumb.setAttribute('aria-valuenow', String(current[index] ?? min))
            thumb.setAttribute('aria-disabled', String(props.disabled))
        })
    },
    { flush: 'post' },
)
function adjust(event: KeyboardEvent) {
    const index = event.target instanceof HTMLElement ? thumbs().indexOf(event.target) : -1
    if (props.disabled || index < 0) return
    const current = values().slice()
    const [min = props.min, max = props.max] = bounds(index, current)
    const value = current[index] ?? min
    const update = { ArrowLeft: value - props.step, ArrowDown: value - props.step, ArrowRight: value + props.step, ArrowUp: value + props.step, Home: min, End: max }
    const next = Object.entries(update).find(([key]) => key === event.key)?.[1]
    if (next === undefined) return
    event.preventDefault()
    current[index] = Math.min(max, Math.max(min, Number(next.toPrecision(12))))
    emit('change', props.range ? current : current[index])
}
</script>
