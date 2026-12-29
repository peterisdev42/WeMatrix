<template>
    <section ref="group" class="cdp-group">
        <CellGroup theme="card" :bordered="bordered" :title="groupTitle">
            <p v-if="groupDescription" class="cdp-group__description">{{ groupDescription }}</p>
            <slot />
        </CellGroup>
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, provide, useTemplateRef } from 'vue'
import { CellGroup } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { LocalText } from '../core/values'
import { cellGroupTitle } from './group-context'

const props = withDefaults(defineProps<{ title?: LocalText; description?: LocalText; bordered?: boolean }>(), { bordered: undefined })
const groupTitle = computed(() => resolveValue(props.title ?? '').trim() || undefined)
const groupDescription = computed(() => resolveValue(props.description ?? '').trim())
provide(cellGroupTitle, () => groupTitle.value ?? '')

const group = useTemplateRef('group')
function labelHeading() {
    const heading = group.value?.querySelector('.t-cell-group__title')
    heading?.setAttribute('role', 'heading')
    heading?.setAttribute('aria-level', '2')
}
onMounted(labelHeading)
onUpdated(labelHeading)
</script>

<style scoped>
.cdp-group__description {
    margin: 0;
    padding: var(--td-spacer, 8px) var(--td-cell-horizontal-padding, 16px) 0;
    color: var(--td-text-color-secondary);
    font: var(--td-font-body-medium);
}
</style>
