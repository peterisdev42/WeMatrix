import type { McrField } from './adapter'

// Presentation belongs to the settings UI. Registry options still determine valid values.
const wheels = new Set(['room.version', 'room.upgrade'])

export function choicePresentation(field: McrField) {
    if (!field.options.length || field.shape === 'join-rule') return
    return wheels.has(field.capabilityId) ? 'picker' : 'sheet'
}
