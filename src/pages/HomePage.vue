<template>
    <PageShell footer>
        <template #header><AppHeader :title="title" :subtitle="description" :back="Boolean(activeSpace)" :menu="headerAction" :menu-icon="activeSpace ? undefined : 'chat-add'" @back="matrix.openSpace()" @menu="openHeaderAction" /><PersistentNoticeBar :room-id="activeSpace?.room_id" /></template>
        <div class="home-content">
            <Transition :name="activeSpace ? 'page-forward' : 'page-back'" :css="tab === 'space'" @before-leave="hideList" @leave-cancelled="showList">
                <div :key="scrollKey" class="home-content__list">
                    <VirtualList :rows="rows" :label="$t('navigation.list', { title })" :estimate="estimate" :fixed="tab !== 'me'" :initial-offset="matrix.offsets[scrollKey] ?? 0" :restore-key="scrollKey" :padding-start="tab === 'me' ? 16 : 0" @scroll="rememberOffset">
                        <template #default="{ row }">
                            <RoomRow v-if="row.kind === 'conversation'" :identity="row.room" :description="row.preview" :timestamp="row.timestamp" :unread="matrix.unread(row.room.room_id)" @select="openRoom(row.room.room_id)" />
                            <RoomRow v-else-if="row.kind === 'space'" :identity="row.space" arrow :unread="spaceUnread(row.space)" :description="$t('navigation.rooms', { count: row.space.children.length })" @select="matrix.openSpace(row.space.room_id)" />
                            <RoomRow v-else-if="row.kind === 'public'" :identity="row.room" :description="row.room.topic" :detail="$t('navigation.people', { count: row.room.num_joined_members })" @select="router.push({ name: 'public-room', params: { roomId: row.room.room_id } })" />
                            <SettingsGroup v-else-if="row.kind === 'profile'">
                                <SettingsRow :title="matrix.profileName" :description="matrix.session?.user_id" action @select="openSettings('account')">
                                    <template #avatar><DemoAvatar :text="matrix.profileName.charAt(0).toUpperCase()" size="52px" /></template>
                                </SettingsRow>
                            </SettingsGroup>
                            <SettingsGroup v-else-if="row.kind === 'settings'">
                                <SettingsRow v-for="category in settingsCategories" :key="category.id" :title="category.title" :icon="category.icon" action @select="openSettings(category.id)" />
                            </SettingsGroup>
                            <SettingsGroup v-else>
                                <SettingsRow :title="$t('settings.debug')" icon="bug" action @select="openSettings('debug')" />
                            </SettingsGroup>
                        </template>
                    </VirtualList>
                </div>
            </Transition>
        </div>
        <template #footer><AppTabs :active="tab" /></template>
    </PageShell>
</template>

<script setup lang="ts">
import { locale, t } from '@/i18n'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useMatrixStore, type HomeTab } from '@/stores/matrix'
import type { IPublicRoomsChunkRoom } from 'matrix-js-sdk'
import type { RoomSnapshot, SpaceSnapshot } from '@/matrix/service'
import { summarizeMessage } from '@/matrix/events'
import { roomLocation } from '@/router'
import { categories } from '@/settings'
import AppHeader from '@/components/AppHeader.vue'
import AppTabs from '@/components/AppTabs.vue'
import DemoAvatar from '@/components/DemoAvatar.vue'
import PageShell from '@/components/PageShell.vue'
import PersistentNoticeBar from '@/components/PersistentNoticeBar.vue'
import RoomRow from '@/components/RoomRow.vue'
import SettingsGroup from '@/components/SettingsGroup.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import VirtualList from '@/components/VirtualList.vue'

const props = defineProps<{ tab: HomeTab }>()
const matrix = useMatrixStore()
const router = useRouter()
const settingsCategories = categories.filter(({ id }) => id !== 'account')
const activeSpace = computed(() => (props.tab === 'space' ? matrix.spaces.find((space) => space.room_id === matrix.activeSpaceId) : undefined))
const scrollKey = computed(() => activeSpace.value?.room_id ?? props.tab)
const rememberOffset = computed(() => {
    const key = scrollKey.value
    return (offset: number) => {
        matrix.rememberOffset(key, offset)
    }
})

function hideList(element: Element) {
    element.setAttribute('inert', '')
    element.setAttribute('aria-hidden', 'true')
}

function showList(element: Element) {
    element.removeAttribute('inert')
    element.removeAttribute('aria-hidden')
}

function spaceUnread(space: SpaceSnapshot) {
    return space.children.reduce((count, id) => count + matrix.unread(id), 0)
}
const title = computed(() => activeSpace.value?.name ?? { message: t('navigation.message'), space: t('navigation.space'), discover: t('navigation.discover'), me: t('navigation.me') }[props.tab])
const description = computed(() => (activeSpace.value ? t('navigation.rooms', { count: activeSpace.value.children.length }) : undefined))
const headerAction = computed(() => (activeSpace.value ? t('settings.spaceSettings') : props.tab === 'message' ? t('create.room') : props.tab === 'space' ? t('create.space') : undefined))
const time = computed(() => new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit', hour12: false }))
const date = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'numeric', day: 'numeric' }))

type HomeRow = { id: string; kind: 'conversation'; room: RoomSnapshot; preview?: string; timestamp?: string } | { id: string; kind: 'space'; space: SpaceSnapshot } | { id: string; kind: 'public'; room: IPublicRoomsChunkRoom & { name: string } } | { id: 'profile' | 'settings' | 'debug'; kind: 'profile' | 'settings' | 'debug' }

const rows = computed<HomeRow[]>(() => {
    switch (props.tab) {
        case 'message':
            return conversations(matrix.joinedRooms)
        case 'space':
            return activeSpace.value
                ? conversations(
                      activeSpace.value.children.flatMap((id) => {
                          const room = matrix.roomFor(id)
                          return room ? [room] : []
                      }),
                  )
                : matrix.spaces.map((space) => ({ id: space.room_id, kind: 'space', space }))
        case 'discover':
            return matrix.directory.map((room) => ({ id: room.room_id, kind: 'public', room: { ...room, name: room.name ?? room.room_id } }))
    }
    return [
        { id: 'profile', kind: 'profile' },
        { id: 'settings', kind: 'settings' },
        { id: 'debug', kind: 'debug' },
    ]
})

function conversations(source: readonly RoomSnapshot[]): HomeRow[] {
    return source.map((room) => {
        const message = matrix.messagePreview(room.room_id)
        const isToday = message && new Date(message.timestamp).toDateString() === new Date().toDateString()
        return { id: room.room_id, kind: 'conversation', room, preview: message ? summarizeMessage(message) : undefined, timestamp: message ? (isToday ? time.value : date.value).format(message.timestamp) : undefined }
    })
}

function openRoom(id: string) {
    void router.push(roomLocation(id))
}

function openSettings(category: string, id?: string) {
    void router.push({ name: 'setting', params: { category }, query: id ? { id } : {} })
}

function openHeaderAction() {
    if (activeSpace.value) openSettings('space', activeSpace.value.room_id)
    else if (props.tab === 'message') void router.push({ name: 'create-room' })
    else if (props.tab === 'space') void router.push({ name: 'create-space' })
}

function estimate(index: number) {
    const kind = rows.value[index]?.kind
    if (kind === 'settings') return 208
    if (kind === 'debug') return 64
    if (kind === 'profile') return 121
    return 70
}
</script>

<style scoped>
.home-content {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;
    isolation: isolate;
}
.home-content__list {
    position: absolute;
    inset: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--canvas);
}
</style>
