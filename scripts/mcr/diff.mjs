import { byId, fingerprint } from './canonical.mjs'
import { discovery, isPilot, schemaVersion, scope } from './config.mjs'

function reviewedSources(inventory, registry) {
    return [...inventory.base.entries, ...registry.sources.filter(({ origin }) => origin === 'matrix-spec')]
}

export function classification(inventory, registry, settings = discovery, pilotScope = scope) {
    const referenced = new Map()
    for (const capability of registry.capabilities.filter(({ id }) => registry.allow.includes(id))) {
        for (const id of capability.sourceIds) {
            const impact = referenced.get(id) ?? []
            impact.push(capability.id)
            referenced.set(id, impact)
        }
    }
    const classify = (id) => (isPilot(id, pilotScope, settings) || id.startsWith('spec:') ? 'pilot' : referenced.has(id) ? 'product' : 'global')
    return {
        classify,
        impact(id) {
            const capabilities = referenced.get(id) ?? registry.dispositions[id]?.capabilityIds ?? []
            return { capabilities, surfaces: registry.surfaces.filter((surface) => surface.entries.some((entry) => capabilities.includes(entry.capabilityId))).map((surface) => surface.id) }
        },
        entries: new Map(reviewedSources(inventory, registry).map((entry) => [entry.id, entry])),
    }
}

export function compareBaseline(inventory, baseline, registry, settings = discovery, pilotScope = scope, requirements) {
    const issues = []
    const warnings = []
    const changes = []
    const { classify, impact, entries } = classification(inventory, registry, settings, pilotScope)
    const metadata = inventory.metadata
    const identical = (a, b) => fingerprint(a ?? null) === fingerprint(b ?? null)
    const add = (code, id, detail) => issues.push({ code, id, detail })
    if (baseline.schemaVersion !== schemaVersion || !baseline.reason?.trim() || !Array.isArray(baseline.entries)) {
        return { issues: [{ code: 'BASELINE_SCHEMA', id: 'reviewed-inventory', detail: 'Missing schema, entries or review reason' }], changes, warnings }
    }
    if (baseline.sdkVersion !== metadata.sdkVersion) add('SDK_VERSION_DRIFT', metadata.package, `${baseline.sdkVersion} → ${metadata.sdkVersion}`)
    if (baseline.configurationFingerprint !== metadata.configurationFingerprint || !identical(baseline.entriesResolved, metadata.entries)) {
        add('DISCOVERY_CONFIG_DRIFT', metadata.package, 'Discovery or resolved entry configuration changed')
    }
    if (baseline.scopeFingerprint !== fingerprint(pilotScope)) add('PILOT_SCOPE_DRIFT', 'scope', 'Reviewed scope changed')
    if (requirements !== undefined && baseline.requirementsFingerprint !== fingerprint(requirements)) {
        add('PILOT_REQUIREMENTS_DRIFT', 'requirements', 'Reviewed semantic requirements changed')
    }
    if (baseline.reviewFingerprint !== reviewFingerprint(registry)) {
        add('REGISTRY_REVIEW_DRIFT', 'registry', 'Policy, explicit dispositions, Surface descriptors or contracts changed')
    }

    const old = new Map(baseline.entries.map((entry) => [entry.id, entry]))
    if (old.size !== baseline.entries.length) add('BASELINE_DUPLICATE', 'reviewed-inventory', 'Duplicate source ID')
    for (const id of [...new Set([...old.keys(), ...entries.keys()])].sort()) {
        const before = old.get(id)
        const after = entries.get(id)
        if (before?.signatureHash === after?.signatureHash) continue
        const change = before ? (after ? 'changed' : 'removed') : 'added'
        const currentScope = classify(id)
        const scope = before?.scope === 'pilot' ? 'pilot' : before?.scope === 'product' && currentScope === 'global' ? 'product' : currentScope
        const affects = impact(id)
        const item = {
            id,
            change,
            scope,
            ...affects,
            before: before?.shape,
            after: after?.shape,
            beforeOptional: before?.optional,
            afterOptional: after?.optional,
            beforeReadonly: before?.readonly,
            afterReadonly: after?.readonly,
            beforeStability: before?.stability,
            afterStability: after?.stability,
            refs: after?.refs ?? before?.refs,
        }
        changes.push(item)
        const code = `SOURCE_${change.toUpperCase()}`
        const reason = `${scope} source ${change}; review disposition, mappings and options`
        if (scope === 'global' && change === 'added') warnings.push({ code, id, detail: reason })
        else add(code, id, reason)
    }
    return { issues, warnings, changes }
}

function reviewFingerprint(registry) {
    const { sources: _sources, messages: _messages, ...configuration } = registry
    return fingerprint(configuration)
}

// Called only by the explicit review command after successful audit.
export function reviewedBaseline(inventory, registry, reason, settings = discovery, pilotScope = scope, requirements) {
    const { classify } = classification(inventory, registry, settings, pilotScope)
    const metadata = inventory.metadata
    return {
        schemaVersion,
        reason,
        sdkVersion: metadata.sdkVersion,
        entriesResolved: metadata.entries,
        configurationFingerprint: metadata.configurationFingerprint,
        scopeFingerprint: fingerprint(pilotScope),
        reviewFingerprint: reviewFingerprint(registry),
        ...(requirements === undefined ? {} : { requirementsFingerprint: fingerprint(requirements) }),
        entries: reviewedSources(inventory, registry)
            .map(({ id, signatureHash, shape, refs, optional, readonly, stability }) => ({
                id,
                signatureHash,
                shape,
                refs,
                optional,
                readonly,
                stability,
                scope: classify(id),
                disposition: registry.dispositions[id] ?? { status: 'pending', reason: 'No reviewed disposition' },
            }))
            .sort(byId),
    }
}
