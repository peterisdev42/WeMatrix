<template>
    <AppCell class="room-row" :title="identity.name" :description="description" :arrow="arrow || Boolean(detail)" action @select="emit('select')">
        <template #leftIcon>
            <DemoAvatar :text="identity.name.charAt(0).toUpperCase()" size="43px" :unread="unread" :aria-label="unread ? $t('navigation.unread', { count: unread }) : undefined" />
        </template>
        <template #note v-if="timestamp || detail">
            <time v-if="timestamp">{{ timestamp }}</time>
            <span v-else>{{ detail }}</span>
        </template>
    </AppCell>
</template>

<script setup lang="ts">
import AppCell from './AppCell.vue'
import DemoAvatar from './DemoAvatar.vue'

defineProps<{
    identity: { name: string }
    description?: string
    timestamp?: string
    unread?: number
    detail?: string
    arrow?: boolean
}>()

const emit = defineEmits<{ select: [] }>()
</script>

<style scoped>
.room-row {
    height: 100%;
    cursor: pointer;
}
.room-row :deep(.t-cell__description) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.room-row :deep(.t-cell__note) {
    font-size: 12px;
    flex-shrink: 0;
}
</style>
