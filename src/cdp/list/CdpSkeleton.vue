<template>
    <div class="cdp-skeleton" :class="'cdp-skeleton--' + rowKind" aria-busy="true" role="status" :aria-label="runtime.adapters.value.translate('cdp.loading')">
        <Cell v-for="index in count" :key="index" :class="{ 'cdp-cell--slider': track, 'cdp-skeleton__center-avatar': hasAvatar && !desc.length }" :bordered="index < count" aria-hidden="true">
            <template v-if="layout.icon" #left-icon><Skeleton animation="gradient" :row-col="[bar('24px', '24px')]" /></template>
            <template v-if="hasAvatar && !rightAvatar" #image>
                <Skeleton animation="gradient" :row-col="avatar" />
            </template>
            <template #title><Skeleton animation="gradient" :row-col="[bar('86px', 'var(--td-line-height-body-large, 24px)')]" /></template>
            <template v-if="desc.length" #description><Skeleton :class="{ 'cdp-skeleton__track': track }" animation="gradient" :row-col="desc" /></template>
            <template v-if="rightAvatar || note.length" #note>
                <Skeleton class="cdp-skeleton__note" :style="{ minHeight: noteHeight[rowKind] }" animation="gradient" :row-col="rightAvatar ? avatar : note" />
            </template>
            <template v-if="hasRightIcon" #right-icon><Skeleton animation="gradient" :row-col="[bar('20px', '18px')]" /></template>
        </Cell>
    </div>
</template>

<script setup lang="ts">
import '../widget/cell-slider.css'
import { computed } from 'vue'
import { Cell, Skeleton } from 'tdesign-mobile-vue'
import type { SkeletonRowCol, SkeletonRowColObj } from 'tdesign-mobile-vue/es/skeleton/type'
import type { SkeletonLayout } from './types'
import type { WidgetKind } from '../widget/types'
import { widgetRegistry } from '../widget/registry'
import { useRuntime } from '../runtime/context'

const props = defineProps<{ count: number; layout: SkeletonLayout; rowKind: WidgetKind }>()
const runtime = useRuntime()
const bar = (width: string, height: string) => ({ width, height, type: 'rect' as const })
const dot = (size: string): SkeletonRowColObj => ({ type: 'circle', size })
const hasAvatar = computed(() => props.layout.avatar ?? props.layout.template === 'S3')
const rightAvatar = computed(() => hasAvatar.value && (props.layout.icon || props.layout.avatarPosition === 'right'))
const track = computed(() => props.rowKind === 'slider' || props.rowKind === 'range-slider')
const checkboxHeight = 'calc(var(--td-line-height-body-large, 24px) + 2 * var(--td-checkbox-vertical-padding, var(--td-spacer-2, 16px)))'
const noteHeight = computed<Partial<Record<WidgetKind, string>>>(() => (desc.value.length ? { checkbox: checkboxHeight } : {}))
const controls: Partial<Record<WidgetKind, SkeletonRowCol>> = {
    stepper: [[bar('24px', '24px'), bar('30px', '24px'), bar('24px', '24px')]],
    switch: [bar('48px', 'var(--td-switch-height, 28px)')],
    checkbox: [bar('22px', '22px')],
    rate: [Array.from({ length: 5 }, () => dot('20px'))],
    status: [[dot('8px'), bar('44px', '14px')]],
    'swipe-status': [[dot('8px'), bar('44px', '14px')]],
    tag: [bar('42px', '22px')],
    password: [bar('40px', '10px')],
    secret: [bar('40px', '10px')],
}
const trailingKinds = new Set<WidgetKind>(['copy-text', 'secret', 'readonly-collapse', 'navigation', 'swipe-navigation', 'swipe-avatar', 'form-dialog', 'form-page', 'swipe-form-page', 'external-link', 'download', 'share'])
const withoutNotes = new Set<WidgetKind>(['avatar', 'avatar-upload', 'swipe-avatar', 'readonly-collapse', 'file-picker', 'file-upload', 'image-upload'])
const hasRightIcon = computed(() => trailingKinds.has(props.rowKind) || widgetRegistry[props.rowKind].renderer === 'editor')
const desc = computed<SkeletonRowCol>(() => {
    const { template, description, lines } = props.layout
    const mediumLine = 'var(--td-line-height-body-medium, 22px)'
    if (template === 'S5') return Array.from({ length: lines ?? 2 }, () => bar('100%', mediumLine))
    const rows: SkeletonRowCol = (description ?? (template === 'S2' || template === 'S3')) ? [bar('80%', mediumLine)] : []
    if (track.value) {
        const knob = dot('var(--td-slider-dot-size, 20px)')
        const rail = bar('100%', 'var(--td-slider-bar-height, 4px)')
        rows.push(props.rowKind === 'range-slider' ? [knob, rail, knob] : [rail, knob])
    }
    return rows
})
const note = computed<SkeletonRowCol>(() => {
    const { rowKind, layout } = props
    if (track.value) return [bar(rowKind === 'range-slider' ? '48px' : '22px', '14px')]
    if (layout.template === 'S5' || layout.template === 'S6' || withoutNotes.has(rowKind)) return []
    return controls[rowKind] ?? [bar('48px', '14px')]
})
const avatar = [dot('40px')]
</script>

<style scoped>
.cdp-skeleton :deep(.t-skeleton__row) {
    margin-block: 0;
}
.cdp-skeleton__center-avatar {
    align-items: center;
}
.cdp-skeleton__note {
    display: grid;
    align-content: center;
}
/* TDesign's Slider rail is inset by the native 16px track margin. */
.cdp-skeleton__track :deep(.t-skeleton__row:last-child) {
    position: relative;
    min-block-size: calc(var(--td-slider-bar-height, 4px) + 2 * var(--td-spacer, 8px));
    margin-inline: var(--td-spacer-2, 16px);
}
.cdp-skeleton__track :deep(.t-skeleton__row:last-child .t-skeleton--type-circle) {
    position: absolute;
    inset-inline-start: 40%;
    translate: -50%;
}
.cdp-skeleton--range-slider .cdp-skeleton__track :deep(.t-skeleton--type-circle:first-child) {
    inset-inline-start: 20%;
}
.cdp-skeleton--range-slider .cdp-skeleton__track :deep(.t-skeleton--type-circle:last-child) {
    inset-inline-start: 60%;
}
.cdp-skeleton__note :deep(.t-skeleton__row) {
    gap: 4px;
}
.cdp-skeleton--switch :deep(.t-cell__note .t-skeleton__col),
.cdp-skeleton--tag :deep(.t-cell__note .t-skeleton__col) {
    border-radius: 999px;
}
.cdp-skeleton__center-avatar :deep(.t-cell__left) {
    align-self: center;
}
</style>
