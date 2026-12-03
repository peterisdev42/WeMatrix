<template>
    <VirtualList :rows="rows" :label="title" :estimate="460">
        <template #default>
            <form :id="formId" class="mcr-surface" novalidate :data-mcr-surface="id" @submit.prevent="creating && submitCreation()">
                <InlineFeedback v-if="!fields" :message="$t('mcrUi.unavailable')" />
                <template v-else>
                    <slot />
                    <InlineFeedback :message="error" />
                    <InlineFeedback v-if="saved" :message="$t('mcrUi.saved')" theme="info" />
                    <template v-for="area in areas" :key="area.id">
                        <t-button v-if="area.id === 'advanced' && area.sections.length" type="button" variant="outline" class="advanced" :aria-expanded="advanced" :aria-controls="advancedId" @click="advanced = !advanced">{{ $t('mcrUi.advanced') }}</t-button>
                        <div v-if="area.id === 'visible' || advanced" :id="area.id === 'advanced' ? advancedId : undefined" :data-mcr-area="area.id">
                            <SettingsSection v-for="group in area.sections" :key="group.id" :section="group" :data-mcr-group="group.id">
                                <template #item="{ item: field }">
                                    <section class="mcr-field" :data-capability="field.capabilityId" :data-mode="field.mode">
                                        <SettingsRow :title="label(field)" :description="reason(field) || field.description" :note="readValue(field)" :action="field.editable && !hasToggle(field)" :toggle="hasToggle(field) ? { checked: toggleChecked(field), disabled: !field.editable || pending, label: isMute(field) ? $t('settings.mute') : undefined } : undefined" @select="openEditor(field)" @toggle="changeToggle(field, $event)" />
                                        <t-button v-if="creating && field.editable && field.value !== undefined && field.capabilityId !== 'room.name'" class="mcr-reset" type="button" size="small" variant="text" @click="updateDraft(field.capabilityId, undefined)">{{ $t('mcrUi.clearDraft') }}</t-button>
                                    </section>
                                </template>
                            </SettingsSection>
                        </div>
                    </template>
                </template>
            </form>
        </template>
    </VirtualList>
    <SettingsChoice v-if="choice && editorField" :visible="true" :label="label(editorField)" :presentation="choice" :options="choiceOptions" :value="choiceValue" @select="saveChoice" @close="closeChoice" />
    <SettingsDialog v-if="!choice" :visible="Boolean(editor)" :title="editorField ? label(editorField) : undefined" :confirm-label="$t('mcrUi.save')" :pending="pending" close-on-overlay @confirm="saveEditor" @cancel="closeEditor">
        <InlineFeedback :message="dialogError" />
        <McrValueEditor v-if="editorField?.editable && !choice && editorField.capabilityId !== 'room.encryption'" v-model="editValue" :field="editorField" :label="label(editorField)" :name="fieldName(editorField)" :placeholder="placeholder(editorField)" :maxlength="maxLength(editorField)" :peers="peers" @submit="saveEditor" />
        <p v-else-if="editorField?.capabilityId === 'room.encryption'">{{ $t('mcrUi.enabled') }}</p>
    </SettingsDialog>
    <SettingsDialog :visible="Boolean(confirmation)" :title="$t('mcrUi.confirmTitle')" :confirm-label="$t('common.confirm')" :pending="pending" close-on-overlay @confirm="acceptConfirmation" @cancel="closeConfirmation">
        <p v-if="confirmation?.intent.target.roomId">{{ confirmation.intent.target.roomId }}</p>
        <p v-for="change in confirmation?.changes" :key="change.id">{{ change.label }} · {{ change.value }}</p>
        <InlineFeedback :message="dialogError" />
    </SettingsDialog>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onScopeDispose, shallowRef, useId, watch } from 'vue'
import type { Json } from '@/mcr'
import { locale, t } from '@/i18n'
import { useMatrixStore } from '@/stores/matrix'
import { adaptSurface, groupFields, type McrField, type McrLocale } from '@/mcr-ui/adapter'
import { confirmationKeys, contextFor, productionRegistry, surfaceId, type CapabilityValues, type McrCommit, type McrIntent, type McrTarget } from '@/mcr-ui/model'
import { mcrRegistryKey } from '@/mcr-ui/vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import SettingsSection from '@/components/SettingsSection.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import SettingsChoice from '@/components/SettingsChoice.vue'
import { choicePresentation } from '@/mcr-ui/presentation'
import VirtualList from '@/components/VirtualList.vue'
import McrValueEditor from './McrValueEditor.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'

const props = defineProps<{ target: McrTarget; title: string; formId?: string }>()
const emit = defineEmits<{ committed: [result: McrCommit]; pending: [pending: boolean] }>()
const matrix = useMatrixStore()
const registry = inject(mcrRegistryKey, productionRegistry)
const advancedId = useId()
const advanced = shallowRef(false)
const rows = [{ id: 'surface' }]
const draft = shallowRef<CapabilityValues>({})
const editor = shallowRef<{ id: string; revision: number; generation: string }>()
const editValue = shallowRef<Json>()
const confirmation = shallowRef<{ intent: McrIntent; changes: { id: string; label: string; value: string }[] }>()
const error = shallowRef('')
const dialogError = shallowRef('')
const pending = shallowRef(false)
const saved = shallowRef(false)
let request: AbortController | undefined
let focusReturn: HTMLElement | undefined

const id = computed(() => surfaceId(props.target))
const creating = computed(() => props.target.roomId === undefined)
const room = computed(() => (props.target.roomId ? matrix.mcr?.rooms[props.target.roomId] : undefined))
const context = computed(() => {
    const current = contextFor(matrix.mcr, props.target)
    const version = draft.value['room.version']
    return creating.value && current && typeof version === 'string' ? { ...current, roomVersion: version } : current
})
const fields = computed(() => adaptSurface(registry, id.value, context.value, creating.value ? draft.value : (room.value?.values ?? {}), locale.value as McrLocale))
const areas = computed(() => (['visible', 'advanced'] as const).map((area) => ({ id: area, sections: groupFields(fields.value ?? [], area).map((group) => ({ id: group.id, title: groupLabel(group.id), items: group.fields.map((field) => ({ ...field, id: field.descriptor.id })) })) })))
const editorField = computed(() => fields.value?.find((field) => field.capabilityId === editor.value?.id))
const choice = computed(() => editorField.value && choicePresentation(editorField.value))
const choiceOptions = computed(() =>
    (editorField.value?.options ?? []).map((option) => ({
        ...option,
        value: JSON.stringify(option.value),
        label: option.confirm ? `${option.label} (${t('mcrUi.requiresConfirmation')})` : option.label,
    })),
)
const choiceValue = computed(() => {
    const field = editorField.value
    const value = editValue.value ?? (creating.value && field ? defaultOptionValue(field) : undefined)
    return value === undefined ? undefined : JSON.stringify(value)
})
const peers = computed(() =>
    Object.entries(room.value?.members ?? {})
        .filter(([peer, status]) => peer !== matrix.mcr?.actor && ['invite', 'join'].includes(status))
        .map(([peer]) => peer),
)

function clearState() {
    request?.abort()
    request = undefined
    setPending(false)
    editor.value = undefined
    confirmation.value = undefined
    draft.value = {}
    advanced.value = false
    saved.value = false
    error.value = ''
    dialogError.value = ''
    focusReturn = undefined
}
watch([id, () => props.target.roomId, () => matrix.mcr?.generation], clearState, { flush: 'sync' })
onScopeDispose(() => request?.abort())

function label(field: McrField) {
    if (!creating.value) return field.label
    if (field.capabilityId === 'room.name') return t(props.target.kind === 'space' ? 'create.spaceName' : 'create.roomName')
    return field.capabilityId === 'room.topic' ? t('create.optionalDescription') : field.label
}

function fieldName(field: McrField) {
    if (field.capabilityId === 'room.name') return 'name'
    return field.capabilityId === 'room.topic' ? 'topic' : field.capabilityId
}
function maxLength(field: McrField) {
    if (field.capabilityId === 'room.name') return 64
    return field.capabilityId === 'room.topic' ? 256 : undefined
}
function placeholder(field: McrField) {
    if (field.capabilityId === 'room.name') return t(props.target.kind === 'space' ? 'create.spacePlaceholder' : 'create.roomPlaceholder')
    return field.capabilityId === 'room.topic' ? t('create.descriptionPlaceholder') : undefined
}
function groupLabel(group: string) {
    const key = `mcrUi.group.${group}`
    const label = t(key)
    return label === key ? undefined : label
}
function reason(field: McrField) {
    if (field.reasons.includes('NO_IMPLEMENTATION')) return t('mcrUi.deferred')
    if (field.mode === 'readonly' || field.unrecognizedValue) return
    if (field.editable) return
    if (field.availability === 'unknown') return t('mcrUi.unknown')
    return t(field.availability === 'unsupported' ? 'mcrUi.unsupported' : 'mcrUi.forbidden')
}
function valueText(value?: Json): string {
    if (value === undefined) return t('mcrUi.unknown')
    if (value === null || value === '') return t('mcrUi.empty')
    if (typeof value === 'boolean') return t(value ? 'mcrUi.enabled' : 'mcrUi.disabled')
    if (Array.isArray(value)) return value.length ? value.map(valueText).join(' · ') : t('mcrUi.empty')
    if (typeof value === 'object') return Object.values(value).map(valueText).join(' · ') || t('mcrUi.empty')
    return String(value)
}
function readValue(field: McrField) {
    if (hasToggle(field)) return
    if (creating.value) {
        if (field.value !== undefined) return field.currentLabel ?? (field.shape === 'join-rule' && typeof field.value === 'object' && field.value && 'value' in field.value ? valueText(field.value.value) : valueText(field.value))
        if (!field.editable) return
        const initial = field.options.find(({ value }) => value === defaultOptionValue(field))?.label
        return initial ? t('mcrUi.defaultValue', { value: initial }) : undefined
    }
    if (field.mode === 'action' && !['space.childRoom', 'space.childSpace'].includes(field.capabilityId)) return
    if (field.capabilityId === 'room.type' && field.value === null) return t('mcrUi.ordinaryRoom')
    if (field.unrecognizedValue) return t('mcrUi.unrecognizedValue', { value: valueText(field.value) })
    return field.currentLabel ?? valueText(field.value)
}
function defaultOptionValue(field: McrField) {
    if (field.capabilityId === 'room.version') return matrix.mcr?.defaultVersion
    const isPublic = draft.value['room.preset'] === 'public_chat'
    const defaults: Record<string, string> = { 'room.directory.visibility': 'private', 'room.preset': 'private_chat', 'room.joinRules': isPublic ? 'public' : 'invite', 'room.historyVisibility': 'shared', 'room.guestAccess': isPublic ? 'forbidden' : 'can_join' }
    return defaults[field.capabilityId]
}
function isMute(field: McrField) {
    return field.capabilityId === 'notification.roomPreferences' && field.descriptor.widgetKind === 'switch'
}
function hasToggle(field: McrField) {
    return creating.value ? field.editable && field.descriptor.widgetKind === 'switch' : isMute(field)
}
function toggleChecked(field: McrField) {
    return field.value === undefined ? creating.value && field.capabilityId === 'room.federation' : field.value === true
}
function updateDraft(capability: string, value?: Json) {
    error.value = ''
    if (value === undefined) {
        const next = { ...draft.value }
        delete next[capability]
        draft.value = next
    } else draft.value = { ...draft.value, [capability]: value }
}
function setPending(value: boolean) {
    pending.value = value
    emit('pending', value)
}
function changeToggle(field: McrField, value: boolean) {
    if (!field.editable || pending.value) return
    if (creating.value) updateDraft(field.capabilityId, value)
    else start({ [field.capabilityId]: value })
}
function openEditor(field: McrField) {
    if (!field.editable || !matrix.mcr || pending.value || hasToggle(field)) return
    focusReturn = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    const { revision, generation } = matrix.mcr
    editValue.value = creating.value ? field.value : field.capabilityId === 'room.encryption' ? true : field.shape === 'unit' ? null : field.shape === 'relation' || field.capabilityId === 'room.directMapping' ? undefined : field.value
    if (creating.value && field.shape === 'join-rule' && editValue.value === undefined) {
        const value = defaultOptionValue(field)
        if (value !== undefined && field.options.some((option) => option.value === value && !option.disabled)) editValue.value = { value }
    }
    editor.value = { id: field.capabilityId, revision, generation }
    dialogError.value = ''
}
function returnFocus() {
    const opener = focusReturn
    focusReturn = undefined
    void nextTick(() => opener?.focus())
}
function closeEditor() {
    if (pending.value) return
    editor.value = undefined
    dialogError.value = ''
    returnFocus()
}
function closeChoice() {
    if (editor.value) closeEditor()
}
function closeConfirmation() {
    if (pending.value) return
    confirmation.value = undefined
    dialogError.value = ''
    returnFocus()
}
function saveEditor() {
    if (!editor.value || pending.value) return
    if (!editorField.value?.editable) {
        dialogError.value = t('mcrUi.stale')
        return
    }
    if (editValue.value === undefined) {
        dialogError.value = t('mcrUi.invalid')
        return
    }
    if (creating.value) {
        updateDraft(editor.value.id, editValue.value)
        closeEditor()
    } else start({ [editor.value.id]: editValue.value }, editor.value)
}
function saveChoice(value: string | number) {
    const field = editorField.value
    const current = editor.value
    const option = field?.options.find((option) => JSON.stringify(option.value) === value)
    if (!field?.editable || !current || !option || option.disabled || pending.value) return
    if (creating.value) {
        updateDraft(current.id, option.value)
        closeEditor()
    } else {
        editor.value = undefined
        start({ [current.id]: option.value }, current)
    }
}
function submitCreation() {
    if (!fields.value || pending.value || editor.value || confirmation.value) return
    const name = draft.value['room.name']
    if (typeof name !== 'string' || !name.trim()) {
        error.value = t(props.target.kind === 'space' ? 'create.spaceRequired' : 'create.roomRequired')
        return
    }
    start(draft.value)
}
function start(values: CapabilityValues, stamp: Pick<McrIntent, 'generation' | 'revision'> | undefined = matrix.mcr) {
    if (!stamp || !context.value || pending.value || confirmation.value) return
    saved.value = false
    error.value = ''
    dialogError.value = ''
    const intent: McrIntent = { target: { ...props.target }, generation: stamp.generation, revision: stamp.revision, values: structuredClone(values) }
    const changes = Object.entries(values).flatMap(([capability, value]) => {
        const field = fields.value?.find((candidate) => candidate.capabilityId === capability)
        if (!field || !context.value || !confirmationKeys(registry, id.value, capability, context.value, value).length) return []
        const option = field.options.find((option) => option.value === value)
        return [{ id: capability, label: label(field), value: option?.label ?? valueText(value) }]
    })
    if (changes.length) {
        editor.value = undefined
        confirmation.value = { intent, changes }
    } else void commit(intent, false)
}
function acceptConfirmation() {
    const item = confirmation.value
    if (item) void commit(item.intent, true)
}
function translatedError(value: string) {
    if (value === 'MCR_STALE') return t('mcrUi.stale')
    if (value === 'MCR_ALIAS_CONFLICT') return t('mcrUi.aliasConflict')
    return t('mcrUi.invalid')
}
async function commit(intent: McrIntent, approve: boolean) {
    if (pending.value) return
    const controller = new AbortController()
    request = controller
    setPending(true)
    try {
        let token: string | undefined
        if (approve) {
            const approval = await matrix.confirmMcr(intent)
            if (!approval.ok) {
                if (!controller.signal.aborted) dialogError.value = translatedError(approval.error)
                return
            }
            token = approval.value
        }
        if (controller.signal.aborted) {
            if (token) matrix.cancelMcr(token)
            return
        }
        const result = await matrix.commitMcr(intent, token, controller.signal)
        if (controller.signal.aborted) return
        if (!result.ok) {
            const message = translatedError(result.error)
            if (editor.value || confirmation.value) dialogError.value = message
            else {
                error.value = message
                returnFocus()
            }
            return
        }
        editor.value = undefined
        confirmation.value = undefined
        saved.value = true
        returnFocus()
        emit('committed', result.value)
    } finally {
        if (request === controller) {
            request = undefined
            setPending(false)
        }
    }
}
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
.advanced {
    margin: 0 16px 16px;
}
</style>
