<template>
    <Cell class="cdp-cell" :class="{ 'cdp-cell--danger': danger }" :title="title" :description="description" :note="note" :hover="interactive && !disabled && !busy" :arrow="arrow" :bordered="true" :role="interactive ? 'button' : undefined" :tabindex="interactive && !disabled && !busy ? 0 : undefined" :aria-disabled="disabled || busy ? true : undefined" :aria-busy="busy || undefined" @click="activate" @keydown="key">
        <template v-if="icon" #left-icon><component :is="icons[icon]" aria-hidden="true" /></template>
        <template v-if="avatar" #image
            ><Avatar :image="avatar.src" :size="avatarSize ?? '40px'">{{ avatar.fallback }}</Avatar></template
        >
        <template v-if="rightIcon" #right-icon><component :is="icons[rightIcon]" aria-hidden="true" /></template>
        <template v-if="$slots.note" #note><slot name="note" /></template>
        <template v-if="$slots.description" #description><slot name="description" /></template>
    </Cell>
</template>

<script setup lang="ts">
import { Avatar, Cell } from 'tdesign-mobile-vue'
import { icons } from '@/icons'
import type { CdpIconName } from '../core/values'
import type { AvatarValue } from './types'

const props = defineProps<{
    title: string
    description?: string
    note?: string
    icon?: CdpIconName
    avatar?: AvatarValue
    avatarSize?: string
    rightIcon?: CdpIconName
    arrow?: boolean
    interactive?: boolean
    disabled?: boolean
    busy?: boolean
    danger?: boolean
}>()

const emit = defineEmits<{ activate: [] }>()

function activate() {
    if (props.interactive && !props.disabled && !props.busy) emit('activate')
}
function key(event: KeyboardEvent) {
    if (event.target !== event.currentTarget || !props.interactive || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    activate()
}
</script>

<style scoped>
.cdp-cell :deep(.t-cell__description),
.cdp-cell :deep(.t-cell__note),
.cdp-cell :deep(.t-cell__title-text) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
.cdp-cell--danger :deep(.t-cell__title-text) {
    color: var(--td-error-color);
}
.cdp-cell:focus-visible {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
