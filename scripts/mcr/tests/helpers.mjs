import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach } from 'vitest'
import { root, document, fingerprint } from '../canonical.mjs'
import { runCommand } from '../accept.mjs'
import { extract } from '../discover.mjs'

const folders = []
afterEach(() => {
    for (const path of folders.splice(0)) rmSync(path, { recursive: true, force: true })
})

export const fixtureSettings = {
    package: 'matrix-js-sdk',
    entries: ['matrix-js-sdk'],
    optionalEntries: [],
    budget: { depth: 12, nodes: 1800 },
    eventMaps: { StateEvents: 'state', TimelineEvents: 'timeline' },
    enums: ['Visibility', 'EventType', 'ClientEvent'],
    api: ['MatrixClient'],
    createType: 'ICreateRoomOpts',
}
export const fixtureScope = {
    version: 1,
    events: { state: ['m.room.name'] },
    enumRoots: ['Visibility'],
    api: { MatrixClient: ['createRoom', 'invite'] },
}
export const emptyRequirements = { schemaVersion: 1, surfaces: ['room.create'], requirements: { 'room.name': ['V'] }, deferred: [] }
const declaration = readFileSync(join(root, 'scripts/mcr/fixtures/registry-sdk.d.ts'), 'utf8')

export function temp() {
    const path = mkdtempSync(join(tmpdir(), 'wematrix-mcr-test-'))
    folders.push(path)
    return path
}

export const source = (id, kind = 'sdk-type') => ({
    id,
    kind,
    origin: 'sdk',
    stability: 'unknown',
    refs: [{ kind: 'sdk', version: '1.0.0', package: 'matrix-js-sdk', symbol: id }],
    signatureHash: fingerprint({ id }),
})

export const context = (patch = {}) => ({
    mode: 'detail',
    target: 'room',
    roomId: '!room:example.test',
    membership: 'join',
    roomVersion: '12',
    environment: 'mock',
    encryption: 'disabled',
    serverFeatures: {},
    permissions: {},
    roomFeatures: {},
    confirmations: {},
    ...patch,
})

export function smallInput(sources = [source('sdk:type:ICreateRoomOpts')], id = 'room.name', exposeId = 'room.create') {
    const rule = { id: 'permit', kind: 'permission', key: 'create.room' }
    const cap = {
        id,
        domain: id.split('.')[0],
        kind: 'setting',
        sourceIds: [sources[0].id],
        protocolStatus: 'stable',
        sdkSupport: 'unknown',
        implementation: 'mock',
        verification: 'untested',
        valueContractId: 'text',
        operationContractIds: ['safe-operation'],
    }
    return {
        sources,
        capabilities: [cap],
        dispositions: { [sources[0].id]: { status: 'mapped', capabilityIds: [id] } },
        allow: [id],
        allowReasons: { [id]: 'Fixture scope' },
        deny: {},
        rules: [rule],
        messages: [{ label: 'Name' }],
        values: [{ id: 'text', shape: { kind: 'text' } }],
        operations: [{ id: 'safe-operation', phase: 'draft', scope: 'creation', input: 'text', output: 'draft-patch', implementation: 'mock', ruleIds: ['permit'] }],
        descriptors: [{ id: 'text-input', labelKey: 'label', widgetKind: 'input', valueContractId: 'text', options: [], mode: 'editable', operationContractId: 'safe-operation' }],
        surfaces: [{ id: exposeId, target: id.split('.')[0], mode: 'create', entries: [{ descriptorId: 'text-input', capabilityId: id, presentation: 'visible', mode: 'editable', group: 'general', order: 0 }] }],
    }
}

export function provisionFixture({ mutate = (text) => text, settings = fixtureSettings, scope = fixtureScope } = {}) {
    const workspace = temp()
    const dir = join(workspace, 'node_modules/matrix-js-sdk')
    mkdirSync(dir, { recursive: true })
    const sdk = join(dir, 'index.d.ts')
    const write = (change) => writeFileSync(sdk, change(declaration))
    write(mutate)
    writeFileSync(
        join(dir, 'package.json'),
        document({
            name: 'matrix-js-sdk',
            version: '1.0.0',
            types: './index.d.ts',
            type: 'module',
            exports: { '.': { types: './index.d.ts' } },
        }),
    )
    writeFileSync(
        join(workspace, 'tsconfig.app.json'),
        document({
            compilerOptions: {
                module: 'ESNext',
                moduleResolution: 'Bundler',
                strict: true,
                types: [],
            },
        }),
    )
    writeFileSync(
        join(workspace, 'package-lock.json'),
        document({
            lockfileVersion: 3,
            packages: { 'node_modules/matrix-js-sdk': { version: '1.0.0' } },
        }),
    )
    const options = { workspace, settings, pilotScope: scope, expectedVersion: '1.0.0' }
    const settingsFile = join(workspace, 'settings.json')
    const scopeFile = join(workspace, 'scope.json')
    const requirements = join(workspace, 'requirements.json')
    const inputFile = join(workspace, 'input.json')
    const baseline = join(workspace, 'baseline.json')
    const generated = join(workspace, 'generated')
    writeFileSync(settingsFile, document(settings))
    writeFileSync(scopeFile, document(scope))
    writeFileSync(requirements, document(emptyRequirements))
    function writeInput(input) {
        writeFileSync(inputFile, document(input))
    }
    async function cli(command, ...flags) {
        const args = ['scripts/mcr/cli.mjs', command, '--workspace', workspace, '--settings', settingsFile, '--scope', scopeFile, '--generated', generated, '--baseline', baseline, '--input', inputFile, '--requirements', requirements, ...flags]
        const result = await runCommand(process.execPath, args, { timeoutMs: 12_000 })
        return { ...result, report: JSON.parse(result.output) }
    }
    function classify(inventory = extract(options)) {
        const entries = inventory.base.entries
        const capSource = entries.find((entry) => entry.id === 'sdk:type:ICreateRoomOpts')
        const input = smallInput([capSource])
        for (const entry of entries) {
            if (entry.id === capSource.id || !/^(sdk:enum:Visibility|sdk:event:state\/m.room.name|sdk:type:ICreateRoomOpts|sdk:api:MatrixClient\/(createRoom|invite))/.test(entry.id)) continue
            input.dispositions[entry.id] = {
                status: 'internal',
                reason: 'Fixture helper is fully inventoried and reviewed for these CLI assertions.',
            }
        }
        return input
    }
    return { workspace, sdk, generated, baseline, inputFile, scopeFile, settingsFile, write, writeInput, classify, extract: () => extract(options), cli, options }
}

export function evidence(id, actual, extra = {}) {
    if (!process.env.MCR_MUTATION_LOG) return
    appendFileSync(
        process.env.MCR_MUTATION_LOG,
        JSON.stringify({
            id,
            exitCode: actual.exitCode,
            diagnostics: actual.report?.issues ?? [],
            ...extra,
        }) + '\n',
    )
}
