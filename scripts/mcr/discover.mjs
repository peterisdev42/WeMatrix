import { existsSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import ts from 'typescript'
import { byId, compare, fingerprint, json, readJson, root, sha } from './canonical.mjs'
import { apiId, discovery, eventId, extractorVersion, isPilot, schemaVersion, scope, typeId } from './config.mjs'

const flags = ts.TypeFlags
const primitive = new Map([
    [flags.String, 'string'],
    [flags.Number, 'number'],
    [flags.Boolean, 'boolean'],
    [flags.BigInt, 'bigint'],
    [flags.ESSymbol, 'symbol'],
    [flags.Null, 'null'],
    [flags.Undefined, 'undefined'],
    [flags.Void, 'void'],
    [flags.Never, 'never'],
])
const byShape = (a, b) => compare(json(a), json(b))
const ordered = (values) => [...new Map(values.map((value) => [json(value), value])).values()].sort(byShape)
const encode = (segments) => segments.map(encodeURIComponent).join('/')
const modifiers = (node) => (node ? ts.getCombinedModifierFlags(node) : 0)
const declaration = (symbol) => symbol.valueDeclaration ?? symbol.declarations?.[0]
const localPath = (base, file) => relative(base, file).split(sep).join('/')
const owns = (base, file) => {
    const path = relative(base, file)
    return path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path)
}

export class DiscoveryError extends Error {
    constructor(code, message) {
        super(message)
        this.code = code
    }
}

export function declarationProgram({ workspace = root, settings = discovery, expectedVersion } = {}) {
    const config = ts.readConfigFile(join(workspace, 'tsconfig.app.json'), ts.sys.readFile)
    if (config.error) throw new DiscoveryError('TSCONFIG', ts.flattenDiagnosticMessageText(config.error.messageText, '\n'))
    const { options, errors } = ts.parseJsonConfigFileContent(config.config, ts.sys, workspace)
    const configErrors = errors.filter((error) => error.code !== 18003)
    if (configErrors.length) throw new DiscoveryError('TSCONFIG', ts.flattenDiagnosticMessageText(configErrors[0].messageText, '\n'))
    options.strictNullChecks = true
    options.noEmit = true
    const containingFile = join(workspace, 'src', 'mcr-entry.ts')
    const cache = ts.createModuleResolutionCache(workspace, ts.createGetCanonicalFileName(ts.sys.useCaseSensitiveFileNames), options)
    const resolveEntry = (entry) => ts.resolveModuleName(entry, containingFile, options, ts.sys, cache, undefined, ts.ModuleKind.ESNext).resolvedModule?.resolvedFileName
    const primary = resolveEntry(settings.entries[0])
    if (!primary?.endsWith('.d.ts') && !/\.d\.[mc]ts$/.test(primary ?? '')) {
        throw new DiscoveryError('SDK_MISSING', `Cannot resolve declarations for ${settings.package}`)
    }
    let packageRoot = dirname(primary)
    let metadata
    while (true) {
        const metadataPath = join(packageRoot, 'package.json')
        if (existsSync(metadataPath)) {
            const candidate = readJson(metadataPath)
            if (candidate.name === settings.package) {
                metadata = candidate
                break
            }
        }
        if (dirname(packageRoot) === packageRoot) throw new DiscoveryError('SDK_PACKAGE', 'SDK package metadata missing')
        packageRoot = dirname(packageRoot)
    }
    if (expectedVersion && metadata.version !== expectedVersion) {
        throw new DiscoveryError('SDK_VERSION', `Expected ${expectedVersion}, installed ${metadata.version}`)
    }
    const entries = new Map()
    const diagnostics = []
    for (const entry of [...settings.entries, ...settings.optionalEntries]) {
        const file = resolveEntry(entry)
        if (file && owns(packageRoot, file) && /\.d\.[cm]?ts$/.test(file)) {
            entries.set(entry, file)
        } else if (settings.entries.includes(entry)) {
            throw new DiscoveryError('ENTRY_MISSING', `Cannot resolve required SDK declaration ${entry}`)
        } else {
            diagnostics.push({ code: 'OPTIONAL_ENTRY_UNRESOLVED', id: entry, detail: 'No published declaration at this import path' })
        }
    }
    const program = ts.createProgram([...new Set(entries.values())], options)
    const checker = program.getTypeChecker()
    const exportsByEntry = new Map()
    for (const [entry, file] of entries) {
        const module = checker.getSymbolAtLocation(program.getSourceFile(file))
        if (!module) throw new DiscoveryError('ENTRY_MODULE', `No module symbol for ${entry}`)
        exportsByEntry.set(entry, checker.getExportsOfModule(module))
    }
    return { packageRoot, metadata, entries, checker, program, exportsByEntry, diagnostics, options }
}

export function extract(options = {}) {
    const settings = options.settings ?? discovery
    const pilotScope = options.pilotScope ?? scope
    const graph = declarationProgram(options)
    const { checker, packageRoot, metadata, entries, program, exportsByEntry, diagnostics } = graph
    const sources = new Map()
    const aliases = new Map()
    const roots = {}
    const resolveAlias = (symbol) => (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol)
    const relativeFile = (node) => localPath(packageRoot, node.getSourceFile().fileName)
    const ownSymbol = (symbol) => Boolean(symbol && symbol.declarations?.some((node) => owns(packageRoot, node.getSourceFile().fileName)))
    // TypeScript names source-file symbols using quoted absolute paths.
    const publishedName = (symbol) => {
        const node = declaration(symbol)
        if (node && ts.isSourceFile(node) && owns(packageRoot, node.fileName)) {
            return `module:${relativeFile(node)}`
        }
        return symbol.getName()
    }
    const evidence = (symbol) =>
        ordered(
            (symbol.declarations ?? [])
                .filter((node) => owns(packageRoot, node.getSourceFile().fileName))
                .map((node) => ({
                    kind: 'sdk',
                    package: metadata.name,
                    version: metadata.version,
                    path: relativeFile(node),
                    symbol: publishedName(symbol),
                })),
        )
    const stability = (symbol) => (symbol.getJsDocTags().some((tag) => tag.name === 'deprecated') ? 'deprecated' : symbol.getJsDocTags().some((tag) => tag.name === 'experimental') ? 'unstable' : 'unknown')

    const primary = exportsByEntry.get(settings.entries[0])
    for (const [entry, symbols] of exportsByEntry) {
        for (const exported of symbols) {
            const symbol = resolveAlias(exported)
            if (!ownSymbol(symbol)) continue
            const names = aliases.get(symbol) ?? []
            names.push({ entry, name: exported.getName() })
            aliases.set(symbol, names)
        }
    }
    const symbolName = (symbol) => {
        const names = aliases.get(symbol)
        if (!names) {
            const node = declaration(symbol)
            return ownSymbol(symbol) && node && !ts.isSourceFile(node) ? `${relativeFile(node)}#${publishedName(symbol)}` : publishedName(symbol)
        }
        const preferred = names.find(({ entry, name }) => entry === settings.entries[0] && name === symbol.getName()) ?? names.find(({ entry }) => entry === settings.entries[0]) ?? names[0]
        return preferred.entry === settings.entries[0] ? preferred.name : `${preferred.entry}#${preferred.name}`
    }
    const findRoot = (name) => {
        const direct = primary.find((item) => item.getName() === name)
        const symbol = direct ? resolveAlias(direct) : [...aliases.keys()].find((item) => item.getName() === name)
        if (!ownSymbol(symbol)) throw new DiscoveryError('ROOT_MISSING', `Required SDK symbol ${name} missing`)
        roots[name] = evidence(symbol)
        return symbol
    }
    const add = ({ symbol, inheritedFrom, ...payload }) => {
        if (sources.has(payload.id)) throw new DiscoveryError('DUPLICATE_SOURCE', payload.id)
        const entry = {
            ...payload,
            origin: 'sdk',
            symbol: publishedName(symbol),
            stability: payload.stability ?? stability(symbol),
            refs: inheritedFrom
                ? [
                      ...evidence(inheritedFrom).map((ref) => ({ ...ref, symbol: payload.id.split(':').at(-1) })),
                      ...(symbol.declarations ?? []).map((node) => {
                          const path = node.getSourceFile().fileName.split(sep).join('/').split('/node_modules/').at(-1)
                          return { kind: 'sdk', package: metadata.name, version: metadata.version, symbol: publishedName(symbol), externalDeclaration: path.startsWith('/') ? undefined : path }
                      }),
                  ]
                : evidence(symbol),
        }
        // Documentation locations and export aliases do not alter structure.
        const { refs: _refs, exportAliases: _exportAliases, ...semantic } = entry
        sources.set(entry.id, { ...entry, signatureHash: fingerprint(semantic) })
    }

    const deprecated = (node) => ts.getJSDocDeprecatedTag(node) !== undefined
    const typeAt = (symbol) => {
        const node = declaration(symbol)
        return node ? checker.getTypeOfSymbolAtLocation(symbol, node) : checker.getTypeOfSymbol(symbol)
    }
    const propertyFlags = (symbol) => ({
        optional: Boolean(symbol.flags & ts.SymbolFlags.Optional),
        readonly: Boolean(modifiers(declaration(symbol)) & ts.ModifierFlags.Readonly),
    })
    const reference = (symbol) => {
        const node = declaration(symbol)
        return {
            kind: 'reference',
            name: symbolName(symbol),
            ...(aliases.has(symbol) ? { sourceId: typeId(symbolName(symbol)) } : {}),
            ...(ownSymbol(symbol) || !node ? {} : { external: true }),
        }
    }
    const typeLiteral = (type) => {
        if (type.isLiteral()) return type.value
        if (type.flags & flags.BooleanLiteral) return checker.typeToString(type) === 'true'
    }
    const typeName = (type, location) => checker.typeToString(type, location, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope)

    function inspect(type, state, path, depth, location, expand = true) {
        const note = (reason, diagnostic = reason) => {
            diagnostics.push({ code: diagnostic, id: state.id, path, detail: reason })
            return { kind: 'opaque', reason, text: typeName(type, location) }
        }
        if (--state.remaining < 0 || depth > settings.budget.depth) return note('TYPE_BUDGET')
        if (type.flags & flags.EnumLiteral && type.isUnion()) {
            return { kind: 'enum', name: type.symbol?.getName(), values: ordered(type.types.map(typeLiteral)) }
        }
        const literal = typeLiteral(type)
        if (literal !== undefined) {
            return typeof literal === 'object' ? { kind: 'literal', value: `${literal.negative ? '-' : ''}${literal.base10Value}`, valueType: 'bigint' } : { kind: 'literal', value: literal }
        }
        if (primitive.has(type.flags)) return { kind: 'primitive', name: primitive.get(type.flags) }
        if (type.flags & flags.Any) {
            return type.intrinsicName === 'error' ? note('UNRESOLVED_TYPE') : note('OPEN_ANY', 'OPAQUE')
        }
        if (type.flags & flags.Unknown) return note('UNKNOWN', 'OPAQUE')
        if (type.flags & (flags.Conditional | flags.IndexedAccess | flags.TypeParameter | flags.Substitution | flags.Index | flags.TemplateLiteral | flags.StringMapping)) {
            return note('COMPLEX_TYPE', 'OPAQUE')
        }
        const symbol = type.aliasSymbol ?? type.symbol
        if (state.active.has(type)) return symbol && symbol.getName() !== '__type' ? { ...reference(symbol), recursive: true } : { kind: 'reference', name: state.active.get(type), recursive: true }
        state.active.set(type, path.join('/') || state.id)
        try {
            if (type.isUnionOrIntersection()) {
                const members = ordered(type.types.map((member) => inspect(member, state, path, depth + 1, location, expand)))
                const open = type.isUnion() && members.some((entry) => entry.kind === 'primitive' && !['never', 'undefined', 'null'].includes(entry.name))
                return { kind: type.isUnion() ? 'union' : 'intersection', members, ...(type.isUnion() ? { open } : {}) }
            }
            if (checker.isTupleType(type)) {
                const typeArgs = checker.getTypeArguments(type)
                const elements = typeArgs.map((member, index) => ({
                    shape: inspect(member, state, [...path, String(index)], depth + 1, location, expand),
                    optional: Boolean(type.target.elementFlags[index] & ts.ElementFlags.Optional),
                    rest: Boolean(type.target.elementFlags[index] & ts.ElementFlags.Variable),
                }))
                return { kind: 'tuple', readonly: type.target.readonly, elements }
            }
            if (checker.isArrayType(type)) {
                return { kind: 'array', readonly: type.symbol?.getName() === 'ReadonlyArray', element: inspect(checker.getTypeArguments(type)[0], state, [...path, '[]'], depth + 1, location, expand) }
            }
            if (type.flags & flags.Object && type.objectFlags & ts.ObjectFlags.Mapped) {
                const indexes = checker.getIndexInfosOfType(type)
                if (!indexes.length && !checker.getPropertiesOfType(type).length) return note('MAPPED_TYPE', 'OPAQUE')
            }
            if (symbol && !symbol.getName().startsWith('__') && (!expand || !ownSymbol(symbol)) && symbol.getName() !== 'Record') {
                const args = type.aliasTypeArguments ?? (type.objectFlags & ts.ObjectFlags.Reference ? checker.getTypeArguments(type) : [])
                return { ...reference(symbol), ...(args?.length ? { arguments: args.map((arg) => inspect(arg, state, path, depth + 1, location, false)) } : {}) }
            }
            if (type.flags & flags.Object) {
                // A named SDK shape is linked even when expanded for pilot field inventory.
                const signatures = type.getCallSignatures()
                const indexes = checker.getIndexInfosOfType(type).map(({ keyType, type: value, isReadonly }) => ({
                    key: inspect(keyType, state, [...path, '[key]'], depth + 1, location, false),
                    value: inspect(value, state, [...path, '[key]'], depth + 1, location, expand),
                    readonly: isReadonly,
                }))
                const fields = checker
                    .getPropertiesOfType(type)
                    .filter((field) => !(modifiers(declaration(field)) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)))
                    .sort((a, b) => compare(a.getName(), b.getName()))
                    .map((field) => {
                        const name = field.getName()
                        return {
                            name,
                            ...propertyFlags(field),
                            shape: inspectProperty(field, state, [...path, name], depth + 1, expand),
                        }
                    })
                return {
                    kind: signatures.length ? 'callable' : indexes.length ? 'record' : 'object',
                    fields,
                    indexes: ordered(indexes),
                    ...(signatures.length ? { signatures: overloads(signatures, state, path, depth + 1) } : {}),
                    ...(symbol && ownSymbol(symbol) ? { reference: reference(symbol) } : {}),
                }
            }
            if (type.flags & flags.NonPrimitive) return { kind: 'primitive', name: 'object' }
            return note('UNSUPPORTED_TYPE', 'OPAQUE')
        } finally {
            state.active.delete(type)
        }
    }

    function inspectProperty(symbol, state, path, depth, expand) {
        const node = declaration(symbol)
        const shape = inspect(typeAt(symbol), state, path, depth, node, expand)
        // TypeScript can erase suggestions such as "custom" | string from the resolved union.
        if (node?.type && ts.isUnionTypeNode(node.type)) {
            const declared = ordered(node.type.types.map((member) => typeLiteral(checker.getTypeAtLocation(member))).filter((value) => value !== undefined && typeof value !== 'object'))
            if (declared.length && shape.kind === 'union' && shape.open) {
                return { ...shape, members: ordered([...shape.members, ...declared.map((value) => ({ kind: 'literal', value }))]) }
            }
            if (declared.length && shape.kind === 'primitive' && ['string', 'number', 'boolean'].includes(shape.name)) {
                return { kind: 'union', members: ordered([shape, ...declared.map((value) => ({ kind: 'literal', value }))]), open: true }
            }
        }
        return shape
    }

    function overloads(items, state, path, depth) {
        const shapes = items.map((item) => signature(item, state, path, depth))
        const counts = new Map()
        for (const shape of shapes) counts.set(json(shape), (counts.get(json(shape)) ?? 0) + 1)
        return shapes.map((shape, index) => {
            if (counts.get(json(shape)) === 1) return shape
            const node = items[index].getDeclaration()
            return { ...shape, declaredParameters: node?.parameters.map((parameter) => parameter.type?.getText().replace(/\s+/g, ' ') ?? '') ?? [] }
        }).sort(byShape)
    }

    function signature(item, state, path, depth) {
        const node = item.getDeclaration()
        return {
            parameters: item.getParameters().map((parameter) => {
                const param = declaration(parameter) ?? node
                return {
                    name: parameter.getName(),
                    optional: Boolean(parameter.flags & ts.SymbolFlags.Optional || param?.questionToken || param?.initializer),
                    rest: Boolean(param?.dotDotDotToken),
                    shape: inspectProperty(parameter, state, [...path, parameter.getName()], depth + 1, false),
                }
            }),
            ...(item.thisParameter ? { thisType: inspectProperty(item.thisParameter, state, [...path, 'this'], depth + 1, false) } : {}),
            returns: inspect(item.getReturnType(), state, [...path, 'return'], depth + 1, node, false),
            typeParameters:
                item.getTypeParameters()?.map((parameter) => {
                    const constraint = parameter.getConstraint()
                    const defaultType = parameter.getDefault()
                    return {
                        name: parameter.symbol.getName(),
                        ...(constraint ? { constraint: inspect(constraint, state, [...path, 'constraint'], depth + 1, node, false) } : {}),
                        ...(defaultType ? { default: inspect(defaultType, state, [...path, 'default'], depth + 1, node, false) } : {}),
                    }
                }) ?? [],
        }
    }

    const stateFor = (id) => ({ id, active: new Map(), remaining: settings.budget.nodes })
    const finite = (shape) => {
        if (shape.kind === 'enum') return shape.values
        if (shape.kind === 'literal') return [shape.value]
        if (shape.kind === 'union') return ordered(shape.members.flatMap(finite))
        return []
    }
    function addFields(base, shape, symbol, type, fieldRoot = base, path = []) {
        function descend(current, parent, segments, propertyMap) {
            for (const field of current.fields ?? []) {
                const fieldPath = [...segments, field.name]
                const id = `${fieldRoot}/field/${encode(fieldPath)}`
                const sourceSymbol = propertyMap.fields.get(field.name)
                const fieldSymbol = sourceSymbol ?? symbol
                add({ id, parentId: parent, kind: 'sdk-field', symbol: fieldSymbol, path: fieldPath, shape: field.shape, optional: field.optional, readonly: field.readonly })
                for (const value of finite(field.shape)) {
                    if (field.shape.kind === 'literal') continue
                    add({ id: `${id}/value/${encode([json(value)])}`, parentId: id, kind: 'sdk-enum-value', symbol: fieldSymbol, value, ...(typeof value === 'string' ? { wireName: value } : {}), shape: { kind: 'literal', value } })
                }
                descend(field.shape, id, fieldPath, collectProperties(sourceSymbol && typeAt(sourceSymbol)))
            }
            const structural = current.kind === 'union' || current.kind === 'intersection' ? current.members : [current]
            if (structural.length > 1) {
                const grouped = new Map()
                for (const member of structural) {
                    for (const field of member.fields ?? []) {
                        const members = grouped.get(field.name) ?? []
                        members.push(field)
                        grouped.set(field.name, members)
                    }
                }
                const fields = [...grouped.values()].map((variants) => {
                    const shapes = ordered(variants.map((field) => field.shape))
                    const absentFromUnion = current.kind === 'union' && variants.length !== structural.filter((member) => !(member.kind === 'primitive' && ['undefined', 'null'].includes(member.name))).length
                    const optional = current.kind === 'intersection' ? variants.every((field) => field.optional) : absentFromUnion || variants.some((field) => field.optional)
                    return { ...variants[0], optional, readonly: variants.every((field) => field.readonly), shape: shapes.length === 1 ? shapes[0] : { kind: current.kind, members: shapes } }
                })
                descend({ fields }, parent, segments, propertyMap)
            }
            const containers = new Map()
            for (const part of structural) {
                const items = part.kind === 'array'
                    ? [['[]', part.element]]
                    : part.kind === 'tuple'
                      ? part.elements.map((item, index) => [String(index), item.shape])
                      : (part.indexes ?? []).map((item) => ['[key]', item.value])
                for (const [key, member] of items) {
                    const shapes = containers.get(key) ?? []
                    shapes.push(member)
                    containers.set(key, shapes)
                }
            }
            for (const [key, members] of containers) {
                const childProperties = collectProperties(propertyMap.containers.get(key))
                const shapes = ordered(members)
                const grouped = shapes.length === 1 ? shapes[0] : { kind: 'union', members: shapes }
                descend(grouped, parent, [...segments, key], childProperties)
            }
        }

        function collectProperties(value) {
            const fields = new Map()
            const containers = new Map()
            for (const variant of value?.isUnionOrIntersection() ? value.types : value ? [value] : []) {
                if (checker.isTupleType(variant)) checker.getTypeArguments(variant).forEach((type, index) => containers.set(String(index), type))
                else if (checker.isArrayType(variant)) containers.set('[]', checker.getTypeArguments(variant)[0])
                const index = checker.getIndexInfosOfType(variant)[0]
                if (index) containers.set('[key]', index.type)
                for (const property of checker.getPropertiesOfType(variant)) fields.set(property.getName(), property)
            }
            return { fields, containers }
        }

        descend(shape, base, path, collectProperties(type))
    }

    const create = findRoot(settings.createType)
    for (const [symbol, exportAliases] of aliases) {
        const name = symbolName(symbol)
        const id = typeId(name)
        const type = symbol.flags & ts.SymbolFlags.Type ? checker.getDeclaredTypeOfSymbol(symbol) : typeAt(symbol)
        const shape = symbol === create ? inspect(type, stateFor(id), [], 0, declaration(symbol)) : inspect(type, stateFor(id), [], 0, declaration(symbol), false)
        add({ id, kind: 'sdk-type', symbol, shape, exportAliases: ordered(exportAliases) })
        if (symbol === create) addFields(id, shape, symbol, type)
    }

    const classifications = new Map()
    for (const [name, category] of Object.entries(settings.eventMaps)) {
        const symbol = findRoot(name)
        const type = checker.getDeclaredTypeOfSymbol(symbol)
        for (const property of checker.getPropertiesOfType(type)) {
            const wireName = property.getName()
            const id = eventId(category, wireName)
            const content = typeAt(property)
            const pilot = isPilot(id, pilotScope, settings)
            const shape = inspect(content, stateFor(id), [], 0, declaration(property), pilot)
            add({ id, kind: 'sdk-event', symbol: property, eventCategory: category, wireName, shape, parentId: typeId(symbolName(symbol)) })
            if (pilot) addFields(id, shape, property, content)
            const categories = classifications.get(wireName) ?? []
            categories.push(category)
            classifications.set(wireName, categories)
        }
        for (const index of checker.getIndexInfosOfType(type)) {
            const key = typeName(index.keyType, declaration(symbol))
            const id = `${typeId(symbolName(symbol))}/pattern/${encode([key])}`
            add({ id, kind: 'sdk-field', symbol, shape: { kind: 'record', key, value: inspect(index.type, stateFor(id), [], 0, declaration(symbol), false) }, parentId: typeId(symbolName(symbol)) })
        }
    }

    for (const name of settings.enums) {
        const symbol = findRoot(name)
        const node = symbol.declarations.find(ts.isEnumDeclaration)
        if (!node) throw new DiscoveryError('ENUM_ROOT', `${name} is not an enum declaration`)
        for (const member of node.members) {
            const memberSymbol = checker.getSymbolAtLocation(member.name)
            const value = checker.getConstantValue(member)
            if (value === undefined) throw new DiscoveryError('ENUM_VALUE', `${name}/${member.name.getText()}`)
            const mappedCategories = classifications.get(value) ?? []
            const toDeviceReference = settings.toDeviceEventReferences && Object.hasOwn(settings.toDeviceEventReferences, value) ? settings.toDeviceEventReferences[value] : undefined
            const documentedToDevice = toDeviceReference || ts.getJSDocCommentsAndTags(member).some((item) => ts.isJSDoc(item) && typeof item.comment === 'string' && item.comment.toLowerCase().includes('to-device event type'))
            const knownCategories = [...mappedCategories, ...(documentedToDevice ? ['to-device'] : [])]
            const eventCategories = name === 'ClientEvent' ? ['sdk-callback'] : name === 'EventType' ? (knownCategories.length ? knownCategories : ['unknown']) : undefined
            add({ id: `sdk:enum:${name}/${encode([memberSymbol.getName()])}`, kind: 'sdk-enum-value', parentId: typeId(symbolName(symbol)), symbol: memberSymbol, shape: { kind: 'literal', value }, value, ...(typeof value === 'string' ? { wireName: value } : {}), ...(eventCategories ? { eventCategories: eventCategories.sort(compare), eventAliases: name === 'EventType' ? mappedCategories.map((category) => eventId(category, value)) : [] } : {}), ...(name === 'EventType' && toDeviceReference ? { categoryReference: toDeviceReference } : {}), ...(deprecated(member) ? { stability: 'deprecated' } : {}) })
        }
    }

    for (const owner of settings.api) {
        const symbol = findRoot(owner)
        const declared = checker.getDeclaredTypeOfSymbol(symbol)
        for (const method of checker.getPropertiesOfType(declared)) {
            const node = declaration(method)
            if (!node || node.name?.getText().startsWith('#') || modifiers(node) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static)) continue
            if (!(method.flags & ts.SymbolFlags.Method)) continue
            const id = apiId(owner, method.getName())
            const signatures = typeAt(method).getCallSignatures()
            add({ id, kind: 'sdk-api', parentId: typeId(symbolName(symbol)), symbol: method, inheritedFrom: ownSymbol(method) ? undefined : symbol, shape: { kind: 'callable', signatures: overloads(signatures, stateFor(id), [], 0) } })
        }
    }

    const declarationFiles = program
        .getSourceFiles()
        .filter((file) => file.isDeclarationFile && owns(packageRoot, file.fileName))
        .map((file) => [localPath(packageRoot, file.fileName), sha(readFileSync(file.fileName, 'utf8').replaceAll('\r\n', '\n'))])
        .sort(([a], [b]) => compare(a, b))
    const inventory = [...sources.values()].sort(byId)
    const meta = {
        schemaVersion,
        extractorVersion,
        sdkVersion: metadata.version,
        typescriptVersion: ts.version,
        package: metadata.name,
        typings: metadata.types ?? metadata.typings ?? null,
        exports: metadata.exports ?? null,
        entries: Object.fromEntries([...entries].map(([entry, path]) => [entry, localPath(packageRoot, path)])),
        declarationFingerprint: fingerprint(declarationFiles),
        declarationFiles: declarationFiles.length,
        configurationFingerprint: fingerprint({ settings, pilotScope, resolution: graph.options.moduleResolution, module: graph.options.module, conditions: graph.options.customConditions ?? [] }),
        requiredRoots: roots,
    }
    return {
        base: { schemaVersion, entries: inventory },
        metadata: meta,
        diagnostics: { schemaVersion, diagnostics: ordered(diagnostics) },
    }
}
