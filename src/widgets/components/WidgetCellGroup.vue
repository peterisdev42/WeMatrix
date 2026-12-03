<template>
    <section class="widget-group" data-widget-card>
        <h2 v-if="title">{{ title }}</h2>
        <CellGroup class="widget-group-card" theme="card"><slot /></CellGroup>
    </section>
</template>

<script setup lang="ts">
import { CellGroup } from 'tdesign-mobile-vue'
defineProps<{ title?: string }>()
</script>

<style scoped>
.widget-group {
    min-width: 0;
}
.widget-group-card > :deep(.t-cell-group) {
    border-radius: var(--app-cell-card-radius);
}
.widget-group-card :deep(.t-cell-group > [data-widget-id]:not(:last-child)),
.widget-group-card :deep(.t-cell-group > [data-widget-group-row]:not(:last-child)) {
    border-block-end: 1px solid var(--line);
}
.widget-group h2 {
    font-size: 12px;
    font-weight: 650;
    color: var(--muted);
    margin: 0 4px 8px;
}
</style>
