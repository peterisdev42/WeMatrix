<script setup lang="ts">
import { ref } from 'vue'
import { Cell, Loading, type SliderValue } from 'tdesign-mobile-vue'
import { t } from '@/i18n'
import CdpSliderTrack from './CdpSliderTrack.vue'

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
function update(value: SliderValue) {
    preview.value = value
    emit('preview', clone(value))
}
</script>

<template>
    <Cell class="reference-slider-cell" :title="title" :note="formatValue?.(preview) ?? (Array.isArray(preview) ? preview.join('–') : String(preview))" :aria-busy="busy">
        <template #description>
            <div v-if="description">{{ description }}</div>
            <div class="reference-track">
                <CdpSliderTrack :label="title" :value="value" :disabled="disabled" :busy="busy" :min="min" :max="max" :step="step" @preview="update" @commit="emit('commit', $event)" @dragstart="emit('dragstart')" @dragend="emit('dragend', $event)" />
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
