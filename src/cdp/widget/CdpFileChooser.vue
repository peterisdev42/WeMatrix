<template>
    <input ref="input" type="file" hidden :accept="accept" :disabled="disabled" @change="choose" />
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { showToast } from '@/feedback'
import { useRuntime } from '../runtime/context'
import { acceptsFile } from './file-accept'

const props = defineProps<{ accept?: string; maxSizeBytes?: number; disabled?: boolean }>()
const emit = defineEmits<{ choose: [File] }>()
const t = useRuntime().adapters.value.translate
const input = useTemplateRef('input')
function open() {
    if (!input.value || props.disabled) return
    input.value.value = ''
    input.value.click()
}
function choose() {
    const file = input.value?.files?.[0]
    if (!file || props.disabled) return
    const error = file.size > (props.maxSizeBytes ?? Infinity) ? 'cdp.fileTooLarge' : !acceptsFile(file, props.accept) ? 'cdp.invalidFile' : undefined
    if (error) {
        showToast(t(error), 'error')
        return
    }
    emit('choose', file)
}
defineExpose({ open })
</script>
