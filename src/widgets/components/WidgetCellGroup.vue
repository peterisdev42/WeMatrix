<template>
    <section class="widget-group">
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
.widget-group-card {
    margin: 0;
    border-radius: var(--app-cell-card-radius);
}
.widget-group h2 {
    font-size: 12px;
    font-weight: 650;
    color: var(--muted);
    margin: 0 4px 8px;
}
</style>
