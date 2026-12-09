<template>
    <SettingsGroup :title="section.title">
        <template v-for="item in section.items" :key="item.id">
            <slot name="item" :item="item" />
        </template>
        <slot />
    </SettingsGroup>
</template>

<script setup lang="ts" generic="Item extends { id: string }">
import type { SettingsSection } from '@/settings'
import SettingsGroup from './SettingsGroup.vue'

defineProps<{ section: SettingsSection<Item> }>()
defineSlots<{
    item(props: { item: Item }): unknown
    default?(): unknown
}>()
</script>
