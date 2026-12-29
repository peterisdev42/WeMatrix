<template>
    <List v-if="!hideBlock" ref="root" class="cdp-remote" :data-cdp-block="block.id" :aria-label="groupTitle || undefined" :async-loading="loading" :aria-busy="busy || undefined" @load-more="next">
        <CdpListStatus v-if="failedIntent === 'refresh' || (failedIntent === 'query' && staleRows)" kind="inline-error" scope="block" :message="statusMessage" :pending="retryPending" :retry-label="t('cdp.retry')" @retry="retry" />
        <p v-else-if="staleRows" class="cdp-remote__stale" role="status">{{ t('cdp.staleResults') }}</p>
        <CdpGroup v-if="state === 'initial' || visibleRows.length || groupTitle" :title="block.group?.title" :description="block.group?.description" :inert="staleRows">
            <CdpSkeleton v-if="state === 'initial'" v-bind="block.skeleton" :row-kind="block.rowKind" />
            <WidgetRenderer v-for="row in visibleRows" v-else :key="row.id" :widget="row" />
            <CdpListStatus v-if="empty" kind="empty" scope="block" :message="emptyMessage" />
        </CdpGroup>
        <CdpListStatus v-if="empty && !groupTitle" kind="empty" scope="block" :message="emptyMessage" />
        <CdpListStatus v-if="failedIntent === 'initial' || (failedIntent === 'query' && !staleRows)" kind="error" :scope="scope" :message="statusMessage" :pending="retryPending" :retry-label="t('cdp.retry')" @retry="retry" />
    </List>
</template>

<script setup lang="ts">
import { computed, h, onBeforeUnmount, toRef, useTemplateRef, watch, watchEffect } from 'vue'
import { List } from 'tdesign-mobile-vue'
import CdpListStatus from './CdpListStatus.vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import WidgetRenderer from '../widget/WidgetRenderer.vue'
import CdpGroup from './CdpGroup.vue'
import CdpSkeleton from './CdpSkeleton.vue'
import { failureMessage, useRemote } from './remote'
import { useNativeLoadMore } from './native-load-more'
import type { RemoteBlock, RemoteBlockStatus } from './types'

const props = defineProps<{ block: RemoteBlock; pageEmpty: boolean; scope: 'page' | 'block' }>()
const emit = defineEmits<{ status: [RemoteBlockStatus?] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const { rows, state, canLoadMore, next, retry, refresh, failedIntent, staleRows } = useRemote(toRef(props, 'block'), runtime.config, () => (runtime.config.value.search ? runtime.searchQuery.value : ''))
const visibleRows = computed(() => rows.value.filter((row) => resolveValue(row.visible ?? true)))
defineExpose({ refresh, loadNearFooter })
const status = computed<RemoteBlockStatus>(() => ({
    source: props.block.source,
    result: state.value === 'error' ? 'error'
        : state.value !== 'ready' ? 'loading'
        : visibleRows.value.length ? 'rows'
        : canLoadMore.value ? 'more' : 'empty',
}))
const empty = computed(() => status.value.result === 'empty')
const groupTitle = computed(() => resolveValue(props.block.group?.title ?? '').trim())
const showLocalEmpty = computed(() => {
    const policy = props.block.empty ?? props.block.group?.empty
    return policy !== 'hide' && (Boolean(groupTitle.value) || (policy === 'show' && props.block.emptyMessage !== undefined))
})
const hideBlock = computed(() => empty.value && (props.pageEmpty || !showLocalEmpty.value))
const emptyMessage = computed(() => resolveValue(props.block.emptyMessage ?? runtime.adapters.value.remoteEmptyMessage?.(runtime.searchQuery.value) ?? t('cdp.empty')))
const busy = computed(() => state.value === 'initial' || state.value === 'refresh' || state.value === 'paging')
const retryPending = computed(() => busy.value && failedIntent.value !== undefined)
const statusMessage = computed(() => {
    if (retryPending.value) return t('cdp.retrying')
    if (failedIntent.value === 'query' && staleRows.value) return t('cdp.queryFailedStale')
    return failedIntent.value ? t(failureMessage[failedIntent.value]) : ''
})
watch(status, (value) => emit('status', value), { immediate: true })
onBeforeUnmount(() => emit('status'))
const root = useTemplateRef('root')
const manual = computed(() => props.block.paginationTrigger === 'manual')
const showLoadButton = computed(() => manual.value && canLoadMore.value)
const loadTrigger = useNativeLoadMore(() => root.value?.$el, () => Boolean(showLoadButton.value), () => t('cdp.loadMore'))
const loading = computed(() => {
    if (showLoadButton.value) return 'load-more'
    if (failedIntent.value === 'next') {
        return () => h(CdpListStatus, { kind: 'inline-error', scope: 'block', message: statusMessage.value, pending: retryPending.value, retryLabel: t('cdp.retry'), retryDescription: t('cdp.retryLoadMore'), onRetry: retry })
    }
    if (state.value === 'paging' || (state.value === 'refresh' && !runtime.config.value.pullToRefresh)) return 'loading'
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
</script>

<style scoped>
.cdp-remote__stale {
    margin: 0;
    padding: var(--td-spacer, 8px) var(--td-cell-horizontal-padding, 16px);
    color: var(--td-text-color-secondary);
    font: var(--td-font-body-medium);
}
.cdp-remote :deep(.t-list__loading--wrapper:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
