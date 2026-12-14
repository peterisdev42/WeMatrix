<template>
    <List ref="root" class="cdp-remote" :data-cdp-block="block.id" :async-loading="loading" @load-more="next">
        <template v-if="state === 'error' && !rows.length">
            <Empty :description="error" role="alert">
                <template #action
                    ><Button size="small" @click="retry">{{ t('cdp.retry') }}</Button></template
                >
            </Empty>
        </template>
        <CdpGroup v-else-if="block.group && (state === 'initial' || rows.length)" v-bind="block.group">
            <CdpSkeleton v-if="state === 'initial'" v-bind="block.skeleton" :row-kind="block.rowKind" />
            <WidgetRenderer v-for="row in rows" v-else :key="row.id" :widget="row" />
        </CdpGroup>
        <CdpSkeleton v-else-if="state === 'initial'" v-bind="block.skeleton" :row-kind="block.rowKind" />
        <WidgetRenderer v-for="row in rows" v-else-if="rows.length" :key="row.id" :widget="row" />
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
const { rows, state, error, canLoadMore, next, retry } = useRemote(toRef(props, 'block'), runtime.config)
const root = useTemplateRef('root')
const loadTrigger = computed(() => {
    const rootElement: unknown = root.value?.$el
    return rootElement instanceof HTMLElement ? rootElement.querySelector<HTMLElement>('.t-list__loading--wrapper') : null
})
const loading = computed(() => {
    if (canLoadMore.value) return 'load-more'
    if (state.value === 'paging' || state.value === 'refresh') return 'loading'
    if (state.value === 'error' && rows.value.length) {
        return () => h('div', { role: 'alert' }, [h('span', error.value), h(Button, { size: 'small', variant: 'text', onClick: retry }, () => t('cdp.retry'))])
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
.cdp-remote :deep(.t-list__loading--wrapper:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
