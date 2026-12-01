<template>
    <div class="page-shell" :class="{ 'page-shell--plain': tone === 'plain' }">
        <div v-if="$slots.header" class="page-shell__header"><slot name="header" /></div>
        <main class="page-shell__content" :class="{ 'page-shell__content--footer': footer }">
            <slot />
        </main>
        <div v-if="$slots.footer" class="page-shell__footer"><slot name="footer" /></div>
    </div>
</template>

<script setup lang="ts">
defineProps<{ footer?: boolean; tone?: 'default' | 'plain' }>()
</script>

<style scoped>
.page-shell {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
    background: var(--canvas);
    padding-inline: var(--safe-left) var(--safe-right);
}
.page-shell--plain {
    background: var(--surface);
}
.page-shell__header {
    grid-row: 1;
}
.page-shell__footer {
    grid-row: 3;
}
.page-shell__content {
    grid-row: 2;
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
    padding-bottom: var(--safe-bottom);
}
.page-shell__content--footer {
    padding-bottom: 0;
}
</style>
