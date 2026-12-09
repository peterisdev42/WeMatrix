<template>
    <div ref="scrollElement" class="virtual-list" :aria-label="label" role="region" tabindex="0" @scroll="emit('scroll', scrollElement?.scrollTop ?? 0)">
        <div v-if="rows.length" class="virtual-list__sizer" :style="{ height: `${virtualizer.getTotalSize()}px` }">
            <div v-for="{ item, row } in visibleItems" :key="row.id" :ref="measure" class="virtual-list__item" :data-index="item.index" :data-row-id="row.id" :style="{ transform: `translateY(${item.start}px)`, height: fixed ? `${item.size}px` : undefined }">
                <slot :row="row" :index="item.index" />
            </div>
        </div>
        <slot v-else name="empty"><t-empty :description="emptyText ?? $t('common.empty')" /></slot>
    </div>
</template>

<script setup lang="ts" generic="Row extends { id: string }">
import { computed, onBeforeUnmount, useTemplateRef, type ComponentPublicInstance } from 'vue'
import { observeElementRect, useVirtualizer, type Rect, type VirtualItem, type Virtualizer } from '@tanstack/vue-virtual'
import { useNavigation } from '@/router/navigation'

const props = withDefaults(
    defineProps<{
        rows: readonly Row[]
        label: string
        estimate?: number | ((index: number) => number)
        fixed?: boolean
        initialOffset?: number
        restoreKey?: string
        anchorEnd?: boolean
        paddingStart?: number
        paddingEnd?: number
        emptyText?: string
    }>(),
    { estimate: 64, initialOffset: 0, paddingStart: 0, paddingEnd: 0 },
)

const emit = defineEmits<{ scroll: [offset: number] }>()
const scrollElement = useTemplateRef<HTMLDivElement>('scrollElement')
type ScrollSnapshot = { offset: number; measurements: VirtualItem[] }
const restoreKey = props.restoreKey
// Capture this entry in setup so leaving the page saves to the outgoing entry.
const entryState = restoreKey === undefined ? undefined : useNavigation().getEntryState()
const snapshot = restoreKey === undefined ? undefined : (entryState?.get(restoreKey) as ScrollSnapshot | undefined)

function observeViewport(instance: Virtualizer<HTMLDivElement, HTMLElement>, update: (rect: Rect) => void) {
    let previousHeight: number | undefined
    return observeElementRect(instance, (rect) => {
        const element = instance.scrollElement
        const wasAtBottom = props.anchorEnd && element && previousHeight !== undefined && rect.height < previousHeight && element.scrollHeight - element.scrollTop - previousHeight <= 24
        previousHeight = rect.height
        update(rect)
        if (wasAtBottom) instance.scrollToEnd()
    })
}

const virtualizer = useVirtualizer(
    computed(() => ({
        count: props.rows.length,
        getScrollElement: () => scrollElement.value,
        observeElementRect: observeViewport,
        getItemKey: (index: number) => props.rows[index]?.id ?? index,
        estimateSize: (index: number) => (typeof props.estimate === 'function' ? props.estimate(index) : props.estimate),
        initialOffset: snapshot?.offset ?? props.initialOffset,
        initialMeasurementsCache: snapshot?.measurements,
        paddingStart: props.paddingStart,
        paddingEnd: props.paddingEnd,
        anchorTo: props.anchorEnd ? ('end' as const) : ('start' as const),
        scrollEndThreshold: 24,
        overscan: 5,
    })),
)

onBeforeUnmount(() => {
    if (restoreKey !== undefined && scrollElement.value) {
        entryState?.set(restoreKey, { offset: scrollElement.value.scrollTop, measurements: virtualizer.value.takeSnapshot() } satisfies ScrollSnapshot)
    }
})

const visibleItems = computed(() =>
    virtualizer.value.getVirtualItems().flatMap((item) => {
        const row = props.rows[item.index]
        return row ? [{ item, row }] : []
    }),
)

function measure(element: Element | ComponentPublicInstance | null) {
    if (!props.fixed && (element === null || element instanceof HTMLElement)) {
        virtualizer.value.measureElement(element)
    }
}

defineExpose({
    atEnd: computed(() => virtualizer.value.isAtEnd()),
    scrollToEnd: () => virtualizer.value.scrollToEnd(),
    scrollToRow: (id: string) => {
        const index = props.rows.findIndex((row) => row.id === id)
        if (index >= 0) virtualizer.value.scrollToIndex(index, { align: 'center' })
    },
})
</script>

<style scoped>
.virtual-list {
    flex: 1 1 0;
    min-height: 0;
    overflow: auto;
    overflow-anchor: none;
    overscroll-behavior: contain;
    scrollbar-width: thin;
}
.virtual-list__sizer {
    position: relative;
    width: 100%;
}
.virtual-list__item {
    position: absolute;
    inset: 0 0 auto;
    width: 100%;
}
</style>
