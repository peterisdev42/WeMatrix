<template>
    <AppCell v-if="layout !== 'standalone'" :title="label" :description="description" :required="required" :action="interactive && !href" :arrow="interactive && indicator === 'arrow'" wrap @select="emit('activate')">
        <template v-if="href" #title><Link :href="href" :content="label" target="_blank" rel="noopener noreferrer" @click.prevent="emit('activate')" /></template>
        <template v-if="icon" #leftIcon><AppIcon class="widget-icon" :name="leading[icon]" size="20px" /></template>
        <template v-if="$slots.note" #note><slot name="note" /></template>
        <template v-if="interactive && indicator && indicator !== 'arrow'" #rightIcon><AppIcon :name="trailing[indicator]" size="20px" /></template>
    </AppCell>
    <div v-if="$slots.default" class="widget-content"><slot /></div>
</template>

<script setup lang="ts">
import { Link } from 'tdesign-mobile-vue'
import AppCell from '@/components/AppCell.vue'
import AppIcon from '@/components/AppIcon.vue'
import type { IconName } from '@/icons'
defineProps<{ label: string; description?: string; required?: boolean; icon?: keyof typeof leading; indicator?: 'arrow' | keyof typeof trailing; interactive?: boolean; href?: string; layout: 'cell' | 'expanded' | 'standalone' }>()
const emit = defineEmits<{ activate: [] }>()
const leading = { info: 'info-circle', edit: 'edit', file: 'file', calendar: 'calendar', link: 'link' } as const satisfies Record<string, IconName>
const trailing = { link: 'link', copy: 'file-copy', download: 'download', share: 'share' } as const satisfies Record<string, IconName>
</script>

<style scoped>
.widget-icon {
    color: var(--accent);
}
.widget-content {
    min-width: 0;
    padding: 0 16px 12px;
    background: var(--surface);
    overflow-wrap: anywhere;
}
</style>
