import { Registry } from '../../src/mcr/core/registry.ts'
import { classification } from './diff.mjs'

function inventoryOf(entries, pick) {
    const counts = {}
    for (const entry of entries) {
        const value = pick(entry)
        counts[value] = (counts[value] ?? 0) + 1
    }
    return counts
}

export function audit(inventory, input, requirements, settings, pilotScope) {
    const registry = new Registry(input)
    const issues = [...registry.validateRegistry()]
    const add = (code, id, detail) => issues.push({ code, id, detail })
    const { classify } = classification(inventory, input, settings, pilotScope)
    const pending = { pilot: [], global: [] }
    let classified = 0
    let total = 0

    for (const source of input.sources) {
        const scope = classify(source.id)
        const disposition = input.dispositions[source.id]
        const strict = scope !== 'global'
        if (strict) total++
        if (!disposition || disposition.status === 'pending') {
            const item = { id: source.id, kind: source.kind, origin: source.origin, refs: source.refs, reason: disposition?.reason ?? 'No reviewed disposition' }
            pending[strict ? 'pilot' : 'global'].push(item)
            if (strict) add('PILOT_PENDING', source.id, item.reason)
        } else if (strict) {
            if (!issues.some((issue) => issue.id === source.id)) classified++
        }
    }
    for (const diag of inventory.diagnostics.diagnostics) {
        if (classify(diag.id) !== 'global' && ['TYPE_BUDGET', 'UNRESOLVED_TYPE'].includes(diag.code)) {
            add(diag.code, diag.id, `${diag.detail}: ${diag.path?.join('/')}`)
        }
    }
    let mapped = 0
    const required = Object.entries(requirements.requirements)
    for (const [id, slots] of required) {
        const capability = registry.getCapability(id)
        if (!capability || registry.policy(id) !== 'included' || !capability.sourceIds.length) {
            add('PILOT_CAPABILITY', id, 'Required semantic capability and sources/policy missing')
            continue
        }
        let complete = true
        for (const [index, slot] of slots.entries()) {
            const surfaceId = requirements.surfaces[index]
            const entry = registry.getSurface(surfaceId)?.entries.find(({ capabilityId }) => capabilityId === id)
            const needsMock = slot !== 'H' && slot !== 'R' && !requirements.deferred.includes(id) && capability.kind !== 'information'
            if (!entry || entry.presentation !== ({ H: 'hidden', A: 'advanced' }[slot] ?? 'visible') || (slot === 'R' && entry.mode !== 'readonly') || (needsMock && (entry.mode === 'readonly' || capability.implementation !== 'mock'))) {
                add('PILOT_SURFACE', `${surfaceId}/${id}`, `Required placement ${slot} or mock contract missing`)
                complete = false
            }
        }
        if (complete && !issues.some((issue) => issue.id === id || issue.id.endsWith('/' + id))) mapped++
    }
    if (!total || !required.length || !requirements.surfaces.length) {
        add('EMPTY_PILOT', 'scope', 'All pilot denominators must be nonzero')
    }
    const summary = {
        coverage: {
            pilotSourceDisposition: { classified, total },
            pilotSemanticMapping: { mapped, total: required.length },
        },
        inventory: {
            byKind: inventoryOf(input.sources, ({ kind }) => kind),
            byOrigin: inventoryOf(input.sources, ({ origin }) => origin),
            byScope: inventoryOf(input.sources, ({ id }) => classify(id)),
            diagnostics: inventoryOf(inventory.diagnostics.diagnostics, ({ code }) => code),
            parsed: inventory.base.entries.length,
        },
        policy: inventoryOf(input.capabilities, ({ id }) => registry.policy(id)),
        implementation: inventoryOf(input.capabilities, ({ implementation }) => implementation),
        verification: inventoryOf(input.capabilities, ({ verification }) => verification),
        verificationEvidence: input.capabilities.filter(({ evidence }) => evidence).map(({ id, verification, evidence }) => ({ id, verification, ...evidence })),
        surfaces: input.surfaces.map(({ id, entries }) => ({
            id,
            candidates: entries.length,
            presentation: inventoryOf(entries, ({ presentation }) => presentation),
            interaction: inventoryOf(entries, ({ mode }) => mode),
            implementation: inventoryOf(
                entries.filter(({ presentation }) => presentation !== 'hidden'),
                ({ capabilityId }) => registry.getCapability(capabilityId)?.implementation ?? 'unknown',
            ),
            deferred: entries.filter(({ capabilityId, presentation }) => presentation !== 'hidden' && registry.getCapability(capabilityId)?.operationContractIds.length && registry.getCapability(capabilityId)?.implementation === 'unimplemented').length,
        })),
    }
    return { issues, globalPending: pending.global, pilotPending: pending.pilot, ...summary }
}
