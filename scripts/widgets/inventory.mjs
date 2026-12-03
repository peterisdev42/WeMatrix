import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import ts from 'typescript'

const pkgRoot = resolve('node_modules/tdesign-mobile-vue')
const packageInfo = JSON.parse(readFileSync(resolve(pkgRoot, 'package.json'), 'utf8'))
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const declaration = resolve(pkgRoot, packageInfo.types ?? packageInfo.typings)
const policyPath = 'scripts/widgets/mapping-policy.json'
const reviewedPath = 'scripts/widgets/baseline/tdesign-reviewed.json'
const sha = (text) => createHash('sha256').update(text).digest('hex')
const sort = (a, b) => a.localeCompare(b, 'en')
const stable = (value) => JSON.stringify(value, null, 4) + '\n'
const command = process.argv[2]
const out = process.env.WIDGET_EVIDENCE_DIR || 'artifacts/widgets/inventory'

function scan() {
    const compiler = ts.createProgram([declaration], { types: [], skipLibCheck: true, noEmit: true, strict: true })
    const checker = compiler.getTypeChecker()
    const main = compiler.getSourceFile(declaration)
    const symbol = main && checker.getSymbolAtLocation(main)
    if (!symbol) throw new Error('Missing public declarations: ' + declaration)
    const shape = (type, parent, includeType = true) =>
        type
            ?.getProperties()
            .map((property) => ({
                name: property.name,
                optional: Boolean(property.flags & ts.SymbolFlags.Optional),
                ...(includeType ? { type: checker.typeToString(checker.getTypeOfSymbolAtLocation(property, parent), parent, ts.TypeFormatFlags.NoTruncation) } : {}),
            }))
            .sort((a, b) => sort(a.name, b.name)) ?? []
    const values = []
    const types = []
    for (const exported of checker.getExportsOfModule(symbol)) {
        const resolved = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
        const source = resolved.valueDeclaration ?? resolved.declarations?.[0]
        if (!source) throw new Error('Unresolved export: ' + exported.name)
        const sourcePath = relative(pkgRoot, source.getSourceFile().fileName)
        if (!(resolved.flags & ts.SymbolFlags.Value)) {
            types.push({ name: exported.name, sourcePath })
            continue
        }
        const type = checker.getTypeOfSymbolAtLocation(resolved, source)
        const instance = type.getConstructSignatures()[0]?.getReturnType()
        const propsType = instance?.getProperty('$props')
        const slotsType = instance?.getProperty('$slots')
        const props = propsType ? shape(checker.getTypeOfSymbolAtLocation(propsType, source), source) : []
        const slots = slotsType ? shape(checker.getTypeOfSymbolAtLocation(slotsType, source), source) : []
        const methods = shape(type, source, false).map(({ name }) => name.replace(/@\d+$/, ''))
        const name = exported.name
        const classification = name.endsWith('Plugin') || ['install', 'default', 'Toast'].includes(name) ? 'plugin' : name === 'version' || name === 'tableInternalKey' ? 'utility' : instance || name === 'Typography' ? 'component' : 'unknown'
        values.push({
            name,
            sourcePath,
            classification,
            ...(resolved.name !== name ? { aliasOf: resolved.name } : {}),
            props: props.filter(({ name }) => !/^on[A-Z]/.test(name)),
            events: props.filter(({ name }) => /^on[A-Z]/.test(name)),
            slots,
            methods,
            ...(classification === 'component' && (!slotsType || !slots.length) ? { slotsDiagnostic: 'No named slots exposed by the public instance declaration.' } : {}),
            sourceSha256: sha(source.getSourceFile().text),
            ...(classification !== 'component' ? { signature: checker.typeToString(type).slice(0, 1024) } : {}),
        })
    }
    return { package: packageInfo.name, lockedVersion: lock.packages['node_modules/tdesign-mobile-vue']?.version, installedVersion: packageInfo.version, declaration: relative(pkgRoot, declaration), values: values.sort((a, b) => sort(a.name, b.name)), types: types.sort((a, b) => sort(a.name, b.name)) }
}

const inventory = scan()
if (command === 'scan') {
    process.stdout.write(stable(inventory))
} else {
    const baseline = JSON.parse(readFileSync(reviewedPath, 'utf8'))
    const policy = JSON.parse(readFileSync(policyPath, 'utf8'))
    const hashes = Object.fromEntries(inventory.values.map((entry) => [entry.name, sha(stable(entry))]))
    const live = new Set(Object.keys(hashes))
    const checked = new Set(Object.keys(baseline.exports))
    const diff = {
        versionChanged: inventory.installedVersion !== baseline.version || inventory.lockedVersion !== baseline.version,
        added: [...live].filter((name) => !checked.has(name)),
        removed: [...checked].filter((name) => !live.has(name)),
        changed: [...live].filter((name) => checked.has(name) && hashes[name] !== baseline.exports[name]),
        typeExportsChanged: sha(stable(inventory.types)) !== baseline.typeExportsSha256,
        pending: inventory.values.filter(({ name, classification }) => classification === 'unknown' || !policy[name] || policy[name].status === 'pending').map(({ name }) => name),
        stalePolicy: Object.keys(policy).filter((name) => !live.has(name)),
        deterministic: stable(scan()) === stable(inventory),
    }
    const policyErrors = Object.entries(policy)
        .filter(([, entry]) => !entry.reviewed || !entry.reason || !['mapped', 'composed', 'infrastructure', 'deferred', 'excluded'].includes(entry.status) || (entry.status === 'deferred' && !entry.trigger) || (['mapped', 'composed'].includes(entry.status) && !entry.widgets?.length))
        .map(([name]) => name)
    const failed = diff.versionChanged || diff.typeExportsChanged || !diff.deterministic || [diff.added, diff.removed, diff.changed, diff.pending, diff.stalePolicy, policyErrors].some((list) => list.length)
    if (command === 'inventory' || process.env.WIDGET_EVIDENCE_DIR) {
        mkdirSync(dirname(resolve(out, 'inventory.json')), { recursive: true })
        writeFileSync(resolve(out, 'inventory.json'), stable(inventory))
        writeFileSync(resolve(out, 'inventory-diff.json'), stable({ ...diff, policyErrors }))
    }
    console.log(stable({ version: inventory.installedVersion, publicValues: inventory.values.length, publicTypes: inventory.types.length, ...diff, policyErrors }))
    if (command === 'check' && failed) process.exitCode = 1
    if (!['inventory', 'check'].includes(command)) throw new Error('Unknown command: ' + command)
}
