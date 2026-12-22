<template>
    <CdpDisclosure :id="widget.id" :title="title" :description="desc" :icon="widget.icon" :disabled="disabled" v-model="expanded">
        <p v-if="'text' in value">{{ value.text }}</p>
        <dl v-else>
            <template v-for="(item, index) in value.items" :key="index">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
            </template>
        </dl>
    </CdpDisclosure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { WidgetConfig } from './types'
import { useCellDescription } from '../list/group-context'
import CdpDisclosure from './CdpDisclosure.vue'

const props = defineProps<{ widget: WidgetConfig<'readonly-collapse'> }>()
const runtime = useRuntime()
const value = computed(() => props.widget.binding.read())
const title = computed(() => runtime.title(props.widget))
const describe = useCellDescription(() => title.value)
const desc = computed(() => describe(resolveValue(props.widget.description ?? ''), disabled.value ? resolveValue(props.widget.disabledReason ?? '') : ''))
const disabled = computed(() => resolveValue(props.widget.disabled ?? false) || !resolveValue(props.widget.binding.available ?? true) || resolveValue(props.widget.binding.readonly ?? false))
const expanded = ref(props.widget.defaultExpanded ?? false)
</script>

<style scoped>
p,
dl {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
dd {
    margin: 0 0 4px;
}
</style>
