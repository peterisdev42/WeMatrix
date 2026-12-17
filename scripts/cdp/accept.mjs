import { release } from 'node:os'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { runCommand } from '../mcr/accept.mjs'
import { worktreeFingerprint } from '../mcr/worktree-fingerprint.mjs'
import { summarizeStateAssertions } from './state-run-evidence.mjs'
import { checkBrowser, playwrightCases } from '../mcr-ui/evidence.mjs'

const artifacts = resolve('artifacts/cdp/acceptance')
mkdirSync(artifacts, { recursive: true })
const started = new Date().toISOString()
const directory = mkdtempSync(join(artifacts, started.replaceAll(':', '-') + '-'))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const commit = git('rev-parse', 'HEAD')
const requestedBase = process.env.CDP_ACCEPTANCE_BASE_SHA
if (requestedBase && !/^[0-9a-f]{40}$/u.test(requestedBase)) throw new Error('CDP_ACCEPTANCE_BASE_SHA must be a full commit SHA')
const base = git('rev-parse', '--verify', (requestedBase || 'HEAD^') + '^{commit}')
const installed = JSON.parse(readFileSync('node_modules/tdesign-mobile-vue/package.json', 'utf8')).version
const runUrl = process.env.GITHUB_ACTIONS === 'true' ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : undefined
const artifactName = runUrl ? `cdp-acceptance-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}` : undefined
const before = worktreeFingerprint(process.cwd(), commit)
const tests = {}
const evidence = {}
const required = {
    G0: ['native-api', 'tdesign-mode-type'],
    G1: ['architecture-contract', 'catalog', 'cdp-unit', 'evidence-tools'],
    G2: ['architecture-contract', 'build', 'cdp-unit'],
    G3: ['cdp-playground-e2e-discovery', 'cdp-playground-e2e'],
    G4: ['cdp-settings-e2e-discovery', 'cdp-settings-e2e'],
    G5: [
        'architecture-contract', 'catalog', 'type-check', 'build', 'cdp-unit', 'cdp-unit-coverage',
        'cdp-playground-e2e-discovery', 'cdp-playground-e2e', 'cdp-settings-e2e-discovery', 'cdp-settings-e2e',
        'application-unit', 'application-e2e-discovery', 'application-e2e', 'mcr-unit', 'mcr-ui-unit', 'mcr-ui-e2e',
        'mcr-ia-accept', 'mcr-widget-accept', 'mcr-ui-accept', 'state-assertions', 'evidence-tools',
    ],
}
const plannedGates = Object.keys(required)
const reportFile = join(directory, 'report.json')
let result = 'CDP_ACCEPTANCE_NOT_RUN'
let finished = false

function json(path) {
    try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return undefined }
}
function write() {
    const after = worktreeFingerprint(process.cwd(), commit)
    const failed = Object.values(tests).some((test) => test.status === 'FAIL')
    const blocked = Object.values(tests).some((test) => test.status === 'BLOCKED')
    const gates = Object.fromEntries(plannedGates.map((gate) => {
        const items = ['environment', ...required[gate]].map((id) => tests[id]?.status ?? 'NOT_RUN')
        const status = items.includes('BLOCKED') ? 'BLOCKED' :
            items.includes('FAIL') ? 'FAIL' :
            items.some((status) => status !== 'PASS') ? 'NOT_RUN' : 'PASS'
        return [gate, status]
    }))
    if (after !== before || git('rev-parse', 'HEAD') !== commit) gates.G5 = 'FAIL'
    result = !finished ? 'CDP_ACCEPTANCE_NOT_RUN' : blocked ? 'CDP_ACCEPTANCE_NOT_RUN' : failed || gates.G5 === 'FAIL' ? 'CDP_ACCEPTANCE_FAIL' :
        Object.values(gates).every((status) => status === 'PASS') ? 'CDP_ACCEPTANCE_PASS' : 'CDP_ACCEPTANCE_NOT_RUN'
    writeFileSync(reportFile, JSON.stringify({ result, started, updated: new Date().toISOString(), base, commit, testedSha: commit, finalSha: git('rev-parse', 'HEAD'), before, after,
        run: { local: !runUrl, url: runUrl, artifactName, publication: runUrl ? 'awaiting-workflow-upload-and-download' : 'local-only' },
        tdesign: installed, release: process.platform === 'darwin' ? release() : undefined, platform: process.platform, arch: process.arch, node: process.version, gates, tests, evidence }, null, 2) + '\n')
}

async function run(id, args, gates, { timeoutMs = 240_000, env = {}, command = 'npm' } = {}) {
    const log = join(directory, id + '.log')
    tests[id] = { status: 'NOT_RUN', gates, command, args, log: relative(directory, log) }
    write()
    const outcome = await runCommand(command, args, { timeoutMs, env: { CI: 'true', PLAYWRIGHT_HTML_OPEN: 'never', ...env } })
    writeFileSync(log, outcome.output)
    const infra = outcome.exception || outcome.timedOut || /Executable doesn't exist|EPERM|EADDRINUSE|Failed to launch the browser/.test(outcome.output)
    Object.assign(tests[id], { status: outcome.exitCode === 0 ? 'PASS' : infra ? 'BLOCKED' : 'FAIL', exitCode: outcome.exitCode, durationMs: outcome.durationMs })
    const counts = /Tests\s+(\d+) passed(?:\s*\|\s*(\d+) failed)?/u.exec(outcome.output)
    if (counts) tests[id].counts = { passed: Number(counts[1]), failed: Number(counts[2] ?? 0) }
    console.log(tests[id].status.padEnd(8), id, outcome.exitCode, tests[id].log)
    write()
    return outcome
}

async function browser(id, script, gates, files = []) {
    const listed = join(directory, id + '-list.json')
    const executed = join(directory, id + '-run.json')
    const output = join(directory, id + '-attachments')
    await run(id + '-discovery', ['run', script, '--', ...files, '--list', '--project=chromium', '--reporter=json'], gates, { env: { PLAYWRIGHT_JSON_OUTPUT_FILE: listed } })
    const outcome = await run(id, ['run', script, '--', ...files, '--project=chromium', '--retries=0', '--workers=4', '--reporter=json', '--output=' + output], gates, {
        env: { PLAYWRIGHT_JSON_OUTPUT_FILE: executed }, timeoutMs: 480_000,
    })
    const measured = checkBrowser(json(executed), ['chromium'], { listed: playwrightCases(json(listed)) })
    evidence[id] = { discovered: playwrightCases(json(listed)).length, executed: measured.cases.length, errors: measured.errors, attachments: relative(directory, output) }
    if (outcome.exitCode === 0 && measured.errors.length) tests[id].status = 'FAIL'
    write()
}

if (process.platform !== 'darwin') {
    tests.environment = { gates: plannedGates, status: 'BLOCKED', reason: 'CDP acceptance requires macOS' }
} else {
    tests.environment = { gates: plannedGates, status: 'PASS' }
    await run('evidence-tools', ['--test', 'scripts/cdp/evidence.test.mjs'], ['G1', 'G5'], { command: process.execPath })
    await run('native-api', ['docs/cdp/evidence/probe-native.mjs'], ['G0'], { command: process.execPath })
    await run('tdesign-mode-type', ['exec', '--', 'tsc', '--ignoreConfig', '--strict', '--noEmit', '--skipLibCheck', '--module', 'esnext', '--moduleResolution', 'bundler', 'docs/cdp/evidence/probe-approved-time-mode.ts'], ['G0'])
    await run('architecture-contract', ['run', 'cdp:check'], ['G1', 'G2', 'G5'])
    await run('catalog', ['run', 'cdp:docs:check'], ['G1', 'G5'], { env: { CDP_STATE_PLAN_PATH: join(directory, 'state-plan.json') } })
    await run('type-check', ['run', 'type-check'], ['G5'])
    await run('build', ['run', 'build'], ['G2', 'G5'])
    await run('cdp-unit', ['run', 'cdp:test', '--', '--reporter=default', '--reporter=json', '--outputFile=' + join(directory, 'cdp-unit-run.json')], ['G1', 'G2', 'G5'])
    await run('cdp-unit-coverage', [
        'run', 'cdp:test', '--', '--coverage',
        '--coverage.include=src/cdp/**/*.{ts,vue}', '--coverage.exclude=src/cdp/pages/**', '--coverage.exclude=src/cdp/__tests__/**',
        '--coverage.thresholds.statements=90', '--coverage.thresholds.lines=90', '--coverage.thresholds.functions=90', '--coverage.thresholds.branches=85',
        '--coverage.reporter=text', '--coverage.reporter=json-summary', '--coverage.reportsDirectory=' + join(directory, 'coverage'),
    ], ['G5'])
    evidence.coverage = json(join(directory, 'coverage', 'coverage-summary.json'))?.total ?? null
    await browser('cdp-playground-e2e', 'cdp:e2e', ['G3', 'G5'], ['cdp-playground.spec.ts'])
    await browser('cdp-settings-e2e', 'cdp:e2e', ['G4', 'G5'], ['cdp-settings.spec.ts'])
    await run('application-unit', ['run', 'test:unit', '--', '--run'], ['G5'])
    await browser('application-e2e', 'test:e2e', ['G5'])
    await run('mcr-unit', ['run', 'mcr:test'], ['G5'])
    await run('mcr-ui-unit', ['run', 'mcr-ui:test'], ['G5'])
    await run('mcr-ui-e2e', ['run', 'mcr-ui:e2e', '--', '--project=chromium'], ['G5'], { timeoutMs: 480_000, env: { MCR_UI_PLAYWRIGHT_REPORT: join(directory, 'mcr-ui-browser.json') } })

    evidence.stateAssertions = summarizeStateAssertions(directory)
    tests['state-assertions'] = { status: evidence.stateAssertions.status, gates: ['G5'] }
    console.log(tests['state-assertions'].status, 'state-assertions', evidence.stateAssertions.missing.length, 'missing')
    write()

    // The IA entry point runs the original Widget and UI acceptance scripts as
    // mandatory children. Preserve and verify those actual command records.
    const ia = await run('mcr-ia-accept', ['run', 'mcr-ia:accept'], ['G5'], { timeoutMs: 2_100_000 })
    const output = /^MCR_IA_MEMBER_MANAGEMENT_\S+\s*\n([^\n]+)/mu.exec(ia.output)?.[1]?.trim()
    const parent = output && json(join(output, 'result.json'))
    const widgetChild = parent?.children?.[0]?.path
    const widget = widgetChild && json(widgetChild)
    const uiChild = widget?.children?.find(({ type }) => type === 'mcr-ui')?.path
    const ui = uiChild && json(join(uiChild, 'acceptance.json'))
    for (const [id, path, status] of [
        ['mcr-widget-accept', widgetChild, widget?.status],
        ['mcr-ui-accept', uiChild, ui?.result],
    ]) {
        tests[id] = { status: !path ? 'NOT_RUN' : status?.endsWith('PASS') ? 'PASS' : status?.endsWith('BLOCKED') ? 'BLOCKED' : 'FAIL', artifact: path, gates: ['G5'] }
    }
}
finished = true
write()
if (process.env.GITHUB_OUTPUT) {
    const { appendFileSync } = await import('node:fs')
    appendFileSync(process.env.GITHUB_OUTPUT, `directory=${relative(process.cwd(), directory)}\n`)
}
console.log(result)
console.log(reportFile)
process.exitCode = result === 'CDP_ACCEPTANCE_PASS' ? 0 : 1
