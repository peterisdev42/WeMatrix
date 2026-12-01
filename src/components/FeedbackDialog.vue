<template>
    <t-dialog :visible="visible" :title="title" :confirm-btn="confirmButton ?? (displayedMessage ? $t('common.ok') : null)" :cancel-btn="cancelButton ?? null" @confirm="emit('close')" @close="emit('close')">
        <template #content>
            <span v-if="displayedMessage" role="alert">{{ displayedMessage }}</span>
            <slot v-else />
        </template>
    </t-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TdDialogProps } from 'tdesign-mobile-vue/es/dialog/type'

const props = defineProps<{ visible: boolean; title: string; message?: string; confirmButton?: TdDialogProps['confirmBtn']; cancelButton?: TdDialogProps['cancelBtn'] }>()
const emit = defineEmits<{ close: [] }>()
// Let TDesign keep the error content visible through the leave animation.
const displayedMessage = computed<string | undefined>((previous) => (props.visible ? props.message : previous))
</script>
