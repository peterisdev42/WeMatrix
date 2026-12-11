<template>
    <SettingsPage v-if="category === 'room' || category === 'space'" :category="category" :id="id" />
    <OrdinarySettingsPage v-else :category="category" :id="id" :event-id="eventId" />
</template>

<script setup lang="ts">
import OrdinarySettingsPage from '@/cdp/pages/settings/OrdinarySettingsPage.vue'
import SettingsPage from './SettingsPage.vue'

defineProps<{ category?: string; id?: string; eventId?: string }>()
</script>
