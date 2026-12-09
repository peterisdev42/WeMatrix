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
                        <SettingsRow :data-setting-id="item.id" :title="item.label" :description="item.description" :note="note(item)" />
                    </template>
                </SettingsSection>
            </McrSurface>
            <VirtualList v-else :rows="sections" :label="$t('settings.items')" :estimate="150" restore-key="settings" :padding-start="18" :empty-text="$t('settings.noCategory')">
                <template #default="{ row }">
                    <SettingsSection :section="row" :class="{ 'application-settings': row.id === 'application' }">
                        <template #item="{ item }">
                            <SettingsRow :data-setting-id="item.id" :title="item.label" :description="item.description" :icon="item.icon" :note="note(item)" :link="item.kind === 'link'" :checkbox="item.kind === 'checkbox' ? { checked: item.read(matrix) } : undefined" :toggle="item.kind === 'switch' ? { checked: item.read(matrix) } : undefined" :action="!['readonly', 'switch', 'checkbox'].includes(item.kind)" @select="select(item)" @toggle="item.kind === 'switch' && changeSwitch(item, $event)">
                                <template #control v-if="item.kind === 'checkbox'">
                                    <t-checkbox :checked="item.read(matrix)" icon="rectangle" borderless aria-hidden="true" @change="changeSwitch(item, $event)" />
                                </template>
                            </SettingsRow>
                        </template>
                        <LicensingLinks v-if="row.id === 'application'" as-rows />
                    </SettingsSection>
                </template>
            </VirtualList>
            <input ref="fileInput" type="file" hidden @change="saveFile" />
            <InlineFeedback v-if="!editor" :message="error" />
            <SettingsDialog :visible="Boolean(editor)" :title="editor?.label" :confirm-label="editor?.kind === 'action' && editor.action === 'logout' ? $t('common.exit') : $t('common.confirm')" @confirm="save" @cancel="closeEditor">
                <InlineFeedback :message="error" />
                <SettingsTextEditor v-if="editor?.kind === 'input'" v-model="input" :label="editor.label" :name="editor.id" :input-type="editor.inputType" :inputmode="editor.inputMode" :placeholder="editor.placeholder" :maxlength="editor.maxLength" @submit="save" />
                <p v-else-if="editor?.kind === 'action'">{{ editor.action === 'logout' ? $t('settings.logoutMessage') : editor.message }}</p>
            </SettingsDialog>
            <SettingsSelection v-if="selection" :key="selectionKey" :item="selection" :visible="selectionVisible" @close="closeSelection" @commit="saveSelection" />
        </PageShell>
        <SettingsDialog :visible="discardOpen" :title="$t('mcrIa.discard')" :confirm-label="$t('common.confirm')" @confirm="allowDiscard(true)" @cancel="allowDiscard(false)" />
    </div>
</template>

<script setup lang="ts">
import { locale, t } from '@/i18n'
import { computed, nextTick, onScopeDispose, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, type RouteLocationNormalized } from 'vue-router'
import { useNotificationDiagnostics } from '@/composables/use-notification-diagnostics'
import { categories, noticeDebugSettings, notificationDiagnosticsSettings, noticeRoomDetails, announcementDetails, settings, type SelectionSetting, type Setting, type SettingsSection as SectionConfig } from '@/settings'
import { useMatrixStore } from '@/stores/matrix'
import { roomLocation } from '@/router'
import { useNavigation } from '@/router/navigation'
import AppHeader from '@/components/AppHeader.vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import PageShell from '@/components/PageShell.vue'
import LicensingLinks from '@/components/LicensingLinks.vue'
import SettingsSection from '@/components/SettingsSection.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import SettingsSelection from '@/components/SettingsSelection.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'
import SettingsTextEditor from '@/components/SettingsTextEditor.vue'
import VirtualList from '@/components/VirtualList.vue'
import McrSurface from '@/components/mcr/McrSurface.vue'
import MemberListPage from '@/components/mcr/MemberListPage.vue'
import { creationSession, discardCreation, surfaceLocation } from '@/mcr-ui/ia/navigation'
import type { CapabilityValues, ConversationKind, McrCommit, McrTarget } from '@/mcr-ui/model'

const props = defineProps<{ category?: string; id?: string; eventId?: string; creating?: boolean; section?: string; member?: string }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const galleryLink: Setting = {
    id: 'widget-gallery',
    kind: 'link',
    get label() {
        return t('widgets.title')
    },
    icon: 'view-module',
    to: { name: 'widget-gallery' },
}
const galleryEntry = { id: 'widget-gallery', title: '', items: [galleryLink] }
const notificationDiagnostics = props.category === 'notifications' ? useNotificationDiagnostics() : undefined
const diagnosticsSection = notificationDiagnostics && notificationDiagnosticsSettings(() => notificationDiagnostics.value)
const active = computed(() => categories.find(({ id }) => id === (props.category || 'general')))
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
const title = computed(() => (props.section ? t(`mcrIa.${props.section === 'hierarchy' && props.category === 'room' ? 'parent' : props.section}`) : (conversationForm.value?.title ?? (props.category === 'announcement' ? t('notices.detailPage.announcement') : props.category === 'debug' ? t('settings.debug') : (active.value?.title ?? t('settings.title'))))))
const sections = computed<readonly SectionConfig[]>(() => {
    const form = conversationForm.value
    if (form) {
        const id = form.target.roomId
        if (!id) return []
        const notices = form.showNotices ? noticeRoomDetails(matrix, id) : []
        return props.section ? [] : notices
    }
    if (diagnosticsSection) return [...settings.notifications, diagnosticsSection]
    if (props.category === 'debug') return matrix.noticeScenarios ? [noticeDebugSettings(), galleryEntry] : [galleryEntry]
    if (props.category === 'announcement' && props.id && props.eventId) return announcementDetails(matrix, props.id, props.eventId)
    return active.value ? settings[active.value.id] : []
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

const error = shallowRef('')
const editor = shallowRef<Extract<Setting, { kind: 'input' | 'action' }>>()
const input = shallowRef('')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
let fileSetting: Extract<Setting, { kind: 'file' }> | undefined
const selection = shallowRef<SelectionSetting>()
const selectionVisible = shallowRef(false)
const selectionKey = shallowRef(0)
let focusReturn: HTMLElement | undefined
const formatDate = computed(() => new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: '2-digit', day: '2-digit' }))

function note(item: Setting) {
    if (item.kind === 'input' && item.inputType === 'password') return item.read(matrix) ? '••••••' : undefined
    if (item.kind === 'readonly' || item.kind === 'input' || item.kind === 'datetime' || item.kind === 'file') return item.read(matrix)
    if (item.kind === 'calendar') return formatDate.value.format(item.read(matrix))
    if (item.kind === 'choice') return item.options.find(({ value }) => value === item.read(matrix))?.label
}

function select(item: Setting) {
    if (item.kind === 'readonly' || item.kind === 'switch') return
    if (item.kind === 'checkbox') {
        changeSwitch(item, !item.read(matrix))
        return
    }
    error.value = ''
    if (item.kind === 'link') {
        void navigation.router.push(item.to)
        return
    }
    if (item.kind === 'choice' || item.kind === 'calendar' || item.kind === 'datetime') {
        void openSelection(item)
        return
    }
    if (item.kind === 'file') {
        const picker = fileInput.value
        if (!picker) return
        fileSetting = item
        picker.accept = item.accept ?? ''
        picker.value = ''
        picker.click()
        return
    }
    focusReturn = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    if (item.kind === 'input') input.value = item.read(matrix)
    editor.value = item
}

function saveFile() {
    const file = fileInput.value?.files?.[0]
    const item = fileSetting
    fileSetting = undefined
    if (file && item) void showWriteError(item.write(matrix, file.name))
}

async function openSelection(item: SelectionSetting) {
    focusReturn = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    selection.value = item
    selectionVisible.value = false
    const key = ++selectionKey.value
    // TDesign animates changes to visibility after the popup has mounted.
    await nextTick()
    if (key === selectionKey.value) selectionVisible.value = true
}

function restoreFocus() {
    const opener = focusReturn
    focusReturn = undefined
    if (opener) void nextTick(() => opener.focus())
}

function closeSelection() {
    if (!selectionVisible.value) return
    selectionVisible.value = false
    restoreFocus()
}

function closeEditor() {
    editor.value = undefined
    restoreFocus()
}

async function saveSelection(result: ReturnType<SelectionSetting['write']>) {
    closeSelection()
    await showWriteError(result)
}

async function showWriteError(write: ReturnType<SelectionSetting['write']>) {
    error.value = ''
    const result = await write
    if (result && !result.ok) error.value = result.error
}

function changeSwitch(item: Extract<Setting, { kind: 'switch' | 'checkbox' }>, value: boolean) {
    void showWriteError(item.write(matrix, value))
}

async function save() {
    const item = editor.value
    if (!item) return
    error.value = ''
    const logout = item.kind === 'action' && item.action === 'logout'
    let result
    if (item.kind === 'input') {
        const value = item.inputType === 'password' ? input.value : input.value.trim()
        result = await item.write(matrix, value)
    } else if (item.action === 'logout') {
        result = await matrix.signOut()
    } else {
        result = await item.confirm(matrix)
    }
    if (result && !result.ok) {
        error.value = result.error
        return
    }
    closeEditor()
    if (logout) await navigation.replaceRoot('login')
}
</script>

<style scoped>
.settings-page-layout {
    position: absolute;
    inset: 0;
}
.application-settings :deep(.t-cell__note) {
    flex: none;
    max-width: 50%;
    text-align: end;
}
.application-settings :deep(.t-cell__title .t-cell__title-text),
.application-settings :deep(.t-cell__note .app-cell__note) {
    white-space: normal;
    overflow-wrap: anywhere;
}
</style>
