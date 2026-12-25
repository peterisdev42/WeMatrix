<script setup lang="ts">
import { h } from 'vue'
import { Cell } from 'tdesign-mobile-vue'
import CdpSwitchControl from './CdpSwitchControl.vue'

const props = defineProps<{
    title: string
    description?: string
    value: boolean
    busy?: boolean
    disabled?: boolean
    readonlyText?: string
}>()
const emit = defineEmits<{ change: [boolean] }>()

const control = () => h(CdpSwitchControl, {
    label: props.title,
    value: props.value,
    disabled: props.disabled,
    busy: props.busy,
    onChange: (value) => emit('change', value),
})
</script>

<template>
    <Cell :title="title" :description="description" :right-icon="readonlyText === undefined ? control : undefined" :note="readonlyText" align="middle" />
</template>
