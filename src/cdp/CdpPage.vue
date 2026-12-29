<template>
    <div class="cdp-page" :class="{ 'cdp-page--workflow': $slots.workflow }" :data-cdp-page="config.id">
        <Empty v-if="validation" role="alert" :description="validation" />
        <slot v-else-if="$slots.workflow" name="workflow" />
        <template v-else>
            <CdpPageHeader>
                <CdpNavbar :config="config.navbar" />
                <template v-if="config.search" #search>
                    <CdpSearch v-model="searchQuery" :config="config.search" />
                </template>
                <template v-if="config.segmented || $slots.leading" #tools>
                    <CdpConfiguredSegmented v-if="config.segmented" :config="config.segmented" />
                    <slot v-else name="leading" />
                </template>
            </CdpPageHeader>
            <CdpList :blocks="config.blocks" :description="config.description" :pull-to-refresh="config.pullToRefresh" />
        </template>
        <CdpAccessibleDialog v-if="runtime.writeDialog.value" :visible="true" :title="t('cdp.actionFailed')" :content="runtime.writeDialog.value" :confirm-btn="t('cdp.confirm')" dismiss-on-overlay @cancel="runtime.writeDialog.value = undefined" @confirm="runtime.writeDialog.value = undefined" />
        <Dialog v-if="request" :visible="true" :title="t('cdp.discardTitle')" :content="t('cdp.discardDescription')" :cancel-btn="t('cdp.keepEditing')" :confirm-btn="{ content: t('cdp.discard'), theme: 'danger' }" close-on-overlay-click @confirm="done(true)" @close="done(false)" />
    </div>
</template>

<script setup lang="ts">
import './components/form-surface.css'
import { computed, inject, onScopeDispose, shallowRef, toRef, watch } from 'vue'
import { Dialog, Empty } from 'tdesign-mobile-vue'
import { matchedRouteKey, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import type { PageAdapters, PageConfig } from './core/page'
import { assertPageConfig } from './core/validate'
import CdpAccessibleDialog from './components/CdpAccessibleDialog.vue'
import CdpSearch from './CdpSearch.vue'
import CdpConfiguredSegmented from './components/CdpConfiguredSegmented.vue'
import CdpPageHeader from './components/CdpPageHeader.vue'
import CdpList from './list/CdpList.vue'
import CdpNavbar from './navbar/CdpNavbar.vue'
import { provideRuntime } from './runtime/context'

const props = defineProps<{ config: PageConfig; adapters: PageAdapters }>()
const runtime = provideRuntime(toRef(props, 'config'), toRef(props, 'adapters'))
const managedQuery = defineModel<string>('searchQuery')
const searchQuery = computed({
    get: () => managedQuery.value ?? runtime.searchQuery.value,
    set: (value: string) => {
        if (managedQuery.value !== undefined) managedQuery.value = value
        else runtime.searchQuery.value = value
    },
})
watch(managedQuery, (value) => {
    if (value !== undefined) runtime.searchQuery.value = value
}, { immediate: true, flush: 'sync' })
watch(() => props.config.id, () => {
    if (managedQuery.value === undefined) runtime.searchQuery.value = ''
})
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
    if (runtime.closeFormLayer()) return false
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
defineExpose({ resetSearch: () => { searchQuery.value = '' } })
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
.cdp-page--workflow {
    display: block;
    padding-inline: 0;
}
</style>
