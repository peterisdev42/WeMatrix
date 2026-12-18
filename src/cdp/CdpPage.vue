<template>
    <div class="cdp-page" :class="{ 'cdp-page--search': config.search }" :data-cdp-page="config.id">
        <Empty v-if="validation" role="alert" :description="validation" />
        <template v-else>
            <CdpNavbar :config="config.navbar" />
            <CdpSearch v-if="config.search" v-model="runtime.searchQuery.value" :config="config.search" />
            <CdpList :blocks="config.blocks" :description="config.description" :pull-to-refresh="config.pullToRefresh" />
        </template>
        <Dialog v-if="request" :visible="true" :title="t('cdp.discardTitle')" :content="t('cdp.discardDescription')" :cancel-btn="t('cdp.keepEditing')" :confirm-btn="{ content: t('cdp.discard'), theme: 'danger' }" close-on-overlay-click @confirm="done(true)" @close="done(false)" />
    </div>
</template>

<script setup lang="ts">
import { computed, inject, onScopeDispose, shallowRef, toRef, watch } from 'vue'
import { Dialog, Empty } from 'tdesign-mobile-vue'
import { matchedRouteKey, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import type { PageAdapters, PageConfig } from './core/page'
import { assertPageConfig } from './core/validate'
import CdpSearch from './CdpSearch.vue'
import CdpList from './list/CdpList.vue'
import CdpNavbar from './navbar/CdpNavbar.vue'
import { provideRuntime } from './runtime/context'

const props = defineProps<{ config: PageConfig; adapters: PageAdapters }>()
const runtime = provideRuntime(toRef(props, 'config'), toRef(props, 'adapters'))
watch(
    () => props.config.id,
    () => {
        runtime.searchQuery.value = ''
    },
)
const t = (key: string) => props.adapters.translate(key)
const validation = computed(() => {
    try {
        assertPageConfig(props.config)
        return undefined
    } catch (cause) {
        if (import.meta.env.DEV) throw cause
        return t('cdp.invalidConfiguration')
    }
})

const request = shallowRef<{ result: Promise<boolean>; resolve: (discard: boolean) => void }>()
function guard() {
    if (!runtime.dirty.value) return true
    if (request.value) return request.value.result
    let resolve: (discard: boolean) => void = () => undefined
    const result = new Promise<boolean>((settle) => {
        resolve = settle
    })
    request.value = { result, resolve }
    return result
}
function done(discard: boolean) {
    const pending = request.value
    request.value = undefined
    pending?.resolve(discard)
}
if (inject(matchedRouteKey, null)) {
    onBeforeRouteLeave(guard)
    onBeforeRouteUpdate(guard)
}
onScopeDispose(() => done(false))
</script>

<style scoped>
.cdp-page {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    padding-inline: var(--safe-left, 0px) var(--safe-right, 0px);
    background: var(--td-bg-color-page);
}
.cdp-page--search {
    grid-template-rows: auto auto minmax(0, 1fr);
}
</style>
