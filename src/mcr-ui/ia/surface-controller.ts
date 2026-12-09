import { computed, inject, nextTick, onScopeDispose, shallowRef, watch, type ShallowRef } from 'vue'
import type { Json } from '@/mcr'
import { locale, t } from '@/i18n'
import { useMatrixStore } from '@/stores/matrix'
import { adaptSurface, type McrField, type McrLocale } from '@/mcr-ui/adapter'
import { confirmationKeys, contextFor, productionRegistry, surfaceId, type CapabilityValues, type McrCommit, type McrIntent, type McrTarget } from '@/mcr-ui/model'
import { mcrRegistryKey } from '@/mcr-ui/vue'
import type { Widget, WidgetValue } from '@/widgets/types'
import { fieldLabel, type PresentationContext } from '@/mcr-ui/presentation'
import { projectWidget, valueText } from '@/mcr-ui/widget-adapter'
import { editorStartValue, editorValue } from '@/mcr-ui/widget-codecs'

export interface SurfaceStateProps {
    target: McrTarget
    section?: string
    draftState?: ShallowRef<CapabilityValues>
}

export function useSurfaceController(props: SurfaceStateProps, callbacks: { pending: (value: boolean) => void; required: () => void; committed: (value: McrCommit) => void }) {
    const matrix = useMatrixStore()
    const registry = inject(mcrRegistryKey, productionRegistry)
    const draft = props.draftState ?? shallowRef<CapabilityValues>({})
    const editor = shallowRef<{ id: string; revision: number; generation: string; widget: Widget }>()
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
    const fields = computed(() => (props.section && !creating.value && room.value?.membership !== 'join' ? undefined : adaptSurface(registry, id.value, context.value, creating.value ? draft.value : (room.value?.values ?? {}), locale.value as McrLocale)))
    const editorField = computed(() => fields.value?.find((field) => field.capabilityId === editor.value?.id))
    const presentation = computed<PresentationContext>(() => ({
        creating: creating.value,
        kind: props.target.kind,
        defaultVersion: matrix.mcr?.defaultVersion,
        preset: draft.value['room.preset'],
        translate: t,
    }))
    const editorWidget = computed(() => {
        const session = editor.value
        if (!session) return undefined
        const projected = editorField.value && projectWidget(editorField.value, presentation.value)
        return projected?.kind === session.widget.kind ? projected : session.widget
    })
    const hiddenDrafts = computed(() => (fields.value ? Object.keys(draft.value).filter((key) => !fields.value?.some((field) => field.capabilityId === key)) : []))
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
        editValue.value = undefined
        confirmation.value = undefined
        draft.value = {}
        saved.value = false
        error.value = ''
        dialogError.value = ''
        focusReturn = undefined
    }
    watch([id, () => props.target.roomId, () => matrix.mcr?.generation], clearState, { flush: 'sync' })
    onScopeDispose(() => request?.abort())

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
        callbacks.pending(value)
    }
    function changeToggle(field: McrField, value: WidgetValue) {
        if (typeof value !== 'boolean' || projectWidget(field, presentation.value).kind !== 'switch' || pending.value || editor.value || confirmation.value) return
        if (creating.value) updateDraft(field.capabilityId, value)
        else start({ [field.capabilityId]: value })
    }
    function openEditor(field: McrField) {
        if (!field.editable || !matrix.mcr || pending.value || editor.value || confirmation.value) return
        const widget = projectWidget(field, presentation.value)
        if (widget.commit !== 'controlled') return
        focusReturn = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
        const { revision, generation } = matrix.mcr
        editValue.value = editorStartValue(field, presentation.value)
        editor.value = { id: field.capabilityId, revision, generation, widget }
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
        editValue.value = undefined
        dialogError.value = ''
        returnFocus()
    }
    function closeConfirmation() {
        if (pending.value) return
        confirmation.value = undefined
        dialogError.value = ''
        returnFocus()
    }
    function saveEditor(fieldId: string, supplied?: WidgetValue) {
        const session = editor.value
        const field = editorField.value
        if (!session || fieldId !== session.id || pending.value) return
        if (!field?.editable || session.generation !== matrix.mcr?.generation || session.revision !== matrix.mcr.revision) {
            dialogError.value = t('mcrUi.stale')
            return
        }
        let value: Json | undefined
        if (session.widget.kind === 'picker' || session.widget.kind === 'action-sheet') {
            value = field.options.find((option) => Object.is(option.value, supplied) && !option.disabled)?.value
        } else if (session.widget.kind === 'textarea' || session.widget.kind === 'text') {
            if (typeof supplied === 'string' && supplied.length <= (session.widget.maxLength ?? Infinity)) value = supplied
        } else value = editorValue(field, editValue.value)
        if (value === undefined || (field.capabilityId === 'room.directMapping' && (typeof value !== 'object' || !value || !('peer' in value) || typeof value.peer !== 'string' || !peers.value.includes(value.peer)))) {
            dialogError.value = t('mcrUi.invalid')
            return
        }
        if (creating.value) {
            updateDraft(fieldId, value)
            closeEditor()
        } else start({ [fieldId]: value }, session)
    }
    function submitCreation() {
        if (!fields.value || pending.value || editor.value || confirmation.value) return
        const name = draft.value['room.name']
        if (typeof name !== 'string' || !name.trim()) {
            error.value = t(props.target.kind === 'space' ? 'create.spaceRequired' : 'create.roomRequired')
            callbacks.required()
            return
        }
        start(draft.value)
    }
    function start(values: CapabilityValues, stamp: Pick<McrIntent, 'generation' | 'revision'> | undefined = matrix.mcr) {
        const current = context.value
        if (!stamp || !current || pending.value || confirmation.value) return
        for (const [capabilityId, value] of Object.entries(values)) {
            const field = fields.value?.find((candidate) => candidate.capabilityId === capabilityId)
            const optionValue = value && typeof value === 'object' && 'value' in value ? value.value : value
            if (!field?.editable || (field.options.length > 0 && !field.options.some((option) => Object.is(option.value, optionValue) && !option.disabled))) {
                if (editor.value) dialogError.value = t('mcrUi.invalid')
                else error.value = t('mcrUi.invalid')
                return
            }
        }
        saved.value = false
        error.value = ''
        dialogError.value = ''
        const intent: McrIntent = { target: { ...props.target }, generation: stamp.generation, revision: stamp.revision, values: structuredClone(values) }
        const changes = Object.entries(values).flatMap(([capability, value]) => {
            const field = fields.value?.find((candidate) => candidate.capabilityId === capability)
            if (!field || !context.value || !confirmationKeys(registry, id.value, capability, context.value, value).length) return []
            const option = field.options.find((option) => option.value === value)
            return [{ id: capability, label: fieldLabel(field, presentation.value), value: option?.label ?? valueText(t, value) }]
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
            editValue.value = undefined
            confirmation.value = undefined
            saved.value = true
            returnFocus()
            callbacks.committed(result.value)
        } finally {
            if (request === controller) {
                request = undefined
                setPending(false)
            }
        }
    }
    return { id, creating, room, fields, pending, saved, error, dialogError, editor, editValue, editorField, editorWidget, presentation, confirmation, hiddenDrafts, peers, updateDraft, openEditor, closeEditor, saveEditor, changeToggle, submitCreation, acceptConfirmation, closeConfirmation }
}
