<template>
    <main ref="scroll" class="cdp-content" @scroll.passive="remember" @wheel.passive="stopRestoring" @touchstart.passive="stopRestoring" @pointerdown="stopRestoring" @keydown="stopRestoring" :aria-label="runtime.adapters.value.translate('cdp.contents')">
        <component :is="pullToRefresh ? PullDownRefresh : 'div'" class="cdp-list-container" v-bind="refreshOptions">
            <List class="cdp-list" @scroll="onListScroll">
                <CdpGroup v-if="pageDescription" class="cdp-list__intro">
                    <!-- TDesign 1.17.2 mounts Desc only when the title renderer returns a node. -->
                    <Cell :title="emptyIntroTitle" :description="pageDescription" :bordered="false" />
                </CdpGroup>
                <template v-for="block in renderedBlocks" :key="block.id">
                    <CdpGroup v-if="block.kind === 'static'" :data-cdp-block="block.id">
                        <WidgetRenderer v-for="widget in block.widgets" :key="widget.id" :widget />
                    </CdpGroup>
                    <CdpGroup v-else-if="block.kind === 'group' && directory?.enabled()" :data-cdp-block="block.id">
                        <CdpDisclosure class="cdp-list__disclosure" :id="block.id" :title="resolveValue(block.title)" :model-value="directory.expanded(block.id)" @update:model-value="directory.change(block.id, $event)">
                            <WidgetRenderer v-for="widget in block.widgets" :key="widget.id" :widget />
                        </CdpDisclosure>
                    </CdpGroup>
                    <CdpGroup v-else-if="block.kind === 'group'" :data-cdp-block="block.id" :title="block.title" :description="block.description">
                        <WidgetRenderer v-for="widget in block.widgets" :key="widget.id" :widget />
                    </CdpGroup>
                    <CdpRemote v-else-if="block.kind === 'remote'" ref="remotes" :block :page-empty="pageEmpty" :scope="renderedBlocks.length === 1 ? 'page' : 'block'" @status="setRemoteStatus(block.id, $event)" />
                    <CdpFormSheet v-else-if="block.kind === 'form' && block.presentation === 'sheet'" :config="block.form" standalone @close="saved" />
                    <CdpForm v-else-if="block.kind === 'form'" :data-cdp-block="block.id" :config="block.form" :group-title="block.title" :submit-label="block.submitLabel" @saved="block.submitLabel === undefined && saved()" />
                </template>
                <CdpListStatus v-if="pageEmpty" kind="empty" :message="pageEmptyMessage" />
            </List>
        </component>
    </main>
</template>

<script setup lang="ts">
import { computed, h, inject, onBeforeUnmount, onMounted, shallowReactive, ref, useTemplateRef } from 'vue'
import { Cell, List, PullDownRefresh } from 'tdesign-mobile-vue'
import { resolveValue, type LocalText } from '../core/values'
import type { ListBlock, RemoteBlockStatus } from './types'
import { useRuntime } from '../runtime/context'
import { provideSwipeGroup } from '../widget/swipe-context'
import WidgetRenderer from '../widget/WidgetRenderer.vue'
import CdpForm from '../form/CdpForm.vue'
import CdpFormSheet from '../form/CdpFormSheet.vue'
import CdpGroup from './CdpGroup.vue'
import CdpDisclosure from '../widget/CdpDisclosure.vue'
import { catalogExpansion } from './group-context'
import CdpRemote from './CdpRemote.vue'
import CdpListStatus from './CdpListStatus.vue'

const props = defineProps<{ blocks: readonly ListBlock[]; description?: LocalText; pullToRefresh?: boolean }>()
const runtime = useRuntime()
const emptyIntroTitle = () => h('span', { 'aria-hidden': 'true' })
const pageDescription = computed(() => resolveValue(props.description ?? '').trim())
const directory = inject(catalogExpansion, undefined)
const renderedBlocks = computed(() => {
    const blocks: ListBlock[] = []
    for (const block of props.blocks) {
        if (block.kind === 'remote' && !resolveValue(block.visible ?? true)) continue
        if (block.kind !== 'static' && block.kind !== 'group') {
            blocks.push(block)
            continue
        }
        const widgets = block.widgets.filter((widget) => resolveValue(widget.visible ?? true))
        const previous = blocks.at(-1)
        if (block.kind === 'static' && previous?.kind === 'static') {
            previous.widgets = [...previous.widgets, ...widgets]
        } else {
            blocks.push({ ...block, widgets })
        }
    }
    return blocks.filter((block) => (block.kind !== 'static' && block.kind !== 'group') || block.widgets.length)
})

const remoteStatus = shallowReactive(new Map<string, RemoteBlockStatus>())
function setRemoteStatus(id: string, status?: RemoteBlockStatus) {
    if (status) remoteStatus.set(id, status)
    else remoteStatus.delete(id)
}
const pageEmpty = computed(() => {
    const blocks = renderedBlocks.value
    if (!blocks.length) return !pageDescription.value && !props.blocks.some((block) => block.kind === 'remote')
    return blocks.every((block) => {
        if (block.kind !== 'remote') return false
        const status = remoteStatus.get(block.id)
        return status?.source === block.source && status.result === 'empty'
    })
})
const pageEmptyMessage = computed(() => {
    const [block, other] = renderedBlocks.value
    return resolveValue((!other && block?.kind === 'remote' ? block.emptyMessage : undefined) ??
        runtime.adapters.value.remoteEmptyMessage?.(runtime.searchQuery.value) ?? t('cdp.empty'))
})

const t = (key: string) => runtime.adapters.value.translate(key)
const activeSwipe = provideSwipeGroup()
const scroll = useTemplateRef<HTMLElement>('scroll')
const remotes = useTemplateRef<InstanceType<typeof CdpRemote>[]>('remotes')
const refreshing = ref(false)
let lastScrollTop = 0
function onListScroll(_bottomDistance: number, scrollTop: number) {
    const scrollingDown = scrollTop > lastScrollTop
    lastScrollTop = scrollTop
    if (scrollingDown) remotes.value?.forEach((remote) => remote.loadNearFooter())
}

const pageId = runtime.config.value.id
const scrollStore = runtime.adapters.value.scroll
let restoring: number | undefined
let resize: ResizeObserver | undefined
const refreshOptions = computed(() =>
    props.pullToRefresh
        ? {
              value: refreshing.value,
              loadingBarHeight: 40,
              maxBarHeight: 96,
              successDuration: 0,
              loadingTexts: [t('cdp.pullRefresh'), t('cdp.releaseRefresh'), t('cdp.refreshing'), '', ''],
              onRefresh: refresh,
          }
        : {},
)

async function refresh() {
    if (refreshing.value || !remotes.value?.length) return
    refreshing.value = true
    try {
        await Promise.all(remotes.value.map((remote) => remote.refresh()))
    } finally {
        refreshing.value = false
    }
}
function restore() {
    const element = scroll.value
    if (!element || restoring === undefined) return
    element.scrollTop = restoring
    if (Math.abs(element.scrollTop - restoring) <= 1) stopRestoring()
}
function stopRestoring() {
    restoring = undefined
    resize?.disconnect()
}
onMounted(() => {
    restoring = scrollStore?.read(pageId) ?? 0
    restore()
    const list = scroll.value?.querySelector('.cdp-list')
    if (restoring !== undefined && list && typeof ResizeObserver !== 'undefined') {
        resize = new ResizeObserver(restore)
        resize.observe(list)
    }
})
onBeforeUnmount(() => {
    if (scroll.value && restoring === undefined) scrollStore?.write(pageId, scroll.value.scrollTop)
    stopRestoring()
})
function remember(event: Event) {
    activeSwipe.value = undefined
    if (restoring === undefined && event.currentTarget instanceof HTMLElement) scrollStore?.write(pageId, event.currentTarget.scrollTop)
}
function saved() {
    const back = runtime.config.value.navbar.back
    if (back !== false) void runtime.adapters.value.navigation.back(back?.fallback)
}
</script>

<style scoped>
.cdp-content {
    min-width: 0;
    min-height: 0;
    overflow: auto;
    overscroll-behavior-y: contain;
    padding-bottom: var(--safe-bottom, env(safe-area-inset-bottom));
}
.cdp-list-container {
    height: auto;
    min-height: 100%;
}
.cdp-list {
    min-height: 100%;
    padding: var(--td-spacer-2, 16px) 0;
}
.cdp-list__disclosure :deep(.t-collapse-panel__content) {
    padding: 0;
}
.cdp-list > .cdp-list__intro :deep(.t-cell__title) {
    margin-inline-end: 0;
}
.cdp-list > .cdp-list__intro :deep(.t-cell__title-text) {
    display: none;
}
.cdp-list > .cdp-list__intro :deep(.t-cell__description) {
    margin-top: 0;
    overflow-wrap: anywhere;
}
.cdp-list > :deep(:is(.cdp-group, .cdp-remote, .cdp-form) + :is(.cdp-group, .cdp-remote, .cdp-form)) {
    margin-block-start: var(--td-spacer-2, 16px);
}
.cdp-list > :deep(:is(.cdp-group, .cdp-remote, .cdp-form):has(.t-cell-group__title)) {
    margin-block-start: 0;
}
</style>
