import { readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, extname, join, relative, resolve, posix } from 'node:path'
import ts from 'typescript'
import { readJson, root } from './canonical.mjs'

export function consumerIssues(path, source) {
    const issues = []
    const add = (code, detail) => issues.push({ code, id: path, detail })
    const modules = [...source.matchAll(/(?:from\s+|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)].map((match) => match[1])
    for (const id of modules) {
        const local = id.startsWith('@/') ? id.slice(2) : id.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), id)) : id.startsWith('/src/') ? id.slice(5) : undefined
        if (local?.startsWith('mcr/') && !/^mcr\/index(?:\.ts)?$/.test(local)) add('CONSUMER_MCR_ENTRY', id)
        if (/^(?:matrix-js-sdk(?:$|\/(?!lib\/@types\/)))|(?:^|[/])mock-service(?:\.|$)/.test(id) && /^(?:components\/mcr\/|mcr-ui\/|pages\/SettingsPage\.vue$)/.test(path)) {
            add('CONSUMER_SERVICE_BOUNDARY', id)
        }
        if (/^(?:node:|typescript$)|(?:sdk-base\.json|diagnostics\.json)|scripts\/mcr(?:-ui)?\//.test(id) && /^(?:components\/mcr\/|mcr-ui\/|matrix\/mcr-|widgets\/)/.test(path)) {
            add('CONSUMER_RUNTIME_TOOL', id)
        }
        if (/^widgets\/(?!gallery\.ts$)(?!.*\.spec\.ts$)/.test(path) && (/^(?:mcr|mcr-ui|matrix|stores|pages|router)(?:[/.]|$)|^widgets\/gallery(?:\.|$)/.test(local ?? '') || /^matrix-js-sdk(?:$|\/)/.test(id))) {
            add('WIDGET_DEPENDENCY', id)
        }
    }
    return issues
}

export function verifyBoundary(workspace = root) {
    const runtime = join(workspace, 'src/mcr')
    const issues = []
    const visited = new Set()
    const add = (code, id, detail) => issues.push({ code, id: relative(workspace, id), detail })
    function visit(file) {
        if (visited.has(file)) return
        visited.add(file)
        if (extname(file) === '.json') return
        const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
        function dependency(node, typeOnly) {
            if (typeOnly) return
            if (!node || !ts.isStringLiteralLike(node)) {
                add('DYNAMIC_DEPENDENCY', file, 'Non-literal runtime dependency')
                return
            }
            if (!node.text.startsWith('./') && !node.text.startsWith('../')) {
                add('EXTERNAL_DEPENDENCY', file, node.text)
                return
            }
            let actual
            try {
                actual = realpathSync(resolve(dirname(file), node.text))
            } catch {
                add('UNRESOLVED_DEPENDENCY', file, node.text)
                return
            }
            const path = relative(runtime, actual)
            const generated = path.split(/[\\/]/)[0] === 'generated'
            if (path.startsWith('..') || (generated && path.split(/[\\/]/).join('/') !== 'generated/pilot-sources.json')) {
                add('RUNTIME_BOUNDARY', file, node.text)
            } else visit(actual)
        }
        function traverse(node) {
            if (ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) {
                dependency(node.moduleSpecifier, node.isTypeOnly || node.importClause?.isTypeOnly)
            } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
                dependency(node.arguments[0], false)
            } else if (ts.isIdentifier(node) && ['require', 'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB', 'process', 'globalThis', 'eval'].includes(node.text)) {
                add('RUNTIME_GLOBAL', file, node.text)
            }
            ts.forEachChild(node, traverse)
        }
        traverse(source)
    }
    for (const entry of readdirSync(runtime, { recursive: true })) {
        if (entry.endsWith('.ts') && !entry.endsWith('.d.ts')) visit(join(runtime, entry))
    }
    const src = join(workspace, 'src')
    for (const entry of readdirSync(src, { recursive: true })) {
        if (/\.(?:vue|ts)$/.test(entry) && !entry.startsWith('mcr/') && !entry.startsWith('__tests__/')) {
            issues.push(...consumerIssues(entry, readFileSync(join(src, entry), 'utf8')))
        }
    }
    const manifest = readJson(join(workspace, 'package.json'))
    if (manifest.scripts?.['mcr:accept'] !== 'node scripts/mcr/cli.mjs accept') {
        add('ACCEPTANCE_ENTRY', join(workspace, 'package.json'), 'Unexpected acceptance entry point')
    }
    return issues
}
