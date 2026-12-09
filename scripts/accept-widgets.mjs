import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { arch, platform, release, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { consumerIssues } from './mcr/boundary.mjs'

const artifacts = resolve('artifacts/widget-system-v2')
const baseline = resolve(process.env.WIDGET_BASELINE ?? join(artifacts, 'baseline'))
const run = join(artifacts, new Date().toISOString().replaceAll(':', '-'))
mkdirSync(run, { recursive: true })

const checks = {}
const env = {
    ...process.env,
    CI: '1',
    PLAYWRIGHT_HTML_OPEN: 'never',
    WEMATRIX_E2E_PORT: process.env.WEMATRIX_E2E_PORT ?? '4194',
    WIDGET_BASELINE: baseline,
    WIDGET_EVIDENCE: join(run, 'visual'),
    PLAYWRIGHT_JSON_OUTPUT_FILE: join(run, 'playwright.json'),
}

function check(name, inspect) {
    try {
        const detail = inspect()
        checks[name] = { passed: true, detail }
    } catch (error) {
        checks[name] = { passed: false, detail: String(error) }
    }
    console.log(`${checks[name].passed ? 'PASS' : 'BLOCKED'} ${name}`)
}

async function runCheck(name, command, args) {
    const log = createWriteStream(join(run, name + '.log'))
    await new Promise((resolve) => log.once('open', resolve))
    const result = spawnSync(command, args, { env, stdio: ['ignore', log.fd, log.fd] })
    await new Promise((resolve) => log.end(resolve))
    check(name, () => {
        if (result.status !== 0) throw result.error ?? new Error(`Exit ${result.status ?? result.signal}`)
        return 'Exit 0'
    })
}

const variants = ['320-zh-CN-light', '390-zh-CN-light', '390-zh-CN-dark', '768-en-US-light', '1280-en-US-dark']
const groupIds = ['information', 'input', 'selection', 'date-time', 'files', 'actions', 'extended']

check('macos', () => {
    if (platform() !== 'darwin') throw new Error('The specification requires macOS')
    return `${platform()} ${release()} ${arch()} Node ${process.version}`
})
check('original-baseline', () => {
    const before = readFileSync(join(baseline, 'sha256.json'), 'utf8')
    const files = JSON.parse(before)
    for (const [path, hash] of Object.entries(files)) {
        const actual = createHash('sha256')
            .update(readFileSync(join(baseline, path)))
            .digest('hex')
        if (actual !== hash) throw new Error(`Frozen baseline mismatch: ${path}`)
    }
    for (const variant of variants) {
        if (!files[variant + '/geometry.json']) throw new Error(`Missing baseline geometry: ${variant}`)
    }
    return `${Object.keys(files).length} frozen evidence files`
})
check('scope-and-isolation', () => {
    const directory = 'src/widgets'
    const memberPrimitives = ['SegmentedControl.vue', 'SwipeRow.vue']
    const allowed = [...memberPrimitives, 'CellWidget.vue', 'CellWidgetEditor.vue', 'CellWidgetEditor.spec.ts', 'CellWidget.spec.ts', 'format.ts', 'format.spec.ts', 'gallery.ts', 'native-accessibility.ts', 'types.ts']
    const actual = readdirSync(directory)
    if (actual.some((name) => !allowed.includes(name))) throw new Error('Unexpected file in the Widget module')
    for (const name of memberPrimitives) {
        const issues = consumerIssues(`widgets/${name}`, readFileSync(join(directory, name), 'utf8'))
        if (issues.length) throw new Error(JSON.stringify(issues))
    }
    const sources = actual.map((name) => readFileSync(join(directory, name), 'utf8')).join('\n')
    if (/from\s+['"](?:matrix-js-sdk|@\/(?:matrix|mcr|mcr-ui|stores)(?:\/|['"]))/u.test(sources)) throw new Error('Widget module depends on application or Matrix state')
    return 'Widget module has the fixed structure and uses controlled local values'
})

await runCheck('type-check', 'npm', ['run', 'type-check'])
await runCheck('lint-oxlint', 'npm', ['exec', '--', 'oxlint', '.'])
await runCheck('lint-eslint', 'npm', ['exec', '--', 'eslint', '.'])
await runCheck('format-check', 'npm', ['run', 'format:check'])
await runCheck('build', 'npm', ['run', 'build'])
await runCheck('licensing', 'npm', ['run', 'check:licensing'])
await runCheck('unit-and-app', 'npm', ['run', 'test:unit', '--', '--run'])
await runCheck('mcr', 'npm', ['run', 'mcr:accept'])
const firefoxData = platform() === 'darwin' ? mkdtempSync(join(tmpdir(), 'wematrix-widget-firefox-')) : undefined
if (firefoxData) env.WEMATRIX_E2E_FIREFOX_DATA = firefoxData
// macOS owns cleanup of its temporary volume. Firefox may protect directories
// it created inside the isolated application data root even after it exits.
await runCheck('playwright', 'npm', ['run', 'test:e2e', '--', '--reporter=list,json', '--workers=4', '--output=' + join(run, 'playwright-results')])
check('visual-evidence', () => {
    const folder = join(env.WIDGET_EVIDENCE, 'chromium')
    for (const width of [320, 390, 768, 1280]) {
        for (const locale of ['zh-CN', 'en-US']) {
            for (const theme of ['light', 'dark']) {
                const variant = [width, locale, theme].join('-')
                const dir = join(folder, variant)
                for (const id of groupIds) {
                    if (!existsSync(join(dir, `group-${id}.png`))) throw new Error(`Missing ${variant} ${id}`)
                }
                if (readdirSync(dir).filter((name) => /^page-\d+\.png$/.test(name)).length < 2) throw new Error(`Missing scroll evidence: ${variant}`)
            }
        }
    }
    for (const variant of variants) {
        if (!existsSync(join(folder, variant, 'geometry.json'))) throw new Error(`Missing row comparison: ${variant}`)
    }
    if (readdirSync(join(folder, 'editors')).filter((name) => name.endsWith('.png')).length !== 20) throw new Error('Expected 20 opened native editor screenshots')
    return '16 viewport/locale/theme variants, scroll segments, 20 native editors and five baseline comparisons'
})

const passed = Object.values(checks).every(({ passed }) => passed)
const status = passed ? 'CELL_WIDGET_V2_TECHNICAL_PASS' : 'CELL_WIDGET_V2_TECHNICAL_BLOCKED'
writeFileSync(join(run, 'result.json'), JSON.stringify({ status, checks }, null, 4) + '\n')
console.log(status)
console.log(run)
if (!passed) process.exitCode = 1
