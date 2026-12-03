import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { parse } from '@vue/compiler-sfc'
import ts from 'typescript'

const root = 'src/widgets'
const out = process.env.WIDGET_EVIDENCE_DIR ?? 'artifacts/widgets/audit'
const allowedPackages = new Set(['vue', 'vue-i18n', 'tdesign-mobile-vue', 'tdesign-icons-vue-next', '@tanstack/vue-virtual'])
const docs = JSON.parse(readFileSync('scripts/widgets/baseline/requirements.json', 'utf8'))
const policy = JSON.parse(readFileSync('scripts/widgets/mapping-policy.json', 'utf8'))
function files(path) {
    return readdirSync(path, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(join(path, entry.name)) : [join(path, entry.name)]))
}
function scan(sourcePath, source) {
    if (sourcePath.endsWith('.vue')) {
        const parsed = parse(source, { filename: sourcePath })
        const { script, scriptSetup, template } = parsed.descriptor
        return {
            source: (script?.content ?? '') + '\n' + (scriptSetup?.content ?? ''),
            errors: [...parsed.errors.map((error) => (typeof error === 'string' ? error : error.message)), ...(/\bv-html\s*=/.test(template?.content ?? '') ? ['Raw HTML directive'] : [])],
        }
    }
    return { source, errors: [] }
}
function projectPath(origin, specifier) {
    const target = specifier.startsWith('@/') ? 'src/' + specifier.slice(2) : join(dirname(origin), specifier)
    return [target, target + '.ts', target + '.vue', target + '.json', join(target, 'index.ts')].find((candidate) => existsSync(candidate) && /\.(?:ts|vue|json)$/.test(candidate))
}
function architecture(overrides = {}) {
    const errors = []
    const edges = []
    const visited = new Set()
    function check(file, core, via) {
        const graphKey = (core ? 'core:' : 'ui:') + file
        if (visited.has(graphKey)) return
        visited.add(graphKey)
        if (/^src\/(?:stores|matrix|mcr|mcr-ui|router|pages|services)\//.test(file) || (core && !file.startsWith(root + '/core/'))) {
            errors.push({ rule: 'import-boundary', file, via })
            return
        }
        if (file.endsWith('.json')) return
        const { source, errors: parseErrors } = scan(file, overrides[file] ?? readFileSync(file, 'utf8'))
        for (const error of parseErrors) errors.push({ rule: 'source', file, error })
        const ast = ts.createSourceFile(file + '.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
        const imports = new Set()
        function visit(node) {
            if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) imports.add(node.moduleSpecifier.text)
            if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
                if (node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) imports.add(node.arguments[0].text)
                else errors.push({ rule: 'dynamic-import', file })
            }
            ts.forEachChild(node, visit)
        }
        visit(ast)
        for (const specifier of imports) {
            const target = specifier.startsWith('.') || specifier.startsWith('@/') ? projectPath(file, specifier) : undefined
            if (target) {
                edges.push({ from: file, to: target })
                check(target, core, file)
                continue
            }
            const pkg = specifier
                .split('/')
                .slice(0, specifier.startsWith('@') ? 2 : 1)
                .join('/')
            if (core || !allowedPackages.has(pkg)) errors.push({ rule: 'import-boundary', file, specifier })
        }
    }
    for (const file of files(root).filter((file) => /\.(?:vue|ts)$/.test(file) && !/(?:spec|widget-types)\.ts$/.test(file))) {
        check(file, file.startsWith(root + '/core/'))
    }
    return { edges, errors }
}
const result = architecture()
const mutations = [
    { id: 'core-business-import', detected: architecture({ [root + '/core/session.ts']: "import '@/stores/matrix'" }).errors.some((item) => item.rule === 'import-boundary') },
    { id: 'ui-business-import', detected: architecture({ [root + '/components/adapters.ts']: "import '@/mcr'" }).errors.some((item) => item.rule === 'import-boundary') },
]
const testFiles = [...files(root), 'e2e/widgets.spec.ts'].filter((file) => file.endsWith('.spec.ts'))
for (const file of testFiles) {
    const source = readFileSync(file, 'utf8')
    if (/\b(?:test|it|describe)\s*\.\s*(?:skip|todo|only)\s*(?:[.(]|$)/m.test(source)) result.errors.push({ rule: 'focused-or-incomplete-test', file })
}
const baseline = execFileSync('git', ['rev-parse', 'main'], { encoding: 'utf8' }).trim()
const prohibited = new Set([...execFileSync('git', ['diff', '--name-only', baseline], { encoding: 'utf8' }).trim().split('\n'), ...execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { encoding: 'utf8' }).trim().split('\n')].filter((file) => /^src\/(?:mcr|mcr-ui|matrix|stores)\/|^\.github\/|^src\/pages\/(?:CreateConversationPage|DetailsPage)\.vue$/.test(file)))
for (const file of prohibited) result.errors.push({ rule: 'scope', file })
for (const [name, entry] of Object.entries(policy)) {
    for (const id of entry.widgets ?? []) if (!Object.hasOwn(docs.widgets, id)) result.errors.push({ rule: 'unknown-mapped-widget', name, id })
}
for (const mutation of mutations) if (!mutation.detected) result.errors.push({ rule: 'negative-test', mutation: mutation.id })
mkdirSync(out, { recursive: true })
const report = { baseline, ...result, mutations, testFiles, canonical: Object.keys(docs.widgets).length, tuples: Object.values(docs.widgets).flatMap((item) => item.combos).length }
writeFileSync(resolve(out, 'architecture-audit.json'), JSON.stringify(report, null, 4) + '\n')
console.log(JSON.stringify({ errors: result.errors, edges: result.edges.length, mutations }, null, 4))
process.exitCode = result.errors.length ? 1 : 0
