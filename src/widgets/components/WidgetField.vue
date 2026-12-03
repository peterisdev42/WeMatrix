<template>
    <div v-if="implementation" :data-widget-implementation="config.widget">
        <component :is="implementation" v-bind="$props" @change="emit('change', $event)" @invalid="emit('invalid')" @search="emit('search', $event)" />
    </div>
</template>

<script setup lang="ts">
import type { FieldProps } from '../implementations/field'
import CompositeWidget from '../implementations/CompositeWidget.vue'
import InputWidget from '../implementations/InputWidget.vue'
import MediaWidget from '../implementations/MediaWidget.vue'
import SelectionWidget from '../implementations/SelectionWidget.vue'
import TemporalWidget from '../implementations/TemporalWidget.vue'
import { registry } from '../core/registry'
import { computed } from 'vue'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [value: string] }>()
const implementations = { input: InputWidget, selection: SelectionWidget, temporal: TemporalWidget, media: MediaWidget, composite: CompositeWidget }
const implementation = computed(() => {
    const key = registry[props.config.widget].implementation
    return key === 'information' || key === 'action' || key === 'native-file' ? undefined : implementations[key]
})
</script>
