import { spawn, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, createWriteStream, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import os from 'node:os'

const root = resolve('artifacts/widgets')
const latest = resolve(root, 'latest.json')
const templateFixtures = ['fictional-widget-demo-17', 'synthetic-private-proof-17', 'synthetic-tuple-secret']
const verification = readJson('scripts/widgets/baseline/verification.json')
const requirements = readJson('scripts/widgets/baseline/requirements.json')
const docsReport = resolve('docs/widget-system/acceptance.md')
const PASS = 'WIDGET_SYSTEM_ACCEPTANCE_PASS'
const BLOCKED = 'WIDGET_SYSTEM_ACCEPTANCE_BLOCKED'
const args = process.argv.slice(2)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const command = args[0]

function readJson(path) {
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined
}
function writeJson(path, data) {
    writeFileSync(path, JSON.stringify(data, null, 4) + '\n')
}
function git(...args) {
    return execFileSync('git', args, { encoding: 'utf8' }).trim()
}
function fileList(dir) {
    if (!existsSync(dir)) return []
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = resolve(dir, entry.name)
        return entry.isDirectory() ? fileList(path) : [path]
    })
}
function digest() {
    const sources = git('ls-files', '--others', '--exclude-standard', '-z')
        .split('\0')
        .filter((file) => file && resolve(file) !== docsReport && existsSync(file))
    return hash(
        JSON.stringify({
            diff: git('diff', '--binary', 'HEAD', '--', '.', ':(exclude)docs/widget-system/acceptance.md'),
            files: sources.map((path) => ({ path, sha256: hash(readFileSync(path)) })),
        }),
    )
}

function run(dir, id, executable, argv, timeout = 180_000, environment = {}) {
    return new Promise((resolveStep) => {
        const begin = performance.now()
        const stdout = resolve(dir, id + '.log')
        const output = createWriteStream(stdout)
        const processRun = spawn(executable, argv, { env: { ...process.env, ...environment, WIDGET_EVIDENCE_DIR: dir }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
        processRun.stdout.pipe(output, { end: false })
        processRun.stderr.pipe(output, { end: false })
        let problem
        let killed = false
        const stop = (signal) => {
            if (!processRun.pid) return
            try {
                process.kill(-processRun.pid, signal)
            } catch (error) {
                if (error.code !== 'ESRCH') throw error
            }
        }
        const timer = setTimeout(() => {
            killed = true
            stop('SIGTERM')
        }, timeout)
        const killTimer = setTimeout(() => {
            if (killed) stop('SIGKILL')
        }, timeout + 5000)
        processRun.on('error', (error) => {
            problem = error.message
            output.write(problem + '\n')
        })
        processRun.on('close', (code, signal) => {
            clearTimeout(timer)
            clearTimeout(killTimer)
            output.end(() => {
                const exitCode = code ?? 1
                const entry = { id, command: [executable, ...argv].join(' '), exitCode, signal, durationMs: Math.round(performance.now() - begin), log: relative(dir, stdout), ...(killed ? { timeout } : {}), ...(problem ? { problem } : {}) }
                console.log(`${exitCode === 0 ? 'PASS' : 'FAIL'} ${id} (${entry.durationMs} ms)`)
                resolveStep(entry)
            })
        })
    })
}

function browserTests(report) {
    const tests = []
    function visit(suite) {
        for (const spec of suite.specs ?? []) {
            for (const test of spec.tests)
                tests.push({
                    title: spec.title,
                    project: test.projectName,
                    status: test.status,
                    results: test.results,
                    id: spec.id,
                    line: spec.line,
                    file: spec.file,
                })
        }
        for (const child of suite.suites ?? []) visit(child)
    }
    for (const suite of report?.suites ?? []) visit(suite)
    return tests
}
const expectedProjects = ['chromium-desktop', 'chromium-mobile', 'webkit-mobile']
const key = (id, tuple) => [id, tuple.layout, tuple.editor, tuple.variant ?? ''].join(' / ')
function comparison(tests, name, required, itemKey) {
    const expected = new Set(required)
    const projects = Object.fromEntries(expectedProjects.map((project) => [project, new Set()]))
    for (const test of tests) {
        if (test.status !== 'expected' || !projects[test.project]) continue
        for (const attachment of test.results.flatMap((result) => result.attachments ?? [])) {
            if (attachment.name !== name || !attachment.body) continue
            for (const item of JSON.parse(Buffer.from(attachment.body, 'base64').toString('utf8'))) {
                projects[test.project].add(itemKey(item))
            }
        }
    }
    const projectsResult = Object.fromEntries(
        Object.entries(projects).map(([project, items]) => [
            project,
            {
                required: expected.size,
                covered: items.size,
                missing: required.filter((item) => !items.has(item)),
                extra: [...items].filter((item) => !expected.has(item)),
            },
        ]),
    )
    return {
        projects: projectsResult,
        items: projects,
        complete: Object.values(projectsResult).every((result) => !result.missing.length && !result.extra.length),
    }
}
function coverage(dir, tests) {
    const tuples = Object.entries(requirements.widgets).flatMap(([id, item]) => item.combos.map((tuple) => key(id, tuple)))
    const mounted = comparison(tests, 'mounted-tuples', tuples, (item) => key(item.id, item))
    const primary = comparison(tests, 'primary-tuples', tuples, (item) => key(item.id, item))
    const states = Object.entries(requirements.widgets).flatMap(([id, item]) => {
        const kind = item.category === 'information' || item.category === 'action' ? 'display' : 'field'
        return requirements.states[kind].map((state) => id + ' / ' + state)
    })
    const state = comparison(tests, 'widget-states', states, (item) => item.id + ' / ' + item.state)
    const registry = Object.fromEntries(
        Object.entries(mounted.items).map(([project, items]) => {
            const ids = new Set([...items].map((item) => item.split(' / ')[0]))
            return [project, { required: Object.keys(requirements.widgets).length, mounted: ids.size, missing: Object.keys(requirements.widgets).filter((id) => !ids.has(id)) }]
        }),
    )
    writeJson(resolve(dir, 'tuple-coverage.json'), { mounted: mounted.projects, primary: primary.projects })
    writeJson(resolve(dir, 'state-coverage.json'), state.projects)
    writeJson(resolve(dir, 'registry-coverage.json'), registry)
    return { tuples: mounted.projects, primary: primary.projects, state: state.projects, complete: mounted.complete, primaryComplete: primary.complete, stateComplete: state.complete }
}
function checks(dir, steps) {
    const byStep = new Map(steps.map((step) => [step.id, step]))
    const ran = (...ids) => ids.every((id) => byStep.get(id)?.exitCode === 0)
    const browser = readJson(resolve(dir, 'e2e-results.json'))
    const unit = readJson(resolve(dir, 'unit-results.json'))
    const legacy = readJson(resolve(dir, 'regression-e2e.json'))
    const legacyTests = browserTests(legacy)
    const tests = browserTests(browser)
    const complete = ran('widgets-e2e') && tests.length > 0 && tests.every((test) => test.status === 'expected')
    const has = (pattern) => expectedProjects.every((project) => tests.some((test) => test.project === project && test.status === 'expected' && test.title.includes(pattern)))
    const matrix = coverage(dir, tests)
    const appTests = readJson(resolve(dir, 'regression-unit.json'))
    const mcr = readJson(resolve('artifacts/mcr/acceptance.json'))
    const coverageReport = readJson(resolve(dir, 'coverage/coverage-summary.json'))
    const audit = readJson(resolve(dir, 'architecture-audit.json'))
    const inventory = readJson(resolve(dir, 'inventory.json'))
    const diff = readJson(resolve(dir, 'inventory-diff.json'))
    const preflight = readJson(resolve(root, 'preflight/environment.json')) ?? readJson('scripts/widgets/baseline/preflight.json')
    if (preflight) writeJson(resolve(dir, 'preflight-summary.json'), preflight)
    const results = {
        'declaration-oracle': {
            ok: ran('inventory-check') && inventory?.values?.length > 0 && Boolean(diff?.deterministic) && !diff?.pending?.length,
            evidence: ['inventory.json', 'inventory-diff.json', 'inventory-check.log'],
        },
        'upgrade-mutation': { ok: ran('inventory-mutations'), evidence: ['inventory-mutations.log'] },
        'browser-api-probes': { ok: has('G01 runtime API probe'), evidence: ['e2e-results.json'] },
        'all-canonical-contracts': { ok: ran('widget-unit') && unit?.numPassedTests >= Object.keys(requirements.widgets).length, evidence: ['unit-results.json'] },
        'typed-negative-tests': { ok: ran('typecheck'), evidence: ['typecheck.log'] },
        'registration-mutations': { ok: ran('registry-mutations'), evidence: ['registry-mutations.log'] },
        'card-dom': { ok: has('G03 card semantics'), evidence: ['e2e-results.json'] },
        'narrow-layout': { ok: has('G03/G09 narrow card, long text'), evidence: ['e2e-results.json'] },
        'interaction-targets': { ok: has('G03 card semantics'), evidence: ['e2e-results.json'] },
        'all-tuples-mounted': { ok: matrix.complete, evidence: ['tuple-coverage.json', 'registry-coverage.json', 'e2e-results.json'] },
        'all-tuples-primary-outputs': { ok: matrix.primaryComplete, evidence: ['tuple-coverage.json', 'e2e-results.json'] },
        'all-r1-value-boundaries': { ok: has('G04 all value boundaries'), evidence: ['e2e-results.json', 'unit-results.json'] },
        'infrastructure-catalog': { ok: has('G04 infrastructure catalog'), evidence: ['e2e-results.json'] },
        'cancel-focus': { ok: has('G05 confirmation, escape'), evidence: ['e2e-results.json', 'unit-results.json'] },
        'failure-retry': { ok: has('G05 confirmation, escape'), evidence: ['e2e-results.json'] },
        'async-conflict': { ok: has('G05 pending and in-flight conflict'), evidence: ['e2e-results.json'] },
        'stale-result-unmount': { ok: has('G05 stale async result and unmount'), evidence: ['e2e-results.json'] },
        'all-commit-intents': { ok: has('G05 all commit intents'), evidence: ['e2e-results.json'] },
        'confirmation-policies': { ok: has('G05 confirmation policies'), evidence: ['e2e-results.json'] },
        'keyboard-touch': { ok: has('G05/G06 touch or keyboard') && has('G05 actual wheel selection'), evidence: ['e2e-results.json'] },
        'a11y-automation': { ok: has('G06 automated accessibility'), evidence: ['e2e-results.json'] },
        'contrast-and-targets': { ok: has('G06 contrast and target sizes'), evidence: ['e2e-results.json'] },
        'gallery-navigation': { ok: has('G07 signed-in debug entry'), evidence: ['e2e-results.json'] },
        'r2-d-dispositions': { ok: has('G07 deferred catalog'), evidence: ['e2e-results.json'] },
        'all-applicable-states': { ok: matrix.stateComplete, evidence: ['state-coverage.json', 'e2e-results.json'] },
        'legal-fixture-controls': { ok: has('G07 legal fixture editing'), evidence: ['e2e-results.json'] },
        'scenario-fixtures': { ok: has('G07 audited scenarios'), evidence: ['e2e-results.json', 'scenario-coverage.json'] },
        'import-boundary': { ok: ran('audit') && audit?.errors.length === 0, evidence: ['architecture-audit.json'] },
        'privacy-spies': { ok: has('G08 isolated host and redacted password'), evidence: ['e2e-results.json'] },
        'synthetic-download': { ok: has('G08 synthetic download'), evidence: ['e2e-results.json'] },
        'native-file-validation': { ok: has('G08 native files'), evidence: ['e2e-results.json'] },
        'safe-previews-and-resource-release': { ok: has('G08 upload lifecycle and resources'), evidence: ['e2e-results.json'] },
        'unsafe-values': { ok: ran('widget-unit') && unit?.testResults?.some((file) => file.assertionResults.some((item) => item.title.startsWith('rejects external target') && item.status === 'passed')), evidence: ['unit-results.json'] },
        'locale-and-theme': { ok: has('G09 locale and theme'), evidence: ['e2e-results.json'] },
        'reviewed-visual-diffs': { ok: has('G09 reviewed visual diff for Cell') && has('G09 reviewed visual diff for narrow'), evidence: ['e2e-results.json'] },
        'existing-browser-regression': {
            ok: ran('regression-e2e') && legacyTests.length > 0 && legacyTests.every((test) => ['expected', 'skipped'].includes(test.status)) && legacy?.stats?.skipped <= (preflight?.browser?.skipped ?? -1),
            evidence: ['regression-e2e.json', 'regression-e2e.log', 'preflight-summary.json'],
        },
        'existing-vue-regression': { ok: ran('regression-unit') && appTests?.numPassedTests > 0, evidence: ['regression-unit.json'] },
        licensing: { ok: ran('licensing'), evidence: ['licensing.log'] },
        'mcr-regression': { ok: ran('mcr-check', 'mcr-accept') && mcr?.result === 'PASS', evidence: ['mcr-check.log', 'mcr-accept.log', 'mcr-regression.json'] },
        'lint-format-build': { ok: ran('oxlint', 'eslint', 'format', 'typecheck', 'build'), evidence: ['oxlint.log', 'eslint.log', 'format.log', 'typecheck.log', 'build.log'] },
        'coverage-thresholds': { ok: ran('widget-unit') && ['lines', 'statements', 'functions', 'branches'].every((kind) => (coverageReport?.total?.[kind]?.pct ?? 0) >= (kind === 'branches' ? 85 : 90)), evidence: ['coverage/coverage-summary.json'] },
        'negative-mutation-matrix': { ok: ran('audit', 'inventory-mutations', 'registry-mutations') && has('G11 negative interaction matrix'), evidence: ['architecture-audit.json', 'inventory-mutations.log', 'registry-mutations.log', 'e2e-results.json'] },
        'evidence-integrity': { ok: ran('audit') && preflight?.baseline === git('rev-parse', 'main') && preflight?.node === process.version && complete, evidence: ['architecture-audit.json', 'run-manifest.json'] },
    }
    const gates = Object.fromEntries(
        Object.entries(verification).map(([id, keys]) => {
            const items = keys.map((key) => ({ id: key, ...results[key], ok: Boolean(results[key]?.ok) }))
            return [id, { result: items.every((item) => item.ok) ? 'PASS' : 'BLOCKED', items }]
        }),
    )
    const scenarios = Object.fromEntries(Object.entries(results).map(([id, result]) => [id, { ...result, ok: Boolean(result.ok) }]))
    writeJson(resolve(dir, 'scenario-coverage.json'), scenarios)
    writeJson(resolve(dir, 'regression-results.json'), {
        baseline: preflight,
        current: { browser: legacy?.stats, unit: appTests?.numPassedTests, mcr: mcr?.result },
        existingSkips: legacyTests.filter((test) => test.status === 'skipped').map(({ title, project, id }) => ({ title, project, id })),
    })
    if (mcr) writeJson(resolve(dir, 'mcr-regression.json'), { result: mcr.result, report: mcr.report, runId: mcr.runId })
    return { gates, tests: { widgetUnit: unit?.numPassedTests, widgetBrowser: browser?.stats, regressionUnit: appTests?.numPassedTests, regressionBrowser: legacy?.stats }, matrix }
}

function markdown(dir, manifest, result) {
    const rows = Object.entries(result.gates).map(
        ([id, gate]) =>
            `| ${id} | ${gate.result} | ${
                gate.items
                    .filter((item) => !item.ok)
                    .map((item) => item.id)
                    .join(', ') || '—'
            } | ${[...new Set(gate.items.flatMap((item) => item.evidence))].map((path) => '`' + path + '`').join(', ')} |`,
    )
    const evidenceRows = Object.entries(result.matrix.tuples).map(([project, mounted]) => {
        const primary = result.matrix.primary[project]
        const state = result.matrix.state[project]
        return `| ${project} | ${mounted.covered}/${mounted.required} | ${primary.covered}/${primary.required} | ${state.covered}/${state.required} |`
    })
    const commandRows = manifest.commands.map((step) => `| ${step.id} | \`${step.command}\` | ${step.exitCode} | \`${step.log}\` |`)
    const deferred = requirements.deferred.map((item) => `- \`${item.id}\`（${item.priority}）${item.reason}`)
    const counts = (summary) => (summary ? `${summary.expected} 通过，${summary.unexpected} 失败，${summary.skipped} 跳过，${summary.flaky} 不稳定` : '缺少浏览器结果')
    return ['# Widget System 验收报告', '', '`' + result.status + '`', '', `运行目录 \`${relative(process.cwd(), dir)}\`。开始时间 ${manifest.started}，结束时间 ${manifest.ended}。`, `基线 \`${manifest.baseline}\`，源码提交 \`${manifest.head}\`，工作树哈希 \`${manifest.worktreeHash}\`。`, `环境 ${manifest.platform} ${manifest.arch} ${manifest.osRelease}，Node ${manifest.node}，npm ${manifest.npm}，TDesign ${manifest.tdesign}，Playwright ${manifest.playwright}。`, `浏览器 ${manifest.browsers.map((browser) => browser.name + ' ' + browser.version).join('、')}。移动验证使用模拟视口与触摸。`, '', '| 门禁 | 结果 | 缺失或失败的条件 | 证据 |', '| --- | --- | --- | --- |', ...rows, '', '## 命令结果', '', '| 检查 | 命令 | 退出码 | 日志 |', '| --- | --- | --- | --- |', ...commandRows, '', '## 覆盖清单', '', '| 浏览器 | 实际挂载 tuple | 主交互输出 tuple | 适用控件状态 |', '| --- | --- | --- | --- |', ...evidenceRows, '', `- Widget 单测通过 ${result.tests.widgetUnit ?? 0} 项。浏览器测试 ${counts(result.tests.widgetBrowser)}。`, `- 应用回归单测通过 ${result.tests.regressionUnit ?? 0} 项。浏览器测试 ${counts(result.tests.regressionBrowser)}。`, '- 测试 ID、浏览器、结果及附件见 `e2e-results.json` 和 `unit-results.json`。', '- 预检、既有跳过项及验收后回归结果见 `regression-results.json`。', '', '## 延后范围', '', ...deferred, '', '用 `npm run widgets:accept` 重跑，使用 `npm run widgets:report` 读取同次运行并校验证据哈希。', ''].join('\n')
}

if (command === 'accept') {
    const dir = resolve(root, new Date().toISOString().replaceAll(':', '-') + '-' + process.pid)
    mkdirSync(dir, { recursive: true })
    const start = new Date().toISOString()
    const original = digest()
    const tasks = [
        ['inventory-check', 'npm', ['run', 'widgets:check']],
        ['audit', 'npm', ['run', 'widgets:audit']],
        ['widget-unit', 'npm', ['run', 'widgets:test']],
        ['oxlint', 'node_modules/.bin/oxlint', ['.']],
        ['eslint', 'node_modules/.bin/eslint', ['.']],
        ['format', 'npm', ['run', 'format:check']],
        ['licensing', 'npm', ['run', 'check:licensing']],
        ['mcr-check', 'npm', ['run', 'mcr:check']],
    ]
    const steps = await Promise.all(tasks.map(([id, executable, argv]) => run(dir, id, executable, argv)))
    steps.push(await run(dir, 'typecheck', 'npm', ['run', 'type-check']))
    steps.push(await run(dir, 'build', 'npm', ['run', 'build-only']))
    steps.push(await run(dir, 'regression-unit', 'npm', ['run', 'test:unit', '--', '--run', '--reporter=json', '--outputFile', resolve(dir, 'regression-unit.json')]))
    steps.push(await run(dir, 'mcr-accept', 'npm', ['run', 'mcr:accept'], 300_000))
    for (const [id, script] of [
        ['inventory-mutations', 'inventory-mutations.mjs'],
        ['registry-mutations', 'registry-mutations.mjs'],
    ]) {
        if (existsSync(resolve('scripts/widgets', script))) steps.push(await run(dir, id, 'node', [resolve('scripts/widgets', script)]))
    }
    const regressionPort = process.env.WEMATRIX_WIDGET_REGRESSION_PORT
    const widgetBrowser = () => run(dir, 'widgets-e2e', 'npm', ['run', 'widgets:e2e'], 600_000)
    const appBrowser = () =>
        run(dir, 'regression-e2e', 'node_modules/.bin/playwright', ['test', '--project=chromium', '--project=webkit', '--workers=4', '--reporter=json'], 600_000, {
            PLAYWRIGHT_JSON_OUTPUT_FILE: resolve(dir, 'regression-e2e.json'),
            ...(regressionPort ? { WEMATRIX_PLAYWRIGHT_PORT: regressionPort } : {}),
        })
    if (regressionPort && regressionPort !== (process.env.WEMATRIX_PLAYWRIGHT_PORT ?? '5174')) {
        steps.push(...(await Promise.all([widgetBrowser(), appBrowser()])))
    } else {
        steps.push(await widgetBrowser(), await appBrowser())
    }
    for (const path of fileList(dir).filter((path) => /\.(?:log|json|md)$/.test(path))) {
        const text = readFileSync(path, 'utf8')
        const sanitized = templateFixtures.reduce((value, marker) => value.replaceAll(marker, '[redacted]'), text)
        if (sanitized !== text) writeFileSync(path, sanitized)
    }
    const evidence = checks(dir, steps)
    const browsers = readJson('node_modules/playwright-core/browsers.json')?.browsers ?? []
    const platform = os.platform()
    const unchanged = digest() === original
    const result = {
        status: steps.every((step) => step.exitCode === 0) && platform === 'darwin' && unchanged && Object.values(evidence.gates).every((gate) => gate.result === 'PASS') ? PASS : BLOCKED,
        ...evidence,
        platform,
        worktreeIntegrity: unchanged,
    }
    const manifest = {
        head: git('rev-parse', 'HEAD'),
        baseline: git('rev-parse', 'main'),
        worktreeHash: original,
        started: start,
        ended: new Date().toISOString(),
        platform,
        arch: os.arch(),
        osRelease: os.release(),
        node: process.version,
        npm: execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim(),
        tdesign: readJson('node_modules/tdesign-mobile-vue/package.json')?.version,
        playwright: readJson('node_modules/@playwright/test/package.json')?.version,
        browsers: browsers.filter((browser) => ['chromium', 'webkit'].includes(browser.name)).map((browser) => ({ name: browser.name, version: browser.browserVersion, revision: browser.revision })),
        port: process.env.WEMATRIX_PLAYWRIGHT_PORT ?? '5174',
        regressionPort: regressionPort ?? process.env.WEMATRIX_PLAYWRIGHT_PORT ?? '5174',
        commands: steps,
        tests: result.tests,
        evidence: Object.fromEntries(fileList(dir).map((path) => [relative(dir, path), hash(readFileSync(path))])),
    }
    writeJson(resolve(dir, 'run-manifest.json'), manifest)
    writeJson(resolve(dir, 'final-status.json'), result)
    const report = markdown(dir, manifest, result)
    writeFileSync(resolve(dir, 'acceptance.md'), report)
    writeFileSync(docsReport, report)
    writeJson(latest, { path: relative(root, dir), status: result.status, manifestSha256: hash(readFileSync(resolve(dir, 'run-manifest.json'))), statusSha256: hash(readFileSync(resolve(dir, 'final-status.json'))) })
    console.log(result.status + ' ' + relative(process.cwd(), dir))
    process.exitCode = result.status === PASS ? 0 : 1
} else if (command === 'report') {
    const pointer = readJson(latest)
    const dir = pointer && resolve(root, pointer.path)
    const manifest = dir && readJson(resolve(dir, 'run-manifest.json'))
    const result = dir && readJson(resolve(dir, 'final-status.json'))
    const valid = manifest && result && Object.entries(manifest.evidence).every(([file, digest]) => existsSync(resolve(dir, file)) && hash(readFileSync(resolve(dir, file))) === digest) && hash(readFileSync(resolve(dir, 'run-manifest.json'))) === pointer.manifestSha256 && hash(readFileSync(resolve(dir, 'final-status.json'))) === pointer.statusSha256
    if (!valid) {
        console.error(BLOCKED + ' · 缺少完整运行记录或证据哈希不符。')
        process.exitCode = 1
    } else {
        console.log(markdown(dir, manifest, result))
        process.exitCode = result.status === PASS ? 0 : 1
    }
} else {
    console.error('Use accept or report.')
    process.exitCode = 1
}
