<template>
    <NativeFiles :label="$t(single && current.length ? 'widgets.replace' : 'widgets.chooseFile')" :limits="{ ...fileProps, maxFiles: single ? 1 : fileProps.maxFiles }" :multiple="!single" :disabled="disabled" @files="add" @invalid="emit('invalid')" />
    <List>
        <div v-for="item in current" :key="item.id" class="widget-attachment">
            <Avatar v-if="config.widget === 'avatar-upload'" :image="previews[item.id]" :alt="item.name">{{ item.name.slice(0, 2) }}</Avatar>
            <img v-else-if="previews[item.id]" class="widget-thumbnail" :src="previews[item.id]" :alt="item.name" />
            <span>{{ item.name }} · {{ $t('widgets.uploadStatus.' + item.status) }}</span>
            <Progress v-if="item.progress !== undefined" :percentage="item.progress" />
            <Button v-if="item.status === 'uploading'" variant="text" @click="cancel(item.id)">{{ $t('widgets.cancel') }}</Button>
            <Button v-if="item.status === 'failed' || item.status === 'canceled'" variant="text" @click="upload(item)">{{ $t('widgets.retry') }}</Button>
            <Button variant="text" :disabled="disabled" @click="remove(item.id)">{{ $t('widgets.remove') }}</Button>
        </div>
    </List>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, shallowRef, watch } from 'vue'
import { Avatar, Button, List, Progress } from 'tdesign-mobile-vue'
import type { Attachment } from '../core/contracts'
import { array, attachment } from '../core/values'
import { widgetAdapters } from '../components/adapters'
import NativeFiles from './NativeFiles.vue'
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
    if (existing.length + files.length > (fileProps.value.maxFiles ?? Infinity)) {
        emit('invalid')
        return
    }
    if (single.value) current.value.forEach((item) => cancel(item.id))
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
function cancel(id: string) {
    jobs.get(id)?.abort()
    jobs.delete(id)
    patch(id, { status: 'canceled' })
}
function remove(id: string) {
    jobs.get(id)?.abort()
    jobs.delete(id)
    publish(current.value.filter((item) => item.id !== id))
}
onBeforeUnmount(() => {
    for (const controller of jobs.values()) controller.abort()
    for (const src of Object.values(previews.value)) URL.revokeObjectURL(src)
})
</script>

<style scoped>
.widget-attachment {
    padding: 8px;
    overflow-wrap: anywhere;
}
.widget-thumbnail {
    width: 64px;
    height: 64px;
    object-fit: cover;
}
</style>
