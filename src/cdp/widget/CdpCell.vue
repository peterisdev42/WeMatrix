<template>
    <Cell class="cdp-cell" :class="{ 'cdp-cell--danger': danger }" :title="href ? undefined : title" :description="description" :note="note" :hover="interactive && !disabled && !busy" :arrow="arrow" :bordered="true" :role="interactive && !href ? 'button' : undefined" :tabindex="interactive && !disabled && !busy && !href ? 0 : undefined" :aria-disabled="disabled || busy ? true : undefined" :aria-busy="busy || undefined" @click="activate" @keydown="key">
        <template v-if="href" #title>
            <a class="cdp-cell__link" :href="!disabled && !busy ? href : undefined" :target="external ? '_blank' : undefined" :rel="external ? 'noopener noreferrer' : undefined" @click.prevent>{{ title }}</a>
        </template>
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
    href?: string
    external?: boolean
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
.cdp-cell__link {
    color: inherit;
    text-decoration: inherit;
}
.cdp-cell:focus-visible,
.cdp-cell__link:focus-visible {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
