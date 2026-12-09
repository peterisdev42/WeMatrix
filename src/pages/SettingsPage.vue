<template>
    <PageShell>
        <template #header><AppHeader :title="title" back @back="back" /></template>
        <VirtualList :rows="sections" :label="$t('settings.items')" :estimate="150" restore-key="settings" :padding-start="18" :empty-text="$t('settings.noCategory')">
            <template #default="{ row }">
                <SettingsGroup :title="row.title" :class="{ 'application-settings': row.id === 'application' }">
                    <SettingsRow v-for="item in row.items" :key="item.id" :data-setting-id="item.id" :title="item.label" :description="item.description" :icon="item.icon" :note="note(item)" :link="item.kind === 'link'" :checkbox="item.kind === 'checkbox' ? { checked: item.read(matrix) } : undefined" :action="!['readonly', 'switch', 'checkbox'].includes(item.kind)" @select="select(item)">
                        <template #control v-if="item.kind === 'switch'">
                            <t-switch :value="item.read(matrix)" role="switch" tabindex="0" :aria-label="item.label" :aria-checked="item.read(matrix)" @change="changeSwitch(item, Boolean($event))" @keydown.space.prevent="changeSwitch(item, !item.read(matrix))" @keydown.enter.prevent="changeSwitch(item, !item.read(matrix))" />
                        </template>
                        <template #control v-else-if="item.kind === 'checkbox'">
                            <t-checkbox :checked="item.read(matrix)" icon="rectangle" borderless aria-hidden="true" @change="changeSwitch(item, $event)" />
                        </template>
                    </SettingsRow>
                    <LicensingLinks v-if="row.id === 'application'" as-rows />
                </SettingsGroup>
            </template>
        </VirtualList>
        <input ref="fileInput" type="file" hidden @change="saveFile" />
        <InlineFeedback v-if="!editor" :message="error" />
        <t-dialog :visible="Boolean(editor)" :title="editor?.label" :cancel-btn="$t('common.cancel')" :confirm-btn="editor?.kind === 'action' && editor.action === 'logout' ? $t('common.exit') : $t('common.confirm')" @confirm="save" @close="editor = undefined">
            <template #content>
                <InlineFeedback :message="error" />
                <label v-if="editor?.kind === 'input'" :aria-label="editor.label">
                    <t-textarea v-if="editor.inputType === 'textarea'" v-model="input" :name="editor.id" :placeholder="editor.placeholder" :maxlength="editor.maxLength" bordered :autosize="{ minRows: 2, maxRows: 4 }" />
                    <t-input v-else v-model="input" :type="editor.inputType ?? 'text'" :inputmode="editor.inputMode" :maxlength="editor.maxLength" :name="editor.id" :placeholder="editor.placeholder" @keydown.enter="save" />
                </label>
                <p v-else-if="editor?.kind === 'action'">{{ editor.action === 'logout' ? $t('settings.logoutMessage') : editor.message }}</p>
            </template>
        </t-dialog>
        <SettingsSelection v-if="selection" :key="selectionKey" :item="selection" :visible="selectionVisible" @close="selectionVisible = false" @commit="saveSelection" />
    </PageShell>
</template>

<script setup lang="ts">
import { locale, t } from '@/i18n'
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import { useNotificationDiagnostics } from '@/composables/use-notification-diagnostics'
import { categories, contextualSettings, noticeDebugSettings, notificationDiagnosticsSettings, noticeRoomDetails, announcementDetails, settings, type SelectionSetting, type Setting } from '@/settings'
import { useMatrixStore } from '@/stores/matrix'
import { roomLocation } from '@/router'
import { useNavigation } from '@/router/navigation'
import AppHeader from '@/components/AppHeader.vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import PageShell from '@/components/PageShell.vue'
import LicensingLinks from '@/components/LicensingLinks.vue'
import SettingsGroup from '@/components/SettingsGroup.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import SettingsSelection from '@/components/SettingsSelection.vue'
import VirtualList from '@/components/VirtualList.vue'

const props = defineProps<{ category?: string; id?: string; eventId?: string }>()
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
const room = computed(() => (props.category === 'room' && props.id ? matrix.roomFor(props.id) : undefined))
const space = computed(() => (props.category === 'space' ? matrix.spaces.find(({ room_id }) => room_id === props.id) : undefined))
const title = computed(() => (props.category === 'announcement' ? t('notices.detailPage.announcement') : props.category === 'debug' ? t('settings.debug') : props.category === 'room' ? contextualSettings.room.title : props.category === 'space' ? contextualSettings.space.title : (active.value?.title ?? t('settings.title'))))
const sections = computed(() => {
    if (diagnosticsSection) return [...settings.notifications, diagnosticsSection]
    if (props.category === 'debug') return matrix.noticeScenarios ? [noticeDebugSettings(), galleryEntry] : [galleryEntry]
    if (props.category === 'announcement' && props.id && props.eventId) return announcementDetails(matrix, props.id, props.eventId)
    if (room.value) return [...noticeRoomDetails(matrix, room.value.room_id), ...contextualSettings.room.sections(room.value)]
    if (space.value) return contextualSettings.space.sections(space.value)
    return active.value ? settings[active.value.id] : []
})

function back() {
    if (space.value) matrix.openSpace(space.value.room_id)
    navigation.backTo(room.value ? roomLocation(room.value.room_id) : props.category === 'space' ? 'space' : 'me')
}

const error = shallowRef('')
const editor = shallowRef<Extract<Setting, { kind: 'input' | 'action' }>>()
const input = shallowRef('')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
let fileSetting: Extract<Setting, { kind: 'file' }> | undefined
const selection = shallowRef<SelectionSetting>()
const selectionVisible = shallowRef(false)
const selectionKey = shallowRef(0)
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
    selection.value = item
    selectionVisible.value = false
    const key = ++selectionKey.value
    // TDesign animates changes to visibility after the popup has mounted.
    await nextTick()
    if (key === selectionKey.value) selectionVisible.value = true
}

async function saveSelection(result: ReturnType<SelectionSetting['write']>) {
    selectionVisible.value = false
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
    editor.value = undefined
    if (logout) await navigation.replaceRoot('login')
}
</script>

<style scoped>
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
