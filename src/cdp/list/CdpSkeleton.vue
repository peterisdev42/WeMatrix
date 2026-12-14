<template>
    <div class="cdp-skeleton" aria-busy="true" role="status" :aria-label="runtime.adapters.value.translate('cdp.loading')">
        <Cell v-for="index in count" :key="index" :bordered="true" aria-hidden="true">
            <template v-if="layout.avatar || layout.template === 'S3'" #image>
                <Skeleton animation="gradient" :row-col="avatar" />
            </template>
            <template #title><Skeleton animation="gradient" :row-col="[bar('86px', 'var(--td-line-height-body-large, 24px)')]" /></template>
            <template v-if="desc.length" #description><Skeleton animation="gradient" :row-col="desc" /></template>
            <template v-if="note.length" #note><Skeleton animation="gradient" :row-col="note" /></template>
        </Cell>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Cell, Skeleton } from 'tdesign-mobile-vue'
import type { SkeletonRowCol } from 'tdesign-mobile-vue/es/skeleton/type'
import type { SkeletonLayout } from './types'
import { useRuntime } from '../runtime/context'

const props = defineProps<{ count: number; layout: SkeletonLayout }>()
const runtime = useRuntime()
const bar = (width: string, height: string) => ({ width, height, type: 'rect' as const })
const desc = computed<SkeletonRowCol>(() => {
    const { template, description, lines } = props.layout
    if (template === 'S5') return Array.from({ length: lines ?? 2 }, () => bar('100%', 'var(--td-line-height-body-medium, 22px)'))
    if (description ?? (template === 'S2' || template === 'S3')) return [bar('80%', 'var(--td-line-height-body-medium, 22px)')]
    return []
})
const note = computed<SkeletonRowCol>(() => {
    if (props.layout.template === 'S5') return []
    if (props.layout.template === 'S6') return [bar('16px', '16px')]
    return [props.layout.template === 'S4' ? bar('44px', 'var(--td-switch-height, 28px)') : bar('48px', '14px')]
})
const avatar = [{ type: 'circle' as const, size: '40px' }]
</script>

<style scoped>
.cdp-skeleton :deep(.t-skeleton__row) {
    margin-block: 0;
}
</style>
