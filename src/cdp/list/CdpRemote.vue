<template>
    <List ref="root" class="cdp-remote" :data-cdp-block="block.id" :async-loading="loading" :aria-busy="state === 'initial' || state === 'refresh' || state === 'paging' || undefined" @load-more="next">
        <CdpGroup v-if="!hideGroup && (state === 'initial' || visibleRows.length || block.group)" :title="block.group?.title" :description="block.group?.description">
            <CdpSkeleton v-if="state === 'initial'" v-bind="block.skeleton" :row-kind="block.rowKind" />
            <WidgetRenderer v-for="row in visibleRows" v-else :key="row.id" :widget="row" />
        </CdpGroup>
        <CdpListStatus v-if="empty && !hideGroup" kind="empty" :message="emptyMessage" :compact="Boolean(block.group)" />
        <CdpListStatus v-if="state === 'error' && !visibleRows.length" kind="error" :message="t('cdp.loadFailed')" :compact="Boolean(block.group)" :retry-label="t('cdp.retry')" @retry="retry" />
    </List>
</template>

<script setup lang="ts">
import { computed, h, toRef, useTemplateRef, watch, watchEffect } from 'vue'
import { List } from 'tdesign-mobile-vue'
import CdpListStatus from './CdpListStatus.vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import WidgetRenderer from '../widget/WidgetRenderer.vue'
import CdpGroup from './CdpGroup.vue'
import CdpSkeleton from './CdpSkeleton.vue'
import { useRemote } from './remote'
import { useNativeLoadMore } from './native-load-more'
import type { RemoteBlock } from './types'

const props = defineProps<{ block: RemoteBlock; pageEmpty?: boolean }>()
const emit = defineEmits<{ empty: [boolean] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const { rows, state, canLoadMore, next, retry, refresh } = useRemote(toRef(props, 'block'), runtime.config, () => (runtime.config.value.search ? runtime.searchQuery.value : ''))
const visibleRows = computed(() => rows.value.filter((row) => resolveValue(row.visible ?? true)))
defineExpose({ refresh, loadNearFooter })
const empty = computed(() => state.value === 'ready' && !visibleRows.value.length)
const hideGroup = computed(() => empty.value && (props.pageEmpty || props.block.group?.empty === 'hide'))
const emptyMessage = computed(() => resolveValue(props.block.emptyMessage ?? runtime.adapters.value.remoteEmptyMessage?.(runtime.searchQuery.value) ?? t('cdp.empty')))
watch(empty, (value) => emit('empty', value), { immediate: true })
const root = useTemplateRef('root')
const manual = computed(() => props.block.paginationTrigger === 'manual')
const showLoadButton = computed(() => manual.value && canLoadMore.value)
const loadTrigger = useNativeLoadMore(() => root.value?.$el, () => Boolean(showLoadButton.value), () => t('cdp.loadMore'))
const loading = computed(() => {
    if (showLoadButton.value) return 'load-more'
    if (state.value === 'paging' || (state.value === 'refresh' && !runtime.config.value.pullToRefresh)) return 'loading'
    if (state.value === 'error' && visibleRows.value.length) {
        return () => h(CdpListStatus, { kind: 'page-error', message: t('cdp.loadMoreFailed'), retryLabel: t('cdp.retry'), retryDescription: t('cdp.retryLoadMore'), onRetry: retry })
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
</script>

<style scoped>
.cdp-remote :deep(.t-list__loading--wrapper:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
