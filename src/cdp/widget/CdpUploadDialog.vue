<template>
    <Popup :visible="true" placement="bottom" :close-on-overlay-click="!pending" @update:visible="(visible) => !visible && cancel()">
        <section class="cdp-upload-editor" role="dialog" aria-modal="true" :aria-label="title" @keydown.esc.prevent="cancel">
            <h2>{{ title }}</h2>
            <CdpGroup class="cdp-upload-editor__card">
                <CdpCell class="cdp-cell--untitled-field" :bordered="false">
                    <template #note>
                        <CdpUpload
                            :value="files"
                            :accept="config.accept ?? (image ? 'image/*' : undefined)"
                            :label="label"
                            :images-only="image"
                            :preview="config.kind === 'image-upload' || (config.kind === 'avatar-upload' && resolveValue(config.allowPreview ?? false))"
                            :disabled="pending"
                            :max-files="config.kind === 'image-upload' ? config.maxFiles : 1"
                            :max-size-bytes="config.maxSizeBytes"
                            @change="
                                (value) => {
                                    files = value
                                }
                            "
                        />
                    </template>
                </CdpCell>
            </CdpGroup>
            <p v-if="error" role="alert">{{ error }}</p>
            <div class="cdp-upload-editor__buttons">
                <Button variant="outline" :disabled="pending" @click="cancel">{{ t('cdp.cancel') }}</Button>
                <Button theme="primary" :disabled="pending" :loading="pending" @click="confirm">{{ t('cdp.confirm') }}</Button>
            </div>
        </section>
    </Popup>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Button, Popup } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { WidgetConfig } from './types'
import CdpCell from './CdpCell.vue'
import CdpGroup from '../list/CdpGroup.vue'
import CdpUpload from './CdpUpload.vue'
import { isFiles } from './models'

export type UploadWidget = WidgetConfig<'file-upload' | 'image-upload' | 'avatar-upload'>
const props = defineProps<{ config: UploadWidget; label: string; value: unknown; error?: string; pending: boolean }>()
const emit = defineEmits<{ commit: [value: File[] | File | null]; cancel: [] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const files = shallowRef<File[]>(props.value instanceof File ? [props.value] : isFiles(props.value) ? [...props.value] : [])
const title = computed(() => resolveValue(props.config.title ?? props.label))
const image = computed(() => props.config.kind !== 'file-upload')
function cancel() {
    if (!props.pending) emit('cancel')
}
function confirm() {
    if (!props.pending) emit('commit', props.config.kind === 'avatar-upload' ? (files.value[0] ?? null) : files.value)
}
</script>

<style scoped>
.cdp-upload-editor {
    background: var(--td-bg-color-page);
    padding: 16px 16px calc(16px + var(--safe-bottom, 0px));
}
.cdp-upload-editor__buttons {
    display: flex;
    justify-content: end;
    gap: 8px;
}
.cdp-upload-editor__card :deep(.t-cell-group--card) {
    margin-inline: 0;
}
</style>
