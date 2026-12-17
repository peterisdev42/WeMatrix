import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ports from '../mcr-ui/ports.json' with { type: 'json' }
import oracle from '../mcr-ui/spec-matrix.json' with { type: 'json' }
import { acceptanceBranches, acceptanceProjects, integrationBaseline } from '../mcr-ui/acceptance-targets.mjs'
import { runCommand } from '../mcr/accept.mjs'
import { root } from '../mcr/canonical.mjs'
import { worktreeFingerprint, worktreePaths } from '../mcr/worktree-fingerprint.mjs'
import { checkBrowser, playwrightCases, vitestCases } from '../mcr-ui/evidence.mjs'
import { digest, freshJson, requireEvidence, verifyBrowser, verifyCore, verifyRun, verifyWidgetGraph } from './evidence.mjs'

const started = Date.now()
const directory = join(root, 'artifacts/mcr-widget')
mkdirSync(directory, { recursive: true })
const runDir = mkdtempSync(join(directory, new Date(started).toISOString() + '-'))
const gates = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`J0${i + 1}`, { status: 'PASS', issues: [] }]))
const report = { started: new Date(started).toISOString(), gates, commands: [], children: [], status: 'RUNNING' }
const node = process.execPath
const guard = fileURLToPath(new URL('../mcr-ui/network-guard.mjs', import.meta.url))
const env = { CI: '', NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${guard}`.trim(), npm_config_offline: 'true', npm_config_audit: 'false' }
const write = (name, value) => writeFileSync(join(runDir, name), typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n')
const file = (path, name) => freshJson(join(path, name), started)

function git(...args) {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
}

function issue(gate, message, status = 'FAIL') {
    gates[gate].issues.push({ message, status })
    if (gates[gate].status !== 'FAIL') gates[gate].status = status
}
function check(gate, action, status = 'FAIL') {
    try {
        return action()
    } catch (error) {
        issue(gate, error.message, status)
    }
}

async function run(gate, name, command, args, options = {}) {
    const { expectation = 0, cwd = root, timeoutMs = 480_000, extra = {} } = options
    const result = await runCommand(command, args, { cwd, timeoutMs, env: { ...env, ...extra } })
    const log = name + '.log'
    write(log, result.output)
    report.commands.push({ gate, name, command, args, cwd, log, sha256: digest(result.output), exitCode: result.exitCode, durationMs: result.durationMs, timedOut: result.timedOut, signal: result.signal, expectation })
    if (result.exitCode !== expectation || result.exception || result.timedOut) {
        const status = name === 'browsers' || /EPERM|EADDRINUSE|Executable doesn't exist|Could not find profile folder|Failed to launch the browser/.test(result.output) || result.timedOut || result.exception ? 'BLOCKED' : 'FAIL'
        issue(gate, `${name}: exit ${result.exitCode}, expected ${expectation}`, status)
    }
    console.log(`${gate} ${name}: ${result.exitCode} (${result.durationMs}ms)`)
    return result
}

function child(type, output, regex) {
    const path = output.match(regex)?.[1]?.trim()
    requireEvidence(path && relative(directory, path).startsWith('..') && resolve(path).startsWith(join(root, 'artifacts') + '/'), `Missing child path: ${type}`)
    report.children.push({ type, path })
    return path
}

async function mutations() {
    await run('J07', 'verifier-tests', node, ['--test', 'scripts/mcr-widget/accept.test.mjs'])
    const scratch = mkdtempSync(join(tmpdir(), 'wematrix-widget-mutations-'))
    const trials = [
        { id: 'remove-projection', file: 'src/components/mcr/McrSurface.vue', from: ':widget="projectWidget(item.field, presentation, item.label)"', to: ':widget="field"', args: ['scripts/mcr-widget/check-source.mjs'], diagnostic: 'Widget projection' },
        { id: 'old-control', file: 'src/components/mcr/McrValueEditor.vue', from: '<div class="mcr-editor">', to: '<div class="mcr-editor"><t-input />', args: ['scripts/mcr-widget/check-source.mjs'], diagnostic: 'parallel ordinary control' },
        { id: 'relative-widget-dependency', file: 'src/widgets/CellWidget.vue', from: "import { t } from '@/i18n'", to: "import { t } from '@/i18n'\nimport '../stores/matrix'", args: ['scripts/mcr-widget/check-source.mjs'], diagnostic: 'WIDGET_DEPENDENCY' },
        { id: 'ignore-disabled-option', file: 'src/widgets/format.ts', from: 'option.value === token && !option.disabled', to: 'option.value === token', args: ['node_modules/vitest/vitest.mjs', 'run', 'src/widgets/CellWidget.spec.ts', '-t', 'reversible'], diagnostic: 'expected.*undefined' },
        { id: 'bypass-confirmation', file: 'src/mcr-ui/ia/surface-controller.ts', from: 'if (changes.length) {', to: 'if (false && changes.length) {', args: ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.mcr-ui.config.ts', '-t', 'AD-11 UX-05'], diagnostic: 'AD-11 UX-05' },
    ]
    const ledger = []
    try {
        for (const path of worktreePaths(root)) {
            const from = join(root, path)
            if (!existsSync(from) || !statSync(from).isFile()) continue
            const target = join(scratch, path)
            mkdirSync(dirname(target), { recursive: true })
            copyFileSync(from, target)
        }
        symlinkSync(join(root, 'node_modules'), join(scratch, 'node_modules'), 'dir')
        for (const trial of trials) {
            const path = join(scratch, trial.file)
            const original = readFileSync(path, 'utf8')
            if (!original.includes(trial.from)) {
                issue('J07', `Mutation anchor missing: ${trial.id}`)
                continue
            }
            const mutated = original.replace(trial.from, trial.to)
            writeFileSync(path, mutated)
            try {
                const result = await run('J07', trial.id, node, trial.args, { cwd: scratch, expectation: 1, timeoutMs: 60_000 })
                const diagnostic = new RegExp(trial.diagnostic).test(result.output)
                if (!diagnostic) issue('J07', `Mutation did not reach its intended assertion: ${trial.id}`)
                ledger.push({ ...trial, original: digest(original), mutated: digest(mutated), exitCode: result.exitCode, diagnostic })
            } finally {
                writeFileSync(path, original)
                requireEvidence(digest(readFileSync(path)) === digest(original), `Mutation restore hash mismatch: ${trial.id}`)
            }
        }
        await run('J07', 'restored-widget-test', node, ['node_modules/vitest/vitest.mjs', 'run', 'src/widgets/CellWidget.spec.ts'], { cwd: scratch, timeoutMs: 60_000 })
        await run('J07', 'restored-confirmation-test', node, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.mcr-ui.config.ts', '-t', 'AD-11 UX-05'], { cwd: scratch, timeoutMs: 60_000 })
        await run('J07', 'restored-source-audit', node, ['scripts/mcr-widget/check-source.mjs'], { cwd: scratch })
    } finally {
        write('negative-mutations.json', ledger)
        rmSync(scratch, { recursive: true, force: true })
    }
}

try {
    const commit = git('rev-parse', 'HEAD').trim()
    const branch = git('branch', '--show-current').trim()
    const input = worktreeFingerprint(root, commit)
    report.commit = commit
    report.input = input
    const before = git('status', '--short', '--branch')
    write('git-status.txt', before)
    const additions = git('ls-files', '--others', '--exclude-standard', '-z')
        .split('\0')
        .filter(Boolean)
        .map((path) => {
            try {
                return git('diff', '--no-index', '--binary', '--', '/dev/null', path)
            } catch (error) {
                if (error.status === 1 && error.stdout) return error.stdout
                throw error
            }
        })
    write('git-diff.patch', [git('diff', '--binary', integrationBaseline), ...additions].join(''))
    write('environment.json', { branch, commit, input, baseline: git('rev-parse', integrationBaseline).trim(), main: git('rev-parse', 'origin/main').trim(), lockSha256: digest(readFileSync(join(root, 'package-lock.json'))), macOS: execFileSync('sw_vers', { encoding: 'utf8' }).trim(), arch: process.arch, node: process.version, ports: { ...ports, widgets: process.env.WEMATRIX_E2E_PORT ?? 4194 }, phase: 'offline npm and guarded Node network; headless Chromium suites constrain browser traffic to loopback' })
    check('J01', () => requireEvidence(process.platform === 'darwin' && acceptanceBranches.includes(branch), 'Run acceptance on macOS on main or the legacy integration branch'), 'BLOCKED')
    await run('J01', 'npm-version', 'npm', ['--version'])
    const browsers = await run('J01', 'browsers', node, ['scripts/mcr-widget/browser-inventory.mjs'])
    check(
        'J01',
        () => {
            const measured = JSON.parse(browsers.output)
            for (const engine of acceptanceProjects) requireEvidence(measured[engine]?.version, `Missing browser: ${engine}`)
        },
        'BLOCKED',
    )

    await run('J02', 'core-check', 'npm', ['run', 'mcr:check'])
    for (const index of [1, 2]) {
        const result = await run('J02', `core-${index}`, 'npm', ['run', 'mcr:accept'])
        check('J02', () => {
            const path = child(`core-${index}`, result.output, /^MCR (?:PASS|FAIL|BLOCKED): (.+)$/m)
            verifyCore(file(path, 'acceptance.json'), path)
            if (index === 2) requireEvidence(path !== report.children.find(({ type }) => type === 'core-1')?.path, 'Core runs reused an evidence directory')
        })
    }

    const audit = await run('J04', 'independent-oracle', 'npm', ['run', 'mcr-ui:audit'])
    const standings = check('J04', () => JSON.parse(audit.output.slice(audit.output.indexOf('{'))))
    if (standings) write('independent-oracle.json', standings)
    await run('J04', 'source-isolation', node, ['scripts/mcr-widget/check-source.mjs'])

    const ui = await run('J05', 'original-mcr-ui-accept', 'npm', ['run', 'mcr-ui:accept'], { timeoutMs: 900_000 })
    const uiPath = check('J05', () => child('mcr-ui', ui.output, /^MCR UI \S+ (.+)$/m))
    if (uiPath) {
        check('J05', () => verifyRun(file(uiPath, 'acceptance.json'), { commit, input }, uiPath))
        check('J04', () => {
            const measured = verifyBrowser(file(uiPath, 'browser.json'), standings, oracle)
            write('browser-wire-ledger.json', measured)
        })
        check('J06', () => write('widget-production-boundary.json', verifyWidgetGraph(file(uiPath, 'module-graph.json'), root)))
    }

    const galleryDiscovery = join(runDir, 'gallery-regression-list.json')
    await run('J06', 'gallery-regression-discovery', 'npm', ['run', 'test:e2e', '--', '--list', '--reporter=json'], { extra: { PLAYWRIGHT_JSON_OUTPUT_FILE: galleryDiscovery } })
    const widgets = await run('J03', 'original-widgets-accept', 'npm', ['run', 'widgets:accept'], { timeoutMs: 600_000 })
    const widgetPath = check('J03', () => child('widgets', widgets.output, /^CELL_WIDGET_V2_TECHNICAL_\S+\s*\n(.+)$/m))
    if (widgetPath) {
        const widgetStatus = check('J03', () => file(widgetPath, 'result.json'))
        check('J03', () => requireEvidence(widgetStatus?.status === 'CELL_WIDGET_V2_TECHNICAL_PASS' && Object.values(widgetStatus.checks).every(({ passed }) => passed), 'Original Widget technical acceptance did not pass'), widgetStatus?.checks?.['original-baseline']?.passed === false ? 'BLOCKED' : 'FAIL')
        check('J06', () => {
            const checks = ['type-check', 'lint-oxlint', 'lint-eslint', 'format-check', 'build', 'licensing', 'unit-and-app', 'playwright']
            for (const key of checks) requireEvidence(widgetStatus?.checks[key]?.passed && existsSync(join(widgetPath, key + '.log')), `Missing or failing regression: ${key}`)
            const listed = playwrightCases(file(runDir, 'gallery-regression-list.json'))
            requireEvidence(listed.length >= 115 * acceptanceProjects.length, `Full browser discovery fell below baseline: ${listed.length}`)
            const verified = checkBrowser(file(widgetPath, 'playwright.json'), acceptanceProjects, { regression: true, listed })
            write('gallery-regression-cases.json', verified)
            requireEvidence(!verified.errors.length, verified.errors.join('\n'))
        })
    }
    const unitPath = join(runDir, 'widget-unit.json')
    await run('J03', 'widget-configuration-unit', node, ['node_modules/vitest/vitest.mjs', 'run', 'src/widgets', '--reporter=json', '--outputFile', unitPath])
    check('J03', () => {
        const unit = vitestCases(file(runDir, 'widget-unit.json'))
        requireEvidence(unit.length && unit.every(({ status }) => status === 'passed') && unit.some(({ title }) => title.includes('WV-01')) && unit.some(({ title }) => title.includes('WV-03')), 'Missing Widget configuration assertions')
    })
    await mutations()
    report.after = worktreeFingerprint(root, commit)
    check('J07', () => requireEvidence(input === report.after && commit === git('rev-parse', 'HEAD').trim(), 'Acceptance source changed during execution'))
} catch (error) {
    issue('J07', error.stack ?? error.message, 'BLOCKED')
} finally {
    for (const [gate, expected] of Object.entries({ J01: 'browsers', J02: 'core-2', J03: 'widget-configuration-unit', J04: 'source-isolation', J05: 'original-mcr-ui-accept', J07: 'restored-source-audit' })) {
        if (!report.commands.some(({ name }) => name === expected)) issue(gate, 'Required verification did not run', 'BLOCKED')
    }
    if (!report.children.some(({ type }) => type === 'widgets') || !report.children.some(({ type }) => type === 'mcr-ui')) issue('J06', 'Missing regression or PWA child report', 'BLOCKED')
    const code = Object.values(gates).some(({ status }) => status === 'FAIL') ? 1 : Object.values(gates).some(({ status }) => status === 'BLOCKED') ? 2 : 0
    report.status = 'MCR_WIDGET_V2_INTEGRATION_' + ['PASS', 'FAIL', 'BLOCKED'][code]
    write('result.json', { ...report, finished: new Date().toISOString() })
    write(
        'sha256.json',
        Object.fromEntries(
            readdirSync(runDir)
                .sort()
                .map((name) => [name, digest(readFileSync(join(runDir, name)))]),
        ),
    )
    console.log(report.status)
    console.log(runDir)
    process.exitCode = code
}
