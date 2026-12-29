<template>
    <div class="cdp-panel-actions">
        <Button size="large" :disabled="busy" :content="t('cdp.cancel')" @click="emit('cancel')" />
        <Button size="large" theme="primary" :disabled="busy || disabled" :loading="busy" :content="t('cdp.confirm')" @click="emit('confirm')" />
    </div>
</template>

<script setup lang="ts">
import { Button } from 'tdesign-mobile-vue'
import { useRuntime } from '../runtime/context'

defineProps<{ busy?: boolean; disabled?: boolean }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const t = useRuntime().adapters.value.translate
</script>

<style scoped>
.cdp-panel-actions {
    display: flex;
    flex: none;
    gap: var(--td-spacer, 8px);
    padding: var(--td-spacer-1, 12px) var(--td-spacer-2, 16px);
}
.cdp-panel-actions > * {
    min-inline-size: 0;
    flex: 1 1 0;
}
@container (width < 13em) {
    .cdp-panel-actions {
        --td-button-large-padding-horizontal: var(--td-spacer, 8px);
    }
}
</style>
