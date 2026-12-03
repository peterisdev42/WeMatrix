import { Registry, pilotInput, type RegistryInput, type SurfaceEntry } from '@/mcr'
import { productionRegistry } from '@/mcr-ui/model'

export function mutableInput(): RegistryInput {
    return pilotInput(productionRegistry.listSources())
}

export function mutateEntry(capability: string, change: Partial<SurfaceEntry>, id = 'room.create') {
    const input = mutableInput()
    return new Registry({
        ...input,
        surfaces: input.surfaces.map((surface) =>
            surface.id === id
                ? {
                      ...surface,
                      entries: surface.entries.map((entry) => (entry.capabilityId === capability ? { ...entry, ...change } : entry)),
                  }
                : surface,
        ),
    })
}

// Independent presentation expectations transcribed from SPEC §4.
export { default as specSlots } from '../../../scripts/mcr-ui/spec-matrix.json'

export const specSurfaces = ['room.create', 'room.detail', 'space.create', 'space.detail'] as const
