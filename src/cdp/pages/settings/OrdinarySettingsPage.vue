<template>
    <CdpPage :config="config" :adapters="adapters" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { CdpPage } from '@/cdp'
import { useNotificationDiagnostics } from '@/composables/use-notification-diagnostics'
import { useMatrixStore } from '@/stores/matrix'
import { useCdpAdapters } from '@/router/cdp-navigation'
import { useNavigation } from '@/router/navigation'
import { settingsPage } from './config'

const props = defineProps<{ category?: string; id?: string; eventId?: string }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const adapters = useCdpAdapters()
const diagnostics = props.category === 'notifications' ? useNotificationDiagnostics() : undefined
const config = computed(() => settingsPage(props.category ?? '', matrix, () => diagnostics?.value ?? { permission: 'checking', webPush: 'checking' }, logout, props.id, props.eventId))

async function logout() {
    const result = await matrix.signOut()
    if (!result.ok) return result
    await navigation.replaceRoot('login')
    return result
}
</script>
