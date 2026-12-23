<script setup lang="ts">
import { onMounted, onUpdated, ref, watch } from 'vue'
import type { SliderValue } from 'tdesign-mobile-vue'
import { feedback, record, useRequest } from './adapter'
import { t } from './text'

const props = defineProps<{ title: string; initial: SliderValue; description?: string; action: string; draft?: boolean; locked?: boolean }>()
const emit = defineEmits<{ commit: [SliderValue] }>()
const clone = (value: SliderValue) => (Array.isArray(value) ? [...value] : value)
const saved = ref(clone(props.initial))
const preview = ref(clone(props.initial))
const range = Array.isArray(props.initial)
const host = ref<HTMLElement>()
const { pending, send } = useRequest()
let gesture: { x: number; y: number; direction?: 'x' | 'y' } | undefined

watch(
    () => props.initial,
    (next) => {
        saved.value = clone(next)
        preview.value = clone(next)
    },
)

async function commit(value: SliderValue) {
    if (props.locked || pending.value || String(value) === String(saved.value)) return
    if (props.draft) {
        saved.value = clone(value)
        emit('commit', clone(value))
        return
    }
    const result = await send(props.action, clone(value))
    if (result === 'ok') {
        saved.value = clone(value)
        emit('commit', clone(value))
    } else {
        preview.value = clone(saved.value)
        if (result !== 'aborted') feedback()
    }
}

function change(value: SliderValue) {
    if (props.locked || pending.value) return
    preview.value = clone(value)
    record(props.action + '.change', clone(value))
    if (!gesture) void commit(value)
}

function start({ e }: { e: TouchEvent }) {
    const touch = e.changedTouches[0]
    if (touch && !props.locked && !pending.value) gesture = { x: touch.clientX, y: touch.clientY }
    record(props.action + '.dragstart')
}
function move(event: TouchEvent) {
    const touch = event.changedTouches[0]
    if (!gesture || !touch) return
    const x = Math.abs(touch.clientX - gesture.x)
    const y = Math.abs(touch.clientY - gesture.y)
    if (!gesture.direction && Math.max(x, y) >= 5) gesture.direction = x >= y ? 'x' : 'y'
    // The native thumb prevents vertical default on every touchmove. Let the
    // browser scroll until a horizontal gesture has been established.
    if (gesture.direction !== 'x') event.stopPropagation()
}
function end(value: SliderValue, { e }: { e: TouchEvent }) {
    const current = gesture
    gesture = undefined
    record(props.action + '.dragend', e.type)
    if (!current) return
    if (e.type === 'touchcancel' || current.direction !== 'x') {
        preview.value = clone(saved.value)
        return
    }
    void commit(value)
}

function keyboard(event: KeyboardEvent) {
    if (props.locked || pending.value || !(event.target instanceof HTMLElement)) return
    const index = Number(event.target.dataset.thumb)
    if (!Number.isInteger(index)) return
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }
    const delta = deltas[event.key]
    if (delta === undefined && !['Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const values = Array.isArray(preview.value) ? [...preview.value] : [preview.value]
    const min = index === 1 ? values[0]! : 0
    const max = range && index === 0 ? values[1]! : 100
    const value = event.key === 'Home' ? min : event.key === 'End' ? max : values[index]! + (delta ?? 0)
    values[index] = Math.max(min, Math.min(max, value))
    change(range ? values : values[0]!)
}

function nameThumbs() {
    const values = Array.isArray(preview.value) ? preview.value : [preview.value]
    host.value?.querySelectorAll<HTMLElement>('.t-slider__dot').forEach((thumb, index) => {
        const endpoint = index === 0 ? t('下限', 'Lower bound') : t('上限', 'Upper bound')
        thumb.dataset.thumb = String(index)
        thumb.tabIndex = 0
        thumb.setAttribute('role', 'slider')
        thumb.setAttribute('aria-label', props.title + (range ? ' · ' + endpoint : ''))
        thumb.setAttribute('aria-valuemin', String(index === 1 ? values[0] : 0))
        thumb.setAttribute('aria-valuemax', String(range && index === 0 ? values[1] : 100))
        thumb.setAttribute('aria-valuenow', String(values[index]))
        thumb.setAttribute('aria-disabled', String(props.locked || pending.value))
    })
}
onMounted(nameThumbs)
onUpdated(nameThumbs)
</script>

<template>
    <t-cell class="reference-slider-cell" :title="title" :note="Array.isArray(preview) ? preview.join('–') + '%' : preview + '%'">
        <template #description>
            <div v-if="description">{{ description }}</div>
            <div ref="host" class="reference-track" @keydown="keyboard" @touchmove.capture="move">
                <t-slider :value="preview" :range="range" :disabled="locked || pending" :min="0" :max="100" :step="1" @change="change" @dragstart="start" @dragend="end" />
            </div>
        </template>
    </t-cell>
</template>

<style scoped>
.reference-slider-cell {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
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
    width: 100%;
    touch-action: pan-y;
}
</style>
