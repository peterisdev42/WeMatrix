<template>
    <Upload :files="selected" :auto-upload="false" :max="maxFiles" :multiple="maxFiles !== 1" :accept="accept" :size-limit="limits" :disabled="disabled" :preview="false" :aria-label="label" @change="change" @preview="showPreview" @select-change="validationError = undefined" @validate="validate" />
    <p v-if="validationError" class="cdp-upload-error" role="alert">{{ validationError }}</p>
    <ImageViewer v-if="preview && current.length" :images="current" :index="index" :visible="true" :close-btn="true" @close="clear" />
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue'
import { ImageViewer, Upload } from 'tdesign-mobile-vue'
import type { UploadFile, UploadValidateType, TdUploadProps } from 'tdesign-mobile-vue/es/upload/type'
import { acceptsFile } from './file-accept'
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
onUnmounted(() => {
    thumbnails.value.forEach((url) => URL.revokeObjectURL(url))
})

function showPreview(event: { file: UploadFile; index: number }) {
    if (!props.preview) return
    current.value = [...thumbnails.value.values()]
    index.value = Math.max(0, Math.min(event.index, current.value.length - 1))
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
.cdp-upload-error {
    color: var(--td-error-color);
}
</style>
