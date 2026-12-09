<template>
    <div class="mcr-editor">
        <CellWidget v-for="child in children" :key="child.id" :widget="child" :disabled="disabled" @update:value="edit(child.id, $event)" @draft="edit" @submit="emit('submit')" />
    </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { Json } from '@/mcr'
import type { McrField } from '@/mcr-ui/adapter'
import { editChild, projectChildren } from '@/mcr-ui/widget-codecs'
import { t } from '@/i18n'
import CellWidget from '@/widgets/CellWidget.vue'
import type { WidgetValue } from '@/widgets/types'

const props = defineProps<{ field: McrField; peers: readonly string[]; disabled?: boolean }>()
const model = defineModel<Json>()
const emit = defineEmits<{ submit: [] }>()
const drafts = shallowRef<Record<string, string>>({})
const children = computed(() => projectChildren(props.field, model.value, drafts.value, props.peers, t))

function edit(id: string, value: WidgetValue) {
    if (props.disabled) return
    const key = id.slice(props.field.capabilityId.length + 1)
    const next = editChild(props.field, model.value, key, value, props.peers)
    if (next.draft !== undefined) drafts.value = { ...drafts.value, [key]: next.draft }
    model.value = next.value
}
</script>

<style scoped>
.mcr-editor {
    display: grid;
    gap: 4px;
    min-width: 0;
    text-align: start;
}
.mcr-editor :deep(.widget-row) {
    --td-cell-horizontal-padding: 0;
}
</style>
