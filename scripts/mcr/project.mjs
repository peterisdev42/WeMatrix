import { join } from 'node:path'
import { pilotInput } from '../../src/mcr/domains/pilot.ts'
import { fingerprint, readJson, root } from './canonical.mjs'

export const pilotRequirements = readJson(join(root, 'scripts/mcr/baseline/pilot-requirements.json'))
const supplements = readJson(join(root, 'src/mcr/sources/protocol.json'))

export function projectInput(inventory) {
    const entries = supplements.entries.map(({ id, version, anchor, summary, related }) => {
        const shape = { summary, related }
        const stability = 'stable'
        return {
            id,
            origin: 'matrix-spec',
            kind: 'protocol',
            stability,
            shape,
            refs: [{ kind: 'spec', version, url: `https://spec.matrix.org/${version}/${anchor}` }],
            signatureHash: fingerprint({ id, kind: 'protocol', stability, shape, version, anchor }),
        }
    })
    return pilotInput([...inventory.base.entries, ...entries])
}

export function validateSupplements(input) {
    const ids = new Set(input.sources.map((source) => source.id))
    return supplements.entries.flatMap(({ id, related }) => related.filter((source) => !ids.has(source)).map((source) => ({ code: 'SUPPLEMENT_REFERENCE', id, detail: source })))
}
