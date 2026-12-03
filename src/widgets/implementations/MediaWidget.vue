<template>
    <Upload :files="files" :theme="config.widget === 'file-upload' ? 'list' : 'grid'" :accept="fileProps.accept" :multiple="!single" :max="single ? 1 : fileProps.maxFiles" :size-limit="fileProps.maxBytes === undefined ? undefined : { size: fileProps.maxBytes, unit: 'B' }" :auto-upload="false" :disabled="disabled" @select-change="add" @remove="removeFile" @preview="retry">
        <template #addContent
            ><button type="button" class="widget-upload-button" :disabled="disabled">{{ $t('widgets.chooseFile') }}</button></template
        >
    </Upload>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, shallowRef, watch } from 'vue'
import { Upload } from 'tdesign-mobile-vue'
import type { UploadFile, UploadRemoveContext } from 'tdesign-mobile-vue'
import type { Attachment } from '../core/contracts'
import { array, attachment } from '../core/values'
import { widgetAdapters } from '../components/adapters'
import { matchesFile } from '../core/validation'
import type { FieldProps } from './field'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [value: string] }>()
const adapter = inject(widgetAdapters, {}).upload
const single = computed(() => props.config.widget === 'avatar-upload' || props.combo.variant === 'single')
const fileProps = computed(() => {
    const { config } = props
    if (config.widget === 'avatar-upload' || config.widget === 'file-upload' || config.widget === 'image-upload') return config.props
    return {}
})
const current = shallowRef<Attachment[]>([])
const jobs = new Map<string, AbortController>()
const previews = shallowRef<Record<string, string>>({})
const files = computed<UploadFile[]>(() =>
    current.value.map((item) => ({
        name: item.name,
        size: item.size,
        raw: item.file,
        type: item.type,
        url: previews.value[item.id],
        status: item.status === 'done' ? 'success' : item.status === 'uploading' ? 'progress' : item.status === 'queued' ? 'waiting' : 'fail',
        percent: item.progress,
    })),
)
let sequence = 0
watch(
    () => props.value,
    (value) => {
        current.value = array(attachment)(value) ? value : attachment(value) ? [value] : []
        for (const [id, src] of Object.entries(previews.value))
            if (!current.value.some((item) => item.id === id)) {
                const rest = { ...previews.value }
                delete rest[id]
                previews.value = rest
                URL.revokeObjectURL(src)
            }
    },
    { immediate: true },
)
function publish(items: Attachment[]) {
    current.value = items
    emit('change', props.config.widget === 'avatar-upload' ? (items[0] ?? null) : items)
}
function patch(id: string, update: Partial<Attachment>) {
    publish(current.value.map((item) => (item.id === id ? { ...item, ...update } : item)))
}
function add(files: File[]) {
    if (props.disabled) return
    const existing = single.value ? [] : current.value
    if (existing.length + files.length > (single.value ? 1 : (fileProps.value.maxFiles ?? Infinity)) || files.some((file) => !matchesFile(file, { ...fileProps.value }))) {
        emit('invalid')
        return
    }
    if (single.value) current.value.forEach((item) => jobs.get(item.id)?.abort())
    const added = files.map((file): Attachment => {
        const id = 'upload-' + ++sequence
        if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
            previews.value = { ...previews.value, [id]: URL.createObjectURL(file) }
        }
        return { id, name: file.name, type: file.type, size: file.size, file, status: 'queued' }
    })
    publish([...existing, ...added])
    for (const item of added) void upload(item)
}
async function upload(item: Attachment) {
    if (props.disabled || !item.file || jobs.has(item.id)) return
    if (!adapter) {
        patch(item.id, { status: 'failed' })
        return
    }
    const controller = new AbortController()
    jobs.set(item.id, controller)
    patch(item.id, { status: 'uploading', progress: 0 })
    try {
        const reference = await adapter(item.file, {
            signal: controller.signal,
            progress: (percent) => {
                if (!controller.signal.aborted && Number.isFinite(percent)) patch(item.id, { progress: Math.min(100, Math.max(0, percent)) })
            },
        })
        if (!controller.signal.aborted) patch(item.id, { status: 'done', progress: 100, reference })
    } catch (error) {
        if (!controller.signal.aborted) patch(item.id, { status: 'failed' })
        if (!(error instanceof Error)) throw error
    } finally {
        if (jobs.get(item.id) === controller) jobs.delete(item.id)
    }
}
function removeFile({ index }: UploadRemoveContext) {
    const item = index === undefined ? undefined : current.value[index]
    if (!item || props.disabled) return
    jobs.get(item.id)?.abort()
    jobs.delete(item.id)
    publish(current.value.filter((entry) => entry.id !== item.id))
}
function retry({ index }: { index: number }) {
    const item = current.value[index]
    if (item?.status === 'failed') void upload(item)
}
onBeforeUnmount(() => {
    for (const controller of jobs.values()) controller.abort()
    for (const src of Object.values(previews.value)) URL.revokeObjectURL(src)
})
</script>

<style scoped>
.widget-upload-button {
    min-height: 44px;
    border: 0;
    padding: 8px;
    color: inherit;
    background: transparent;
    cursor: pointer;
}
</style>
