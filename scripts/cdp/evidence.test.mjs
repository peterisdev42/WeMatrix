import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { summarizeStateAssertions } from './state-run-evidence.mjs'

test('matches exact executed state assertions and keeps absent and failed cases blocked', (t) => {
    const directory = mkdtempSync(join(tmpdir(), 'cdp-state-run-'))
    t.after(() => rmSync(directory, { recursive: true, force: true }))
    const fixture = (path, data) => writeFileSync(join(directory, path), JSON.stringify(data))
    fixture('state-plan.json', {
        linked: [
            { id: 'passing', kind: 'text', assertion: { file: 'src/check.spec.ts', title: 'checks $kind', parameter: '$kind' } },
            { id: 'failed', kind: 'text', assertion: { file: 'e2e/cdp-playground.spec.ts', title: 'checks failure' } },
            { id: 'absent', kind: 'text', assertion: { file: 'e2e/cdp-playground.spec.ts', title: 'checks other' } },
        ],
        blocked: [{ id: 'unmapped', blocked: 'Missing scenario assertion' }],
    })
    fixture('cdp-unit-run.json', { testResults: [{ name: '/workspace/src/check.spec.ts', assertionResults: [{ title: "checks 'text'", status: 'passed' }] }] })
    fixture('cdp-playground-e2e-run.json', { suites: [{ specs: [{ file: 'cdp-playground.spec.ts', title: 'checks failure', tests: [{ status: 'unexpected', results: [{ status: 'failed' }] }] }] }] })
    const result = summarizeStateAssertions(directory)
    assert.equal(result.status, 'BLOCKED')
    assert.equal(result.required, 4)
    assert.deepEqual(result.passing.map(({ id }) => id), ['passing'])
    assert.deepEqual(result.missing.map(({ id }) => id), ['unmapped', 'failed', 'absent'])
})

test('bundles selected evidence and excludes environment dumps and traces', (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'cdp-publish-'))
    t.after(() => rmSync(cwd, { recursive: true, force: true }))
    const run = 'artifacts/cdp/acceptance/sample'
    const target = 'artifacts/cdp/publication'
    mkdirSync(join(cwd, run), { recursive: true })
    writeFileSync(join(cwd, run, 'report.json'), JSON.stringify({ tests: {}, evidence: {} }))
    writeFileSync(join(cwd, run, 'build.log'), 'Built in ' + realpathSync(cwd) + '/build')
    writeFileSync(join(cwd, run, 'environment.json'), '{}')
    writeFileSync(join(cwd, run, 'trace.zip'), 'storage state')
    const script = fileURLToPath(new URL('./bundle-evidence.mjs', import.meta.url))
    execFileSync(process.execPath, [script, run, target], { cwd })
    const manifest = readFileSync(join(cwd, target, 'SHA256SUMS'), 'utf8')
    assert.match(manifest, /build\.log/)
    assert.match(manifest, /report\.json/)
    assert.doesNotMatch(manifest, /environment|trace/)
    assert.equal(readFileSync(join(cwd, target, 'build.log'), 'utf8'), 'Built in <workspace>/build')
    writeFileSync(join(cwd, run, 'build.log'), ['authorization:', ' Bearer ', 'test-secret'].join(''))
    assert.throws(() => execFileSync(process.execPath, [script, run, 'artifacts/cdp/rejected'], { cwd, stdio: 'pipe' }), /Sensitive content/)
})
