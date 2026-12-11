<template>
    <div class="home-settings page-shell">
        <CdpPage :config="config" :adapters="adapters" />
        <div class="home-settings__notices"><PersistentNoticeBar /></div>
        <AppTabs class="home-settings__tabs" active="me" />
    </div>
</template>

<script setup lang="ts">
import { CdpPage } from '@/cdp'
import AppTabs from '@/components/AppTabs.vue'
import PersistentNoticeBar from '@/components/PersistentNoticeBar.vue'
import { useCdpAdapters } from '@/router/cdp-navigation'
import { useMatrixStore } from '@/stores/matrix'
import { homeSettings } from './config'

const adapters = useCdpAdapters(false)
const config = homeSettings(useMatrixStore())
</script>

<style scoped>
.home-settings {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto auto minmax(0, 1fr) auto / minmax(0, 1fr);
    padding-inline: var(--safe-left) var(--safe-right);
    background: var(--td-bg-color-page);
}
.home-settings :deep(.cdp-page) {
    display: contents;
}
.home-settings :deep(.cdp-navbar) {
    grid-row: 1;
}
.home-settings__notices {
    grid-row: 2;
}
.home-settings :deep(.cdp-content) {
    grid-row: 3;
    padding-bottom: 0;
}
.home-settings__tabs {
    grid-row: 4;
}
</style>
