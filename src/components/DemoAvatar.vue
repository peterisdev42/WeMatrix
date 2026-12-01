<template>
    <t-avatar :size="size" :shape="shape" :badge-props="unread ? { count: unread, offset: [1, 1] } : undefined">{{ text }}</t-avatar>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ text: string; size?: string; shape?: 'circle' | 'round'; unread?: number }>(), {
    size: '42px',
    shape: 'round',
})
</script>
