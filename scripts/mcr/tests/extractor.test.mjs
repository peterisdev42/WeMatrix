import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import ts from 'typescript'
import { describe, expect, test } from 'vitest'
import { dirname, join } from 'node:path'
import { readJson, root, sha } from '../canonical.mjs'
import { discovery } from '../config.mjs'
import { extract } from '../discover.mjs'
import { fixtureSettings, provisionFixture } from './helpers.mjs'

describe('Published SDK', () => {
    const result = extract()
    const list = result.base.entries
    const entries = new Map(list.map((item) => [item.id, item]))
    test('EX-01 resolves installed types and reports required roots', () => {
        const lock = readJson(join(root, 'package-lock.json'))
        expect(result.metadata.sdkVersion).toBe(lock.packages['node_modules/matrix-js-sdk'].version)
        expect(result.metadata.typescriptVersion).toBe(ts.version)
        expect(Object.keys(result.metadata.requiredRoots)).toHaveLength(18)
        expect(result.metadata.declarationFiles).toBeGreaterThan(1)
        expect(JSON.stringify(result)).not.toContain(root)
        expect(entries.get('sdk:enum:EventType/Dummy').eventCategories).toEqual(['to-device'])
        expect(entries.get('sdk:enum:EventType/CallEncryptionKeysPrefix').eventCategories).toEqual(['timeline', 'to-device'])
        expect(result.metadata.declarationFingerprint).toMatch(/^[a-f0-9]{64}$/)
        expect(entries.get('sdk:event:state/m.room.encryption/field/algorithm').shape).toEqual({ kind: 'literal', value: 'm.megolm.v1.aes-sha2' })
        expect(result.metadata.entries[discovery.package]).toMatch(/\.d\.ts$/)
        expect(Object.keys(result.metadata.entries).some((name) => name.includes('crypto-api'))).toBe(true)
    })

    test('EX-02 independent compiler oracle checks required top-level keys and public instance methods', () => {
        const abs = join(root, 'node_modules/matrix-js-sdk', result.metadata.entries[discovery.package])
        const config = ts.readConfigFile(join(root, 'tsconfig.app.json'), ts.sys.readFile)
        const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
        const program = ts.createProgram([abs], options)
        const checker = program.getTypeChecker()
        const module = checker.getSymbolAtLocation(program.getSourceFile(abs))
        function exported(name) {
            const value = checker.getExportsOfModule(module).find((symbol) => symbol.escapedName === name)
            return value.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(value) : value
        }
        const create = checker.getDeclaredTypeOfSymbol(exported('ICreateRoomOpts'))
        const listedFields = list.filter((entry) => entry.parentId === 'sdk:type:ICreateRoomOpts' && entry.path?.length === 1).map(({ path }) => path[0])
        expect(listedFields.sort()).toEqual(
            create
                .getProperties()
                .map((member) => String(member.escapedName))
                .sort(),
        )
        const state = checker.getDeclaredTypeOfSymbol(exported('StateEvents'))
        expect(
            list
                .filter((entry) => entry.eventCategory === 'state')
                .map(({ wireName }) => wireName)
                .sort(),
        ).toEqual(
            state
                .getProperties()
                .map((member) => String(member.escapedName))
                .sort(),
        )
        const eventType = exported('EventType').declarations.find(ts.isEnumDeclaration)
        const expectedEnum = new Map(eventType.members.map((node) => [node.name.text, checker.getConstantValue(node)]))
        expect(new Map(list.filter(({ id }) => id.startsWith('sdk:enum:EventType/')).map(({ id, value }) => [decodeURIComponent(id.split('/').at(-1)), value]))).toEqual(expectedEnum)
        const client = checker.getDeclaredTypeOfSymbol(exported('MatrixClient'))
        const expectedMethods = client
            .getProperties()
            .filter(({ declarations = [] }) => declarations.some((decl) => (ts.isMethodDeclaration(decl) || ts.isMethodSignature(decl)) && !ts.isPrivateIdentifier(decl.name) && !decl.modifiers?.some((modifier) => [ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword, ts.SyntaxKind.StaticKeyword].includes(modifier.kind))))
            .map((member) => String(member.escapedName))
            .sort()
        expect(
            list
                .filter(({ id }) => id.startsWith('sdk:api:MatrixClient/'))
                .map(({ symbol }) => symbol)
                .sort(),
        ).toEqual(expectedMethods)
    })
})

describe('Published declaration fixture', () => {
    test('EX-03 follows re-export aliases and inherited properties without duplicated IDs', () => {
        const fixture = provisionFixture()
        const result = fixture.extract()
        expect(result.base.entries.find((item) => item.id === 'sdk:type:ICreateRoomOpts').symbol).toBe('SDKCreate')
        expect(result.base.entries.find((item) => item.id === 'sdk:type:ICreateRoomOpts/field/name')).toMatchObject({ optional: true, readonly: true })
        expect(new Set(result.base.entries.map(({ id }) => id)).size).toBe(result.base.entries.length)
    })

    test('EX-04 distinguishes literals, null, undefined, finite enums and open strings', () => {
        const entries = new Map(
            provisionFixture()
                .extract()
                .base.entries.map((item) => [item.id, item]),
        )
        const field = (name) => entries.get('sdk:type:ICreateRoomOpts/field/' + name).shape
        expect(field('nullable').members).toEqual(
            expect.arrayContaining([
                { kind: 'literal', value: 'fixed' },
                { kind: 'primitive', name: 'null' },
                { kind: 'primitive', name: 'undefined' },
            ]),
        )
        expect(field('open')).toMatchObject({
            open: true,
            members: expect.arrayContaining([
                { kind: 'literal', value: 'known' },
                { kind: 'primitive', name: 'string' },
            ]),
        })
        expect(entries.get('sdk:enum:EventType/Number')).toMatchObject({ value: 17 })
        expect(entries.get('sdk:enum:Visibility/Private')).toMatchObject({ wireName: 'private', value: 'private' })
    })

    test('EX-05 captures readonly optional tuples, record indexes and intersections', () => {
        const entries = new Map(
            provisionFixture()
                .extract()
                .base.entries.map((item) => [item.id, item]),
        )
        const field = (name) => entries.get('sdk:type:ICreateRoomOpts/field/' + name).shape
        expect(field('nesting/tuple')).toMatchObject({
            kind: 'tuple',
            readonly: true,
            elements: [
                { optional: false, rest: false },
                { optional: true, rest: false },
                { optional: false, rest: true },
            ],
        })
        expect(field('nesting/index')).toMatchObject({ kind: 'record', indexes: [{ readonly: false, key: { kind: 'primitive', name: 'string' }, value: { kind: 'primitive', name: 'number' } }] })
        expect(field('intersect')).toMatchObject({ kind: 'intersection' })
        expect(field('intersect/flag')).toEqual({ kind: 'literal', value: true })
    })

    test('EX-06 retains recursive, external and opaque callable generic shapes', () => {
        const result = provisionFixture().extract()
        const entry = (path) => result.base.entries.find(({ id }) => id === `sdk:type:ICreateRoomOpts/field/${path}`)
        expect(JSON.stringify(entry('recursive').shape)).toContain('"recursive":true')
        expect(JSON.stringify(entry('external').shape)).toContain('"external":true')
        expect(JSON.stringify(entry('complex').shape)).toContain('"kind":"callable"')
        expect(result.diagnostics.diagnostics).toContainEqual(expect.objectContaining({ code: 'OPAQUE', detail: 'COMPLEX_TYPE' }))
    })

    test('EX-07 recognizes public instance methods and canonicalizes reordered overloads', () => {
        const a = provisionFixture().extract()
        const b = provisionFixture({ mutate: (text) => text.replace('invite(id: string): Promise<void>;\n    invite(id: number): Promise<void>;', 'invite(id: number): Promise<void>;\n    invite(id: string): Promise<void>;') }).extract()
        const api = (result) => result.base.entries.filter(({ kind }) => kind === 'sdk-api').map(({ id, signatureHash }) => [id, signatureHash])
        expect(api(a)).toEqual(api(b))
        expect(api(a).map(([id]) => id)).toEqual(['sdk:api:MatrixClient/createRoom', 'sdk:api:MatrixClient/inherited', 'sdk:api:MatrixClient/invite'])
        expect(a.base.entries.find(({ id }) => id === 'sdk:api:MatrixClient/invite').shape.signatures).toHaveLength(2)
    })

    test('EX-08 semantic hashes ignore machine path, line movement and property order', () => {
        const moved = (text) => '\n\n' + text.replace('readonly next?: Recursive; label: string', 'label: string; readonly next?: Recursive')
        const fixtures = [provisionFixture(), provisionFixture()]
        fixtures.forEach((fixture, index) => {
            fixture.write((text) => (index ? moved(text) : text) + "\nexport * as ExampleNamespace from './namespace.js'\n")
            writeFileSync(join(dirname(fixture.sdk), 'namespace.d.ts'), 'export declare const value: string\n')
        })
        const [a, b] = fixtures.map((fixture) => fixture.extract())
        expect(a.base).toEqual(b.base)
        expect(a.metadata.declarationFingerprint).not.toBe(b.metadata.declarationFingerprint)
        expect(a.base.entries.find(({ id }) => id === 'sdk:type:ExampleNamespace')).toMatchObject({
            symbol: 'module:namespace.d.ts',
            refs: [{ path: 'namespace.d.ts', symbol: 'module:namespace.d.ts' }],
        })
        for (const fixture of fixtures) expect(JSON.stringify(a.base)).not.toContain(fixture.workspace)
    })

    test('EX-09 records repeated wire keys and SDK callbacks without conflating them', () => {
        const { base } = provisionFixture().extract()
        const wire = base.entries.filter((entry) => entry.kind === 'sdk-event' && entry.wireName === 'm.room.name')
        expect(wire.map(({ eventCategory }) => eventCategory)).toEqual(['state', 'timeline'])
        const aliases = base.entries.filter(({ id }) => /^sdk:enum:EventType\/(Alias|Name)$/.test(id))
        expect(aliases[0].eventAliases).toEqual(aliases[1].eventAliases)
        expect(base.entries.find(({ id }) => id === 'sdk:enum:ClientEvent/Notice').eventCategories).toEqual(['sdk-callback'])
    })

    test('EX-10 fails CLI for missing SDK, required root and lock version drift', async () => {
        const fixture = provisionFixture()
        expect(await fixture.cli('generate', '--expected-version', '2.0.0')).toMatchObject({
            exitCode: 1,
            report: { issues: [{ code: 'SDK_VERSION' }] },
        })
        fixture.write((text) => text.replace('as ICreateRoomOpts', 'as NotTheRequiredRoot'))
        expect(await fixture.cli('generate')).toMatchObject({ exitCode: 1, report: { issues: [{ code: 'ROOT_MISSING' }] } })
        rmSync(fixture.sdk)
        expect(await fixture.cli('generate')).toMatchObject({ exitCode: 1, report: { issues: [{ code: 'SDK_MISSING' }] } })
    })

    test('EX-11 budget overflow is diagnosed and blocks healthy pilot certification', async () => {
        const fixture = provisionFixture({ settings: { ...fixtureSettings, budget: { depth: 1, nodes: 20 } } })
        const result = fixture.extract()
        expect(result.diagnostics.diagnostics).toContainEqual(expect.objectContaining({ code: 'TYPE_BUDGET', id: 'sdk:type:ICreateRoomOpts' }))
        fixture.writeInput(fixture.classify(result))
        expect(await fixture.cli('audit')).toMatchObject({ exitCode: 1, report: { issues: expect.arrayContaining([expect.objectContaining({ code: 'TYPE_BUDGET', id: 'sdk:type:ICreateRoomOpts' })]) } })
    })

    test('EX-12 check compares generated bytes without changing tampered files', async () => {
        const fixture = provisionFixture()
        expect((await fixture.cli('generate')).exitCode).toBe(0)
        expect((await fixture.cli('check')).exitCode).toBe(0)
        const file = join(fixture.generated, 'sdk-base.json')
        appendFileSync(file, ' ')
        const before = sha(readFileSync(file))
        expect(await fixture.cli('check')).toMatchObject({ exitCode: 1, report: { issues: [expect.objectContaining({ code: 'STALE_GENERATED', id: 'sdk-base.json' })] } })
        expect(sha(readFileSync(file))).toBe(before)
    })
})
