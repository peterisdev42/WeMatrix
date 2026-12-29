<template>
    <Empty v-if="kind === 'empty' || kind === 'error'" :class="{ 'cdp-list-status--compact': compact }" :description="message" :icon="icon" :action="kind === 'error' ? retryButton : undefined" :role="kind === 'error' ? 'alert' : 'status'" />
    <div v-else class="cdp-list-status__footer">
        <span role="alert">{{ message }}</span>
        <Button size="small" variant="outline" :aria-label="retryDescription ?? retryLabel" :content="retryLabel" @click="emit('retry')" />
    </div>
</template>

<script setup lang="ts">
import { h } from 'vue'
import { Button, Empty } from 'tdesign-mobile-vue'
import { ErrorCircleIcon, FileIcon } from 'tdesign-icons-vue-next'

const props = defineProps<{ kind: 'empty' | 'error' | 'page-error'; message: string; compact?: boolean; retryLabel?: string; retryDescription?: string }>()
const emit = defineEmits<{ retry: [] }>()
const icon = () => h(props.kind === 'empty' ? FileIcon : ErrorCircleIcon, { 'aria-hidden': 'true' })
const retryButton = () => h(Button, { size: 'small', variant: 'outline', content: props.retryLabel, onClick: () => emit('retry') })
</script>

<style scoped>
.cdp-list-status--compact {

    padding: var(--td-spacer-2, 16px);
}
.cdp-list-status--compact :deep(.t-empty__icon) {
    font-size: var(--td-comp-size-xs, 24px);
}
.cdp-list-status__footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--td-spacer, 8px);
    padding: var(--td-spacer, 8px) var(--td-spacer-2, 16px);
    color: var(--td-text-color-secondary);
    font: var(--td-font-body-medium);
}
</style>
