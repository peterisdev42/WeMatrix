<template>
    <t-notice-bar v-if="message" :visible="true" :content="message" :theme="theme" :role="theme === 'error' ? 'alert' : 'status'" :prefix-icon="true">
        <template #prefix-icon><AppIcon :name="theme === 'error' ? 'error-circle' : 'info-circle'" /></template>
    </t-notice-bar>
</template>

<script setup lang="ts">
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{ message?: string; theme?: 'error' | 'info' }>(), { theme: 'error' })
</script>
