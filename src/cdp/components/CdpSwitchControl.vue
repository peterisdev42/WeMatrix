<script setup lang="ts">
import { Switch } from 'tdesign-mobile-vue'
import { activate } from './keyboard'

defineProps<{ label: string; value: boolean; disabled?: boolean; busy?: boolean }>()
const emit = defineEmits<{ change: [boolean] }>()
</script>

<template>
    <Switch :value="value" :disabled="disabled" :loading="busy" role="switch" :tabindex="disabled ? -1 : 0" :aria-label="label" :aria-checked="value" :aria-disabled="Boolean(disabled || busy)" :aria-busy="Boolean(busy)" @keydown="activate" @change="!disabled && !busy && emit('change', Boolean($event))" />
</template>
