<script setup lang="ts">
import type { SliderValue } from 'tdesign-mobile-vue'
import { CdpSliderRow } from '@/cdp'
import { feedback, record, useRequest } from './adapter'

const props = defineProps<{ title: string; initial: SliderValue; description?: string; action: string; draft?: boolean; locked?: boolean }>()
const emit = defineEmits<{ commit: [SliderValue] }>()
const { pending, send } = useRequest()
const format = (value: SliderValue) => (Array.isArray(value) ? value.join('–') : value) + '%'

async function commit(value: SliderValue) {
    if (props.draft) {
        emit('commit', value)
        return
    }
    const result = await send(props.action, value)
    if (result === 'ok') emit('commit', value)
    else if (result !== 'aborted') feedback()
}
</script>

<template>
    <CdpSliderRow :title="title" :value="initial" :description="description" :format-value="format" :disabled="locked" :busy="pending" @commit="commit" @preview="record(action + '.change', $event)" @dragstart="record(action + '.dragstart')" @dragend="record(action + '.dragend', $event)" />
</template>
