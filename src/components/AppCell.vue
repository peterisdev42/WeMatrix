<template>
    <t-cell class="app-cell" :class="{ 'app-cell--single': !descriptionText }" :title="href || $slots.title ? undefined : title" v-bind="descriptionText ? { description: descriptionText } : {}" align="middle" :arrow="arrow" :hover="selectable || Boolean(href)" :role="checkbox ? 'checkbox' : link ? 'link' : action ? 'button' : undefined" :aria-checked="checkbox?.checked" :tabindex="selectable ? 0 : undefined" @click="select" @keydown.enter="select" @keydown.space="onSpace">
        <template v-if="href" #title>
            <a class="app-cell__link" :href="href" target="_blank" rel="noopener noreferrer">{{ title }}</a>
        </template>
        <template v-else-if="$slots.title" #title><slot name="title" /></template>
        <template v-if="$slots.leftIcon" #left-icon><slot name="leftIcon" /></template>
        <template v-if="$slots.note" #note
            ><div class="app-cell__note"><slot name="note" /></div
        ></template>
        <template v-if="$slots.rightIcon" #right-icon><slot name="rightIcon" /></template>
    </t-cell>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ title: string; description?: string; action?: boolean; checkbox?: { checked: boolean }; arrow?: boolean; link?: boolean; href?: string }>()
const emit = defineEmits<{ select: [] }>()
const selectable = computed(() => props.action || Boolean(props.checkbox))
const descriptionText = computed(() => props.description?.trim() || undefined)

function select() {
    if (selectable.value) emit('select')
}

function onSpace(event: KeyboardEvent) {
    if (!selectable.value || props.link) return
    event.preventDefault()
    select()
}
</script>

<style scoped>
.app-cell {
    align-items: center;
}
.app-cell__link {
    color: inherit;
    text-decoration: none;
}
.app-cell__link::after {
    position: absolute;
    inset: 0;
    content: '';
}
.app-cell__link:focus-visible {
    outline: none;
}
.app-cell__link:focus-visible::after {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
}
.app-cell :deep(.t-cell__left:not(:empty)) {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
}
.app-cell :deep(.t-cell__left-icon) {
    display: flex;
    align-items: center;
}
.app-cell :deep(.t-cell__title),
.app-cell :deep(.t-cell__note) {
    min-width: 0;
}
.app-cell__note {
    max-width: var(--app-cell-note-max-width, none);
}
.app-cell--single :deep(.t-cell__title-text),
.app-cell--single .app-cell__note {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
</style>
