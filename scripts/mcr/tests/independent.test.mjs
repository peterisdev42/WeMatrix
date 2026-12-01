import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test } from 'vitest'
import { compileRoomDraft, createPilotRegistry, Registry, simulateCreationState, simulateOperation } from '../../../src/mcr/index.ts'
import { accept } from '../accept.mjs'
import { document, fingerprint, readJson, root, sha } from '../canonical.mjs'
import { scope } from '../config.mjs'
import { compareBaseline } from '../diff.mjs'
import { extract } from '../discover.mjs'
import { coverageFiles, coverageThresholds, requiredTestIds, testResults, verifyTestEvidence } from '../evidence.mjs'
import { baselineFile } from '../locations.mjs'
import { pilotRequirements, projectInput } from '../project.mjs'
import { context, provisionFixture, smallInput, temp } from './helpers.mjs'
import { declarationOracle, fixedMinimum } from './independent-oracle.mjs'

const output = (file, details) => {
    if (process.env.MCR_INDEPENDENT_DIR) writeFileSync(join(process.env.MCR_INDEPENDENT_DIR, file), document(details))
}
const registry = createPilotRegistry()
const create = (patch = {}) => context({ mode: 'create', roomVersion: undefined, roomId: undefined, membership: undefined, permissions: { 'create.room': 'yes' }, ...patch })
const execute = (capabilityId, value, context, draft) =>
    simulateOperation(registry, { surfaceId: `${context.target}.${context.mode}`, capabilityId, context, draft }, value)

test('IA-01 independently reconciles the published SDK, source dispositions and four surfaces', () => {
    const inventory = extract()
    const oracle = declarationOracle(inventory)
    const input = projectInput(inventory)
    const bySource = new Map(input.sources.map((item) => [item.id, item]))
    const byCapability = new Map(input.capabilities.map((item) => [item.id, item]))
    const protocol = input.sources.filter(({ origin }) => origin === 'matrix-spec')
    const strict = new Set([...oracle.strict, ...protocol.map(({ id }) => id)])
    for (const cap of input.capabilities.filter(({ id }) => input.allow.includes(id))) for (const id of cap.sourceIds) strict.add(id)
    const dispositions = [...strict].sort().map((id) => {
        const source = bySource.get(id)
        const disposition = input.dispositions[id]
        const capabilities = input.capabilities.filter(({ sourceIds }) => sourceIds.includes(id)).map(({ id }) => id)
        return { id, origin: source?.origin, refs: source?.refs, shape: source?.shape, disposition, capabilities }
    })
    const registryPolicy = new Registry(input)
    const globalPending = input.sources.filter(({ id }) => !strict.has(id) && (!input.dispositions[id] || input.dispositions[id].status === 'pending'))
    const diagnostics = inventory.diagnostics.diagnostics.map((entry) => {
        const pilot = strict.has(entry.id)
        const resolution = entry.code === 'OPTIONAL_ENTRY_UNRESOLVED'
            ? 'No declaration at the short import path. The configured published lib/crypto-api/index.js path resolves.'
            : entry.code === 'UNRESOLVED_TYPE'
              ? 'The published SDK declaration did not resolve at this location. Recheck the declaration graph on SDK upgrades before including this source.'
              : entry.detail === 'OPEN_ANY'
                ? 'The SDK declaration is intentionally open. Pilot operations use specific typed contracts and do not pass through arbitrary SDK objects.'
                : 'The declaration is retained with opaque text and provenance. Complex SDK types are not inferred as editable values.'
        return { ...entry, pilot, resolution, refs: bySource.get(entry.id)?.refs }
    })
    const surfaces = input.surfaces.map((surface) => ({
        id: surface.id,
        entries: surface.entries.map((placement) => {
            const cap = byCapability.get(placement.capabilityId)
            const descriptor = input.descriptors.find(({ id }) => id === placement.descriptorId)
            const operation = input.operations.find(({ id }) => id === descriptor?.operationContractId)
            return {
                ...placement, status: cap.implementation, verification: cap.evidence, kind: cap.kind, placementApplicable: placement.presentation !== 'hidden', deferred: cap.implementation === 'unimplemented' && cap.operationContractIds.length ? input.surfaces.flatMap(({ entries }) => entries).find(({ capabilityId, presentation, reason }) => capabilityId === cap.id && presentation !== 'hidden' && reason)?.reason : undefined,
                sourceIds: cap.sourceIds, descriptor, operation, conditions: input.rules.filter(({ id }) => [...(cap.ruleIds ?? []), ...(placement.ruleIds ?? []), ...(operation?.ruleIds ?? [])].includes(id)),
                localization: descriptor && input.messages.map((messages) => messages[descriptor.labelKey]),
                policy: registryPolicy.policy(cap.id),
            }
        }),
    }))
    const minimum = Object.entries(fixedMinimum()).map(([id, slots]) => ({
        id, specSlots: [...slots], reviewedSlots: pilotRequirements.requirements[id],
        placementException: id === 'room.directMarker' ? 'The create-only is_direct marker is hidden in detail. The distinct m.direct account-data mapping is conditional in Room detail.' : undefined,
    }))
    const extraCapabilities = input.capabilities.filter(({ id }) => input.allow.includes(id) && !minimum.some((row) => row.id === id)).map(({ id, sourceIds }) => ({
        id, sourceIds, rationale: 'Development SPEC §6.1 requires an upload contract distinct from avatar URI state; binary upload remains deferred.',
    }))
    const pendingReview = globalPending.map(({ id, kind, refs, eventAliases, wireName }) => {
        const linked = eventAliases?.filter((alias) => strict.has(alias)) ?? []
        const relevant = /room|space|member|alias|pushrule|notification/i.test(id)
        const conclusion = linked.length ? 'Alternate EventType wire alias of the audited event entry. The event-map record is the canonical pilot source.'
            : relevant ? 'Room/Space-adjacent symbol outside the scoped creation/detail contracts. No included capability references this source.'
            : 'Currently unreferenced and pending product review.'
        return { id, kind, refs, wireName, linked, relevant, conclusion }
    })
    output('source-review.json', { oracle, strict: dispositions, opaqueAndOtherDiagnostics: diagnostics, globalPending: pendingReview, sourceCounts: { sdk: inventory.base.entries.length, protocol: protocol.length, strict: strict.size, globalPending: globalPending.length } })
    output('surface-review.json', { minimum, surfaces, extraCapabilities, protocol, globallyDenied: input.deny })
    expect(oracle.entrypoints).toEqual({ ...inventory.metadata.entries, 'matrix-js-sdk/crypto-api': null })
    expect(oracle.absentConfigured).toEqual([])
    expect(oracle.duplicateIds).toBe(0)
    expect(oracle.results.filter(({ missing, extra }) => missing.length || extra.length)).toEqual([])
    expect(Object.keys(input.dispositions).sort()).toEqual([...strict].sort())
    expect(dispositions.filter((row) => !row.refs?.length || !['mapped', 'internal', 'excluded', 'deferred'].includes(row.disposition?.status))).toEqual([])
    expect(dispositions.filter(({ disposition, capabilities }) => disposition.status === 'mapped'
        ? !capabilities.length || disposition.capabilityIds.toSorted().join() !== capabilities.toSorted().join()
        : !(disposition.reason?.trim().length > 10),
    )).toEqual([])
    const criticalDiagnostics = diagnostics.filter(({ pilot, code, detail }) => pilot && (code !== 'OPAQUE' || !['COMPLEX_TYPE', 'OPEN_ANY'].includes(detail)))
    expect(criticalDiagnostics).toEqual([])
    const counts = bySource.get('sdk:type:NotificationCount').shape
    expect(counts).toMatchObject({ kind: 'reference', name: 'Partial', arguments: [{ fields: ['highlight', 'total'].map((name) => ({ name, shape: { kind: 'primitive', name: 'number' } })) }] })
    expect(diagnostics.filter(({ code }) => code === 'UNRESOLVED_TYPE')).toEqual([])
    expect(JSON.stringify([inventory, readJson(baselineFile)])).not.toMatch(/\/(Users|private\/var|home)\//)
    expect(minimum.map(({ id }) => id).sort()).toEqual(Object.keys(pilotRequirements.requirements).sort())
    expect(surfaces.map(({ id }) => id)).toEqual(['room.create', 'room.detail', 'space.create', 'space.detail'])
    for (const [i, surface] of surfaces.entries()) {
        expect(surface.entries.map(({ capabilityId }) => capabilityId).sort()).toEqual(input.allow.toSorted())
        const mismatches = minimum.flatMap((requirement) => {
            const slot = requirement.placementException && i === 1 ? 'H' : requirement.specSlots[i]
            const entry = surface.entries.find(({ capabilityId }) => capabilityId === requirement.id)
            const invalid = requirement.reviewedSlots[i] !== slot ||
                entry.presentation !== (({ H: 'hidden', A: 'advanced' })[slot] ?? 'visible') ||
                (slot === 'R' && entry.mode !== 'readonly') ||
                (slot === 'C' && entry.status === 'mock' && !entry.conditions.length) ||
                (slot === 'H' && !entry.reason?.trim()) ||
                (entry.operation && entry.operation.implementation !== entry.status)
            return invalid ? [{ surface: surface.id, expected: slot, entry }] : []
        })
        expect(mismatches).toEqual([])
    }
    expect(extraCapabilities.map(({ id }) => id)).toEqual(['room.avatar.upload'])
    expect(registryPolicy.validateRegistry()).toEqual([])
})

test('IA-02 A1/A2/A6 mutations check nested tuple and record values, an included global source, and explicit recovery', async () => {
    const fixture = provisionFixture()
    const original = fixture.classify()
    const global = 'sdk:type:GlobalOne'
    original.capabilities[0].sourceIds.push(global)
    original.dispositions[global] = { status: 'mapped', capabilityIds: ['room.name'] }
    fixture.writeInput(original)
    const formalHash = sha(readFileSync(baselineFile))
    expect((await fixture.cli('review-baseline', '--reason', 'Create independent mutation starting point')).exitCode).toBe(0)
    const priorHash = sha(readFileSync(fixture.baseline))
    fixture.write((text) => text.replace('GlobalOne: string', 'GlobalOne: number').replace('name: string } }', "name: string; combo: { required: string } & { other: string }; tuple: [{ child: 'a' | 'b' }]; record: Record<string, { child: 'a' | 'b' }>; arrays: { left: string }[] | { right: string }[] } }"))
    const event = 'sdk:event:state/m.room.name/field/'
    const fieldIds = ['tuple/0/child', 'record/%5Bkey%5D/child', 'arrays/%5B%5D/left', 'arrays/%5B%5D/right']
    const values = fieldIds.slice(0, 2).map((id) => event + id + '/value/%22b%22')
    const changed = await fixture.cli('diff', '--strict')
    expect(changed.exitCode).toBe(1)
    expect(changed.report.issues).toEqual(expect.arrayContaining([
        ...values.map((id) => expect.objectContaining({ code: 'PILOT_PENDING', id })),
        expect.objectContaining({ code: 'SOURCE_CHANGED', id: global }),
    ]))
    const extracted = fixture.extract().base.entries
    expect(extracted.filter(({ id }) => fieldIds.some((path) => id === event + path))).toHaveLength(fieldIds.length)
    expect(extracted.find(({ id }) => id === event + 'combo/required').optional).toBe(false)
    expect(sha(readFileSync(fixture.baseline))).toBe(priorHash)
    const mapped = fixture.classify()
    mapped.capabilities[0].sourceIds.push(global, ...values)
    for (const id of [global, ...values]) mapped.dispositions[id] = { status: 'mapped', capabilityIds: ['room.name'] }
    fixture.writeInput(mapped)
    const review = await fixture.cli('review-baseline', '--reason', 'Review the nested fixture options and updated global source')
    expect(review.exitCode).toBe(0)
    const recovered = await fixture.cli('diff', '--strict')
    expect(recovered).toMatchObject({ exitCode: 0, report: { issues: [], changes: [] } })
    expect(sha(readFileSync(baselineFile))).toBe(formalHash)
    output('challenge-sdk.json', { detected: changed.report.issues, exitCode: changed.exitCode, reviewed: review.exitCode, recovered: recovered.exitCode, formalHash })
}, 45_000)

test('IA-03 different macOS temp paths, source placement and locale keep generated fixture bytes canonical', async () => {
    const a = provisionFixture()
    const b = provisionFixture({ mutate: (source) => "\n\n" + source.replace('readonly next?: Recursive; label: string', 'label: string; readonly next?: Recursive') })
    // The physical declaration hashes include source bytes and must change after a declaration edit.
    expect(a.extract().metadata.declarationFingerprint).not.toBe(b.extract().metadata.declarationFingerprint)
    expect(a.extract().base).toEqual(b.extract().base)
    b.write((source) => source)
    for (const [fixture, locale] of [[a, 'C'], [b, 'en_US.UTF-8']]) {
        const { runCommand } = await import('../accept.mjs')
        const result = await runCommand(process.execPath, [
            join(root, 'scripts/mcr/cli.mjs'), 'generate', '--workspace', fixture.workspace, '--settings', fixture.settingsFile, '--scope', fixture.scopeFile, '--generated', fixture.generated,
        ], { cwd: fixture.workspace, env: { LANG: locale, LC_ALL: locale } })
        expect({ code: result.exitCode, output: result.exitCode === 0 ? undefined : result.output }).toEqual({ code: 0 })
    }
    const files = ['sdk-base.json', 'sdk-metadata.json', 'sdk-diagnostics.json', 'pilot-sources.json']
    for (const file of files) expect(readFileSync(join(a.generated, file))).toEqual(readFileSync(join(b.generated, file)))
    output('challenge-determinism.json', { files: files.map((file) => ({ file, hash: sha(readFileSync(join(a.generated, file))) })), locales: ['C', 'en_US.UTF-8'] })
})

test('IA-04 A3/A4 public writes obey policy, permission, version, and target-specific evidence', () => {
    const space = create({ target: 'space', permissions: { 'create.space': 'yes' }, confirmations: { 'room.encryption': 'yes' }, serverFeatures: { encryption: 'yes' } })
    for (const draft of [{ encrypted: true }, { historyVisibility: 'world_readable' }, { direct: false }]) {
        expect(() => compileRoomDraft(draft, space)).toThrow('SURFACE_HIDDEN')
        expect(execute('room.name', 'Space', space, draft)).toEqual({ kind: 'rejected', reasons: ['SURFACE_HIDDEN'] })
    }
    for (const type of ['m.room.pinned_events', 'm.room.retention', 'org.matrix.msc1763.retention', 'm.room.third_party_invite']) {
        expect(() => compileRoomDraft({ state: [{ type, state_key: '', content: {} }] }, create())).toThrow('RAW_STATE_REJECTED')
    }
    const denied = smallInput()
    denied.allow = []
    delete denied.allowReasons['room.name']
    denied.deny['room.name'] = 'No write in this fixture'
    expect(simulateOperation(new Registry(denied), { surfaceId: 'room.create', capabilityId: 'room.name', context: create() }, 'x')).toEqual({ kind: 'rejected', reasons: ['PRODUCT_EXCLUDED'] })
    const risk = context({ permissions: { 'moderation.serverAcl': 'unknown' }, serverFeatures: { serverAcl: 'yes' }, confirmations: { 'moderation.serverAcl': 'yes' } })
    const acl = { allow: ['matrix.test'], deny: ['*.other.test'], allowIpLiterals: false }
    const before = structuredClone(acl)
    expect(execute('moderation.serverAcl', acl, risk)).toEqual({ kind: 'rejected', reasons: ['PERMISSION:moderation.serverAcl_UNKNOWN'] })
    expect(acl).toEqual(before)
    const restricted = { value: 'restricted', allow: ['!parent'] }
    expect(execute('room.joinRules', restricted, context({ roomVersion: '4000', permissions: { 'room.joinRules': 'yes' } }))).toEqual({ kind: 'rejected', reasons: ['INVALID_VALUE'] })
    const inherited = context({ permissions: Object.create({ 'room.name': 'yes' }) })
    expect(execute('room.name', 'No', inherited)).toEqual({ kind: 'rejected', reasons: ['INVALID_CONTEXT'] })
    expect(execute('room.name', 'No', context({ membership: 'unknown', permissions: { 'room.name': 'yes' } })).reasons).toEqual(['MEMBERSHIP_UNKNOWN'])
    expect(execute('room.name', 'No', context({ roomId: '!', permissions: { 'room.name': 'yes' } })).reasons).toEqual(['ROOM_ID_REQUIRED'])
    const parent = { roomId: '!other', via: ['matrix.test'] }
    const hierarchy = create({ serverFeatures: { spaces: 'yes' }, permissions: { 'create.room': 'yes', 'hierarchy.linkParent': 'yes', 'hierarchy.linkParent:!allowed': 'yes' } })
    expect(execute('space.parent', parent, hierarchy)).toEqual({ kind: 'rejected', reasons: ['PERMISSION:hierarchy.linkParent:!other_UNKNOWN'] })
    expect(() => compileRoomDraft({ parent }, hierarchy)).toThrow('PERMISSION:hierarchy.linkParent:!other_UNKNOWN')
    expect(execute('space.parent', { ...parent, roomId: '!allowed' }, hierarchy)).toMatchObject({ kind: 'post-create-intent', state: { type: 'm.space.parent', state_key: '!allowed' } })
    expect(execute('room.version', '12', context()).reasons).toEqual(['READONLY'])
    for (const id of ['room.avatar.upload', 'membership.inviteThirdParty', 'room.retention', 'room.pinnedEvents', 'room.report']) {
        expect(execute(id, 'unused', context()).reasons).toContain('NO_IMPLEMENTATION')
    }
})

test('IA-05 creation alias, explicit version and invalid structured values are checked before any mock output', () => {
    const draft = { alias: 'local', version: '12' }
    const ctx = create({ serverFeatures: { 'roomVersion:12': 'yes' } })
    const { payload } = compileRoomDraft(draft, ctx)
    expect(() => simulateCreationState(payload)).toThrow('ALIAS_SERVER_REQUIRED')
    expect(simulateCreationState(payload, 'matrix.test')).toContainEqual({ type: 'm.room.canonical_alias', state_key: '', content: { alias: '#local:matrix.test' } })
    const allowed = execute('room.joinRules', { value: 'restricted', allow: ['!parent'] }, ctx, draft)
    expect(allowed).toMatchObject({ kind: 'draft-patch', next: { payload: { room_version: '12', initial_state: [{ content: { join_rule: 'restricted' } }] } } })
    for (const [invalid, error] of [[{ alias: 42 }, 'INVALID_DRAFT_VALUE'], [{ version: '' }, 'UNSUPPORTED_ROOM_VERSION'], [{ invite: Array(1) }, 'INVALID_DRAFT_VALUE'], [{ powerLevels: 0 }, 'POWER_LEVELS_REJECTED'], [{ serverAcl: false }, 'ACL_REJECTED'], [{ joinRules: '' }, 'INVALID_JOIN_RULE']]) {
        expect(() => compileRoomDraft(invalid, ctx)).toThrow(error)
    }
})

test('IA-06 A5 test-evidence verifier rejects omissions, inconsistent counts, skipped tests and low coverage', () => {
    const ids = requiredTestIds
    const assertions = ids.map((id) => ({ fullName: id, status: 'passed' }))
    const report = { success: true, numTotalTests: ids.length, numPassedTests: ids.length, numFailedTests: 0, numPendingTests: 0, numTodoTests: 0, testResults: [{ assertionResults: assertions }] }
    const summary = (total, covered) => Object.fromEntries(Object.keys(coverageThresholds).map((key) => [key, { total, covered, pct: 100 * covered / total }]))
    const coverage = { total: summary(40, 0), ...Object.fromEntries(coverageFiles.map((file) => [join(root, file), summary(10, 0)])) }
    const check = (vitest, coverage) => verifyTestEvidence({ tests: testResults(vitest), applicationTests: testResults(report), coverage, mutationTests: [], workspace: root })
    const reduced = { ...report, numTotalTests: ids.length - 1, numPassedTests: ids.length - 1, testResults: [{ assertionResults: assertions.slice(1) }] }
    const skipped = { ...report, numPassedTests: ids.length - 1, numPendingTests: 1, testResults: [{ assertionResults: [{ ...assertions[0], status: 'pending' }, ...assertions.slice(1)] }] }
    expect(check(reduced, coverage)).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'MISSING_TEST_EVIDENCE', id: 'EX-01' }), expect.objectContaining({ code: 'COVERAGE_THRESHOLD', id: 'branches' })]))
    for (const tampered of [skipped, { ...report, numPassedTests: 0 }, { ...report, success: false }, {}, null]) {
        expect(check(tampered, {})).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'TEST_RESULTS', id: 'mcr' }), expect.objectContaining({ code: 'COVERAGE_REPORT' })]))
    }
})

test('IA-07 strict diff pins the project protocol and the reviewed four-Surface minimum', () => {
    const inventory = extract()
    const input = projectInput(inventory)
    const baseline = readJson(baselineFile)
    const record = input.sources.find(({ id }) => id === 'spec:room/create')
    record.refs[0].version = 'v1.15'
    record.signatureHash = fingerprint({ modified: record })
    const requirements = structuredClone(pilotRequirements)
    delete requirements.requirements['room.name']
    const drift = compareBaseline(inventory, baseline, input, undefined, scope, requirements)
    expect(drift.issues).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: 'SOURCE_CHANGED', id: record.id }),
        expect.objectContaining({ code: 'PILOT_REQUIREMENTS_DRIFT', id: 'requirements' }),
    ]))
})

test('IA-08 malformed run artifacts and contradictory child output persist FAIL in a unique run directory', async () => {
    const outputDir = temp()
    const run = () => accept({ outputDir, executor: async (_command, args) => {
        const reportPath = args.find((arg) => arg.endsWith('-tests.json'))
        if (reportPath) writeFileSync(reportPath, '{}')
        return { exitCode: 0, durationMs: 0, output: args.includes('boundary') ? '{"issues":[{"code":"FORCED_FAILURE","id":"boundary"}]}' : '{"issues":[]}' }
    } })
    expect(await run()).toBe(1)
    const first = readJson(join(outputDir, 'acceptance.json'))
    expect(await run()).toBe(1)
    const second = readJson(join(outputDir, 'acceptance.json'))
    expect(first.result).toBe('FAIL')
    expect(second.result).toBe('FAIL')
    expect(second.gates).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: 'runtime-boundary', status: 'FAIL', exitCode: 0 }),
        expect.objectContaining({ id: 'test-evidence', status: 'FAIL' }),
    ]))
    const firstDir = dirname(first.gates.find(({ id }) => id === 'mcr-tests').command.split(' --outputFile ')[1].split(' ')[0])
    const secondDir = dirname(second.gates.find(({ id }) => id === 'mcr-tests').command.split(' --outputFile ')[1].split(' ')[0])
    expect(firstDir).not.toBe(secondDir)
    expect(readJson(join(firstDir, 'acceptance.json')).result).toBe('FAIL')
    await expect(accept({ outputDir: join(firstDir, 'acceptance.json') })).rejects.toThrow(/EEXIST|ENOTDIR/)
})
