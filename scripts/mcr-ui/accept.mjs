import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import ports from './ports.json' with { type: 'json' }
import { runCommand } from '../mcr/accept.mjs'
import { root } from '../mcr/canonical.mjs'
import { checkBrowser, checkCoverage, checkTestIds, playwrightCases, requiredIds, vitestCases } from './evidence.mjs'

const started = new Date().toISOString()
const out = join(root, 'artifacts/mcr-ui')
mkdirSync(out, { recursive: true })
const dir = mkdtempSync(join(out, `${started}-`))
const runId = relative(out, dir)
const record = { schemaVersion: 1, runId, result: 'RUNNING', started, branch: null, commit: null, before: null, after: null, stages: {}, diagnostics: [] }
const node = process.execPath
const guard = fileURLToPath(new URL('network-guard.mjs', import.meta.url))
const env = { CI: '', NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${guard}`.trim(), npm_config_offline: 'true', npm_config_audit: 'false' }

function write(name, value) {
    writeFileSync(join(dir, name), typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`)
}

function git(...args) {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8' })
}

function input() {
    const hash = createHash('sha256')
    const paths = [...new Set(git('ls-files', '-coz', '--exclude-standard').split('\0').filter((path) => path && !path.startsWith('artifacts/')))].sort()
    for (const item of paths) if (existsSync(join(root, item)) && statSync(join(root, item)).isFile()) hash.update(item).update('\0').update(readFileSync(join(root, item))).update('\0')
    return hash.update(git('rev-parse', 'HEAD')).digest('hex')
}

function fresh(file, parent = dir) {
    try {
        const path = join(parent, file)
        const stat = statSync(path)
        if (stat.size === 0 || stat.mtimeMs < Date.parse(started) - 2000) return
        return JSON.parse(readFileSync(path, 'utf8'))
    } catch {
        return
    }
}

function jsonl(file) {
    try {
        const path = join(dir, file)
        const text = readFileSync(path, 'utf8').trim()
        if (!text) return []
        return text.split('\n').map((row) => JSON.parse(row)).filter((item) => item.runId === runId && Date.parse(item.measuredAt) >= Date.parse(started))
    } catch {
        return []
    }
}

function fail(gate, message, status = 'FAIL') {
    record.diagnostics.push({ gate, message })
    const stage = record.stages[gate] ??= { status: 'PASS', commands: [] }
    if (stage.status !== 'BLOCKED') stage.status = status
}

async function run(gate, name, command, args, extra = {}, timeoutMs = 120_000, allowTestFailures = false) {
    const stage = record.stages[gate] ??= { status: 'PASS', commands: [] }
    const result = await runCommand(command, args, { env: { ...env, ...extra }, timeoutMs })
    write(`${name}.log`, result.output)
    stage.commands.push({ name, command, args, exitCode: result.exitCode, durationMs: result.durationMs, signal: result.signal, timedOut: result.timedOut })
    if (result.exitCode && !allowTestFailures) fail(gate, `${name} exited with ${result.exitCode}`, result.timedOut || result.exception ? 'BLOCKED' : 'FAIL')
    console.log(`${gate} ${name}: exit ${result.exitCode} (${result.durationMs} ms)`)
    return result
}

async function browser(gate, regression) {
    const prefix = regression ? 'regression' : 'browser'
    const firefoxData = join(dir, 'firefox-application-data')
    if (regression && process.platform === 'darwin') mkdirSync(firefoxData)
    const browserEnv = {
        ...(regression && process.platform === 'darwin' ? { MCR_UI_FIREFOX_DATA: firefoxData } : {}),
        MCR_UI_BROWSER_MODE: regression ? 'regression' : 'integration',
        MCR_UI_PLAYWRIGHT_REPORT: join(dir, `${prefix}-list.json`),
        MCR_UI_PLAYWRIGHT_OUTPUT: join(dir, `${prefix}-output`),
    }
    const args = ['run', 'mcr-ui:e2e', '--']
    await run(gate, `${prefix}-list`, 'npm', [...args, '--list'], browserEnv)
    const result = await run(gate, prefix, 'npm', args, { ...browserEnv, MCR_UI_PLAYWRIGHT_REPORT: join(dir, `${prefix}.json`) }, 360_000, true)
    if (result.exitCode) {
        const blocked = /Failed to launch the browser|Executable doesn't exist|EPERM|EADDRINUSE|Could not find profile folder|is already used/.test(result.output) || result.timedOut
        fail(gate, `${prefix} exited with ${result.exitCode}`, blocked ? 'BLOCKED' : 'FAIL')
    }
    const report = checkBrowser(fresh(`${prefix}.json`), regression ? ['chromium', 'firefox', 'webkit'] : ['chromium', 'webkit'], { regression, listed: playwrightCases(fresh(`${prefix}-list.json`)) })
    for (const error of report.errors) fail(gate, error)
    write(`${prefix}-cases.json`, report)
    return report
}

async function accept() {
    write('acceptance.json', record)
    record.branch = git('branch', '--show-current').trim()
    record.commit = git('rev-parse', 'HEAD').trim()
    record.before = input()
    write('git-status.txt', git('status', '--porcelain=v1', '--branch'))
    const untracked = git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter((path) => path && !path.startsWith('artifacts/'))
    const additions = untracked.map((path) => {
        try { return git('diff', '--no-index', '--binary', '--', '/dev/null', path) }
        catch (error) {
            if (error.status === 1 && error.stdout) return error.stdout
            throw error
        }
    })
    write('git-diff.patch', [git('diff', '--binary', 'HEAD'), ...additions].join(''))
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'))
    const versions = Object.fromEntries(['matrix-js-sdk', '@playwright/test', 'typescript', 'vitest'].map((pkg) => [
        pkg, { locked: lock.packages[`node_modules/${pkg}`]?.version, installed: JSON.parse(readFileSync(join(root, `node_modules/${pkg}/package.json`), 'utf8')).version },
    ]))
    write('environment.json', { branch: record.branch, commit: record.commit, node: process.version, platform: process.platform, arch: process.arch, macOS: process.platform === 'darwin' ? execFileSync('sw_vers', { encoding: 'utf8' }).trim() : null, versions, ports, isolatedFirefoxData: process.platform === 'darwin', input: record.before, playwrightBrowsersPath: process.env.PLAYWRIGHT_BROWSERS_PATH ?? null })
    record.stages.G01 = { status: 'PASS', commands: [] }
    if (process.platform !== 'darwin' || process.arch !== 'arm64') fail('G01', 'Expected macOS arm64', 'BLOCKED')
    if (record.branch !== 'feat/mcr-ui-integration') fail('G01', `Unexpected work branch ${record.branch}`)
    for (const [name, version] of Object.entries(versions)) if (version.locked !== version.installed) fail('G01', `Lockfile mismatch for ${name}`, 'BLOCKED')
    const lockedChanges = git('diff', '--name-only', 'origin/main', '--', 'package-lock.json', '.github').trim()
    if (lockedChanges) fail('G08', `Lockfile or workflows changed: ${lockedChanges}`)
    await run('G01', 'npm-version', 'npm', ['--version'])
    const browsers = await run('G01', 'browser-inventory', node, ['node_modules/playwright/cli.js', 'install', '--list'])
    for (const name of ['chromium', 'firefox', 'webkit']) if (!browsers.output.includes(name)) fail('G01', `Locked ${name} executable missing from Playwright cache`, 'BLOCKED')
    const portCheck = await run('G01', 'loopback-ports', node, ['--input-type=module', '-e', `
        import net from 'node:net';
        for (const port of ${JSON.stringify(Object.values(ports))}) {
            const server = net.createServer();
            await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
            await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
            console.log(port, 'available');
        }`], {}, 10_000, true)
    if (portCheck.exitCode) fail('G01', 'A required loopback port cannot be bound', 'BLOCKED')
    const core = await run('G02', 'mcr-core', 'npm', ['run', 'mcr:accept'], {}, 300_000)
    const corePath = core.output.match(/^MCR (?:PASS|FAIL|BLOCKED): (.+)$/m)?.[1]
    const coreReport = corePath && fresh('acceptance.json', corePath)
    if (coreReport?.result !== 'PASS' || coreReport?.gates?.length !== 14 || coreReport.gates.some((gate) => gate.status !== 'PASS')) fail('G02', 'The newly executed original MCR report did not verify 14 successful gates')
    record.coreReport = corePath ?? null

    const audit = await run('G03', 'audit', node, ['scripts/mcr-ui/audit.mjs'])
    if (audit.output.trim().startsWith('{')) write('consumer-audit.json', audit.output)
    const consumer = fresh('consumer-audit.json')
    if (consumer?.placements?.length !== 132 || consumer?.minimumIds?.length !== 32 || consumer?.issues?.length || consumer.placements.some(({ pass }) => !pass)) fail('G03', 'Independent matrix or bilingual descriptor audit is incomplete')

    const testReport = join(dir, 'vitest.json')
    await run('G04', 'vitest', 'npm', ['run', 'mcr-ui:test', '--', '--reporter=json', '--outputFile', testReport, '--coverage.reportsDirectory', join(dir, 'coverage')], {
        MCR_UI_RUN_ID: runId,
        MCR_UI_MUTATION_LOG: join(dir, 'mutations.jsonl'),
        MCR_UI_OPERATION_LOG: join(dir, 'wire-operations.jsonl'),
    }, 180_000)
    const report = fresh('vitest.json')
    const unit = vitestCases(report)
    if (!unit.length || !report?.success || report.numTotalTests !== unit.length || report.numPassedTests !== unit.length || unit.some(({ title, status }) => !title || status !== 'passed')) fail('G04', 'Vitest raw evidence includes missing or failing cases')
    const coverage = checkCoverage(fresh('coverage/coverage-final.json'), fresh('coverage/coverage-summary.json'), root)
    for (const error of coverage.errors) fail('G04', error)
    write('consumer-coverage.json', coverage)

    await run('G07', 'type-check', 'npm', ['run', 'type-check'])
    await run('G07', 'production-build', node, ['node_modules/vite/bin/vite.js', 'build', '--config', 'vite.mcr-ui-audit.config.ts'], { MCR_UI_MODULE_GRAPH: join(dir, 'module-graph.json') })
    await run('G07', 'oxlint', node, ['node_modules/oxlint/bin/oxlint', '.'])
    await run('G07', 'eslint', node, ['node_modules/eslint/bin/eslint.js', '.'])
    await run('G07', 'prettier', 'npm', ['run', 'format:check'])
    await run('G07', 'licensing', 'npm', ['run', 'check:licensing'])
    const graph = fresh('module-graph.json')
    const forbidden = Array.isArray(graph) ? graph.filter(({ id }) => /mcr\/generated\/(?!pilot-sources\.json)|scripts\/mcr-ui\/browser-registry|node_modules\/typescript\/|node_modules\/matrix-js-sdk\/lib\/(?:matrix|client)\.js/.test(id)) : []
    record.stages.G08 ??= { status: 'PASS', commands: [] }
    if (!Array.isArray(graph) || !graph.some(({ id }) => id.endsWith('/src/mcr-ui/adapter.ts')) || forbidden.length) fail('G08', 'Production module graph is absent, incomplete, or imports forbidden modules')
    write('module-boundary.json', { modules: graph?.length ?? 0, forbidden })
    const probe = await run('G08', 'node-network', node, ['--input-type=module', '-e', `
        import net from 'node:net'; import dgram from 'node:dgram';
        for (const attempt of [() => net.connect(443, 'network-probe.invalid'), () => dgram.createSocket('udp4').send('x', 53, '192.0.2.1')]) {
            try { attempt(); throw new Error('network guard bypassed'); } catch (error) {
                if (error.code !== 'MCR_NETWORK_BLOCKED') throw error;
                console.log(error.message);
            }
        }`])

    const integration = await browser('G05', false)
    await run('G08', 'pwa', 'npm', ['run', 'mcr-ui:e2e'], {
        MCR_UI_BROWSER_MODE: 'pwa',
        MCR_UI_PLAYWRIGHT_REPORT: join(dir, 'pwa.json'),
        MCR_UI_PLAYWRIGHT_OUTPUT: join(dir, 'pwa-output'),
    })
    const smoke = playwrightCases(fresh('pwa.json'))
    if (smoke.length !== 1 || smoke[0].status !== 'expected' || smoke[0].attempts[0]?.status !== 'passed') fail('G08', 'Production PWA smoke result missing or failing')
    const regression = await browser('G06', true)
    const qualifiedNavigation = ['chromium', 'webkit'].every((project) => regression.cases.some((item) =>
        item.project === project && item.status === 'expected' && item.title === 'logs in locally, replaces tabs, and returns from a child room to its source'))
    const staticCases = [
        ...(!forbidden.length && graph?.length ? [{ title: 'AD-12 production module graph' }] : []),
        ...(probe.exitCode === 0 ? [{ title: 'Node network process guard' }] : []),
        ...(qualifiedNavigation ? [{ title: 'UX-09 Home and space navigation browser regression' }] : []),
    ]
    record.stages.G09 = { status: 'PASS', commands: [] }
    const evidence = checkTestIds(unit, integration.cases, staticCases)
    write('scenario-evidence.json', { ...evidence, unit })
    for (const error of evidence.errors) fail('G09', error)
    if (!Array.isArray(coreReport?.mutationTests) || coreReport.mutationTests.length !== 20) fail('G09', 'Original 20 mutation executions missing')
    const completedOperations = new Set(unit.filter(({ status }) => status === 'passed').flatMap(({ title }) => (title?.match(/OPERATION ([^ ]+)/)?.slice(1) ?? [])))
    const mutationRows = jsonl('mutations.jsonl')
    for (const id of requiredIds.filter((item) => item.startsWith('MU-'))) {
        const matches = mutationRows.filter((row) => row.id === id && row.input && row.result)
        if (matches.length !== 1) fail('G09', `Missing or duplicate new mutation execution ${id}`)
        if (['MU-01', 'MU-02', 'MU-03'].includes(id)) {
            for (const project of ['chromium', 'webkit']) {
                if (!integration.cases.some((item) => item.project === project && item.title.startsWith(id) && item.status === 'expected' && item.attempts[0]?.attachments.some(({ name }) => name === 'mcr-mutation.json'))) {
                    fail('G09', `Missing ${project} mutation artifact for ${id}`)
                }
            }
        }
    }
    const wireRows = jsonl('wire-operations.jsonl')
    const operationEvidence = (consumer?.operations ?? []).map((operation) => {
        const rows = wireRows.filter(({ operationId }) => operationId === operation.operationId)
        const wire = rows.length === 1 ? rows[0] : undefined
        return {
            ...operation,
            test: `OPERATION ${operation.operationId}`,
            wire,
            passed: operation.deferred || Boolean(completedOperations.has(operation.operationId) && wire?.wireType && wire.wireField && Object.hasOwn(wire, 'observed') && isDeepStrictEqual(wire.observed, wire.expected)),
        }
    })
    if (wireRows.length !== operationEvidence.filter(({ deferred }) => !deferred).length) fail('G09', 'Unexpected number of measured UI-to-wire operation results')
    write('operation-evidence.json', operationEvidence)
    for (const operation of operationEvidence) if (!operation.passed) fail('G09', `Missing UI-to-wire operation assertion ${operation.operationId}`)
}

try {
    await accept()
} catch (error) {
    fail('G10', error.stack ?? String(error), 'BLOCKED')
} finally {
    try {
        record.after = input()
        record.stages.G10 ??= { status: 'PASS', commands: [] }
        if (!record.before || record.before !== record.after) fail('G10', 'Acceptance inputs changed or initial fingerprint is missing')
        const stages = Object.values(record.stages)
        record.result = stages.some(({ status }) => status === 'BLOCKED') ? 'BLOCKED' : stages.length === 10 && stages.every(({ status }) => status === 'PASS') ? 'UI_INTEGRATION_PASS' : 'FAIL'
        record.finished = new Date().toISOString()
        record.exitCode = record.result === 'UI_INTEGRATION_PASS' ? 0 : record.result === 'BLOCKED' ? 2 : 1
        write('acceptance.json', record)
        write('acceptance.md', [
            `# MCR UI integration · ${record.result}`, '', `Run ${record.runId}`, '', `Started ${record.started}. Finished ${record.finished}.`, '',
            `Commit ${record.commit}. Input fingerprint ${record.before}.`, '', '| Stage | Result |', '| --- | --- |',
            ...Object.entries(record.stages).sort().map(([name, stage]) => `| ${name} | ${stage.status} |`), '', ...record.diagnostics.map(({ gate, message }) => `- ${gate} ${message}`), '',
        ].join('\n'))
        console.log(`MCR UI ${record.result} ${dir}`)
        process.exitCode = record.exitCode
    } catch (error) {
        console.error('Could not finalize MCR UI evidence', error)
        process.exitCode = 2
    }
}
