import type { Json } from '@/mcr'
import type { ChoiceValue, Widget } from '@/widgets/types'
import type { McrField } from './adapter'
import { choicePresentation, defaultOptionValue, fieldLabel, textPolicy, type PresentationContext } from './presentation'

export function scalarChoice(value?: Json): ChoiceValue | undefined {
    return typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number' ? value : undefined
}

export function widgetOptions(field: McrField, translate: PresentationContext['translate']) {
    return field.options.map(({ confirm, label, ...option }) => ({ ...option, label: confirm ? `${label} (${translate('mcrUi.requiresConfirmation')})` : label }))
}

export function valueText(translate: PresentationContext['translate'], value?: Json): string {
    if (value === undefined) return translate('mcrUi.unknown')
    if (value === null) return translate('mcrUi.nullValue')
    if (value === '') return translate('mcrUi.emptyText')
    if (typeof value === 'boolean') return translate(value ? 'mcrUi.enabled' : 'mcrUi.disabled')
    if (Array.isArray(value)) return value.length ? value.map((item) => valueText(translate, item)).join(' · ') : translate('mcrUi.empty')
    if (typeof value === 'object')
        return (
            Object.values(value)
                .map((item) => valueText(translate, item))
                .join(' · ') || translate('mcrUi.empty')
        )
    return String(value)
}

function currentNote(field: McrField, context: PresentationContext) {
    const { creating, translate } = context
    if (creating && field.value === undefined) {
        if (!field.editable) return
        const initial = field.options.find(({ value }) => value === defaultOptionValue(field, context))?.label
        return initial ? translate('mcrUi.defaultValue', { value: initial }) : undefined
    }
    if (!creating && field.mode === 'action' && field.shape !== 'relation') return
    if (field.capabilityId === 'room.type' && field.value === null) return translate('mcrUi.ordinaryRoom')
    if (field.unrecognizedValue) return translate('mcrUi.unrecognizedValue', { value: valueText(translate, field.value) })
    return field.currentLabel ?? valueText(translate, field.value)
}

function unavailable(field: McrField, translate: PresentationContext['translate']) {
    if (field.reasons.includes('NO_IMPLEMENTATION')) return translate('mcrUi.deferred')
    if (field.mode === 'readonly' || field.unrecognizedValue || field.editable) return
    if (field.availability === 'unknown') return translate('mcrUi.unknown')
    return translate(field.availability === 'unsupported' ? 'mcrUi.unsupported' : 'mcrUi.forbidden')
}

export function projectWidget(field: McrField, context: PresentationContext, label?: string): Widget {
    const common = {
        id: field.capabilityId,
        label: label ?? fieldLabel(field, context),
        description: field.description,
        note: currentNote(field, context) ?? '',
    }
    if (!field.editable) return { ...common, kind: 'readonly', readOnly: true, disabledReason: unavailable(field, context.translate), value: common.note }
    const mute = field.capabilityId === 'notification.roomPreferences' && field.descriptor.widgetKind === 'switch'
    if (field.descriptor.widgetKind === 'switch' && (context.creating || mute)) {
        return { ...common, kind: 'switch', note: '', ariaLabel: mute ? (label ?? context.translate('settings.mute')) : undefined, value: field.value === undefined ? field.capabilityId === 'room.federation' : field.value === true }
    }
    const controlled = { ...common, commit: 'controlled' as const }
    const choice = choicePresentation(field)
    if (choice) {
        return {
            ...controlled,
            kind: choice === 'sheet' ? 'action-sheet' : choice,
            value: scalarChoice(field.value) ?? (context.creating ? defaultOptionValue(field, context) : undefined),
            options: widgetOptions(field, context.translate),
        }
    }
    if (['text', 'media-uri', 'directory-alias', 'reason'].includes(field.shape)) {
        return { ...controlled, ...textPolicy(field, context), kind: field.descriptor.widgetKind === 'textarea' ? 'textarea' : 'text', value: typeof field.value === 'string' ? field.value : '' }
    }
    return { ...controlled, kind: 'editor', value: undefined, danger: field.shape === 'unit' || field.capabilityId === 'room.encryption' }
}
