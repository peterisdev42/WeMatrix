<template>
    <List ref="root" class="cdp-remote" :data-cdp-block="block.id" :async-loading="loading" @load-more="next">
        <Empty v-if="state === 'error' && !rows.length" class="cdp-remote__empty" :description="failureMessage" role="alert">
            <template #action>
                <Button size="small" variant="outline" @click="retry">{{ t('cdp.retry') }}</Button>
            </template>
        </Empty>
        <CdpGroup v-else-if="state === 'initial' || rows.length" v-bind="block.group">
            <CdpSkeleton v-if="state === 'initial'" v-bind="block.skeleton" :row-kind="block.rowKind" />
            <WidgetRenderer v-for="row in rows" v-else :key="row.id" :widget="row" />
        </CdpGroup>
        <Empty v-else :description="t('cdp.empty')" />
    </List>
</template>

<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, toRef, useTemplateRef, watchEffect } from 'vue'
import { Button, Empty, List } from 'tdesign-mobile-vue'
import { useRuntime } from '../runtime/context'
import WidgetRenderer from '../widget/WidgetRenderer.vue'
import CdpGroup from './CdpGroup.vue'
import CdpSkeleton from './CdpSkeleton.vue'
import { useRemote } from './remote'
import type { RemoteBlock } from './types'

const props = defineProps<{ block: RemoteBlock }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const { rows, state, canLoadMore, next, retry } = useRemote(toRef(props, 'block'), runtime.config)
const failureMessage = computed(() => t('cdp.loadFailed'))
const root = useTemplateRef('root')
const loadTrigger = computed(() => {
    const rootElement: unknown = root.value?.$el
    return rootElement instanceof HTMLElement ? rootElement.querySelector<HTMLElement>('.t-list__loading--wrapper') : null
})
const loading = computed(() => {
    if (canLoadMore.value) return 'load-more'
    if (state.value === 'paging' || state.value === 'refresh') return 'loading'
    if (state.value === 'error' && rows.value.length) {
        return () => h('div', { class: 'cdp-remote__retry', role: 'alert' }, [h('span', t('cdp.loadMoreFailed')), h(Button, { size: 'small', variant: 'outline', onClick: retry }, () => t('cdp.retry'))])
    }
    return undefined
})

function key(event: KeyboardEvent) {
    if (!canLoadMore.value || event.target !== loadTrigger.value || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    loadTrigger.value?.click()
}
onMounted(() => loadTrigger.value?.addEventListener('keydown', key))
onUnmounted(() => loadTrigger.value?.removeEventListener('keydown', key))
watchEffect(
    () => {
        const element = loadTrigger.value
        if (!element) return
        if (canLoadMore.value) {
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
.cdp-remote__empty {
    --td-empty-action-margin-top: var(--td-spacer-1, 12px);
    --td-empty-description-color: var(--td-text-color-secondary);
    margin-inline: var(--td-spacer-2, 16px);
    padding: var(--td-spacer-3, 24px) var(--td-spacer-2, 16px);
    border-radius: var(--td-radius-large, 12px);
    background: var(--td-bg-color-container);
}
.cdp-remote :deep(.cdp-remote__retry) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--td-spacer, 8px) var(--td-spacer-1, 12px);
    padding: var(--td-spacer, 8px) var(--td-spacer-2, 16px);
    color: var(--td-text-color-secondary);
    font: var(--td-font-body-medium);
}

.cdp-remote :deep(.t-list__loading--wrapper:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
