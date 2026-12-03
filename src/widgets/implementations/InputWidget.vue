<template>
    <AsyncChoices v-if="config.widget === 'autocomplete'" :value="text" :label="label" :options="config.props.options" :disabled="disabled" allow-text @change="emit('change', $event)" @search="emit('search', $event)" />
    <Textarea v-else-if="config.widget === 'textarea'" :value="text" :disabled="disabled" :aria-label="label" :required="required" :maxlength="limits.maxLength" :indicator="limits.maxLength !== undefined" autosize @change="change" />
    <Search v-else-if="config.widget === 'search'" :value="text" :disabled="disabled" :placeholder="label" @change="change" @submit="!composing && emit('search', text)" @compositionstart="composing = true" @compositionend="finishComposition" />
    <Stepper v-else-if="config.widget === 'stepper'" :value="finite(value) ? value : 0" :disabled="disabled" :aria-label="label" v-bind="numbers" @change="changeStepper" />
    <div v-else-if="config.widget === 'slider' || config.widget === 'range-slider'" class="widget-sliders">
        <Slider :value="slider" :range="config.widget === 'range-slider'" :disabled="disabled" aria-hidden="true" v-bind="numbers" label @change="emit('change', $event)" />
        <div class="widget-range-inputs">
            <label v-for="control in sliderControls" :key="control.index">
                {{ control.label }}
                <input type="range" :aria-label="control.label" :value="control.value" :min="control.min" :max="control.max" :step="numbers.step ?? 1" :disabled="disabled" @input="adjustSlider(control.index, $event)" />
            </label>
        </div>
    </div>
    <div v-else class="widget-input" @compositionstart="composing = true" @compositionend="finishComposition">
        <Input :value="text" :name="config.id" :label="label" :disabled="disabled" :required="required" :maxlength="limits.maxLength" :clearable="config.widget !== 'password'" :type="config.widget === 'password' && !revealed ? 'password' : 'text'" :autocomplete="config.widget === 'password' ? 'new-password' : 'off'" :inputmode="config.widget === 'number' ? 'decimal' : config.widget === 'otp' ? 'numeric' : undefined" @change="change" @enter="addTagIfNeeded" />
        <Button v-if="config.widget === 'password'" variant="text" :disabled="disabled" :aria-pressed="revealed" @click="revealed = !revealed">{{ $t(revealed ? 'widgets.hide' : 'widgets.show') }}</Button>
        <template v-if="config.widget === 'tag-input'">
            <Button :disabled="disabled" @click="addTag">{{ $t('widgets.add') }}</Button>
            <div class="widget-tags">
                <Tag v-for="tag in tags" :key="tag"
                    >{{ tag }}
                    <button
                        type="button"
                        :disabled="disabled"
                        :aria-label="$t('widgets.removeNamed', { name: tag })"
                        @click="
                            emit(
                                'change',
                                tags.filter((item) => item !== tag),
                            )
                        "
                    >
                        ×
                    </button></Tag
                >
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Input, Search, Slider, Stepper, Textarea, Tag, Button } from 'tdesign-mobile-vue'
import type { FieldProps } from './field'
import { array, finite, string } from '../core/values'
import AsyncChoices from './AsyncChoices.vue'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [query: string] }>()
const text = shallowRef('')
const revealed = shallowRef(false)
const composing = shallowRef(false)
const tags = computed(() => (array(string)(props.value) ? props.value : []))
const numbers = computed(() => {
    const settings = props.config.props
    return {
        min: 'min' in settings && finite(settings.min) ? settings.min : undefined,
        max: 'max' in settings && finite(settings.max) ? settings.max : undefined,
        step: 'step' in settings ? settings.step : undefined,
    }
})
const limits = computed(() => ('maxLength' in props.config.props ? props.config.props : {}))
const { t } = useI18n()
const slider = computed(() => (finite(props.value) ? props.value : array(finite)(props.value) ? props.value : 0))
const sliderControls = computed(() => {
    const min = numbers.value.min ?? 0
    const max = numbers.value.max ?? 100
    if (!Array.isArray(slider.value)) return [{ index: 0, min, max, value: slider.value, label: props.label }]
    const lower = slider.value[0] ?? min
    const upper = slider.value[1] ?? max
    return [
        { index: 0, min, max: upper, value: lower, label: t('widgets.rangeStart') },
        { index: 1, min: lower, max, value: upper, label: t('widgets.rangeEnd') },
    ]
})
function adjustSlider(index: number, event: Event) {
    if (props.disabled || !(event.target instanceof HTMLInputElement)) return
    const value = event.target.valueAsNumber
    if (!finite(value)) return
    if (Array.isArray(slider.value)) emit('change', index === 0 ? [value, slider.value[1]] : [slider.value[0], value])
    else emit('change', value)
}
watch(
    () => props.value,
    (value) => {
        text.value = string(value) || finite(value) ? String(value) : ''
    },
    { immediate: true },
)

function changeStepper(value: string | number) {
    const next = typeof value === 'number' ? value : value.trim() === '' ? NaN : Number(value)
    if (finite(next)) emit('change', next)
    else emit('invalid')
}
function change(value: string | number) {
    text.value = String(value)
    if (composing.value) return
    switch (props.config.widget) {
        case 'number': {
            const raw = text.value.trim()
            if (raw === '') emit('change', null)
            else if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) && finite(Number(raw))) emit('change', Number(raw))
            else emit('invalid')
            break
        }
        case 'tag-input':
            break
        default:
            emit('change', text.value)
    }
}
function finishComposition() {
    composing.value = false
    change(text.value)
}
function addTagIfNeeded() {
    if (props.config.widget === 'tag-input') addTag()
}
function addTag() {
    const tag = text.value.trim()
    if (composing.value || !tag) return
    if (tags.value.includes(tag) || tags.value.length >= 30) {
        emit('invalid')
        return
    }
    emit('change', [...tags.value, tag])
    text.value = ''
}
</script>

<style scoped>
.widget-range-inputs label {
    display: grid;
    grid-template-columns: minmax(4rem, 1fr) minmax(4rem, 2fr);
    align-items: center;
    gap: 8px;
}
.widget-range-inputs input {
    width: 100%;
    min-height: 44px;
    accent-color: var(--accent);
}
.widget-input {
    min-width: 0;
}
.widget-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}
.widget-tags button {
    min-height: 44px;
    min-width: 44px;
}
</style>
