<template>
    <List ref="root" class="cdp-remote" :data-cdp-block="block.id" :async-loading="loading" :aria-busy="state === 'initial' || state === 'refresh' || state === 'paging' || undefined" @load-more="next">
        <CdpGroup v-if="state === 'initial' || visibleRows.length" v-bind="block.group">
            <CdpSkeleton v-if="state === 'initial'" v-bind="block.skeleton" :row-kind="block.rowKind" />
            <WidgetRenderer v-for="row in visibleRows" v-else :key="row.id" :widget="row" />
        </CdpGroup>
        <Empty v-else-if="state === 'ready'" :description="runtime.adapters.value.remoteEmptyMessage?.(runtime.searchQuery.value) ?? t('cdp.empty')" :icon="emptyIcon" />
        <Empty v-if="state === 'error' && !paginationFailed" :description="t('cdp.loadFailed')" :icon="errorIcon" :action="retryAction" role="alert" />
    </List>
</template>

<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, toRef, useTemplateRef, watchEffect } from 'vue'
import { Button, Empty, List } from 'tdesign-mobile-vue'
import { ErrorCircleIcon, FileIcon } from 'tdesign-icons-vue-next'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import WidgetRenderer from '../widget/WidgetRenderer.vue'
import CdpGroup from './CdpGroup.vue'
import CdpSkeleton from './CdpSkeleton.vue'
import { useRemote } from './remote'
import type { RemoteBlock } from './types'

const props = defineProps<{ block: RemoteBlock }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const { rows, state, canLoadMore, paginationFailed, next, retry, refresh } = useRemote(toRef(props, 'block'), runtime.config, () => (runtime.config.value.search ? runtime.searchQuery.value : ''))
const visibleRows = computed(() => rows.value.filter((row) => resolveValue(row.visible ?? true)))
defineExpose({ refresh, loadNearFooter })
const emptyIcon = () => h(FileIcon, { 'aria-hidden': 'true' })
const errorIcon = () => h(ErrorCircleIcon, { 'aria-hidden': 'true' })
const retryAction = () => h(Button, { size: 'small', variant: 'outline', onClick: retry }, () => t('cdp.retry'))
const root = useTemplateRef('root')
const manual = computed(() => props.block.paginationTrigger === 'manual')
const showLoadButton = computed(() => manual.value && canLoadMore.value)
const loadTrigger = computed(() => {
    const rootElement: unknown = root.value?.$el
    return rootElement instanceof HTMLElement ? rootElement.querySelector<HTMLElement>('.t-list__loading--wrapper') : null
})
const loading = computed(() => {
    if (showLoadButton.value) return 'load-more'
    if (state.value === 'paging' || (state.value === 'refresh' && !runtime.config.value.pullToRefresh)) return 'loading'
    if (paginationFailed.value) {
        return () => h(Button, { class: 'cdp-list-retry', variant: 'text', onClick: retry }, () => t('cdp.retryLoadMore'))
    }
    return undefined
})

function loadNearFooter(onlyUnderfilled = false) {
    if (manual.value || !canLoadMore.value) return
    const footer = loadTrigger.value
    const viewport = footer?.closest('.cdp-content')
    if (!footer || !(viewport instanceof HTMLElement) || !viewport.clientHeight) return
    if (onlyUnderfilled && viewport.scrollHeight > viewport.clientHeight) return
    const end = footer.getBoundingClientRect().top
    const visible = viewport.getBoundingClientRect()
    if (end >= visible.top && end <= visible.bottom + 40) void next()
}
watchEffect(() => loadNearFooter(true), { flush: 'post' })

function key(event: KeyboardEvent) {
    if (!showLoadButton.value || event.target !== loadTrigger.value || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    loadTrigger.value?.click()
}
onMounted(() => loadTrigger.value?.addEventListener('keydown', key))
onUnmounted(() => loadTrigger.value?.removeEventListener('keydown', key))
watchEffect(
    () => {
        const element = loadTrigger.value
        if (!element) return
        if (showLoadButton.value) {
            element.tabIndex = 0
            element.setAttribute('role', 'button')
            element.setAttribute('aria-label', t('cdp.loadMore'))
        } else {
            element.removeAttribute('tabindex')
            element.removeAttribute('role')
            element.removeAttribute('aria-label')
        }
    },
    { flush: 'post' },
)
</script>

<style scoped>
.cdp-remote :deep(.cdp-list-retry .t-button__content) {
    font-weight: normal;
}
.cdp-remote :deep(.t-list__loading--wrapper:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
