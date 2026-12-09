import type { Json } from '@/mcr'
import type { McrField } from './adapter'

// Presentation belongs to the settings UI. Registry options still determine valid values.
const wheels = new Set(['room.version', 'room.upgrade'])

export function choicePresentation(field: McrField) {
    if (!field.options.length || field.shape === 'join-rule') return
    return wheels.has(field.capabilityId) ? 'picker' : 'sheet'
}

export type PresentationContext = {
    creating: boolean
    kind: 'room' | 'space'
    defaultVersion?: string
    preset?: Json
    translate: (key: string, values?: Record<string, unknown>) => string
}

export function fieldLabel(field: McrField, { creating, kind, translate }: PresentationContext) {
    if (!creating) return field.label
    if (field.capabilityId === 'room.name') return translate(kind === 'space' ? 'create.spaceName' : 'create.roomName')
    return field.capabilityId === 'room.topic' ? translate('create.optionalDescription') : field.label
}

export function textPolicy(field: McrField, { kind, translate }: PresentationContext) {
    if (field.capabilityId === 'room.name') return { name: 'name', maxLength: 64, placeholder: translate(kind === 'space' ? 'create.spacePlaceholder' : 'create.roomPlaceholder') }
    if (field.capabilityId === 'room.topic') return { name: 'topic', maxLength: 256, placeholder: translate('create.descriptionPlaceholder') }
    return { name: field.capabilityId }
}

export function defaultOptionValue(field: McrField, { defaultVersion, preset }: PresentationContext) {
    if (field.capabilityId === 'room.version') return defaultVersion
    const isPublic = preset === 'public_chat'
    const defaults: Record<string, string> = { 'room.directory.visibility': 'private', 'room.preset': 'private_chat', 'room.joinRules': isPublic ? 'public' : 'invite', 'room.historyVisibility': 'shared', 'room.guestAccess': isPublic ? 'forbidden' : 'can_join' }
    return defaults[field.capabilityId]
}
