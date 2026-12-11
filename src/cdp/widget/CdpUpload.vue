<template>
    <Upload :files="selected" :auto-upload="false" :max="maxFiles" :multiple="maxFiles !== 1" :accept="accept" :size-limit="limits" :disabled="disabled" :preview="false" :aria-label="label" @change="change" @preview="showPreview" />
    <ImageViewer v-if="preview && current.length" :images="current" :index="index" :visible="true" :close-btn="true" @close="clear" />
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef } from 'vue'
import { ImageViewer, Upload } from 'tdesign-mobile-vue'
import type { UploadFile, TdUploadProps } from 'tdesign-mobile-vue/es/upload/type'

const props = defineProps<{ value: File[]; accept?: string; maxFiles?: number; maxSizeBytes?: number; preview?: boolean; disabled?: boolean; label: string }>()
const emit = defineEmits<{ change: [files: File[]] }>()
const selected = computed<UploadFile[]>(() => props.value.map((file) => ({ name: file.name, raw: file, status: 'waiting', type: file.type, size: file.size })))
const limits = computed<TdUploadProps['sizeLimit']>(() => (props.maxSizeBytes ? { size: props.maxSizeBytes, unit: 'B' } : undefined))
const current = shallowRef<string[]>([])
const index = ref(0)
function clear() {
    current.value.forEach((url) => URL.revokeObjectURL(url))
    current.value = []
}
onUnmounted(clear)

function showPreview(event: { file: UploadFile; index: number }) {
    if (!props.preview) return
    clear()
    current.value = props.value.filter((file) => file.type.startsWith('image/')).map((file) => URL.createObjectURL(file))
    index.value = Math.max(0, Math.min(event.index, current.value.length - 1))
}
function change(items: UploadFile[]) {
    if (props.disabled) return
    const files = items.flatMap((item) => (item.raw ? [item.raw] : []))
    if (props.preview && files.some((file) => !file.type.startsWith('image/'))) return
    if (props.maxSizeBytes && files.some((file) => file.size > (props.maxSizeBytes ?? Infinity))) return
    emit('change', files)
}
</script>
