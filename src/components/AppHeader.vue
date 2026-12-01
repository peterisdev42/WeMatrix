<template>
    <header class="app-header" :class="{ 'app-header--action': $slots.action }">
        <t-navbar :fixed="false" :safe-area-inset-top="false" :animation="false">
            <template #left v-if="back">
                <t-button type="button" variant="text" shape="square" :aria-label="backLabel ?? $t('common.back')" @pointerdown="keepEditingFocus" @click="emit('back')">
                    <template #icon><AppIcon :name="backIcon ?? 'chevron-left'" size="24px" /></template>
                </t-button>
            </template>
            <template #title>
                <div class="header-title">
                    <h1>
                        <span class="header-title__text">{{ title }}</span>
                        <slot name="title-suffix" />
                    </h1>
                    <p v-if="subtitle">{{ subtitle }}</p>
                </div>
            </template>
            <template #right v-if="$slots.action || menu">
                <slot name="action">
                    <t-button v-if="menu" variant="text" shape="square" :aria-label="menu" @click="emit('menu')">
                        <template #icon><AppIcon :name="menuIcon ?? 'ellipsis'" size="24px" /></template>
                    </t-button>
                </slot>
            </template>
        </t-navbar>
    </header>
</template>

<script setup lang="ts">
import type { IconName } from '@/icons'
import AppIcon from './AppIcon.vue'
defineProps<{ title: string; subtitle?: string; back?: boolean; backIcon?: IconName; backLabel?: string; menu?: string; menuIcon?: IconName }>()
const emit = defineEmits<{ back: []; menu: [] }>()

function keepEditingFocus(event: PointerEvent) {
    const focused = document.activeElement
    if (event.button !== 0 || !(focused instanceof HTMLElement)) return
    // Blurring an editor can move the mobile viewport before the click reaches this button.
    if (focused.matches('input, textarea') || focused.isContentEditable) event.preventDefault()
}
</script>

<style scoped>
.app-header {
    flex: none;
    padding-top: var(--safe-top);
    border-bottom: 1px solid var(--line);
    background: var(--surface);
    --td-navbar-height: 56px;
}
.app-header :deep(.t-navbar__center) {
    padding-inline: 64px;
}
.app-header--action :deep(.t-navbar__center) {
    padding-inline: 96px;
}
.header-title {
    min-width: 0;
    text-align: center;
}
.header-title h1 {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font: var(--td-font-title-large);
    font-weight: 600;
}
.header-title__text,
.header-title p {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.header-title p {
    color: var(--muted);
    font-size: 12px;
}
</style>
