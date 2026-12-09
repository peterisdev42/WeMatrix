import { Registry, pilotInput } from '../../src/mcr/index.ts'

declare global {
    interface Window {
        mcrBrowserMutation?: 'hide-topic' | 'advance-topic' | 'advance-encryption' | 'options' | 'layout-and-labels' | 'invalid-binding'
    }
}

// Loaded only by the dedicated test Vite configuration.
export function testRegistry(original: Registry) {
    const mutation = window.mcrBrowserMutation
    if (!mutation) return original
    const input = pilotInput(original.listSources())
    if (mutation === 'invalid-binding') {
        return new Registry({
            ...input,
            operations: input.operations.map((operation) => (operation.id === 'room.create/room.name' ? { ...operation, scope: 'media' } : operation)),
        })
    }
    if (mutation === 'layout-and-labels') {
        return new Registry({
            ...input,
            descriptors: input.descriptors.map((item) =>
                item.id === 'room.create/room.directory.visibility'
                    ? {
                          ...item,
                          labelKey: 'mcr.room.topic',
                          options: item.options.map((option) => (option.value === 'public' ? { ...option, labelKey: 'mcr.option.joined' } : option)),
                      }
                    : item,
            ),
            surfaces: input.surfaces.map((surface) => {
                if (surface.id !== 'room.create') return surface
                const visibility = surface.entries.find((entry) => entry.capabilityId === 'room.directory.visibility')!
                return { ...surface, entries: [{ ...visibility, group: 'space', order: -1 }, ...surface.entries.filter((entry) => entry !== visibility)] }
            }),
        })
    }
    if (mutation === 'options') {
        return new Registry({
            ...input,
            descriptors: input.descriptors.map((item) =>
                item.id === 'room.create/room.directory.visibility'
                    ? {
                          ...item,
                          options: item.options.map((option) => (option.value === 'public' ? { ...option, status: 'excluded', reason: 'Test restriction' } : option)),
                      }
                    : item,
            ),
        })
    }
    return new Registry({
        ...input,
        surfaces: input.surfaces.map((surface) =>
            surface.id === 'room.create'
                ? {
                      ...surface,
                      entries: surface.entries.map((entry) =>
                          entry.capabilityId !== (mutation === 'advance-encryption' ? 'room.encryption' : 'room.topic')
                              ? entry
                              : mutation === 'hide-topic'
                                ? {
                                      ...entry,
                                      presentation: 'hidden',
                                      mode: 'readonly',
                                      descriptorId: undefined,
                                      reason: 'Test restriction',
                                  }
                                : { ...entry, presentation: 'advanced' },
                      ),
                  }
                : surface,
        ),
    })
}
