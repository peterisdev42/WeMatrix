<template>
    <main ref="scroll" class="cdp-content" @scroll.passive="remember" :aria-label="runtime.adapters.value.translate('cdp.contents')">
        <List class="cdp-list">
            <template v-for="block in blocks" :key="block.id">
                <div v-if="block.kind === 'static'" class="cdp-static" :data-cdp-block="block.id">
                    <WidgetRenderer v-for="widget in block.widgets" :key="widget.id" :widget />
                </div>
                <CdpGroup v-else-if="block.kind === 'group'" :data-cdp-block="block.id" :title="block.title" :description="block.description">
                    <WidgetRenderer v-for="widget in block.widgets" :key="widget.id" :widget />
                </CdpGroup>
                <CdpRemote v-else-if="block.kind === 'remote'" :block />
                <CdpForm v-else-if="block.kind === 'form'" :data-cdp-block="block.id" :config="block.form" @saved="saved" />
            </template>
            <Empty v-if="!blocks.length" :description="runtime.adapters.value.translate('cdp.empty')" />
        </List>
    </main>
</template>

<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { Empty, List } from 'tdesign-mobile-vue'
import type { ListBlock } from './types'
import { useRuntime } from '../runtime/context'
import { provideSwipeGroup } from '../widget/swipe-context'
import WidgetRenderer from '../widget/WidgetRenderer.vue'
import CdpForm from '../form/CdpForm.vue'
import CdpGroup from './CdpGroup.vue'
import CdpRemote from './CdpRemote.vue'

defineProps<{ blocks: readonly ListBlock[] }>()
const runtime = useRuntime()
provideSwipeGroup()
const scroll = useTemplateRef<HTMLElement>('scroll')
onMounted(() => {
    if (scroll.value) scroll.value.scrollTop = runtime.adapters.value.scroll?.read(runtime.config.value.id) ?? 0
})
function remember(event: Event) {
    if (event.currentTarget instanceof HTMLElement) runtime.adapters.value.scroll?.write(runtime.config.value.id, event.currentTarget.scrollTop)
}
function saved() {
    void runtime.adapters.value.navigation.back(runtime.config.value.navbar.back?.fallback)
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
.cdp-list {
    min-height: 100%;
    padding: 12px 0;
}
.cdp-list > :deep(.cdp-group),
.cdp-list > :deep(.cdp-static),
.cdp-list > :deep(.cdp-remote) {
    margin-bottom: 12px;
}
.cdp-list :deep(.cdp-cell--segmented .t-cell__title) {
    flex: 1 1 0;
    min-width: 0;
}
.cdp-list :deep(.cdp-cell--segmented .t-cell__note) {
    flex: 2 1 0;
    min-width: 0;
}
</style>
