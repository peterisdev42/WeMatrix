<template>
    <Upload ref="upload" @keydown="previewKey" :files="selected" :auto-upload="false" :max="maxFiles" :multiple="maxFiles !== 1" :accept="accept" :size-limit="limits" :disabled="disabled" :preview="false" :aria-label="label" @change="change" @preview="showPreview" @select-change="validationError = undefined" @validate="validate" />
    <p v-if="validationError" class="cdp-upload-error" role="alert">{{ validationError }}</p>
    <Teleport v-if="preview && current.length" to="body">
        <section ref="viewer" class="cdp-upload-preview" role="dialog" aria-modal="true" :aria-label="label" @keydown.esc.stop.prevent="closePreview" @keydown.tab="cycleFocus">
            <ImageViewer :images="current" :index="index" :visible="true" :close-btn="closeButton" @close="closePreview" />
        </section>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onUnmounted, ref, shallowRef, useTemplateRef, watch, watchPostEffect } from 'vue'
import { CloseIcon } from 'tdesign-icons-vue-next'
import { ImageViewer, Upload } from 'tdesign-mobile-vue'
import type { UploadFile, UploadValidateType, TdUploadProps } from 'tdesign-mobile-vue/es/upload/type'
import { acceptsFile } from './file-accept'
import { wrapOverlayFocus } from './native-events'
import { useRuntime } from '../runtime/context'

const props = defineProps<{ value: File[]; accept?: string; maxFiles?: number; maxSizeBytes?: number; imagesOnly?: boolean; preview?: boolean; disabled?: boolean; label: string }>()
const emit = defineEmits<{ change: [files: File[]] }>()
const runtime = useRuntime()
const validationError = ref<string>()
const thumbnails = shallowRef(new Map<File, string>())
const selected = computed<UploadFile[]>(() => props.value.map((file) => ({ name: file.name, raw: file, status: 'waiting', type: file.type, size: file.size, url: thumbnails.value.get(file) })))
const limits = computed<TdUploadProps['sizeLimit']>(() => (props.maxSizeBytes ? { size: props.maxSizeBytes, unit: 'B' } : undefined))
const current = shallowRef<string[]>([])
const index = ref(0)
const upload = useTemplateRef('upload')
const viewer = useTemplateRef<HTMLElement>('viewer')

function thumbnailsInUpload() {
    const root: unknown = upload.value?.$el
    return root instanceof HTMLElement ? root.querySelectorAll<HTMLElement>('.t-upload__image') : []
}

watchPostEffect(() => {
    const files = [...thumbnails.value.keys()]
    for (const [position, image] of thumbnailsInUpload().entries()) {
        if (!props.preview) {
            image.removeAttribute('tabindex')
            image.removeAttribute('role')
            image.removeAttribute('aria-label')
            image.removeAttribute('aria-disabled')
            continue
        }
        image.tabIndex = props.disabled ? -1 : 0
        image.setAttribute('role', 'button')
        image.setAttribute('aria-label', [runtime.adapters.value.translate('cdp.previewImage'), files[position]?.name].filter(Boolean).join(' '))
        image.setAttribute('aria-disabled', String(Boolean(props.disabled)))
    }
})

function previewKey(event: KeyboardEvent) {
    if (!props.preview || props.disabled || !(event.target instanceof HTMLElement) || !event.target.matches('.t-upload__image') || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    event.target.click()
}

function closeButton() {
    return h('button', { type: 'button', class: 'cdp-upload-preview__close', 'aria-label': runtime.adapters.value.translate('common.close') }, [h(CloseIcon, { 'aria-hidden': 'true' })])
}

function closePreview() {
    clear()
    void nextTick(() => thumbnailsInUpload()[index.value]?.focus())
}

function cycleFocus(event: KeyboardEvent) {
    if (viewer.value) wrapOverlayFocus(event, viewer.value)
}
function clear() {
    current.value = []
}
watch(
    () => props.value,
    (files) => {
        const next = new Map<File, string>()
        for (const file of files) {
            if (file.type.startsWith('image/') && typeof URL.createObjectURL === 'function') next.set(file, thumbnails.value.get(file) ?? URL.createObjectURL(file))
        }
        for (const [file, url] of thumbnails.value) {
            if (!next.has(file)) URL.revokeObjectURL(url)
        }
        clear()
        thumbnails.value = next
    },
    { immediate: true },
)
watch(() => Boolean(current.value.length), (visible, _, cleanup) => {
    if (!visible) return
    runtime.formLayers.add(closePreview)
    cleanup(() => runtime.formLayers.delete(closePreview))
}, { flush: 'sync' })
watch(() => props.preview, (enabled) => { if (!enabled) clear() })
onUnmounted(() => {
    thumbnails.value.forEach((url) => URL.revokeObjectURL(url))
})

function showPreview(event: { file: UploadFile; index: number }) {
    if (!props.preview || props.disabled) return
    current.value = [...thumbnails.value.values()]
    index.value = Math.max(0, Math.min(event.index, current.value.length - 1))
    void nextTick(() => viewer.value?.querySelector('button')?.focus())
}
function change(items: UploadFile[]) {
    if (props.disabled) return
    const files = items.flatMap((item) => (item.raw ? [item.raw] : []))
    if (props.imagesOnly && files.some((file) => !file.type.startsWith('image/'))) {
        validationError.value = runtime.adapters.value.translate('cdp.imageRequired')
        return
    }
    if (files.some((file) => !acceptsFile(file, props.accept))) {
        validationError.value = runtime.adapters.value.translate('cdp.invalidFile')
        return
    }
    if (props.maxFiles !== undefined && files.length > props.maxFiles) {
        validate({ type: 'FILES_OVER_LENGTH_LIMIT' })
        return
    }
    if (props.maxSizeBytes && files.some((file) => file.size > (props.maxSizeBytes ?? Infinity))) {
        validate({ type: 'FILE_OVER_SIZE_LIMIT' })
        return
    }
    emit('change', files)
}
function validate({ type }: { type: UploadValidateType }) {
    const key = type === 'FILE_OVER_SIZE_LIMIT' ? 'fileTooLarge' : type === 'FILES_OVER_LENGTH_LIMIT' ? 'tooManyFiles' : 'invalidFile'
    validationError.value = runtime.adapters.value.translate('cdp.' + key)
}
</script>

<style scoped>
.cdp-upload-preview {
    position: fixed;
    inset: 0;
    /* The native preview is a layer above the TDesign Popup at 1500. */
    z-index: 1501;
}
.cdp-upload-preview :deep(.cdp-upload-preview__close) {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 0;
    background: transparent;
    color: inherit;
    font-size: inherit;
}
.cdp-upload-preview :deep(.cdp-upload-preview__close:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
.cdp-upload-error {
    color: var(--td-error-color);
}
</style>
