import { readFile } from 'node:fs/promises'

const text = (value) => String(value).replaceAll('|', '\\|')
const row = (...cells) => '| ' + cells.map(text).join(' | ') + ' |'

export async function renderStateCoverage({ scope, profiles, entries, groups, stateDecisions, assertions, extraProofs, findScenario, retiredFixture, composition, sources }) {
    const reports = []
    const seen = new Set()
    for (const { id: family, kinds } of groups) {
        for (const kind of kinds) {
            if (!Object.hasOwn(entries, kind) || seen.has(kind)) throw new Error(`Unknown or duplicate ${scope} state owner ${kind}`)
            seen.add(kind)
            const profile = profiles[kind]
            if (!profile) throw new Error(`Missing ${scope} state decisions for ${kind}`)
            const path = composition(kind)
            const subject = `${kind} ${scope} (${path})`
            const decisions = stateDecisions(profile, subject, scope === 'Widget' ? 'widget' : 'field')
            const proofs = new Map()
            for (const proof of [...(assertions[kind] ?? []), ...extraProofs({ kind, family, profile })]) {
                const scenario = findScenario(proof.scenario, kind)
                if (!scenario) {
                    if (retiredFixture?.(kind)) continue
                    throw new Error(`Orphaned scenario ${proof.scenario} for ${scope} ${kind}`)
                }
                const assertion = proof.assertion
                if (!sources.has(assertion.file)) sources.set(assertion.file, await readFile(assertion.file, 'utf8'))
                const source = sources.get(assertion.file)
                const offset = source.indexOf(`'${assertion.title}'`)
                if (offset < 0) throw new Error(`Missing registered test ${assertion.title} in ${assertion.file}`)
                const line = source.slice(0, offset).split('\n').length
                for (const state of proof.states) {
                    if (!profile.applicable.includes(state) || proofs.has(state)) throw new Error(`Unexpected or duplicate assertion for ${scope} ${kind}/${state}`)
                    proofs.set(state, { scenario, assertion: { ...assertion, line } })
                }
            }
            const applicable = decisions.filter((decision) => decision.applicable).map((decision) => {
                const covered = proofs.get(decision.state)
                return {
                    scope, family, kind, path, id: `${scope}/${kind}/${decision.state}`, ...decision,
                    ...(covered ?? { blocked: 'A visible scenario and matching assertion for this state have not been established.' }),
                }
            })
            const nonApplicable = decisions.filter((decision) => !decision.applicable)
            reports.push({ scope, family, kind, path, applicable, nonApplicable })
        }
    }
    for (const kind of Object.keys(profiles)) {
        if (!Object.hasOwn(entries, kind) || !seen.has(kind)) throw new Error(`Orphaned ${scope} decision ${kind}`)
    }
    for (const kind of Object.keys(entries)) {
        if (!seen.has(kind)) throw new Error(`Missing ${scope} family and state decision for ${kind}`)
    }
    return reports
}

export function renderCoverage(reports) {
    const applicable = reports.flatMap((report) => report.applicable)
    const excluded = reports.flatMap((report) => report.nonApplicable)
    const linked = applicable.filter((item) => item.assertion)
    const blocked = applicable.filter((item) => item.blocked)
    const markdown = [
        '## Control state decisions',
        '',
        'Applicable decisions come from the typed Playground state catalog. A linked assertion identifies a test to execute. The acceptance run records actual passing assertions. Blocked entries retain their applicable classification.',
        '',
        `Required scenarios ${applicable.length}. Linked state assertions ${linked.length}. Missing state evidence ${blocked.length}. N/A decisions ${excluded.length}.`,
        '',
        '| Scope | Kind | Family | Required | Linked assertions | Missing | N/A |',
        '|---|---|---|---:|---:|---:|---:|',
        ...reports.map(({ scope, kind, family, applicable, nonApplicable }) => row(scope, kind, family, applicable.length, applicable.filter(({ assertion }) => assertion).length, applicable.filter(({ blocked }) => blocked).length, nonApplicable.length)),
        '',
        '### Applicable states and assertions',
        '',
        '| State scenario ID | Playground scenario and initial fixture | Interaction | Expected production result | Reset | Test ID | Runtime |',
        '|---|---|---|---|---|---|---|',
        ...linked.map(({ id, path, expected, scenario, assertion, kind }) => row(id, `${scenario.id} · ${scenario.fixture}`, scenario.interaction, expected, scenario.reset, `[${assertion.title.replace('$kind', kind)}](../../${assertion.file}#L${assertion.line})`, path)),
        '',
        '### Blocked state evidence',
        '',
        '| State scenario ID | Family | Expected production behavior | Unresolved evidence |',
        '|---|---|---|---|',
        ...blocked.map(({ id, family, expected, blocked }) => row(id, family, expected, blocked)),
        '',
        '### Not applicable',
        '',
        '| Scope and kind | State | Capability rationale |',
        '|---|---|---|',
        ...reports.flatMap(({ scope, kind, nonApplicable }) => nonApplicable.map(({ state, reason }) => row(`${scope}/${kind}`, state, reason))),
        '',
    ].join('\n')
    return { markdown, linked, blocked }
}
