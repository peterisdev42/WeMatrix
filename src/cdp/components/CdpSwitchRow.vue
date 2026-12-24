<script setup lang="ts">
import { h } from 'vue'
import { Cell, Switch } from 'tdesign-mobile-vue'
import { activate } from './keyboard'

const props = defineProps<{
    title: string
    description?: string
    value: boolean
    busy?: boolean
    disabled?: boolean
    readonlyText?: string
}>()
const emit = defineEmits<{ change: [boolean] }>()

const control = () => h(Switch, {
    value: props.value,
    disabled: props.disabled,
    loading: props.busy,
    role: 'switch',
    tabindex: props.disabled ? undefined : 0,
    'aria-label': props.title,
    'aria-checked': props.value,
    'aria-disabled': Boolean(props.disabled || props.busy),
    'aria-busy': Boolean(props.busy),
    onChange: (value) => {
        if (!props.disabled && !props.busy) emit('change', Boolean(value))
    },
    onKeydown: activate,
})
</script>

<template>
    <Cell :title="title" :description="description" :right-icon="readonlyText === undefined ? control : undefined" :note="readonlyText" align="middle" />
</template>
