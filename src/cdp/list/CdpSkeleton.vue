<template>
    <div class="cdp-skeleton" aria-busy="true" role="status" :aria-label="runtime.adapters.value.translate('cdp.loading')">
        <Cell v-for="index in count" :key="index" :class="{ 'cdp-cell--segmented': rowKind === 'segmented' }" :bordered="true" aria-hidden="true">
            <template v-if="hasAvatar && !rightAvatar" #image>
                <Skeleton animation="gradient" :row-col="avatar" />
            </template>
            <template #title><Skeleton animation="gradient" :row-col="[bar('86px', 'var(--td-line-height-body-large, 24px)')]" /></template>
            <template v-if="desc.length" #description><Skeleton animation="gradient" :row-col="desc" /></template>
            <template v-if="rightAvatar || note.length" #note><Skeleton animation="gradient" :row-col="rightAvatar ? avatar : note" /></template>
        </Cell>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Cell, Skeleton } from 'tdesign-mobile-vue'
import type { SkeletonRowCol } from 'tdesign-mobile-vue/es/skeleton/type'
import type { SkeletonLayout } from './types'
import type { WidgetKind } from '../widget/types'
import { useRuntime } from '../runtime/context'

const props = defineProps<{ count: number; layout: SkeletonLayout; rowKind: WidgetKind }>()
const runtime = useRuntime()
const bar = (width: string, height: string) => ({ width, height, type: 'rect' as const })
const hasAvatar = computed(() => props.layout.avatar || props.layout.template === 'S3')
const rightAvatar = computed(() => hasAvatar.value && props.layout.avatarPosition === 'right')
const track = computed(() => props.rowKind === 'slider' || props.rowKind === 'range-slider')
const controlHeight: Partial<Record<WidgetKind, string>> = {
    stepper: '24px',
    switch: 'var(--td-switch-height, 28px)',
    checkbox: 'calc(var(--td-line-height-body-large, 24px) + 2 * var(--td-checkbox-vertical-padding, var(--td-spacer-2, 16px)))',
    segmented: 'calc(var(--td-line-height-body-medium, 22px) + var(--td-spacer-1, 12px) / 2 + var(--td-spacer, 8px) / 2)',
    rate: '24px',
}
const desc = computed<SkeletonRowCol>(() => {
    const { template, description, lines } = props.layout
    const mediumLine = 'var(--td-line-height-body-medium, 22px)'
    if (template === 'S5') return Array.from({ length: lines ?? 2 }, () => bar('100%', mediumLine))
    const rows = (description ?? (template === 'S2' || template === 'S3')) ? [bar('80%', mediumLine)] : []
    if (track.value) rows.push(bar('100%', 'var(--td-slider-dot-size, 20px)'))
    return rows
})
const note = computed<SkeletonRowCol>(() => {
    if (props.layout.template === 'S5' || track.value) return []
    if (props.layout.template === 'S6') return [bar('16px', '16px')]
    const height = controlHeight[props.rowKind]
    if (props.layout.template === 'S4' && height) return [bar(props.rowKind === 'segmented' ? '100%' : '44px', height)]
    return [bar('48px', '14px')]
})
const avatar = [{ type: 'circle' as const, size: '40px' }]
</script>

<style scoped>
.cdp-skeleton :deep(.t-skeleton__row) {
    margin-block: 0;
}
</style>
