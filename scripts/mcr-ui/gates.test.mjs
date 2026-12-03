// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { Registry, createPilotRegistry, pilotInput } from '../../src/mcr/index.ts'
import { consumerIssues, verifyBoundary } from '../mcr/boundary.mjs'
import { runCommand } from '../mcr/accept.mjs'
import { buildAudit } from './audit.mjs'
import { checkBrowser, checkCoverage, checkTestIds, requiredIds, vitestCases } from './evidence.mjs'

function record(id, input, result) {
    if (!process.env.MCR_UI_MUTATION_LOG) return
    appendFileSync(process.env.MCR_UI_MUTATION_LOG, JSON.stringify({ id, runId: process.env.MCR_UI_RUN_ID, input, result, measuredAt: new Date().toISOString() }) + '\n')
}

test('MU-08 truncated minimum semantics and a false matrix count are rejected', () => {
    const original = createPilotRegistry()
    const input = pilotInput(original.listSources())
    const mutant = new Registry({ ...input, surfaces: input.surfaces.map((surface) => ({ ...surface, entries: surface.entries.filter(({ capabilityId }) => capabilityId !== 'room.name') })) })
    const first = buildAudit(mutant)
    const reduced = buildAudit(original, { 'room.name': 'VVVV' })
    expect(first.issues).toContainEqual(expect.objectContaining({ code: 'SURFACE_SIZE' }))
    expect(reduced.issues).toContainEqual(expect.objectContaining({ code: 'MATRIX_SIZE' }))
    expect(reduced.issues).toContainEqual(expect.objectContaining({ code: 'MISSING_BASELINE_CAPABILITY' }))
    expect(buildAudit(original).issues).toEqual([])
    record('MU-08', { removed: 'room.name', suppliedOracleCount: 1 }, { issueCodes: [...new Set([...first.issues, ...reduced.issues].map(({ code }) => code))], restored: true })
})

test('AD-12 MU-09 full Base, parser and direct SDK imports trip the migrated legacy boundary', () => {
    const variants = [
        ["import full from '@/mcr/generated/sdk-base.json'", 'CONSUMER_MCR_ENTRY'],
        ["import parser from 'typescript'", 'CONSUMER_RUNTIME_TOOL'],
        ["import { createClient } from 'matrix-js-sdk'", 'CONSUMER_SERVICE_BOUNDARY'],
    ]
    const results = variants.map(([source, code]) => {
        const issues = consumerIssues('mcr-ui/adapter.ts', source)
        expect(issues).toContainEqual(expect.objectContaining({ code }))
        return { source, code }
    })
    expect(verifyBoundary()).toEqual([])
    record('MU-09', variants, { results, restored: true })
})

test('MU-11 evidence rejects missing IDs, skipped tests, empty coverage, omitted browser projects, and optimistic totals', () => {
    const source = requiredIds.filter((id) => id !== 'AD-01').map((id) => ({ fullName: id, status: id === 'AD-02' ? 'skipped' : 'passed' }))
    const unit = vitestCases({ testResults: [{ name: 'mutation fixture', assertionResults: source }], success: true, numPassedTests: requiredIds.length })
    const cases = checkTestIds(unit, [], [])
    expect(cases.errors).toContain('Missing verified mandatory scenario AD-01')
    expect(cases.errors).toContain('Vitest case did not pass: AD-02')
    const coverage = checkCoverage({}, { total: { lines: { pct: 100 } } }, '.')
    expect(coverage.errors.length).toBeGreaterThan(0)
    const report = { stats: { expected: 20 }, suites: [{ specs: [{ title: 'fixture', tests: [{ projectName: 'chromium', status: 'expected', expectedStatus: 'passed', results: [{ status: 'passed' }] }] }] }] }
    const browser = checkBrowser(report, ['chromium', 'webkit'], { listed: [{ title: 'fixture', project: 'webkit' }] })
    expect(browser.errors).toContain('No passed browser case for webkit')
    expect(browser.errors.some((error) => error.startsWith('Missing discovered'))).toBe(true)
    record('MU-11', { testExit: 0, removed: 'AD-01', skipped: 'AD-02', emptyCoverage: true, removedBrowser: 'webkit' }, { issues: [...cases.errors, ...coverage.errors, ...browser.errors] })
})

test('MU-12 command timeout and spawn errors finish without success and a restored command succeeds', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'matrix-ui-gate-mutation-'))
    try {
        const absent = await runCommand(join(dir, 'missing-executable'), [])
        expect(absent.exitCode).not.toBe(0)
        expect(absent.exception).toContain('ENOENT')
        const timeout = await runCommand(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { timeoutMs: 40 })
        expect(timeout.exitCode).toBe(124)
        expect(timeout.timedOut).toBe(true)
        const blockedReport = join(dir, 'report')
        writeFileSync(blockedReport, 'not a directory')
        const old = readFileSync(blockedReport, 'utf8')
        expect(() => writeFileSync(join(blockedReport, 'acceptance.json'), 'PASS')).toThrow(/ENOTDIR/)
        expect(readFileSync(blockedReport, 'utf8')).toBe(old)
        expect(existsSync(join(blockedReport, 'acceptance.json'))).toBe(false)
        const recovered = await runCommand(process.execPath, ['-e', 'console.log("recovered")'])
        expect(recovered.exitCode).toBe(0)
        expect(recovered.output.trim()).toBe('recovered')
        record('MU-12', { timeoutMs: 40, missingExecutable: true, blockedReportPath: true }, { missingExit: absent.exitCode, timeoutExit: timeout.exitCode, recoveredExit: recovered.exitCode, restored: true })
    } finally {
        rmSync(dir, { recursive: true, force: true })
    }
})
