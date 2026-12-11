<template>
    <div class="settings-page-layout">
        <MemberListPage v-if="conversationForm && section === 'members'" :target="conversationForm.target" :member="member" :draft="creation?.draft.value" @draft="updateCreationDraft" @pending="pending = $event" @back="back" />
        <PageShell v-else>
            <template #header>
                <AppHeader :title="title" back @back="back">
                    <template v-if="conversationForm?.submit && !section" #action>
                        <t-button type="submit" :form="formId" theme="primary" size="small" :loading="pending" :disabled="pending">{{ title }}</t-button>
                    </template>
                </AppHeader>
            </template>
            <McrSurface v-if="conversationForm" :target="conversationForm.target" :title="title" :section="section" :draft-state="creation?.draft" :form-id="conversationForm.submit && !section ? formId : undefined" :focus-name="focusName" :redirected="redirected" @required="openProfile" @pending="pending = $event" @committed="mcrCommitted">
                <SettingsSection v-for="section in sections" :key="section.id" :section="section">
                    <template #item="{ item }">
                        <SettingsRow :data-setting-id="item.id" :title="item.label" :description="item.description" :note="item.read(matrix)" />
                    </template>
                </SettingsSection>
            </McrSurface>
        </PageShell>
        <SettingsDialog :visible="discardOpen" :title="$t('mcrIa.discard')" :confirm-label="$t('common.confirm')" @confirm="allowDiscard(true)" @cancel="allowDiscard(false)" />
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import { computed, onScopeDispose, shallowRef, useId, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, type RouteLocationNormalized } from 'vue-router'
import { noticeRoomDetails } from '@/settings'
import { useMatrixStore } from '@/stores/matrix'
import { roomLocation } from '@/router'
import { useNavigation } from '@/router/navigation'
import AppHeader from '@/components/AppHeader.vue'
import PageShell from '@/components/PageShell.vue'
import SettingsSection from '@/components/SettingsSection.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'
import McrSurface from '@/components/mcr/McrSurface.vue'
import MemberListPage from '@/components/mcr/MemberListPage.vue'
import { creationSession, discardCreation, surfaceLocation } from '@/mcr-ui/ia/navigation'
import type { CapabilityValues, ConversationKind, McrCommit, McrTarget } from '@/mcr-ui/model'

const props = defineProps<{ category?: string; id?: string; creating?: boolean; section?: string; member?: string }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const formId = useId()
const pending = shallowRef(false)
const conversationSettings = {
    room: { createTitle: 'create.room', detailTitle: 'settings.roomSettings', home: 'message', showNotices: true },
    space: { createTitle: 'create.space', detailTitle: 'settings.spaceSettings', home: 'space', showNotices: false },
} as const

const conversationForm = computed(() => {
    if (props.category !== 'room' && props.category !== 'space') return undefined
    const kind: ConversationKind = props.category
    const config = conversationSettings[kind]
    const target: McrTarget = { kind, roomId: props.creating ? undefined : (props.id ?? '') }
    return {
        ...config,
        target,
        submit: props.creating,
        title: t(props.creating ? config.createTitle : config.detailTitle),
    }
})
const title = computed(() => (props.section ? t(`mcrIa.${props.section === 'hierarchy' && props.category === 'room' ? 'parent' : props.section}`) : (conversationForm.value?.title ?? t('settings.title'))))
const sections = computed(() => {
    const form = conversationForm.value
    const id = form?.target.roomId
    return id && form.showNotices && !props.section ? noticeRoomDetails(matrix, id) : []
})

const kind = props.category === 'room' || props.category === 'space' ? props.category : undefined
const creating = props.creating
const redirected = navigation.router.currentRoute.value.query.draft === 'new'
const focusName = navigation.router.currentRoute.value.query.focus === 'name'
const startedGeneration = matrix.mcr?.generation
const creation = creating && kind && startedGeneration ? creationSession(matrix, kind, startedGeneration, !props.section) : undefined
function updateCreationDraft(values: CapabilityValues) {
    if (creation && matrix.mcr?.generation === creation.generation) creation.draft.value = values
}
let completed = false
const discardOpen = shallowRef(false)
let discardDecision: ((allowed: boolean) => void) | undefined

function allowDiscard(allowed: boolean) {
    discardOpen.value = false
    discardDecision?.(allowed)
    discardDecision = undefined
}
onScopeDispose(() => allowDiscard(false))

if (creating && kind && props.section && !creation) {
    void navigation.router.replace({ name: `create-${kind}`, query: { draft: 'new' } })
}
watch(
    () => matrix.mcr?.generation,
    (value) => {
        if (creation && value !== startedGeneration) {
            discardCreation(matrix, creation)
            completed = true
            if (matrix.session) void navigation.router.replace({ name: `create-${kind}` })
        }
    },
)
async function guard(to: RouteLocationNormalized) {
    if (completed || to.name === 'login') {
        if (creation) discardCreation(matrix, creation)
        return
    }
    if (pending.value) return false
    if (!creation || to.name === `create-${kind}` || ((to.name === 'create-section' || to.name === 'create-member') && to.params.kind === kind)) return
    if (Object.keys(creation.draft.value).length) {
        if (discardOpen.value) return false
        discardOpen.value = true
        const allowed = await new Promise<boolean>((resolve) => {
            discardDecision = resolve
        })
        if (!allowed) return false
    }
    discardCreation(matrix, creation)
}
onBeforeRouteLeave(guard)
onBeforeRouteUpdate(guard)

function openProfile() {
    if (kind) void navigation.router.push({ name: 'create-section', params: { kind, section: 'profile' }, query: { focus: 'name' } })
}

async function mcrCommitted(result: McrCommit) {
    const form = conversationForm.value
    if (!form || !result.navigation) return
    completed = true
    if (creation) discardCreation(matrix, creation)
    const space = form.target.kind === 'space'
    if (result.navigation === 'left') {
        if (space) matrix.openSpace(undefined)
        await navigation.router.replace({ name: form.home })
    } else if (space) {
        matrix.openSpace(result.roomId)
        if (result.navigation === 'created') await navigation.router.replace({ name: form.home })
        else await navigation.router.replace({ name: form.home })
    } else {
        await navigation.router.replace(roomLocation(result.roomId))
    }
}

function back() {
    const form = conversationForm.value
    if (!form) return navigation.backTo('me')
    if (pending.value) return
    if (props.section) return navigation.backToParent(surfaceLocation(form.target, props.member ? 'members' : undefined))
    const id = form.target.roomId
    if (form.submit) return navigation.backTo(form.home)
    if (form.target.kind === 'space' && id && matrix.spaces.some(({ room_id }) => room_id === id)) matrix.openSpace(id)
    navigation.backTo(form.target.kind === 'room' ? (id && matrix.roomFor(id) ? roomLocation(id) : 'me') : form.home)
}
</script>

<style scoped>
.settings-page-layout {
    position: absolute;
    inset: 0;
}
</style>
