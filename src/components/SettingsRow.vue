<template>
    <AppCell :title="title" :description="description" :action="action" :checkbox="checkbox" :arrow="arrow ?? (action || Boolean(href))" :link="link" :href="href" @select="emit('select')">
        <template v-if="$slots.title" #title><slot name="title" /></template>
        <template v-if="icon || $slots.avatar" #leftIcon>
            <slot name="avatar"><AppIcon v-if="icon" :name="icon" class="setting-icon" size="20px" /></slot>
        </template>
        <template v-if="note || $slots.note" #note
            ><slot name="note">{{ note }}</slot></template
        >
        <template v-if="$slots.control" #rightIcon><slot name="control" /></template>
    </AppCell>
</template>

<script setup lang="ts">
import type { IconName } from '@/icons'
import AppIcon from './AppIcon.vue'
import AppCell from './AppCell.vue'

withDefaults(defineProps<{ title: string; description?: string; note?: string; icon?: IconName; action?: boolean; arrow?: boolean; checkbox?: { checked: boolean }; link?: boolean; href?: string }>(), { arrow: undefined })
const emit = defineEmits<{ select: [] }>()
</script>

<style scoped>
.setting-icon {
    display: block;
    color: var(--setting-icon-color, var(--accent));
}
:deep(.t-checkbox) {
    padding: 0;
}
:deep(.t-checkbox__content) {
    display: none;
}
:deep(.t-checkbox__icon) {
    margin: 0;
}
</style>
