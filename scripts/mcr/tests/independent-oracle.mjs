import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { root } from '../canonical.mjs'
import { discovery, scope } from '../config.mjs'

const stable = (items) => [...new Set(items)].sort()
const idPath = (parts) => parts.map(encodeURIComponent).join('/')
const sdk = join(root, 'node_modules/matrix-js-sdk')
const publicMethod = (node) =>
    (ts.isMethodDeclaration(node) || ts.isMethodSignature(node)) &&
    !ts.isPrivateIdentifier(node.name) &&
    !node.modifiers?.some(({ kind }) => [ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword, ts.SyntaxKind.StaticKeyword].includes(kind))

export function declarationOracle(inventory, { workspace = root, settings = discovery, pilot = scope, packageRoot = sdk } = {}) {
    const config = ts.getParsedCommandLineOfConfigFile(join(workspace, 'tsconfig.app.json'), {}, {
        ...ts.sys,
        onUnRecoverableConfigFileDiagnostic: (error) => { throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n')) },
    })
    const entrypoints = Object.fromEntries([...settings.entries, ...settings.optionalEntries].map((entry) => [
        entry, ts.resolveModuleName(entry, join(workspace, 'src/main.ts'), config.options, ts.sys, undefined, undefined, ts.ModuleKind.ESNext).resolvedModule?.resolvedFileName ?? null,
    ]))
    const program = ts.createProgram(Object.values(entrypoints).filter(Boolean), config.options)
    const checker = program.getTypeChecker()
    const exportsFor = (file) => checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)))
    const unalias = (symbol) => checker.getExportSymbolOfSymbol(symbol).flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(symbol)
        : symbol
    const exports = new Map(Object.values(entrypoints).filter(Boolean).flatMap(exportsFor).map((symbol) => [symbol.getName(), unalias(symbol)]))
    const own = (node) => node && !relative(packageRoot, node.getSourceFile().fileName).startsWith('..')
    const location = (symbol) => symbol?.valueDeclaration ?? symbol?.declarations?.[0]
    const origins = (symbol) => stable((symbol?.declarations ?? []).map((node) => relative(packageRoot, node.getSourceFile().fileName)))
    const declared = (name) => checker.getDeclaredTypeOfSymbol(exports.get(name))
    const actual = inventory.base.entries
    const actualById = new Map(actual.map((entry) => [entry.id, entry]))
    const results = []
    const strict = new Set()
    const compare = (name, expected, observed, declarations) => {
        const left = new Set(expected)
        const right = new Set(observed)
        results.push({ name, expected: left.size, actual: right.size, missing: stable(expected.filter((key) => !right.has(key))), extra: stable(observed.filter((key) => !left.has(key))), declarations })
    }
    const pathsFor = (type) => {
        const paths = new Set()
        function visit(current, segments, ancestors) {
            if (!current || ancestors.has(current)) return
            const seen = new Set([...ancestors, current])
            if (current.isUnionOrIntersection()) {
                current.types.forEach((part) => visit(part, segments, seen))
                return
            }
            if (!(current.flags & ts.TypeFlags.Object)) return
            if (checker.isTupleType(current)) {
                checker.getTypeArguments(current).forEach((part, index) => visit(part, [...segments, String(index)], seen))
                return
            }
            if (checker.isArrayType(current)) {
                visit(checker.getTypeArguments(current)[0], [...segments, '[]'], seen)
                return
            }
            const symbol = current.aliasSymbol ?? current.getSymbol()
            if (symbol && symbol.getName() !== 'Record' && !symbol.getName().startsWith('__') && !own(location(symbol))) return
            for (const index of checker.getIndexInfosOfType(current)) visit(index.type, [...segments, '[key]'], seen)
            for (const member of current.getProperties()) {
                const node = location(member)
                if (node && ts.getCombinedModifierFlags(node) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) continue
                const path = [...segments, member.getName()]
                const key = idPath(path)
                const field = checker.getTypeOfSymbolAtLocation(member, node ?? program.getSourceFiles().at(-1))
                paths.add(key)
                if (field.isUnion() && !field.types.some((part) => Boolean(part.flags & (ts.TypeFlags.String | ts.TypeFlags.Number | ts.TypeFlags.BigInt | ts.TypeFlags.ESSymbol)))) {
                    for (const part of field.types) {
                        const value = part.isStringLiteral() || part.isNumberLiteral() ? part.value : part.flags & ts.TypeFlags.BooleanLiteral ? checker.typeToString(part) === 'true' : undefined
                        if (value !== undefined && !((part.flags & ts.TypeFlags.BooleanLiteral) && field.flags & ts.TypeFlags.Boolean)) paths.add(key + '/value/' + encodeURIComponent(JSON.stringify(value)))
                    }
                }
                visit(field, path, seen)
            }
        }
        visit(type, [], new Set())
        return [...paths]
    }
    const compareFields = (name, base, type, declarations) => {
        const expected = pathsFor(type).map((field) => base + '/field/' + field)
        compare(name, expected, actual.filter(({ id }) => id.startsWith(base + '/field/')).map(({ id }) => id), declarations)
        strict.add(base)
        for (const id of expected) strict.add(id)
    }
    compareFields(settings.createType, 'sdk:type:' + settings.createType, declared(settings.createType), origins(exports.get(settings.createType)))
    const absentConfigured = []
    for (const [name, category] of Object.entries(settings.eventMaps)) {
        const members = declared(name).getProperties()
        const prefix = 'sdk:event:' + category + '/'
        compare(name, members.map((member) => member.getName()), actual.filter(({ eventCategory }) => eventCategory === category).map(({ wireName }) => wireName), origins(exports.get(name)))
        for (const wire of pilot.events[category] ?? []) {
            const member = members.find((symbol) => symbol.getName() === wire)
            if (member) compareFields(category + ':' + wire, prefix + encodeURIComponent(wire), checker.getTypeOfSymbolAtLocation(member, location(member)), origins(member))
            else absentConfigured.push({ name: wire, root: name, category })
        }
    }
    for (const name of settings.enums) {
        const enumNodes = exports.get(name).declarations.filter(ts.isEnumDeclaration)
        const expected = enumNodes.flatMap((node) => node.members.map((member) => [member.name.text, checker.getConstantValue(member)]))
        const prefix = 'sdk:enum:' + name + '/'
        const observed = actual.filter(({ id }) => id.startsWith(prefix)).map(({ id, value }) => [decodeURIComponent(id.slice(prefix.length)), value])
        compare(name, expected.map((row) => JSON.stringify(row)), observed.map((row) => JSON.stringify(row)), origins(exports.get(name)))
        if (pilot.enumRoots.includes(name)) for (const [member] of expected) strict.add(prefix + encodeURIComponent(member))
    }
    for (const name of settings.api) {
        const prefix = 'sdk:api:' + name + '/'
        const methods = declared(name).getProperties().filter(({ declarations = [] }) => declarations.some(publicMethod))
        const expected = methods.map((symbol) => {
            const calls = checker.getTypeOfSymbolAtLocation(symbol, location(symbol)).getCallSignatures()
            return {
                name: symbol.getName(),
                overloads: calls.length,
                parameters: calls.map((call) => JSON.stringify(call.getParameters().map((parameter) => {
                    const node = location(parameter)
                    return [String(parameter.escapedName), Boolean(parameter.flags & ts.SymbolFlags.Optional || node?.questionToken || node?.initializer), Boolean(node?.dotDotDotToken)]
                }))).sort(),
            }
        })
        const observed = actual.filter(({ id }) => id.startsWith(prefix)).map(({ id, shape }) => ({
            name: decodeURIComponent(id.slice(prefix.length)), overloads: shape.signatures.length,
            parameters: shape.signatures.map(({ parameters }) => JSON.stringify(parameters.map(({ name, optional, rest }) => [name, optional, rest]))).sort(),
        }))
        compare(name, expected.map((row) => JSON.stringify(row)), observed.map((row) => JSON.stringify(row)), origins(exports.get(name)))
        for (const member of pilot.api[name] ?? []) {
            if (methods.some((symbol) => symbol.getName() === member)) strict.add(prefix + encodeURIComponent(member))
            else absentConfigured.push({ name: member, root: name, category: 'api' })
        }
    }
    const expectedAliases = Object.entries(entrypoints).filter(([, file]) => file).flatMap(([entry, file]) =>
        exportsFor(file).filter((symbol) => (unalias(symbol).declarations ?? []).some(own)).map((symbol) => entry + '#' + symbol.getName()),
    )
    const actualAliases = actual.flatMap(({ exportAliases }) => (exportAliases ?? []).map(({ entry, name }) => entry + '#' + name))
    compare('public-export-aliases', expectedAliases, actualAliases, Object.values(entrypoints).filter(Boolean).map((file) => relative(packageRoot, file)))
    return {
        entrypoints: Object.fromEntries(Object.entries(entrypoints).map(([entry, file]) => [entry, file ? relative(packageRoot, file) : null])),
        packageMetadata: (() => { const { name, version, types, typings, exports } = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')); return { name, version, types, typings, exports: exports ?? null } })(),
        results, absentConfigured, strict: stable(strict), duplicateIds: actual.length - actualById.size,
        aliases: actual.filter(({ exportAliases }) => exportAliases?.length > 1).map(({ id, exportAliases }) => ({ id, exportAliases })),
    }
}

export function fixedMinimum() {
    // Development SPEC §6.1, with slash-combined rows and the distinct §6.2 m.direct semantic expanded.
    return Object.fromEntries(`
room.name VVVV
room.topic VVVV
room.avatar VVVV
room.alias AVAV
room.directory.visibility VVVV
room.joinRules VVVV
room.historyVisibility AAHH
room.guestAccess AAAA
room.encryption VCHH
room.version ARAR
room.federation ARAR
room.preset AHAH
room.directMarker CCHH
room.directMapping HCHH
room.type HRHR
permission.powerLevels AVAV
membership.invite VVVV
membership.inviteThirdParty CCCC
membership.list HVHV
membership.kick HCHC
membership.ban HCHC
membership.unban HCHC
moderation.serverAcl AAAA
room.retention CCHH
room.pinnedEvents HAHH
space.parent CVCV
space.childRoom HHCV
space.childSpace HHCV
notification.roomPreferences HVHC
room.upgrade HCHC
membership.leave HVHV
room.report HCHC
`.trim().split('\n').map((row) => row.split(' ')))
}
