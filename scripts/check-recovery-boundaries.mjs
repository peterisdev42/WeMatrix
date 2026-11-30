import { readdirSync, readFileSync } from 'node:fs'
import { dirname, extname, relative, resolve, sep } from 'node:path'
import ts from 'typescript'

const sources = resolve('src')
const recovery = resolve(sources, 'services/recovery')
const production = list(recovery).filter((path) => path.endsWith('.ts'))
const forbidden = new Set(['Buffer', 'console', 'localStorage', 'sessionStorage', 'indexedDB', 'sendBeacon', 'fetch', 'XMLHttpRequest', 'WebSocket', 'exportKey', 'toJSON', 'telemetry', 'random', 'require', 'Function', 'HmacAuthenticator', 'FakeAccountData', 'FakeMatrix'])
const fixtures = readFileSync('tests/recovery/fixtures.ts', 'utf8')
const secrets = [...fixtures.matchAll(/(?:prf|recoveryKey): '([A-Za-z0-9_-]{43})'/g)].map(([, value]) => value)
const issues = []
if (secrets.length !== 2) issues.push('Expected exactly two secret vector fields')
if (production.length === 0) issues.push('No recovery source files found')

function list(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = resolve(directory, entry.name)
        return entry.isDirectory() ? list(path) : [path]
    })
}

function insideRecovery(path) {
    return path === recovery || path.startsWith(recovery + sep)
}

function inspect(path, text, check) {
    const ast = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    function visit(node) {
        check(node)
        ts.forEachChild(node, visit)
    }
    visit(ast)
}

for (const path of production) {
    const source = readFileSync(path, 'utf8')
    const report = (issue) => issues.push(relative('.', path) + ' ' + issue)
    if (secrets.some((secret) => source.includes(secret))) report('contains a fixed secret fixture')
    inspect(path, source, (node) => {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
            const specifier = node.moduleSpecifier.text
            if (!specifier?.startsWith('./') || !insideRecovery(resolve(dirname(path), specifier))) {
                report('references a module outside Recovery')
            }
        }
        if ((ts.isIdentifier(node) || ts.isStringLiteral(node)) && forbidden.has(node.text) && !(node.text === 'fetch' && relative(recovery, path) === 'browser-rp-discovery.ts')) {
            report('references forbidden API or test double ' + node.text)
        }
        if (ts.isCallExpression(node)) {
            if (node.expression.kind === ts.SyntaxKind.ImportKeyword) report('uses dynamic import')
            if (ts.isIdentifier(node.expression) && node.expression.text === 'eval') report('uses eval')
        }
        if (ts.isImportEqualsDeclaration(node) || ts.isImportTypeNode(node)) {
            report('uses an unchecked import form')
        }
    })
}

for (const path of list(sources).filter((path) => !insideRecovery(path))) {
    if (!['.vue', '.ts', '.tsx', '.js', '.jsx', '.mts', '.mjs'].includes(extname(path))) continue
    const source = readFileSync(path, 'utf8')
    const code = path.endsWith('.vue') ? [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join('\n') : source
    inspect(path, code, (node) => {
        if (!ts.isStringLiteral(node)) return
        const specifier = node.text
        const target = specifier.startsWith('@/') ? resolve(sources, specifier.slice(2)) : resolve(dirname(path), specifier)
        if (insideRecovery(target)) issues.push(relative('.', path) + ' links Recovery into application code')
    })
}

if (issues.length) {
    for (const issue of issues) process.stderr.write(issue + '\n')
    process.exitCode = 1
} else {
    process.stdout.write(`Recovery boundary and fixture checks passed for ${production.length} production files\n`)
}
