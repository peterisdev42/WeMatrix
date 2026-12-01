<template>
    <nav class="app-tabs" :aria-label="$t('navigation.main')">
        <t-tab-bar :value="active" :fixed="false" :safe-area-inset-bottom="false" :split="false" :bordered="false" @update:value="change">
            <t-tab-bar-item v-for="tab in tabs" :key="tab.id" :value="tab.id" tabindex="0" @keydown.enter="change(tab.id)" @keydown.space.prevent="change(tab.id)">
                <template #icon><AppIcon :name="tab.icon" size="22px" /></template>
                {{ tab.label }}
            </t-tab-bar-item>
        </t-tab-bar>
    </nav>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import AppIcon from './AppIcon.vue'
import { useRouter } from 'vue-router'
import type { HomeTab } from '@/stores/matrix'

defineProps<{ active: HomeTab }>()
const router = useRouter()
const tabs = [
    {
        id: 'message',
        get label() {
            return t('navigation.message')
        },
        icon: 'chat',
    },
    {
        id: 'space',
        get label() {
            return t('navigation.space')
        },
        icon: 'chat-double',
    },
    {
        id: 'discover',
        get label() {
            return t('navigation.discover')
        },
        icon: 'compass',
    },
    {
        id: 'me',
        get label() {
            return t('navigation.me')
        },
        icon: 'user',
    },
] as const

function change(value?: string | number | (string | number)[]) {
    const tab = tabs.find(({ id }) => id === value)
    if (tab) void router.replace({ name: tab.id })
}
</script>

<style scoped>
.app-tabs {
    flex: none;
    border-top: 1px solid var(--line);
    background: var(--surface);
    padding-bottom: var(--safe-bottom);
    --td-tab-bar-active-color: var(--accent);
    --td-tab-bar-color: var(--muted);
    --td-tab-bar-bg-color: var(--surface);
    --td-tab-bar-height: 58px;
}
</style>
