<template>
    <Empty v-if="scope === 'page' && kind !== 'inline-error'" data-cdp-status-scope="page" :class="{ 'cdp-list-status--error': kind === 'error' }" :description="message" :icon="icon" :action="kind === 'error' ? retryButton : undefined" :role="pending || kind === 'empty' ? 'status' : 'alert'" />
    <div v-else class="cdp-list-status__inline" :data-cdp-status-scope="scope">
        <span :role="pending || kind === 'empty' ? 'status' : 'alert'">{{ message }}</span>
        <Button v-if="kind !== 'empty'" v-bind="buttonProps" />
    </div>
</template>

<script setup lang="ts">
import { computed, h } from 'vue'
import { Button, Empty } from 'tdesign-mobile-vue'
import { ErrorCircleIcon, FileIcon } from 'tdesign-icons-vue-next'

const props = withDefaults(defineProps<{ kind: 'empty' | 'error' | 'inline-error'; message: string; scope?: 'page' | 'block'; pending?: boolean; retryLabel?: string; retryDescription?: string }>(), { scope: 'page' })
const emit = defineEmits<{ retry: [] }>()
const icon = () => h(props.kind === 'empty' ? FileIcon : ErrorCircleIcon, { 'aria-hidden': 'true' })
const buttonProps = computed(() => ({
    size: 'small' as const,
    variant: 'outline' as const,
    content: props.retryLabel,
    'aria-label': props.retryDescription ?? props.retryLabel,
    loading: props.pending,
    disabled: props.pending,
    onClick: () => emit('retry'),
}))
const retryButton = () => h(Button, buttonProps.value)
</script>

<style scoped>
.cdp-list-status--error {
    --td-empty-description-color: var(--td-text-color-secondary);
}

.cdp-list-status__inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--td-spacer, 8px);
    padding: var(--td-spacer, 8px) var(--td-spacer-2, 16px);
    color: var(--td-text-color-secondary);
    font: var(--td-font-body-medium);
    overflow-wrap: anywhere;
}
</style>
