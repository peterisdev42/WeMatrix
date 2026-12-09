<template>
    <VirtualList :rows="rows" :label="title" :estimate="460">
        <template #default>
            <form :id="formId" class="mcr-surface" novalidate :data-mcr-surface="id" :data-mcr-page="section ?? 'root'" @submit.prevent="creating && !section && submitCreation()">
                <InlineFeedback v-if="!fields || (section && !activePage)" :message="$t('mcrUi.unavailable')" />
                <template v-else>
                    <slot v-if="!section" />
                    <InlineFeedback :message="error || (redirected ? $t('mcrIa.newDraft') : '')" />
                    <InlineFeedback v-if="layout.unknown.length" :message="$t('mcrIa.unmapped')" />
                    <t-button v-for="key in hiddenDrafts" :key="key" type="button" size="small" variant="text" :disabled="pending" @click="updateDraft(key, undefined)">{{ $t('mcrUi.clearDraft') }} · {{ key }}</t-button>
                    <InlineFeedback v-if="saved" :message="$t('mcrUi.saved')" theme="info" />
                    <SettingsSection v-for="group in sections" :key="group.id" :section="group" :data-mcr-group="group.id">
                        <template #item="{ item }">
                            <div v-if="item.menu" :data-mcr-menu="item.id">
                                <CellWidget :widget="item.menu" :disabled="pending" @action="openPage(item.id)">
                                    <template v-if="item.id === 'profile'" #avatar>
                                        <DemoAvatar :image="room?.avatarUrl" :text="profileInitial" shape="circle" size="32px" />
                                    </template>
                                </CellWidget>
                            </div>
                            <CellWidget v-else-if="item.id === 'conversation-id' && target.roomId" :widget="{ id: item.id, kind: 'copy-text', label: $t(target.kind === 'space' ? 'settings.spaceId' : 'details.roomId'), value: target.roomId }" />
                            <section v-else-if="item.field" class="mcr-field" :data-capability="item.field.capabilityId" :data-mode="item.field.mode">
                                <CellWidget :widget="projectWidget(item.field, presentation, item.label)" :disabled="pending" @begin="openEditor(item.field)" @update:value="changeToggle(item.field, $event)" />
                                <t-button v-if="creating && !pending && item.field.value !== undefined && item.field.capabilityId !== 'room.name'" class="mcr-reset" type="button" size="small" variant="text" @click="updateDraft(item.id, undefined)">{{ $t('mcrUi.clearDraft') }}</t-button>
                            </section>
                        </template>
                    </SettingsSection>
                </template>
            </form>
        </template>
    </VirtualList>
    <CellWidgetEditor v-if="editor && editorWidget" :key="editor.id" :widget="editorWidget" :controlled="{ saveLabel: $t('mcrUi.save'), pending, error: dialogError }" @save="saveEditor" @close="closeEditor">
        <McrValueEditor v-if="editorWidget.kind === 'editor' && editorField" v-model="editValue" :field="editorField" :peers="peers" :disabled="pending" @submit="saveEditor(editor.id)" />
        <p v-if="editor.id === 'room.encryption'">{{ $t('mcrUi.enabled') }}</p>
    </CellWidgetEditor>
    <SettingsDialog :visible="Boolean(confirmation)" :title="$t('mcrUi.confirmTitle')" :confirm-label="$t('common.confirm')" :pending="pending" close-on-overlay @confirm="acceptConfirmation" @cancel="closeConfirmation">
        <p v-if="confirmation?.intent.target.roomId">{{ confirmation.intent.target.roomId }}</p>
        <p v-for="change in confirmation?.changes" :key="change.id">{{ change.label }} · {{ change.value }}</p>
        <InlineFeedback :message="dialogError" />
    </SettingsDialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted } from 'vue'
import { t } from '@/i18n'
import { useRouter } from 'vue-router'
import type { McrField } from '@/mcr-ui/adapter'
import type { McrCommit } from '@/mcr-ui/model'
import { projectIa } from '@/mcr-ui/ia/config'
import { navigationWidget } from '@/mcr-ui/ia/presentation'
import { surfaceLocation } from '@/mcr-ui/ia/navigation'
import { useSurfaceController, type SurfaceStateProps } from '@/mcr-ui/ia/surface-controller'
import { projectWidget } from '@/mcr-ui/widget-adapter'
import DemoAvatar from '@/components/DemoAvatar.vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import SettingsSection from '@/components/SettingsSection.vue'
import CellWidget from '@/widgets/CellWidget.vue'
import CellWidgetEditor from '@/widgets/CellWidgetEditor.vue'
import type { Widget } from '@/widgets/types'
import VirtualList from '@/components/VirtualList.vue'
import McrValueEditor from './McrValueEditor.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'

const props = defineProps<SurfaceStateProps & { title: string; formId?: string; focusName?: boolean; redirected?: boolean }>()
const emit = defineEmits<{ committed: [result: McrCommit]; pending: [pending: boolean]; required: [] }>()
const { id, creating, room, fields, pending, saved, error, dialogError, editor, editValue, editorField, editorWidget, presentation, confirmation, hiddenDrafts, peers, updateDraft, openEditor, closeEditor, saveEditor, changeToggle, submitCreation, acceptConfirmation, closeConfirmation } = useSurfaceController(props, {
    committed: (result) => emit('committed', result),
    pending: (value) => emit('pending', value),
    required: () => emit('required'),
})
const router = useRouter()
const rows = [{ id: 'surface' }]
const layout = computed(() => projectIa(id.value, fields.value ?? []))
const profileInitial = computed(() => {
    const name = fields.value?.find((field) => field.capabilityId === 'room.name')?.value
    return typeof name === 'string' && name.trim() ? name.trim().slice(0, 1).toUpperCase() : props.target.kind === 'space' ? 'S' : 'R'
})
const activePage = computed(() => layout.value.pages.find((page) => page.id === props.section))
type Item = { id: string; menu?: Widget<'navigation'>; field?: McrField; label?: string }
const sections = computed((): { id: string; title?: string; items: Item[] }[] => {
    if (props.section)
        return (activePage.value?.sections ?? []).map((group) => ({
            id: group.id,
            title: props.section === 'advanced' ? t(`mcrIa.${group.id}`) : undefined,
            items: [...(group.id === 'info' && props.target.roomId ? [{ id: 'conversation-id' }] : []), ...group.items.map((field) => ({ id: field.id, field }))],
        }))
    const items = layout.value.root.map((item): Item => ({
        id: item.id,
        field: item.field,
        label: item.field ? t(item.id === 'leave' ? (props.target.kind === 'space' ? 'mcrIa.leaveSpace' : 'mcrIa.leaveRoom') : `mcrIa.${item.id}`) : undefined,
        ...(item.page ? { menu: navigationWidget(item.page, props.target, layout.value.pages.find((page) => page.id === item.page)?.sections.flatMap((section) => section.items) ?? [], room.value, presentation.value) } : {}),
    }))
    const tail = items.at(-1)?.id === 'leave' ? items.pop() : undefined
    return [{ id: 'root', items }, ...(tail ? [{ id: 'danger', items: [tail] }] : [])]
})
function openPage(section: string) {
    if (!pending.value && layout.value.root.some((entry) => entry.page === section)) void router?.push(surfaceLocation(props.target, section))
}
onMounted(() => {
    if (!props.focusName || props.section !== 'profile') return
    const field = activePage.value?.sections.flatMap((group) => group.items).find((item) => item.id === 'room.name')
    if (field) void nextTick(() => openEditor(field))
})
</script>

<style scoped>
.mcr-surface {
    padding: 18px 0;
    width: min(100%, 640px);
    margin-inline: auto;
}
.mcr-field {
    position: relative;
    min-width: 0;
    overflow-wrap: anywhere;
    background: var(--td-bg-color-container);
}
.mcr-field:not(:last-child)::after {
    position: absolute;
    inset-inline: var(--td-cell-horizontal-padding, 16px) 0;
    bottom: 0;
    border-bottom: 1px solid var(--td-component-stroke);
    transform: scaleY(0.5);
    content: '';
    pointer-events: none;
}
.mcr-reset {
    margin-inline: 12px;
}
</style>
