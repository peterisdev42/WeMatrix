<template>
    <CdpSegmentedBar v-model="selected" :label="resolveValue(config.label)" :options="options" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { resolveValue } from '../core/values'
import type { SegmentedToolbarConfig } from '../core/page'
import CdpSegmentedBar from './CdpSegmentedBar.vue'

const props = defineProps<{ config: SegmentedToolbarConfig }>()
const selected = computed({
    get: () => props.config.read(),
    set: (value) => props.config.change(value),
})
const options = computed(() => resolveValue(props.config.options).map((option) => ({
    value: option.value,
    label: resolveValue(option.label),
    disabled: resolveValue(option.disabled ?? false),
})))
</script>
