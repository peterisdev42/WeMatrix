<script setup lang="ts">
import { h, type Component } from 'vue'
import { Button } from 'tdesign-mobile-vue'

const props = defineProps<{ label: string; icon?: Component; busy?: boolean; disabled?: boolean }>()
const emit = defineEmits<{ click: [MouseEvent] }>()

const renderIcon = () => props.icon ? h(props.icon, { class: 'cdp-navbar-action-icon', 'aria-hidden': 'true' }) : null
const content = () => h('span', { class: 'cdp-navbar-action-label', 'aria-hidden': 'true' }, props.label)
</script>

<template>
    <Button class="cdp-navbar-action" variant="text" :theme="icon ? 'default' : 'primary'" :shape="icon ? 'square' : 'rectangle'" :icon="icon ? renderIcon : undefined" :content="icon ? undefined : content" :loading="busy" :disabled="disabled" :aria-label="label" :aria-busy="Boolean(busy)" @click="!busy && !disabled && emit('click', $event)" />
</template>

<style scoped>
.cdp-navbar-action {
    display: inline-grid;
    place-items: center;
    min-height: 44px;
    min-width: 44px;
}
.cdp-navbar-action :deep(.t-button__content),
.cdp-navbar-action :deep(.cdp-navbar-action-icon),
.cdp-navbar-action :deep(.t-loading) {
    grid-area: 1 / 1;
    margin: 0;
    min-width: 0;
}
.cdp-navbar-action[aria-busy='true'] :deep(.t-button__content) {
    visibility: hidden;
}
</style>
