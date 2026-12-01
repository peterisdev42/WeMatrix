import { Registry } from './core/registry.ts'
import type { SourceEntry } from './core/types.ts'
import { pilotInput } from './domains/pilot.ts'
import reviewedSources from './generated/pilot-sources.json' with { type: 'json' }

/** Standalone headless consumption entry point. Call once and reuse the returned Registry. */
export function createPilotRegistry() {
    return new Registry(pilotInput(reviewedSources.entries as readonly SourceEntry[]))
}
