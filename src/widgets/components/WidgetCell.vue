<template>
    <div class="widget-cell" :class="'widget-cell--' + layout">
        <Cell v-if="layout !== 'standalone'" class="widget-cell-row" :bordered="bordered ?? true" :title="label" :description="description" :required="required" :hover="interactive" :role="interactive ? 'button' : undefined" :tabindex="interactive ? 0 : undefined" @click="activate($event.e)" @keydown.enter.self="activate" @keydown.space.self="activate">
            <template v-if="icon" #left-icon><component :is="leading[icon]" aria-hidden="true" /></template>

            <template v-if="$slots.note" #note
                ><div class="widget-cell-note"><slot name="note" /></div
            ></template>
            <template v-if="indicator && interactive" #right-icon><component :is="trailing[indicator]" class="widget-indicator" aria-hidden="true" :data-indicator="indicator" /></template>
        </Cell>
        <div v-if="$slots.default" class="widget-cell-content"><slot /></div>
    </div>
</template>

<script setup lang="ts">
import { Cell } from 'tdesign-mobile-vue'
import { ArrowRightIcon, CalendarIcon, CopyIcon, DownloadIcon, EditIcon, FileIcon, InfoCircleIcon, LinkIcon, ShareIcon } from 'tdesign-icons-vue-next'
const props = defineProps<{ label: string; description?: string; required?: boolean; icon?: 'info' | 'edit' | 'file' | 'calendar' | 'link'; indicator?: 'arrow' | 'link' | 'copy' | 'download' | 'share'; interactive?: boolean; layout: 'cell' | 'expanded' | 'standalone'; bordered?: boolean }>()
const emit = defineEmits<{ activate: [] }>()
const leading = { info: InfoCircleIcon, edit: EditIcon, file: FileIcon, calendar: CalendarIcon, link: LinkIcon }
const trailing = { arrow: ArrowRightIcon, link: LinkIcon, copy: CopyIcon, download: DownloadIcon, share: ShareIcon }
function activate(event: Event) {
    if (!props.interactive) return
    if (event instanceof KeyboardEvent) event.preventDefault()
    emit('activate')
}
</script>

<style scoped>
.widget-cell {
    min-width: 0;
    background: var(--surface);
}
.widget-cell-row {
    min-height: 44px;
    box-sizing: border-box;
}
.widget-cell-note {
    min-width: 0;
    overflow-wrap: anywhere;
}
.widget-cell-row :deep(.t-cell__title),
.widget-cell-row :deep(.t-cell__note) {
    min-width: 0;
    overflow-wrap: anywhere;
}
.widget-cell-row :deep(.t-cell__note) {
    flex: 0 1 auto;
    min-width: min(8ch, 35%);
    max-width: 48%;
}
.widget-cell-row :deep(.t-cell__title) {
    flex: 1 1 50%;
}
.widget-cell-row :deep(.t-cell__title-text) {
    white-space: normal;
}
.widget-cell-content {
    min-width: 0;
    padding: 8px 16px;
    overflow-wrap: anywhere;
}
.widget-cell--standalone .widget-cell-content {
    padding-inline: 0;
}
@media (max-width: 420px) {
    .widget-cell-row:has(.widget-cell-note :deep(input)),
    .widget-cell-row:has(.widget-cell-note :deep(.t-segmented)) {
        flex-wrap: wrap;
    }
    .widget-cell-row:has(.widget-cell-note :deep(input)) :deep(.t-cell__note),
    .widget-cell-row:has(.widget-cell-note :deep(.t-segmented)) :deep(.t-cell__note) {
        flex-basis: 100%;
        max-width: 100%;
        text-align: start;
    }
}
</style>
