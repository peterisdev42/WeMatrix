import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { platform } from 'node:os'
import { document, fingerprint, readJson, root, sha } from './canonical.mjs'
import { files, generatedDir, baselineFile } from './locations.mjs'
import { independentTestIds, requiredTestIds, testResults, verifyTestEvidence } from './evidence.mjs'

export const reportRoot = join(root, 'artifacts/mcr')
const scope = 'mcr-core-and-room-space-headless-pilot'
const node = process.execPath

export async function runCommand(command, args, { cwd = root, timeoutMs = 120_000, env = {} } = {}) {
    const start = performance.now()
    const detached = platform() !== 'win32'
    return new Promise((resolve) => {
        let output = ''
        let timedOut = false
        let exception
        const child = spawn(command, args, {
            cwd,
            env: { ...process.env, CI: 'true', npm_config_offline: 'true', npm_config_audit: 'false', ...env },
            detached,
            stdio: ['ignore', 'pipe', 'pipe'],
        })
        const timer = setTimeout(() => {
            timedOut = true
            if (!child.pid) return
            try {
                if (detached) process.kill(-child.pid, 'SIGKILL')
                else child.kill('SIGKILL')
            } catch (error) {
                if (error.code !== 'ESRCH') exception = error.message
            }
        }, timeoutMs)
        child.stdout.on('data', (chunk) => {
            output += chunk.toString()
        })
        child.stderr.on('data', (chunk) => {
            output += chunk.toString()
        })
        child.on('error', (error) => {
            exception = error.message
        })
        child.on('close', (code, signal) => {
            clearTimeout(timer)
            resolve({
                exitCode: timedOut ? 124 : (code ?? 1),
                durationMs: Math.round(performance.now() - start),
                output,
                timedOut,
                exception,
                signal,
            })
        })
    })
}

function safeRead(file) {
    try {
        return readJson(file)
    } catch {
        return undefined
    }
}

function integrity() {
    const paths = [
        ...files.map((file) => join(generatedDir, file)),
        baselineFile,
        join(root, 'package-lock.json'),
        ...['components.d.ts', 'package.json', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.vitest.json', 'vite.config.ts', 'vitest.config.ts', 'eslint.config.ts', '.oxlintrc.json', '.prettierrc.json', 'src', 'scripts', 'e2e', 'public', 'docs', 'README.md', 'CONTRIBUTING.md', '.gitignore', 'index.html', 'env.d.ts', '.github'].flatMap((target) => {
            const path = join(root, target)
            return !existsSync(path) || (target.includes('.') && target !== '.github')
                ? [path]
                : readdirSync(path, { recursive: true, withFileTypes: true })
                      .filter((entry) => entry.isFile())
                      .map((entry) => join(entry.parentPath, entry.name))
        }),
    ]
    return fingerprint(
        [...new Set(paths)].sort().map((path) => {
            try {
                return [path, sha(readFileSync(path))]
            } catch (error) {
                return [path, error.code]
            }
        }),
    )
}

function fingerprints() {
    const digest = (path) => {
        try {
            return sha(readFileSync(path))
        } catch {
            return null
        }
    }
    return {
        lockfile: digest(join(root, 'package-lock.json')),
        generated: fingerprint(files.map((file) => digest(join(generatedDir, file)))),
        reviewedBaseline: digest(baselineFile),
    }
}

export async function accept({ executor = runCommand, outputDir = reportRoot } = {}) {
    const started = new Date().toISOString()
    mkdirSync(outputDir, { recursive: true })
    const runDir = mkdtempSync(join(outputDir, started.replaceAll(':', '-') + '-'))
    writeFileSync(join(outputDir, 'acceptance.json'), document({ schemaVersion: 1, result: 'BLOCKED', started, reason: 'Acceptance has no completed report yet' }))
    const gates = []
    const diagnostics = []
    const before = integrity()
    const script = ['scripts/mcr/cli.mjs']
    const appReport = join(runDir, 'application-tests.json')
    const mcrReport = join(runDir, 'mcr-tests.json')
    const mutationLog = join(runDir, 'mutations.jsonl')
    const coverageDir = join(runDir, 'coverage')

    async function run(id, command, args, { depends = [], timeoutMs, json = false, env } = {}) {
        const blocked = depends.filter((dependency) => gates.find((gate) => gate.id === dependency)?.status !== 'PASS')
        const display = [command === node ? 'node' : command, ...args].join(' ')
        if (blocked.length) {
            gates.push({ id, status: 'not-run', exitCode: null, durationMs: 0, command: display, summary: `Depends on ${blocked.join(', ')}` })
            return
        }
        let result
        try {
            result = await executor(command, args, { timeoutMs, env })
        } catch (error) {
            result = { exitCode: 1, durationMs: 0, output: '', exception: error.message }
        }
        const log = join(runDir, `${id}.log`)
        writeFileSync(log, result.output)
        let data
        if (json) {
            try {
                data = JSON.parse(result.output)
            } catch {
                /* Report the exit status and log below. */
            }
        }
        const validIssues = Array.isArray(data?.issues) && data.issues.every((issue) => typeof issue?.code === 'string' && typeof issue?.id === 'string')
        const issues = validIssues ? data.issues : []
        diagnostics.push(...issues)
        if (result.timedOut || result.exception)
            diagnostics.push({
                code: result.timedOut ? 'COMMAND_TIMEOUT' : 'COMMAND_EXCEPTION',
                id,
                detail: result.exception ?? display,
            })
        const envError = id === 'preflight' && issues.some(({ code }) => ['NODE_VERSION', 'NPM_VERSION', 'SDK_MISSING', 'MISSING_TOOL', 'LOCKFILE'].includes(code))
        const status = result.exitCode === 0 && !result.timedOut && !result.exception && (!json || (validIssues && !issues.length)) ? 'PASS' : envError ? 'BLOCKED' : 'FAIL'
        gates.push({
            id,
            status,
            exitCode: result.exitCode,
            durationMs: result.durationMs,
            command: display,
            summary: issues.length
                ? issues
                      .map(({ code, id }) => `${code} ${id}`)
                      .slice(0, 6)
                      .join(', ')
                : result.output.trim().split('\n').at(-1) || result.exception || status,
            log: `${id}.log`,
        })
        console.log(`${status.padEnd(8)} ${id} (${result.durationMs} ms)`)
        return data
    }

    const preflight = await run('preflight', node, [...script, 'preflight'], { json: true })
    await run('generate-check', node, [...script, 'check'], { depends: ['preflight'], json: true })
    const diff = await run('diff-gate', node, [...script, 'diff', '--strict'], { depends: ['preflight'], json: true })
    const audit = await run('registry-audit', node, [...script, 'audit'], { depends: ['preflight'], json: true })
    await run('mcr-typecheck', node, ['node_modules/typescript/bin/tsc', '-p', 'scripts/mcr/tsconfig.json'])
    await run('lint-oxlint', './node_modules/.bin/oxlint', ['.'])
    await run('lint-eslint', './node_modules/.bin/eslint', ['.'])
    await run('format-check', 'npm', ['run', 'format:check'])
    await run('runtime-boundary', node, [...script, 'boundary'], { json: true })
    await run('mcr-tests', 'npm', ['run', 'mcr:test', '--', '--reporter=json', '--outputFile', mcrReport, '--coverage.reportsDirectory', coverageDir], { timeoutMs: 180_000, env: { MCR_MUTATION_LOG: mutationLog, MCR_INDEPENDENT_DIR: runDir } })
    await run('application-tests', 'npm', ['run', 'test:unit', '--', '--run', '--reporter=json', '--outputFile', appReport])
    await run('application-build', 'npm', ['run', 'build'], { timeoutMs: 180_000 })

    const tests = testResults(safeRead(mcrReport))
    const applicationTests = testResults(safeRead(appReport))
    const coverage = safeRead(join(coverageDir, 'coverage-summary.json'))
    const mutationTests = (() => {
        try {
            return readFileSync(mutationLog, 'utf8')
                .trim()
                .split('\n')
                .map((line) => JSON.parse(line))
                .sort((a, b) => String(a?.id).localeCompare(String(b?.id), 'en'))
        } catch {
            return []
        }
    })()
    const evidenceIssues = verifyTestEvidence({ tests, applicationTests, coverage, mutationTests, verification: audit?.verificationEvidence, workspace: root })
    for (const [file, field] of [['source-review.json', 'strict'], ['surface-review.json', 'surfaces'], ['challenge-sdk.json', 'detected'], ['challenge-determinism.json', 'files']]) {
        const value = safeRead(join(runDir, file))
        if (!Array.isArray(value?.[field]) || !value[field].length) evidenceIssues.push({ code: 'INDEPENDENT_ARTIFACT', id: file, detail: 'Independent audit evidence is missing or invalid' })
    }
    const evidenceStatus = evidenceIssues.length ? 'FAIL' : 'PASS'
    diagnostics.push(...evidenceIssues, ...(diff?.warnings ?? []))
    gates.push({ id: 'test-evidence', status: evidenceStatus, exitCode: evidenceIssues.length ? 1 : 0, durationMs: 0, command: 'Validate Vitest JSON, required IDs and coverage/mutation artifacts', summary: evidenceIssues.length ? `${evidenceIssues.length} evidence issues` : `${requiredTestIds.length} original and ${independentTestIds.length} independent IDs; ${mutationTests.length} mutation executions verified` })
    const intact = integrity() === before
    gates.push({ id: 'file-integrity', status: intact ? 'PASS' : 'FAIL', exitCode: intact ? 0 : 1, durationMs: 0, command: 'Compare input file fingerprints before and after acceptance', summary: intact ? 'Protected inputs are byte-identical' : 'Protected input changed' })

    const result = gates.every(({ status }) => status === 'PASS') ? 'PASS' : gates.some(({ status }) => status === 'BLOCKED') ? 'BLOCKED' : 'FAIL'
    const record = {
        schemaVersion: 1,
        result,
        scope,
        started,
        finished: new Date().toISOString(),
        sdkVersion: preflight?.sdkVersion ?? null,
        npmVersion: preflight?.npmVersion ?? null,
        nodeVersion: process.version,
        typescriptVersion: preflight?.typescriptVersion ?? safeRead(join(root, 'node_modules/typescript/package.json'))?.version ?? null,
        platform: `${process.platform}/${process.arch}`,
        fingerprints: fingerprints(),
        gates,
        coverage: { ...audit?.coverage, code: coverage?.total ?? null },
        inventory: audit?.inventory ?? null,
        policy: audit?.policy ?? null,
        implementation: audit?.implementation ?? null,
        verification: audit?.verification ?? null,
        verificationEvidence: audit?.verificationEvidence ?? [],
        surfaces: audit?.surfaces ?? null,
        tests,
        applicationTests,
        mutationTests,
        differences: diff?.changes ?? [],
        globalPending: audit?.globalPending ?? null,
        pilotPending: audit?.pilotPending ?? null,
        diagnostics,
        limitations: ['Headless pilot with offline mock contracts', 'Live Matrix Service and page integration deferred'],
    }
    persistReport(record, runDir, outputDir)
    console.log(`MCR ${result}: ${runDir}`)
    return result === 'PASS' ? 0 : 1
}

export function persistReport(record, runDir, outputDir = reportRoot) {
    const report = document(record)
    const markdown = renderReport(record)
    writeFileSync(join(runDir, 'acceptance.json'), report)
    writeFileSync(join(runDir, 'acceptance.md'), markdown)
    writeFileSync(join(outputDir, 'acceptance.md'), markdown)
    writeFileSync(join(outputDir, 'acceptance.json'), report)
}

function renderReport(record) {
    const lines = [`# MCR acceptance — ${record.result}`, '', 'Acceptance scope: local macOS development environment.', '', `SDK ${record.sdkVersion ?? 'unavailable'}, Node ${record.nodeVersion}, TypeScript ${record.typescriptVersion}, ${record.platform}.`, '', '| Gate | Status | Exit | Duration (ms) | Summary |', '|---|---|---:|---:|---|', ...record.gates.map((gate) => `| ${gate.id} | ${gate.status} | ${gate.exitCode ?? '—'} | ${gate.durationMs} | ${gate.summary.replaceAll('|', '\\|')} |`), '', '## Coverage and test evidence', '', ...Object.entries(record.coverage ?? {}).map(([key, value]) => `- ${key} \`${JSON.stringify(value)}\``), ...(record.tests ? [`- MCR tests ${record.tests.passed} passed, ${record.tests.failed} failed, ${record.tests.skipped} skipped.`] : []), ...(record.applicationTests ? [`- Application tests ${record.applicationTests.passed} passed, ${record.applicationTests.failed} failed, ${record.applicationTests.skipped} skipped.`] : []), '', '## Pilot pending', '', ...(record.pilotPending?.map(({ id, reason }) => `- \`${id}\` — ${reason}`) ?? ['Unavailable']), '', '## Diagnostics', '', ...record.diagnostics.map(({ code, id, detail }) => `- ${code} \`${id}\` — ${detail}`), '', '## Global pending', '', ...(record.globalPending?.map(({ id, reason }) => `- \`${id}\` — ${reason}`) ?? ['Unavailable']), '', '## Evidence boundary', '', ...record.limitations.map((item) => `- ${item}`), '']
    return lines.join('\n')
}
