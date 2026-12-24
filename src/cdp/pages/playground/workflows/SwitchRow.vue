<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { CdpSwitchRow } from '@/cdp'
import { feedback, record, useRequest } from './adapter'
import { labels, t } from './text'

const props = defineProps<{
    title: string
    description?: string
    group?: string
    initial: boolean
    action: string
    state?: 'sync' | 'disabled' | 'readonly' | 'retry'
}>()
const checked = ref(props.initial)
const { pending, send } = useRequest()
let first = true
function failed() {
    const name = props.group ? props.group + ' · ' + props.title : props.title
    feedback(t(name + '更新失败，请重试', 'Could not update ' + name + '. Try again.'), 'bottom')
}

onMounted(async () => {
    if (props.state === 'sync') {
        const result = await send(props.action + '.sync', checked.value, 'ok', 7000)
        if (result === 'network') failed()
    }
})
async function toggle(value: boolean | string | number) {
    if (pending.value || value === checked.value || props.state === 'disabled' || props.state === 'readonly') return
    const previous = checked.value
    checked.value = Boolean(value)
    record(props.action + '.change', checked.value)
    const outcome = await send(props.action, checked.value, props.state === 'retry' && first ? 'network' : 'ok')
    first = false
    if (outcome !== 'ok') {
        checked.value = previous
        if (outcome !== 'aborted') failed()
    }
}
</script>

<template>
    <CdpSwitchRow :title="title" :description="description" :value="checked" :busy="pending" :disabled="state === 'disabled'" :readonly-text="state === 'readonly' ? (checked ? labels.selected : labels.unselected) : undefined" @change="toggle" />
</template>
