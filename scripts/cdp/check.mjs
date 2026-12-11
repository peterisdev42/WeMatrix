import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, extname, relative, sep } from 'node:path'
import ts from 'typescript'
import { parse } from '@vue/compiler-sfc'

const src = resolve('src')
const cdp = resolve(src, 'cdp')
const index = resolve(cdp, 'index.ts')
const isCdp = (path) => path === cdp || path.startsWith(cdp + sep)
const isPages = (path) => path.startsWith(resolve(cdp, 'pages') + sep)
const isTest = (path) => path.includes(sep + '__tests__' + sep)
const errors = []
const edges = new Map()
const files = readdirSync(src, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile() && /\.(?:ts|vue)$/.test(item.name))
    .map((item) => resolve(item.parentPath, item.name))

function importTargets(contents, path) {
    if (extname(path) === '.vue') {
        const { descriptor } = parse(contents, { filename: path })
        contents = [descriptor.script?.content, descriptor.scriptSetup?.content].filter(Boolean).join('\n')
    }
    const ast = ts.createSourceFile(path + '.ts', contents, ts.ScriptTarget.Latest, true)
    const imports = []
    function visit(node) {
        let specifier
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier
        if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) specifier = node.arguments[0]
        if (specifier && ts.isStringLiteralLike(specifier)) imports.push(specifier.text)
        ts.forEachChild(node, visit)
    }
    visit(ast)
    return imports
}

function localTarget(path, specifier) {
    const root = specifier.startsWith('@/') ? resolve(src, specifier.slice(2))
        : specifier.startsWith('.') ? resolve(path, '..', specifier) : undefined
    if (!root) return
    return [root + '.ts', root + '.vue', resolve(root, 'index.ts'), root].find((candidate) => existsSync(candidate))
}

function block(path, specifier, message) {
    errors.push(relative(src, path) + ' → ' + specifier + ' ' + message)
}

for (const path of files) {
    const contents = readFileSync(path, 'utf8')
    for (const specifier of importTargets(contents, path)) {
        const target = localTarget(path, specifier)
        const core = isCdp(path) && !isPages(path) && !isTest(path)
        if (core && /^(?:matrix-js-sdk|@tanstack\/vue-virtual)(?:\/|$)/.test(specifier)) {
            block(path, specifier, 'imports a forbidden package')
        }
        if (!target) continue
        if (core && (isPages(target) || /^(?:mcr|mcr-ui|matrix|stores|settings\.ts|widgets|pages)(?:\/|$)|^components\/(?:Settings|VirtualList|AppHeader)/.test(relative(src, target)))) {
            block(path, specifier, 'imports a forbidden application module')
        }
        if ((!isCdp(path) || isPages(path)) && isCdp(target) && target !== index && !isPages(target)) {
            block(path, specifier, 'must use the CDP public entry')
        }
        if (isCdp(path) && isCdp(target) && !isTest(path)) {
            const targets = edges.get(path) ?? []
            targets.push(target)
            edges.set(path, targets)
        }
    }
}

const visited = new Set()
const resolving = new Set()
function visit(path) {
    if (resolving.has(path)) {
        errors.push('CDP cycle: ' + [...resolving, path].map((file) => relative(src, file)).join(' → '))
        return
    }
    if (visited.has(path)) return
    resolving.add(path)
    for (const next of edges.get(path) ?? []) visit(next)
    resolving.delete(path)
    visited.add(path)
}
for (const path of edges.keys()) visit(path)
if (errors.length) {
    console.error(errors.join('\n'))
    process.exitCode = 1
} else {
    console.log('CDP architecture boundaries and imports passed')
}
