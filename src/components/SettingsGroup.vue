<template>
    <section class="settings-group">
        <h2 v-if="title">{{ title }}</h2>
        <t-cell-group theme="card"><slot /></t-cell-group>
    </section>
</template>

<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<style scoped>
.settings-group {
    padding: 0 16px 16px;
}
.settings-group h2 {
    font-size: 12px;
    color: var(--muted);
    font-weight: 650;
    margin: 0 4px 8px;
}
.settings-group :deep(.t-cell-group) {
    margin: 0;
    border-radius: var(--app-cell-card-radius);
}
.settings-group :deep(.t-cell-group > [data-widget-id]:not(:last-child)) {
    border-block-end: 1px solid var(--line);
}
.settings-group :deep(.t-cell__title) {
    font-size: 15px;
}
.settings-group :deep(.t-cell__note) {
    font-size: 13px;
}
</style>
