<template>
    <section ref="group" class="cdp-group">
        <CellGroup theme="card" :bordered="bordered" :title="title ? resolveValue(title) : undefined">
            <p v-if="description" class="cdp-group__description">{{ resolveValue(description) }}</p>
            <slot />
        </CellGroup>
    </section>
</template>

<script setup lang="ts">
import { onMounted, onUpdated, provide, useTemplateRef } from 'vue'
import { CellGroup } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { LocalText } from '../core/values'
import { cellGroupTitle } from './group-context'

const props = withDefaults(defineProps<{ title?: LocalText; description?: LocalText; bordered?: boolean }>(), { bordered: undefined })
provide(cellGroupTitle, () => resolveValue(props.title ?? ''))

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
