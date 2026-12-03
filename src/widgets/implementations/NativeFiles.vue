<template>
    <Button variant="outline" :disabled="disabled" @click="open">{{ label }}</Button>
    <input ref="input" hidden type="file" :aria-label="label" :accept="limits.accept" :multiple="multiple" :disabled="disabled" @change="select" @cancel="emit('cancel')" />
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { Button } from 'tdesign-mobile-vue'
import { matchesFile } from '../core/validation'
import type { FileProps } from '../core/contracts'
const props = defineProps<{ label: string; limits: FileProps; multiple: boolean; disabled: boolean }>()
const emit = defineEmits<{ open: []; cancel: []; files: [files: File[]]; invalid: [] }>()
const input = useTemplateRef<HTMLInputElement>('input')
function open() {
    if (props.disabled || !input.value) return
    input.value.value = ''
    emit('open')
    input.value.click()
}
function select(event: Event) {
    if (!(event.target instanceof HTMLInputElement) || props.disabled) return
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) {
        emit('cancel')
        return
    }
    if (files.length > (props.limits.maxFiles ?? (props.multiple ? Infinity : 1)) || !files.every((file) => matchesFile(file, { ...props.limits }))) {
        emit('cancel')
        emit('invalid')
        return
    }
    emit('files', files)
}
</script>
