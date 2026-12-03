import { enUSMessages, validRoomId, zhCNMessages, type Descriptor, type Evaluation, type Json, type Registry, type RuntimeContext, type ValueShape } from '@/mcr'
import { operationIsBound } from './bindings'
import { confirmationKeys, withConfirmations, type CapabilityValues } from './model'

export type McrLocale = 'zh-CN' | 'en-US'
export const mcrMessages: Readonly<Record<McrLocale, Readonly<Record<string, string>>>> = { 'zh-CN': zhCNMessages, 'en-US': enUSMessages }

export interface McrField extends Evaluation {
    readonly descriptor: Descriptor
    readonly label: string
    readonly description?: string
    readonly shape: ValueShape['kind']
    readonly value?: Json
    readonly currentLabel?: string
    readonly unrecognizedValue: boolean
    readonly editable: boolean
    readonly options: readonly { value: string | number | boolean; label: string; disabled: boolean; confirm: boolean }[]
    readonly group: string
}

const widgets: Readonly<Record<Descriptor['widgetKind'], readonly ValueShape['kind'][]>> = {
    input: ['text'],
    textarea: ['text'],
    switch: ['boolean'],
    picker: ['enum', 'text'],
    upload: ['media-uri'],
    cell: ['unit', 'text', 'boolean', 'enum'],
    custom: ['text', 'media-uri', 'directory-alias', 'join-rule', 'relation', 'power-levels', 'server-acl', 'member', 'mxid-list', 'reason'],
}

export function adaptSurface(registry: Registry | undefined, id: string, context: RuntimeContext | undefined, values: CapabilityValues, locale: McrLocale) {
    const surface = registry?.getSurface(id)
    if (!registry || !surface || !context || registry.validateRegistry().length || surface.mode !== context.mode || surface.target !== context.target || (context.mode === 'detail' && !validRoomId(context.roomId))) return
    const evaluations = registry.resolveSurface(id, context)
    if (!evaluations) return
    const messages = mcrMessages[locale]
    const entries = new Map(surface.entries.map((entry) => [entry.capabilityId, entry]))
    const fields: McrField[] = []
    for (const evaluation of evaluations) {
        if (evaluation.presentation === 'hidden') continue
        const { descriptor, capabilityId } = evaluation
        const entry = entries.get(capabilityId)
        const contract = descriptor && registry.getValue(descriptor.valueContractId)
        if (!entry || !descriptor || !contract || !Object.hasOwn(messages, descriptor.labelKey) || (descriptor.descriptionKey && !Object.hasOwn(messages, descriptor.descriptionKey))) return
        const { kind: shape } = contract.shape
        if (!Object.hasOwn(widgets, descriptor.widgetKind) || !widgets[descriptor.widgetKind].includes(shape)) return
        const operation = descriptor.operationContractId ? registry.getOperation(descriptor.operationContractId) : undefined
        if ((evaluation.mode !== 'readonly' && (!operation || !operationIsBound(capabilityId, operation))) || (context.mode === 'detail' && evaluation.mode !== 'action' && !descriptor.readContract)) return
        const value = Object.hasOwn(values, capabilityId) ? values[capabilityId] : undefined
        const optionValue = value && typeof value === 'object' && 'value' in value ? value.value : value
        const described = (typeof optionValue === 'string' || typeof optionValue === 'number' || typeof optionValue === 'boolean') && descriptor.options.length ? registry.describeValue(descriptor.id, optionValue) : undefined
        const options = descriptor.options.map((option) => {
            const keys = confirmationKeys(registry, id, capabilityId, context, option.value)
            const selectable = registry.canSelect(descriptor, option.value, context)
            return { value: option.value, label: Object.hasOwn(messages, option.labelKey) ? messages[option.labelKey]! : '', disabled: !selectable && !(keys.length && registry.canSelect(descriptor, option.value, withConfirmations(context, keys))), confirm: !selectable && keys.length > 0 && registry.canSelect(descriptor, option.value, withConfirmations(context, keys)) }
        })
        if (options.some((option) => !option.label)) return
        const unrecognizedValue = Boolean(described && !('labelKey' in described))
        const editable = (evaluation.canExecute || (evaluation.reasons.length > 0 && evaluation.reasons.every((reason) => reason.startsWith('CONFIRMATION:')))) && !(context.mode === 'detail' && unrecognizedValue)
        fields.push({
            ...evaluation,
            descriptor,
            group: entry.group,
            shape,
            value,
            editable,
            label: messages[descriptor.labelKey]!,
            description: descriptor.descriptionKey ? messages[descriptor.descriptionKey] : undefined,
            unrecognizedValue,
            currentLabel: described && 'labelKey' in described ? messages[described.labelKey] : undefined,
            options,
        })
    }
    return fields
}

export function groupFields(fields: readonly McrField[], presentation: 'visible' | 'advanced') {
    const groups = new Map<string, McrField[]>()
    for (const field of fields) {
        if (field.presentation !== presentation) continue
        const group = groups.get(field.group) ?? []
        group.push(field)
        groups.set(field.group, group)
    }
    return [...groups.entries()].map(([id, fields]) => ({ id, fields }))
}
