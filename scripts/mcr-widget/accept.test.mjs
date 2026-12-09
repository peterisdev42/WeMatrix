import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { freshJson, verifyCore, verifyRun, verifyWidgetGraph } from './evidence.mjs'
import { worktreeFingerprint } from '../mcr/worktree-fingerprint.mjs'
import { checkCoverage, criticalFiles, thresholds } from '../mcr-ui/evidence.mjs'

const dir = mkdtempSync(join(tmpdir(), 'mcr-widget-verifier-'))
process.on('exit', () => rmSync(dir, { recursive: true, force: true }))

test('WV-14 fresh child report must carry the current SHA, source fingerprint and command logs', () => {
    const context = { commit: 'same-sha', input: 'same-source' }
    const report = {
        commit: context.commit,
        before: context.input,
        after: context.input,
        result: 'UI_INTEGRATION_PASS',
        stages: Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`G${index}`, { status: 'PASS', commands: [{ name: 'raw-command', exitCode: 0, durationMs: 1 }] }])),
    }
    assert.throws(() => verifyRun(report, context, dir), /raw log/)
    writeFileSync(join(dir, 'raw-command.log'), 'executed\n')
    assert.doesNotThrow(() => verifyRun(report, context, dir))
    assert.throws(() => verifyRun({ ...report, commit: 'old-sha' }, context, dir), /fingerprint/)
    assert.throws(() => verifyRun({ ...report, after: 'different-source' }, context, dir), /fingerprint/)
    const failure = structuredClone(report)
    failure.stages.G0.commands[0].exitCode = 1
    assert.throws(() => verifyRun(failure, context, dir), /command result/)
})

test('WV-14 missing, empty and stale JSON cannot be used as proof', () => {
    const path = join(dir, 'raw.json')
    assert.throws(() => freshJson(path, 0), /Missing, empty or stale/)
    writeFileSync(path, '')
    assert.throws(() => freshJson(path, 0), /Missing, empty or stale/)
    writeFileSync(path, '{}')
    assert.deepEqual(freshJson(path, 0), {})
    assert.throws(() => freshJson(path, Date.now() + 1000), /Missing, empty or stale/)
})

test('WV-14 duplicate or missing gate and mutation identities are rejected', () => {
    const report = { result: 'PASS', gates: Array.from({ length: 14 }, (_, index) => ({ id: index, status: 'PASS', exitCode: 0, log: 'raw-command.log' })), mutationTests: Array.from({ length: 20 }, (_, index) => ({ id: index, expectation: 'FAIL', exitCode: 1, diagnostics: ['rejected'] })) }
    writeFileSync(join(dir, 'raw-command.log'), 'executed\n')
    assert.doesNotThrow(() => verifyCore(report, dir))
    assert.throws(() => verifyCore({ ...report, gates: report.gates.slice(1) }, dir), /14 original/)
    report.mutationTests[0].id = 1
    assert.throws(() => verifyCore(report, dir), /20 independent/)
})

test('WV-14 relative and transitive production graph leaks are rejected', () => {
    const src = `${dir}/src/`
    const core = ['mcr-ui/widget-adapter.ts', 'mcr-ui/widget-codecs.ts', 'widgets/CellWidget.vue', 'widgets/CellWidgetEditor.vue']
    const graph = [{ id: src + 'components/mcr/McrSurface.vue', isIncluded: true, importedIds: core.map((item) => src + item) }, ...core.map((item) => ({ id: src + item, importedIds: [], isIncluded: true }))]
    assert.doesNotThrow(() => verifyWidgetGraph(graph, dir))
    graph[3].importedIds.push(src + 'components/bridge.ts')
    graph.push({ id: src + 'components/bridge.ts', isIncluded: true, importedIds: [src + 'stores/matrix.ts'] })
    assert.throws(() => verifyWidgetGraph(graph, dir), /Forbidden reachable/)
})

test('WV-14 raw coverage cannot pass after its counts fall below the original threshold', () => {
    const raw = {}
    const summary = { total: {} }
    const measurements = Object.fromEntries(Object.keys(thresholds).map((key) => [key, { covered: 1, total: 1 }]))
    for (const file of criticalFiles) {
        const path = join(dir, file)
        raw[path] = { s: { 0: 1 }, f: { 0: 1 }, b: { 0: [1] }, statementMap: { 0: { start: { line: 1 } } } }
        summary[path] = structuredClone(measurements)
    }
    for (const key of Object.keys(thresholds)) summary.total[key] = { covered: criticalFiles.length, total: criticalFiles.length }
    assert.deepEqual(checkCoverage(raw, summary, dir).errors, [])
    raw[join(dir, criticalFiles[0])].b[0][0] = 0
    assert.match(checkCoverage(raw, summary, dir).errors.join('\n'), /Unverifiable branches coverage/)
    summary[join(dir, criticalFiles[0])].branches.covered = 0
    assert.match(checkCoverage(raw, summary, dir).errors.join('\n'), /below 85%/)
})

test('WV-14 the shared worktree fingerprint rejects raw Git output and binds the tree to the normalized SHA', () => {
    const workspace = process.cwd()
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: workspace, encoding: 'utf8' })
    const measured = worktreeFingerprint(workspace, sha.trim())
    assert.match(measured, /^[a-f0-9]{64}$/)
    assert.throws(() => worktreeFingerprint(workspace, sha), /normalized Git commit ID/)
    assert.notEqual(worktreeFingerprint(workspace, 'a'.repeat(40)), measured)
})
