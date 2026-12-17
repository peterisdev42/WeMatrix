import { spawn, execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { closeSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'node:net'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { worktreeFingerprint, worktreePaths } from '../mcr/worktree-fingerprint.mjs'
import { acceptanceProjects, integrationBaseline } from '../mcr-ui/acceptance-targets.mjs'
import { playwrightCases, vitestCases } from '../mcr-ui/evidence.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const runId = `${new Date().toISOString().replaceAll(':', '-')}-${randomBytes(4).toString('hex')}`
const dir = join(root, 'artifacts/mcr-ia', runId)
mkdirSync(dir, { recursive: true })
const guard = fileURLToPath(new URL('../mcr-ui/network-guard.mjs', import.meta.url))
const commands = []
const gates = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`IA0${i + 1}`, []]))
const blocked = new Set()
const children = []
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const write = (name, value) => {
    const path = join(dir, name)
    writeFileSync(path + '.tmp', JSON.stringify(value, null, 2) + '\n')
    renameSync(path + '.tmp', path)
}
function issue(gate, message, environment = false) {
    gates[gate].push(message)
    if (environment) blocked.add(message)
}
async function run(gate, name, executable, args, options = {}) {
    const stdout = join(dir, `${name}.stdout.log`)
    const stderr = join(dir, `${name}.stderr.log`)
    const streams = [openSync(stdout, 'w'), openSync(stderr, 'w')]
    const start = Date.now()
    let result
    try {
        result = await new Promise((resolve) => {
            const child = spawn(executable, args, {
                cwd: options.cwd ?? root,
                env: { ...process.env, npm_config_offline: 'true', npm_config_audit: 'false', NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${guard}`.trim(), ...options.env },
                stdio: ['ignore', ...streams],
                timeout: options.timeout ?? 300_000,
            })
            let error
            child.once('error', (cause) => { error = cause })
            child.once('close', (status, signal) => resolve({ status, signal, error }))
        })
    } finally {
        streams.forEach((fd) => closeSync(fd))
    }
    const output = readFileSync(stdout, 'utf8') + readFileSync(stderr, 'utf8')
    const record = { gate, name, executable, args, cwd: options.cwd ?? root, exitCode: result.status, signal: result.signal, durationMs: Date.now() - start, stdout: relative(dir, stdout), stderr: relative(dir, stderr), error: result.error?.message }
    commands.push(record)
    console.log(`${gate} ${name} ${record.exitCode ?? record.signal} (${record.durationMs}ms)`)
    const infra = Boolean(result.error || result.signal || /bootstrap_check_in|Missing .* executable|Executable doesn't exist|EACCES|EPERM|already used|Cannot start the server/.test(output))
    if (!options.mutation && result.status !== 0) issue(gate, `${name} exited ${result.status ?? result.signal}`, infra || name === 'mcr-widget' && result.status === 2)
    return { record, output, stdout, infra }
}
function json(path, gate) {
    try {
        return JSON.parse(readFileSync(path, 'utf8'))
    } catch (error) {
        issue(gate, `Missing or unreadable evidence ${path}: ${error.message}`, true)
    }
}
function childFromOutput(output) {
    const match = output.match(/MCR_WIDGET_V2_INTEGRATION_\S+\s*\n([^\n]+)/)
    if (!match) return
    const path = join(match[1].trim(), 'result.json')
    if (existsSync(path)) children.push({ path, sha256: hash(readFileSync(path)) })
}
const node = process.execPath
const vitest = ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.mcr-ui.config.ts']
const browser = ['node_modules/@playwright/test/cli.js', 'test', '--config', 'playwright.mcr-ui.config.ts']
async function envFor(name) {
    const port = await new Promise((resolve, reject) => {
        const server = createServer()
        server.once('error', reject)
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address()
            server.close((error) => error ? reject(error) : resolve(port))
        })
    })
    return { WEMATRIX_MCR_IA_PORT: String(port), MCR_UI_BROWSER_MODE: 'ia', MCR_UI_PLAYWRIGHT_REPORT: join(dir, `${name}.json`), MCR_UI_PLAYWRIGHT_OUTPUT: join(dir, name) }
}

const mutations = [
    ['advanced-in-root', 'src/mcr-ui/ia/config.ts', "return field?.presentation === 'visible' ?", "return field ?", 'IA02 runtime projection', 'unit'],
    ['missing-owner', 'src/mcr-ui/ia/config.ts', "'room.avatar', 'room.avatar.upload'", "'room.avatar'", 'canonical owners', 'unit'],
    ['duplicate-owner', 'src/mcr-ui/ia/config.ts', "'room.avatar', 'room.avatar.upload'", "'room.avatar', 'room.avatar', 'room.avatar.upload'", 'canonical owners', 'unit'],
    ['menu-order', 'src/mcr-ui/ia/config.ts', 'profile(10), access(20, true)', 'access(20, true), profile(10)', 'canonical owners', 'unit'],
    ['wrong-owner', 'src/mcr-ui/ia/config.ts', "permissions(70), menu('advanced', 80, manage('room.pinnedEvents')", "menu('advanced', 70, manage('room.pinnedEvents', 'permission.powerLevels')", 'canonical owners', 'unit'],
    ['fake-segmented', 'src/widgets/SegmentedControl.vue', '<t-segmented block', '<t-tabs block', 'real Segmented', 'browser'],
    ['wrong-status', 'src/components/mcr/MemberListPage.vue', 'row.membership === filter.value', "row.membership === 'join'", 'real Segmented', 'browser'],
    ['fabricated-power', 'src/components/mcr/member-view.ts', 'member.authority.value : -Infinity', '50 : -Infinity', 'member order uses creator facts', 'unit'],
    ['lost-draft', 'src/mcr-ui/ia/surface-controller.ts', 'props.draftState ?? shallowRef<CapabilityValues>({})', 'shallowRef<CapabilityValues>({})', 'creation invite survives navigation', 'browser'],
    ['forged-qualification', 'src/matrix/mcr-state.ts', "if (actorPower <= targetPower) return { status: 'no', reason: 'power' }", "if (actorPower < targetPower) return { status: 'no', reason: 'power' }", 'additional v12 creator protection', 'unit'],
    ['no-target-validation', 'src/matrix/mcr-execution.ts', " || policy.eligibility(capability, target).status !== 'yes'", '', 'refuses duplicates, self', 'unit'],
    ['double-commit', 'src/matrix/mcr-transaction.ts', 'const writes = prepareMcrMemberBatch(registry, currentMcr(), intent, roomState)\n            writeAll(writes)', 'const writes = prepareMcrMemberBatch(registry, currentMcr(), intent, roomState)\n            writeAll(writes)\n            publish()', 'commits two members in one publication', 'unit'],
    ['unbind-token', 'src/matrix/mcr-transaction.ts', 'if (approval !== `batch:${JSON.stringify(intent)}`)', 'if (!approval)', 'refuses duplicates, self', 'unit'],
    ['partial-batch', 'src/matrix/mcr-transaction.ts', 'writeAll(writes)\n            if (ports.fixture()', 'writeAll(writes.slice(0, 1))\n            if (ports.fixture()', 'commits two members in one publication', 'unit'],
    ['fake-swipe', 'src/widgets/SwipeRow.vue', '@change="emit(\'open\', $event === \'right\')"', '@change="emit(\'open\', false)"', 'native Chromium touch gesture', 'browser'],
]

async function challenge() {
    const scratch = mkdtempSync(join(tmpdir(), 'wematrix-ia-mutations-'))
    const results = []
    try {
        for (const item of worktreePaths(root)) {
            const source = join(root, item)
            if (!existsSync(source) || !statSync(source).isFile()) continue
            const target = join(scratch, item)
            mkdirSync(dirname(target), { recursive: true })
            copyFileSync(source, target)
        }
        symlinkSync(join(root, 'node_modules'), join(scratch, 'node_modules'), 'dir')
        for (const [id, file, from, to, pattern, kind] of mutations) {
            const path = join(scratch, file)
            const content = readFileSync(path, 'utf8')
            if (!content.includes(from)) {
                issue('IA07', `Missing independent mutation anchor: ${id}`)
                continue
            }
            const mutated = content.replace(from, to)
            writeFileSync(path, mutated)
            const name = `mutation-${id}`
            const options = { cwd: scratch, mutation: true, timeout: 75_000 }
            let result
            try {
                result = kind === 'browser'
                    ? await run('IA07', name, node, [...browser, '--project', 'chromium', '--grep', pattern, '--workers', '1', '--max-failures=1', '--timeout=20000', '--reporter=json'], { ...options, env: await envFor(name) })
                    : await run('IA07', name, node, [...vitest, '-t', pattern], options)
            } finally {
                writeFileSync(path, content)
            }
            let assertion
            if (kind === 'browser') {
                const report = json(result.stdout, 'IA07')
                assertion = playwrightCases(report).some(({ title, status, attempts }) => title.includes(pattern) && status === 'unexpected' && attempts.some(({ errors }) => errors.some(({ message }) => /expect\(|locator\./.test(message ?? ''))))
            } else {
                assertion = result.output.includes(pattern) && /AssertionError|expect\(/.test(result.output)
            }
            const caught = result.record.exitCode === 1 && assertion
            results.push({ id, file, original: hash(content), mutated: hash(mutated), restored: hash(readFileSync(path)), caught })
            if (!caught) issue('IA07', `No assertion evidence for ${id}`, result.infra)
        }
        await run('IA07', 'restored-unit', node, [...vitest, 'src/__tests__/mcr-ui/ia.spec.ts', 'src/__tests__/mcr-ui/service.spec.ts'], { cwd: scratch })
        await run('IA07', 'restored-browser', node, [...browser, '--project', 'chromium'], { cwd: scratch, env: await envFor('restored-browser') })
    } finally {
        write('mutation-ledger.json', results)
        rmSync(scratch, { recursive: true, force: true })
    }
}

let commit, before, after
try {
    if (process.platform !== 'darwin') throw new Error('Local MCR acceptance requires macOS')
    commit = git('rev-parse', 'HEAD')
    before = worktreeFingerprint(root, commit)
    write('environment.json', { runId, branch: git('branch', '--show-current'), commit, before, remote: git('rev-parse', integrationBaseline), main: git('rev-parse', 'origin/main'), macOS: execFileSync('sw_vers', { encoding: 'utf8' }).trim(), arch: process.arch, node: process.version, lockSha256: hash(readFileSync(join(root, 'package-lock.json'))), status: git('status', '--short', '--branch') })
    writeFileSync(join(dir, 'git.diff'), execFileSync('git', ['diff', integrationBaseline, '--binary'], { cwd: root, maxBuffer: 16 * 1024 * 1024 }))
    copyFileSync(join(root, 'scripts/mcr-ia/oracle.json'), join(dir, 'ia-oracle.json'))
    await run('IA01', 'browser-inventory', node, ['scripts/mcr-widget/browser-inventory.mjs'])
    await run('IA01', 'mcr-check', 'npm', ['run', 'mcr:check'])
    const original = run('IA01', 'mcr-widget', 'npm', ['run', 'mcr-widget:accept'], { timeout: 1_800_000 })
    await run('IA02', 'ia-unit', node, [...vitest, 'src/__tests__/mcr-ui/ia.spec.ts', 'src/__tests__/mcr-ui/service.spec.ts', '--reporter=json', '--outputFile', join(dir, 'ia-unit.json')])
    const unit = vitestCases(json(join(dir, 'ia-unit.json'), 'IA02'))
    for (const [gate, prefix] of [['IA02', 'IA02'], ['IA04', 'IA04'], ['IA05', 'IA05']]) {
        if (!unit.some(({ title, status }) => title.includes(prefix) && status === 'passed')) issue(gate, `No successful ${prefix} test evidence`)
    }
    await run('IA06', 'ia-browser', node, browser, { env: await envFor('ia-browser') })
    const cases = playwrightCases(json(join(dir, 'ia-browser.json'), 'IA06'))
    const attachments = []
    for (const item of cases) {
        if (item.status !== 'expected' || item.attempts.length !== 1 || item.attempts[0].status !== 'passed') {
            for (const gate of ['IA03', 'IA04', 'IA05'].filter((gate) => item.title.includes(gate))) issue(gate, `${item.project}: ${item.title} (${item.status})`)
        }
        for (const attachment of item.attempts[0]?.attachments ?? []) {
            if (!attachment.body && !attachment.path) continue
            const bytes = attachment.body ? Buffer.from(attachment.body, 'base64') : readFileSync(attachment.path)
            attachments.push({ browser: item.project, test: item.title, name: attachment.name, sha256: hash(bytes), path: attachment.path })
        }
    }
    for (const project of acceptanceProjects) {
        for (const gate of ['IA03', 'IA04', 'IA05']) {
            if (!cases.some((item) => item.project === project && item.status === 'expected' && item.title.includes(gate))) issue(gate, `Missing executed ${project} ${gate} scenario`)
        }
        if (attachments.filter((attachment) => attachment.browser === project && attachment.name === 'batch-wire.json').length !== 2) issue('IA05', `Missing Room and Space batch wire evidence in ${project}`)
    }
    if (!attachments.some((attachment) => attachment.browser === 'chromium' && attachment.name === 'swipe-open')) issue('IA04', 'Missing Chromium native gesture screenshot')
    write('browser-evidence.json', { cases, attachments })
    await challenge()
    childFromOutput((await original).output)
    after = worktreeFingerprint(root, commit)
    if (before !== after) issue('IA01', 'Git inputs changed during the run')
} catch (error) {
    issue('IA01', error.stack ?? error.message, true)
}
const errors = Object.values(gates).flat()
const status = !errors.length ? 'PASS' : errors.some((error) => !blocked.has(error)) ? 'FAIL' : 'BLOCKED'
write('result.json', { spec: 'WM-MCR-IA-MEMBERS-02', runId, status, commit, before, after, gates, commands, children })
console.log(`MCR_IA_MEMBER_MANAGEMENT_${status}\n${dir}`)
process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2 }[status]
