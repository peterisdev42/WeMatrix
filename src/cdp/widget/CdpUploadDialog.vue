<template>
    <Popup :visible="true" placement="bottom" :close-on-overlay-click="!pending" @opened="focus" @close="cancel">
        <section ref="panel" class="cdp-upload-editor" tabindex="-1" role="dialog" aria-modal="true" :aria-label="title" @keydown.esc.stop.prevent="cancel" @keydown.tab="cycleFocus">
            <h2>{{ title }}</h2>
            <div class="cdp-upload-editor__body">
                <CdpGroup>
                    <CdpCell class="cdp-cell--untitled-field" :bordered="false">
                        <template #note>
                            <CdpUpload :value="files" :accept="accept" :label="title" :images-only="imagesOnly" :preview="preview" :disabled="pending" :max-files="maxFiles" :max-size-bytes="maxSizeBytes" @change="files = $event" />
                        </template>
                    </CdpCell>
                </CdpGroup>
            </div>
            <CdpPanelActions :busy="pending" @cancel="cancel" @confirm="confirm" />
        </section>
    </Popup>
</template>

<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'
import { Popup } from 'tdesign-mobile-vue'
import CdpCell from './CdpCell.vue'
import CdpGroup from '../list/CdpGroup.vue'
import CdpUpload from './CdpUpload.vue'
import CdpPanelActions from './CdpPanelActions.vue'
import { wrapOverlayFocus } from './native-events'

const props = defineProps<{ title: string; value: readonly File[]; accept?: string; maxFiles?: number; maxSizeBytes?: number; imagesOnly?: boolean; preview?: boolean; pending?: boolean }>()
const emit = defineEmits<{ commit: [File[]]; cancel: [] }>()
const files = shallowRef([...props.value])
const panel = useTemplateRef('panel')

function cancel() {
    if (!props.pending) emit('cancel')
}
function confirm() {
    if (!props.pending) emit('commit', files.value)
}
function focus() {
    panel.value?.focus()
}
function cycleFocus(event: KeyboardEvent) {
    if (panel.value) wrapOverlayFocus(event, panel.value)
}
</script>

<style scoped>
.cdp-upload-editor {
    display: flex;
    flex-direction: column;
    max-height: var(--app-viewport-height, 100dvh);
    padding-bottom: var(--app-popup-safe-bottom, env(safe-area-inset-bottom, 0px));
    background: var(--td-bg-color-page);
}
.cdp-upload-editor h2 {
    margin: var(--td-spacer-1, 12px) var(--td-spacer-2, 16px);
}
.cdp-upload-editor__body {
    overflow-y: auto;
}
.cdp-upload-editor__body :deep(.cdp-cell) {
    padding: 0;
}
.cdp-upload-editor__body :deep(.t-upload) {
    grid-template-columns: repeat(auto-fill, minmax(var(--td-upload-width, 80px), 1fr));
}
</style>
