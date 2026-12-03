import { Registry, pilotInput } from '../../src/mcr/index.ts'

declare global {
    interface Window {
        mcrBrowserMutation?: 'hide-topic' | 'advance-topic' | 'options'
    }
}

// Loaded only by the dedicated test Vite configuration.
export function testRegistry(original: Registry) {
    const mutation = window.mcrBrowserMutation
    if (!mutation) return original
    const input = pilotInput(original.listSources())
    if (mutation === 'options') {
        return new Registry({
            ...input,
            descriptors: input.descriptors.map((item) => item.id === 'room.create/room.directory.visibility' ? {
                ...item, options: item.options.map((option) => option.value === 'public' ? { ...option, status: 'excluded', reason: 'Test restriction' } : option),
            } : item),
        })
    }
    return new Registry({
        ...input,
        surfaces: input.surfaces.map((surface) => surface.id === 'room.create' ? {
            ...surface,
            entries: surface.entries.map((entry) => entry.capabilityId !== 'room.topic' ? entry : mutation === 'hide-topic' ? {
                ...entry, presentation: 'hidden', mode: 'readonly', descriptorId: undefined, reason: 'Test restriction',
            } : { ...entry, presentation: 'advanced' }),
        } : surface),
    })
}
