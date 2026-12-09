<template>
    <PageShell>
        <template #header>
            <AppHeader :title="kind === 'room' ? $t('details.roomTitle') : $t('details.userTitle')" back @back="back">
                <template v-if="action" #action>
                    <t-button theme="primary" variant="text" size="small" :loading="matrix.pendingActions > 0" @click="openChat">{{ action }}</t-button>
                </template>
            </AppHeader>
        </template>
        <InlineFeedback :message="error" />
        <VirtualList :rows="rows" :label="kind === 'room' ? $t('details.publicProfile') : $t('details.matrixProfile')" :estimate="160" restore-key="details" :padding-start="16">
            <template #default="{ row }">
                <SettingsGroup v-if="row.id === 'identity'">
                    <SettingsRow :title="name" :description="identity">
                        <template #avatar><DemoAvatar :text="short" size="48px" :shape="kind === 'room' ? 'round' : 'circle'" /></template>
                    </SettingsRow>
                </SettingsGroup>
                <SettingsGroup v-else :title="kind === 'room' ? $t('details.roomAbout') : $t('settings.profile')">
                    <template v-if="room">
                        <SettingsRow :title="$t('common.description')" :description="room.topic" />
                        <SettingsRow :title="$t('details.members')" :note="$t('navigation.people', { count: room.num_joined_members })" />
                        <SettingsRow :title="$t('details.joinRule')" :note="room.join_rule === 'public' ? $t('details.publicJoin') : $t('details.inviteJoin')" />
                        <SettingsRow :title="$t('details.roomId')" :description="room.room_id" />
                    </template>
                    <template v-else>
                        <SettingsRow title="Matrix ID" :description="id" />
                        <SettingsRow title="Homeserver" :note="id.slice(id.indexOf(':') + 1)" />
                    </template>
                </SettingsGroup>
            </template>
            <template #empty><t-empty :description="$t('details.roomNotFound')" /></template>
        </VirtualList>
    </PageShell>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import { computed, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import DemoAvatar from '@/components/DemoAvatar.vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import PageShell from '@/components/PageShell.vue'
import SettingsGroup from '@/components/SettingsGroup.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import VirtualList from '@/components/VirtualList.vue'
import { roomLocation } from '@/router'
import { useNavigation } from '@/router/navigation'
import { useMatrixStore } from '@/stores/matrix'

const props = defineProps<{ kind: 'room' | 'user'; id: string }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const route = useRoute()
const room = computed(() => (props.kind === 'room' ? matrix.roomFor(props.id) : undefined))
const name = computed(() => room.value?.name ?? matrix.nameFor(props.id))
const identity = computed(() => (room.value ? matrix.homeserver : props.id))
const short = computed(() => name.value.replace(/^@/, '').charAt(0).toUpperCase())
const rows = computed(() => (props.kind === 'user' || room.value ? [{ id: 'identity' }, { id: 'info' }] : []))
const action = computed(() => {
    if (room.value) return matrix.joinedIds.includes(room.value.room_id) ? t('details.openRoom') : t('details.joinRoom')
    return props.kind === 'user' && props.id !== matrix.session?.user_id && matrix.hasProfile(props.id) ? t('details.sendMessage') : undefined
})

const error = shallowRef('')
async function openChat() {
    if (matrix.pendingActions) return
    error.value = ''
    const roomId = room.value?.room_id
    const result = roomId ? await matrix.joinRoom(roomId) : await matrix.openDirectChat(props.id)
    if (!result.ok) {
        error.value = result.error
        return
    }
    const destination = roomId ?? result.value
    if (destination) void navigation.router.push(roomLocation(destination))
}

function back() {
    const sourceRoom = route.query.room
    navigation.backTo(props.kind === 'room' ? 'discover' : typeof sourceRoom === 'string' ? roomLocation(sourceRoom) : 'message')
}
</script>
