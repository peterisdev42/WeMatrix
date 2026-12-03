import { describe, expect, test } from 'vitest'
import { Registry, createPilotRegistry, compileRoomDraft, simulateCreationState, simulateOperation } from '../../../src/mcr/index.ts'
import { ruleFailure } from '../../../src/mcr/core/runtime.ts'
import { extract } from '../discover.mjs'
import { fingerprint } from '../canonical.mjs'
import { consumerIssues, verifyBoundary } from '../boundary.mjs'
import { audit } from '../audit.mjs'
import { pilotRequirements, projectInput } from '../project.mjs'
import { context, smallInput, source } from './helpers.mjs'

const inventory = extract()
const production = projectInput(inventory)
const pilot = new Registry(production)
const testRegistry = () => smallInput()
const validate = (input) => new Registry(input).validateRegistry()
const codes = (input) => [...new Set(validate(input).map(({ code }) => code))]
const mock = (capabilityId, value, ctx = context(), surfaceId = `${ctx.target}.${ctx.mode}`, draft) => simulateOperation(pilot, { surfaceId, capabilityId, context: ctx, draft }, value)
const create = (patch = {}) => context({ mode: 'create', roomId: undefined, roomVersion: undefined, membership: undefined, permissions: { 'create.room': 'yes', 'create.space': 'yes' }, ...patch })
const checked = (id, patch = {}) => context({ permissions: { [id]: 'yes' }, ...patch })

describe('Registry and product controls', () => {
    test('RG-01 links many sources and capabilities in both directions', () => {
        expect(pilot.validateRegistry()).toEqual([])
        expect(createPilotRegistry().validateRegistry()).toEqual([])
        const capability = pilot.getCapability('room.name')
        expect(capability.sourceIds).toContain('sdk:type:ICreateRoomOpts/field/name')
        expect(capability.sourceIds).toContain('sdk:event:state/m.room.name/field/name')
        const shared = 'sdk:api:MatrixClient/createRoom'
        expect(production.dispositions[shared].capabilityIds).toContain('room.name')
        expect(production.dispositions[shared].capabilityIds).toContain('room.type')
        expect(pilot.listCapabilities({ domain: 'membership', kind: 'action' }).map(({ id }) => id)).toContain('membership.invite')
        expect(pilot.listSources({ origin: 'sdk', kind: 'sdk-api' }).length).toBeGreaterThan(100)
        expect(pilot.listSources({ origin: 'missing' })).toEqual([])
        expect(pilot.getSource('no-source')).toBeUndefined()
        expect(pilot.getCapability('no-capability')).toBeUndefined()
    })

    test('RG-02 rejects duplicate IDs and references to missing sources/rules/contracts', () => {
        const input = testRegistry()
        input.sources.push(input.sources[0])
        input.capabilities[0].sourceIds.push('sdk:missing')
        input.operations[0].ruleIds.push('missing')
        input.capabilities[0].operationContractIds.push('missing')
        expect(codes(input)).toEqual(expect.arrayContaining(['DUPLICATE_ID', 'CAPABILITY_SOURCE', 'UNKNOWN_RULE', 'OPERATION_CONTRACT']))
    })

    test('RG-03 rejects a conflict and rejects runtime execution', () => {
        const input = testRegistry()
        input.deny['room.name'] = 'Reserved'
        const registry = new Registry(input)
        expect(codes(input)).toContain('POLICY_CONFLICT')
        expect(registry.resolveSurface('room.create', create())[0]).toMatchObject({ canExecute: false, reasons: ['INVALID_REGISTRY'] })
        expect(registry.evaluateCapability('room.name', create(), 'room.create').reasons).toEqual(['INVALID_REGISTRY'])
    })

    test('RG-04 isolates unreviewed and unknown capabilities and reports global pending', () => {
        const input = testRegistry()
        input.allow = []
        const registry = new Registry(input)
        expect(registry.policy('room.name')).toBe('pending')
        expect(registry.evaluateCapability('room.name', create(), 'room.create').reasons).toEqual(['PRODUCT_PENDING'])
        expect(registry.evaluateCapability('unknown', context()).reasons).toEqual(['CAPABILITY_NOT_FOUND'])
        const assessment = audit(inventory, production, pilotRequirements)
        expect(assessment.issues).toEqual([])
        expect(assessment.globalPending.length).toBeGreaterThan(100)
        expect(assessment.pilotPending).toEqual([])
    })

    test('RG-05 global deny wins even for an explicitly chosen Surface entry', () => {
        const input = testRegistry()
        input.allow = []
        input.deny['room.name'] = 'Reserved'
        const registry = new Registry(input)
        expect(registry.validateRegistry()).toEqual([])
        expect(registry.evaluateCapability('room.name', create(), 'room.create')).toMatchObject({
            presentation: 'hidden',
            canExecute: false,
            reasons: ['PRODUCT_EXCLUDED'],
        })
    })

    test('RG-06 included capabilities only appear on explicit surfaces', () => {
        const input = testRegistry()
        input.surfaces.push({ id: 'another', target: 'room', mode: 'create', entries: [] })
        const registry = new Registry(input)
        expect(registry.resolveSurface('another', create())).toEqual([])
        expect(registry.evaluateCapability('room.name', create(), 'another').reasons).toEqual(['SURFACE_NOT_SELECTED'])
        expect(registry.evaluateCapability('room.name', create()).reasons).toEqual(['SURFACE_NOT_SELECTED'])
    })

    test('RG-07 each Surface meets the pinned minimal manifest with stable order and hidden reasons', () => {
        for (const [index, id] of pilotRequirements.surfaces.entries()) {
            const surface = pilot.getSurface(id)
            expect(surface.entries.length).toBeGreaterThanOrEqual(Object.keys(pilotRequirements.requirements).length)
            for (const [capability, slots] of Object.entries(pilotRequirements.requirements)) {
                const value = surface.entries.find(({ capabilityId }) => capabilityId === capability)
                expect(value.presentation).toBe({ A: 'advanced', H: 'hidden' }[slots[index]] ?? 'visible')
                expect(slots[index] !== 'H' || Boolean(value.reason)).toBe(true)
                expect(slots[index] !== 'R' || value.mode === 'readonly').toBe(true)
            }
            const ctx = context({ mode: surface.mode, target: surface.target })
            expect(pilot.resolveSurface(id, ctx)).toEqual(pilot.resolveSurface(id, ctx))
        }
        const altered = structuredClone(production)
        const surface = altered.surfaces[0]
        const first = surface.entries[0]
        const second = surface.entries[1]
        second.order = first.order
        expect(
            new Registry(altered)
                .resolveSurface(surface.id, create())
                .filter(({ capabilityId }) => [first.capabilityId, second.capabilityId].includes(capabilityId))
                .map(({ capabilityId }) => capabilityId),
        ).toEqual([first.capabilityId, second.capabilityId].sort())
    })

    test('RG-08 name and invite share capability IDs with create/detail operation contracts', () => {
        for (const id of ['room.name', 'membership.invite']) {
            const ctx = context()
            const a = pilot.evaluateCapability(id, create(), 'room.create')
            const b = pilot.evaluateCapability(id, ctx, 'room.detail')
            expect(a.capabilityId).toBe(b.capabilityId)
            expect(a.descriptor.operationContractId).not.toBe(b.descriptor.operationContractId)
            const value = id === 'room.name' ? 'New title' : ['@user:example.test']
            expect(mock(id, value, create()).kind).toBe('draft-patch')
            expect(mock(id, value, checked(id)).kind).toBe('mock-receipt')
        }
    })

    test('RG-09 validates custom widgets, action modes and read-only protections', () => {
        const levels = pilot.evaluateCapability('permission.powerLevels', context(), 'room.detail')
        expect(levels.descriptor.widgetKind).toBe('custom')
        expect(pilot.evaluateCapability('membership.leave', context(), 'room.detail').mode).toBe('action')
        expect(pilot.evaluateCapability('room.type', context(), 'room.detail')).toMatchObject({
            mode: 'readonly',
            canExecute: false,
            descriptor: { operationContractId: undefined },
        })
        const input = testRegistry()
        input.descriptors[0].mode = 'readonly'
        input.surfaces[0].entries[0].mode = 'action'
        expect(codes(input)).toEqual(expect.arrayContaining(['DESCRIPTOR_OPERATION', 'SURFACE_DESCRIPTOR', 'SURFACE_MODE']))
        expect(mock('room.type', 'm.space').reasons).toEqual(['READONLY'])
    })

    test('RG-10 maps finite enums, requires i18n, isolates unknown wire values', () => {
        const entry = pilot.evaluateCapability('room.joinRules', create(), 'room.create')
        expect(entry.descriptor.options.find(({ value }) => value === 'private')).toMatchObject({ status: 'excluded' })
        expect(entry.descriptor.unknownValue).toBe('readonly')
        expect(pilot.describeValue(entry.descriptor.id, 'unrecognized')).toMatchObject({ value: 'unrecognized', status: 'readonly' })
        expect(pilot.describeValue(entry.descriptor.id, 'public').status).toBe('selectable')
        expect(pilot.describeValue('unknown', 'public')).toBeUndefined()
        expect(pilot.describeValue('room.detail/room.topic', 'example')).toBeUndefined()

        expect(pilot.canSelect(entry.descriptor, 'new.unrecognized', create())).toBe(false)
        expect(pilot.canSelect(entry.descriptor, 'private', create())).toBe(false)
        expect(pilot.canSelect(pilot.evaluateCapability('room.version', context(), 'room.detail').descriptor, '12', context())).toBe(false)
        expect(pilot.canSelect({ id: 'fake', options: [{ value: 12 }] }, 12, context())).toBe(false)
        const input = structuredClone(production)
        const visibility = input.descriptors.find(({ id }) => id.endsWith('/room.directory.visibility'))
        visibility.options.pop()
        delete input.messages[0][visibility.labelKey]
        expect(codes(input)).toEqual(expect.arrayContaining(['I18N_KEY', 'ENUM_OPTIONS']))
    })

    test('RG-11 new account domain and Surface compile with unchanged core', () => {
        const input = smallInput(undefined, 'account.profile', 'account.settings')
        const registry = new Registry(input)
        expect(registry.validateRegistry()).toEqual([])
        expect(registry.evaluateCapability('account.profile', create({ target: 'account' }), 'account.settings')).toMatchObject({ presentation: 'visible', canExecute: true })
    })

    test('RG-12 versioned supplements and independent extension namespace', () => {
        const input = structuredClone(production)
        input.sources.push({ ...source('wematrix:recovery/fixture', 'extension'), origin: 'wematrix', refs: [{ kind: 'extension', version: '1.0.0', symbol: 'fixture-recovery' }] })
        const result = audit(inventory, input, pilotRequirements)
        expect(result.issues).toEqual([])
        expect(result.inventory.byOrigin).toMatchObject({ 'matrix-spec': 10, wematrix: 1 })
        expect(result.globalPending.some(({ id }) => id === 'wematrix:recovery/fixture')).toBe(true)
        input.sources.at(-1).id = 'spec:collision'
        input.sources.find(({ kind }) => kind === 'protocol').refs[0].url = 'https://spec.matrix.org/latest/#bad'
        expect(codes(input)).toEqual(expect.arrayContaining(['EXTENSION_NAMESPACE', 'PROTOCOL_REFERENCE']))
    })

    test('RG-13 protects internal data against mutations to inputs and read results', () => {
        const input = testRegistry()
        const registry = new Registry(input)
        input.sources[0].id = 'overwritten'
        expect(registry.getSource('sdk:type:ICreateRoomOpts').id).toBe('sdk:type:ICreateRoomOpts')
        expect(() => registry.getCapability('room.name').sourceIds.push('mutated')).toThrow(TypeError)
        expect(() => registry.resolveSurface('room.create', create()).pop()).toThrow(TypeError)
        registry.listSources().pop()
        registry.listCapabilities().pop()
        expect(registry.listSources()).toHaveLength(1)
        expect(registry.listCapabilities()).toHaveLength(1)
    })

    test('RG-14 counts strict source coverage and rejects wildcard and reasonless decisions', () => {
        const altered = structuredClone(production)
        const id = 'sdk:type:ICreateRoomOpts/field/initial_state/%5B%5D/content/msgtype'
        delete altered.dispositions[id]
        altered.dispositions['sdk:type:ICreateRoomOpts/*'] = { status: 'excluded', reason: '' }
        const result = audit(inventory, altered, pilotRequirements)
        expect(result.coverage.pilotSourceDisposition.total).toBe(246)
        expect(result.coverage.pilotSourceDisposition.classified).toBeLessThan(246)
        expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'PILOT_PENDING', id }), expect.objectContaining({ code: 'UNKNOWN_DISPOSITION_SOURCE' }), expect.objectContaining({ code: 'MISSING_DISPOSITION_REASON' })]))
    })
})

describe('Room and Space offline contracts', () => {
    test('RT-01 creation can evaluate both targets without membership or room ID', () => {
        for (const target of ['room', 'space']) {
            const ctx = create({ target })
            expect(mock('room.name', 'Example', ctx)).toMatchObject({
                kind: 'draft-patch',
                next: { payload: { name: 'Example', creation_content: target === 'space' ? { type: 'm.space' } : {} } },
            })
        }
        expect(mock('room.name', 'Example', create({ permissions: {} })).reasons).toEqual(['PERMISSION:create.room_UNKNOWN'])
    })

    test('RT-02 permission evaluates yes/no/unknown independently', () => {
        const id = 'room.topic'
        for (const [value, availability, reasons] of [
            ['yes', 'available', []],
            ['no', 'forbidden', ['PERMISSION:room.topic']],
            ['unknown', 'unknown', ['PERMISSION:room.topic_UNKNOWN']],
        ]) {
            expect(pilot.evaluateCapability(id, checked(id, { permissions: { [id]: value } }), 'room.detail')).toMatchObject({ canExecute: value === 'yes', availability, reasons })
        }
        expect(pilot.evaluateCapability(id, checked(id, { roomId: '' }), 'room.detail').reasons).toEqual(['ROOM_ID_REQUIRED'])
    })

    test('RT-03 required server support distinguishes yes, no and unknown', () => {
        for (const [value, status] of [
            ['yes', 'available'],
            ['no', 'unsupported'],
            ['unknown', 'unknown'],
        ]) {
            const ctx = create({ serverFeatures: { roomVersions: value } })
            expect(pilot.evaluateCapability('room.version', ctx, 'room.create').availability).toBe(status)
        }
        expect(mock('room.version', '12', create({ serverFeatures: { roomVersions: 'yes' } })).reasons).toEqual(['ROOM_VERSION_UNSUPPORTED'])
    })

    test('RT-04 feature table guards old, v12 and unknown versions', () => {
        const id = 'room.joinRules'
        const value = { value: 'restricted', allow: ['!access:example.test'] }
        expect(mock(id, value, checked(id, { roomVersion: '7' })).reasons).toEqual(['INVALID_VALUE'])
        expect(mock(id, value, checked(id, { roomVersion: '12' })).kind).toBe('mock-receipt')
        expect(mock(id, value, checked(id, { roomVersion: '99' })).reasons).toEqual(['INVALID_VALUE'])
        const descriptor = pilot.evaluateCapability(id, checked(id), 'room.detail').descriptor
        expect(pilot.canSelect(descriptor, 'knock_restricted', checked(id, { roomVersion: '9' }))).toBe(false)
        expect(pilot.canSelect(descriptor, 'knock_restricted', checked(id, { roomVersion: undefined }))).toBe(false)
        expect(pilot.canSelect(descriptor, 'knock_restricted', checked(id))).toBe(true)
    })

    test('RT-05 permits confirmed enable-only encryption and fails closed on unknown state', () => {
        const id = 'room.encryption'
        const config = { serverFeatures: { encryption: 'yes' }, confirmations: { [id]: 'yes' } }
        expect(mock(id, true, checked(id, { ...config, encryption: 'enabled' })).reasons).toEqual(['ENCRYPTION_IRREVERSIBLE'])
        expect(mock(id, true, checked(id, { ...config, encryption: 'unknown' })).reasons).toEqual(['ENCRYPTION_UNKNOWN'])
        expect(mock(id, true, checked(id, config)).kind).toBe('mock-receipt')
        expect(mock(id, false, checked(id, config)).reasons).toEqual(['ENCRYPTION_ENABLE_ONLY'])
    })

    test('RT-06 version, federation and type are read-only on details; upgrade is separate', () => {
        for (const id of ['room.version', 'room.federation', 'room.type']) {
            expect(pilot.evaluateCapability(id, context(), 'room.detail')).toMatchObject({ mode: 'readonly', canExecute: false })
        }
        const id = 'room.upgrade'
        const ctx = checked(id, { serverFeatures: { roomVersions: 'yes', 'roomVersion:12': 'yes' }, confirmations: { [id]: 'yes' } })
        expect(pilot.evaluateCapability(id, ctx, 'room.detail').mode).toBe('action')
        expect(mock(id, '12', ctx)).toMatchObject({ kind: 'mock-receipt', scope: 'moderation' })
    })

    test('RT-07 joined, banned, left, invited, knocking and missing membership are distinct', () => {
        for (const membership of ['ban', 'leave', 'invite', 'knock', undefined, 'join']) {
            const id = 'room.name'
            const ctx = checked(id, { membership })
            const value = pilot.evaluateCapability(id, ctx, 'room.detail')
            expect(value.canExecute).toBe(membership === 'join')
            expect(membership !== undefined || value.reasons.includes('MEMBERSHIP_UNKNOWN')).toBe(true)
        }
        for (const membership of ['invite', 'knock']) {
            const id = 'membership.leave'
            expect(mock(id, null, checked(id, { membership, confirmations: { [id]: 'yes' } })).kind).toBe('mock-receipt')
        }
    })

    test('RT-08 live and unimplemented operations cannot execute', () => {
        expect(mock('room.name', 'Fixture', checked('room.name', { environment: 'live' })).reasons).toEqual(['NO_IMPLEMENTATION'])
        expect(mock('room.report', 'Declined', checked('room.report')).reasons).toEqual(['NO_IMPLEMENTATION'])
        expect(mock('room.name', 'Fixture', checked('room.name')).kind).toBe('mock-receipt')
        expect(pilot.evaluateCapability('room.type', context({ environment: 'live' }), 'room.detail').availability).toBe('available')
    })

    test('RT-09 presentation is independent and failure reasons retain deterministic priority', () => {
        const id = 'moderation.serverAcl'
        const evaluation = pilot.evaluateCapability(id, context({ serverFeatures: { serverAcl: 'no' }, membership: 'ban' }), 'room.detail')
        expect(evaluation).toMatchObject({ presentation: 'advanced', canExecute: false, availability: 'unsupported', reasons: ['SERVER_FEATURE:serverAcl', 'MEMBERSHIP_NOT_ALLOWED', 'PERMISSION:moderation.serverAcl_UNKNOWN', 'CONFIRMATION:moderation.serverAcl_UNKNOWN'] })
        expect(pilot.evaluateCapability('room.encryption', context({ target: 'space' }), 'space.detail')).toMatchObject({
            presentation: 'hidden',
            reasons: ['SURFACE_HIDDEN'],
            canExecute: false,
        })
        expect(pilot.evaluateCapability(id, context(), 'space.detail').reasons).toEqual(['SURFACE_MISMATCH'])
    })

    test('RT-10 creation keeps preset, visibility, initial state and name/topic precedence separate', () => {
        expect(() => compileRoomDraft({ preset: 'trusted_private_chat' }, create())).toThrow('TRUSTED_PRESET_REJECTED')
        expect(mock('room.preset', 'trusted_private_chat', create()).reasons).toEqual(['OPTION_NOT_AVAILABLE'])
        expect(mock('room.preset', 'trusted_private_chat', create({ confirmations: { 'room.preset.trusted': 'yes' } })).kind).toBe('draft-patch')
        const state = ['first', 'second'].map((state_key) => ({ type: 'example.fixture', state_key, content: { mode: 'fixture' } }))
        const result = compileRoomDraft({ visibility: 'public', preset: 'private_chat', joinRules: { value: 'public' }, topic: 'final', name: 'final name', state }, create())
        expect(result.payload).toMatchObject({ preset: 'private_chat', visibility: 'public' })
        const output = simulateCreationState({ ...result.payload, initial_state: [...result.payload.initial_state, { type: 'm.room.topic', state_key: '', content: { topic: 'earlier' } }] })
        expect(output).toContainEqual({ type: 'm.room.topic', state_key: '', content: { topic: 'final' } })
        expect(output.find(({ type }) => type === 'm.room.join_rules').content).toEqual({ join_rule: 'public' })
        expect(output.find(({ type }) => type === 'm.room.guest_access').content).toEqual({ guest_access: 'can_join' })
        expect(output.filter(({ type }) => type === 'example.fixture')).toEqual(state)
        expect(() => compileRoomDraft({ state: [state[0], state[0]] }, create())).toThrow('DUPLICATE_OR_KEYED_SINGLETON')
        expect(() => compileRoomDraft({ state: [{ type: 'm.room.name', state_key: 'invalid', content: {} }] }, create())).toThrow('RAW_STATE_REJECTED')
    })

    test('RT-11 Space relations carry the correct state key, scope and post-create permission', () => {
        const value = { roomId: '!parent:example.test', via: ['example.test'] }
        const ctx = create({
            target: 'space',
            serverFeatures: { spaces: 'yes' },
            permissions: {
                'create.space': 'yes',
                'hierarchy.linkChild': 'yes',
                'hierarchy.linkParent': 'yes',
                'hierarchy.linkParent:!parent:example.test': 'yes',
            },
        })
        const result = compileRoomDraft({ parent: value, children: [{ target: 'room', relation: { ...value, roomId: '!child:example.test' } }] }, ctx)
        expect(result.payload.creation_content.type).toBe('m.space')
        expect(result.payload.initial_state).toEqual([])
        expect(result.postCreate.map(({ state }) => [state.type, state.state_key])).toEqual([
            ['m.space.parent', '!parent:example.test'],
            ['m.space.child', '!child:example.test'],
        ])
        expect(mock('space.childRoom', value, ctx)).toMatchObject({ kind: 'post-create-intent', target: 'childRoom' })
        expect(mock('space.parent', value, ctx)).toMatchObject({ kind: 'post-create-intent', target: 'parent' })
        expect(mock('space.parent', value, create({ target: 'space', serverFeatures: { spaces: 'yes' } })).reasons).toContain('PERMISSION:hierarchy.linkParent_UNKNOWN')
        expect(() => compileRoomDraft({ children: [{ target: 'room', relation: value }] }, create())).toThrow('CHILD_PERMISSION')
    })

    test('RT-12 notifications and directory have distinct non-state receipt scopes', () => {
        const id = 'notification.roomPreferences'
        expect(mock(id, false, checked(id, { membership: 'leave' }))).toMatchObject({ kind: 'mock-receipt', scope: 'personal' })
        expect(mock('room.directMapping', true, checked('room.directMapping'))).toMatchObject({ kind: 'mock-receipt', scope: 'personal' })
        expect(mock('room.directory.visibility', 'public', checked('room.directory.visibility'))).toMatchObject({
            kind: 'mock-receipt',
            scope: 'directory',
        })
    })

    test('RT-13 custom power and ACL writes require validated input, permissions and confirmation', () => {
        const levels = 'permission.powerLevels'
        const acl = 'moderation.serverAcl'
        const safe = { allow: ['example.test'], deny: [], allowIpLiterals: false }
        expect(mock(levels, { users: { '*': 900 } }, checked(levels, { confirmations: { [levels]: 'yes' } })).reasons).toEqual(['INVALID_VALUE'])
        expect(mock(levels, { invite: 25 }, checked(levels)).reasons).toEqual(['CONFIRMATION:permission.powerLevels_UNKNOWN'])
        expect(mock(levels, { invite: 25 }, checked(levels, { confirmations: { [levels]: 'yes' } })).kind).toBe('mock-receipt')
        expect(mock(acl, safe, checked(acl, { serverFeatures: { serverAcl: 'yes' }, confirmations: { [acl]: 'no' } })).reasons).toEqual(['CONFIRMATION:moderation.serverAcl'])
        expect(mock(acl, { ...safe, ignored: 1 }, checked(acl, { serverFeatures: { serverAcl: 'yes' }, confirmations: { [acl]: 'yes' } })).reasons).toEqual(['INVALID_VALUE'])
        expect(mock(acl, safe, checked(acl, { serverFeatures: { serverAcl: 'yes' }, confirmations: { [acl]: 'yes' } })).kind).toBe('mock-receipt')
    })

    test('RT-14 application consumes the lightweight entry and observes service and tooling boundaries', () => {
        expect(verifyBoundary()).toEqual([])
        const consumer = 'mcr-ui/adapter.ts'
        expect(consumerIssues(consumer, "import { Registry } from '@/mcr'")).toEqual([])
        expect(consumerIssues(consumer, "import data from '@/mcr/generated/sdk-base.json'")).toContainEqual(expect.objectContaining({ code: 'CONSUMER_MCR_ENTRY' }))
        expect(consumerIssues(consumer, "import ts from 'typescript'")).toContainEqual(expect.objectContaining({ code: 'CONSUMER_RUNTIME_TOOL' }))
        expect(consumerIssues('components/mcr/Editor.vue', "import { createClient } from 'matrix-js-sdk'")).toContainEqual(expect.objectContaining({ code: 'CONSUMER_SERVICE_BOUNDARY' }))
    })
})

describe('Additional validation paths', () => {
    test('checks origin evidence, cyclic parents, description keys, surfaces and operation output', () => {
        const input = testRegistry()
        const bad = {
            ...source('sdk:bad'),
            parentId: 'sdk:other',
            refs: [],
            signatureHash: 'bad',
        }
        input.sources.push(bad, { ...source('sdk:other'), parentId: 'sdk:bad' }, { ...source('sdk:orphan'), parentId: 'sdk:unknown' }, { ...source(''), parentId: 'sdk:bad' })
        input.allow.push('absent')
        input.deny.absent = ' '
        input.dispositions['sdk:bad'] = { status: 'mapped', capabilityIds: [] }
        input.dispositions['sdk:other'] = { status: 'deferred', reason: 'Later', followUp: ' ' }
        input.capabilities[0].verification = 'passed'
        input.capabilities[0].valueContractId = 'missing'
        input.capabilities[0].sourceIds = []
        input.operations[0].output = 'post-create-intent'
        input.operations[0].ruleIds = []
        input.operations[0].input = 'incompatible'
        input.descriptors[0].descriptionKey = 'missing'
        input.descriptors[0].valueContractId = 'missing'
        input.descriptors[0].options = [
            { value: 'same', labelKey: 'label', status: 'excluded', ruleIds: ['unknown'] },
            { value: 'same', labelKey: 'label', status: 'readonly', reason: 'existing' },
        ]
        input.surfaces[0].entries[0].order = Infinity
        input.surfaces[0].entries[0].group = ''
        input.surfaces[0].entries[0].presentation = 'hidden'
        expect(codes(input)).toEqual(expect.arrayContaining(['INVALID_ID', 'SOURCE_EVIDENCE', 'SOURCE_CYCLE', 'SOURCE_PARENT', 'UNKNOWN_CAPABILITY', 'MISSING_DENY_REASON', 'EMPTY_MAPPING', 'MAPPING_MISMATCH', 'MISSING_FOLLOW_UP', 'UNKNOWN_VALUE', 'OPERATION_CONTRACT', 'IMPLEMENTATION_EVIDENCE', 'OPERATION_OUTPUT', 'OPERATION_PERMISSION', 'I18N_KEY', 'DUPLICATE_OPTION', 'OPTION_REASON', 'SURFACE_ORDER', 'HIDDEN_CONTRACT', 'UNKNOWN_RULE', 'CAPABILITY_SOURCE']))
    })

    test('operation contract phases and widget kinds are validated in their real context', () => {
        const input = testRegistry()
        input.values[0].shape = { kind: 'server-acl' }
        input.operations[0].phase = 'update'
        input.operations[0].output = 'mock-receipt'
        expect(codes(input)).toEqual(expect.arrayContaining(['CUSTOM_WIDGET', 'SURFACE_OPERATION']))
        input.surfaces[0].entries[0].descriptorId = 'no-descriptor'
        expect(codes(input)).toEqual(expect.arrayContaining(['SURFACE_DESCRIPTOR', 'SURFACE_OPERATION']))
        input.surfaces[0].entries[0].capabilityId = 'unknown-capability'
        expect(codes(input)).toContain('UNKNOWN_CAPABILITY')
    })

    test('structured rules reject invalid map values and handle room-feature tri-states', () => {
        expect(ruleFailure({ id: 'hierarchy', kind: 'room-feature', key: 'hierarchy' }, context())).toEqual({
            status: 'unknown',
            reason: 'ROOM_FEATURE:hierarchy_UNKNOWN',
        })
        expect(ruleFailure({ id: 'hierarchy', kind: 'room-feature', key: 'hierarchy' }, context({ roomFeatures: { hierarchy: 'no' } })).status).toBe('unsupported')
        expect(ruleFailure({ id: 'hierarchy', kind: 'room-feature', key: 'hierarchy' }, context({ roomFeatures: { hierarchy: 'yes' } }))).toBeUndefined()
        for (const invalid of [null, { ...context(), encryption: {} }, context({ permissions: [] }), context({ roomFeatures: { x: 'maybe' } }), context({ mode: 'unsupported' }), context({ environment: 'unsupported' }), context({ roomId: 1 })]) {
            expect(pilot.evaluateCapability('room.name', invalid, 'room.detail').reasons).toEqual(['INVALID_CONTEXT'])
        }
        expect(pilot.resolveSurface('unknown', context())).toBeUndefined()
    })

    test('checks unordered lookups, copy isolation and missing options', () => {
        const input = testRegistry()
        const cap = input.capabilities[0]
        input.dispositions[cap.sourceIds[0]] = { status: 'mapped', capabilityIds: ['unknown'] }
        expect(codes(input)).toContain('MAPPING_MISMATCH')
        expect(new Registry(input).canSelect(input.descriptors[0], 'anything', create())).toBe(false)
        expect(pilot.canSelect(pilot.getSurface('room.detail').entries[0], 'anything', null)).toBe(false)
        expect(pilot.listCapabilities({ kind: 'event', domain: 'unknown' })).toEqual([])
    })

    test('audit detects incomplete semantics and unavailable denominators', () => {
        const input = structuredClone(production)
        input.allow = input.allow.filter((id) => id !== 'room.name')
        input.surfaces[0].entries = input.surfaces[0].entries.filter(({ capabilityId }) => capabilityId !== 'room.topic')
        expect(audit(inventory, input, pilotRequirements).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'PILOT_CAPABILITY', id: 'room.name' }), expect.objectContaining({ code: 'PILOT_SURFACE', id: 'room.create/room.topic' })]))
        const empty = { ...testRegistry(), sources: [], capabilities: [], allow: [], surfaces: [], dispositions: {} }
        expect(audit({ base: { entries: [] }, diagnostics: { diagnostics: [] } }, empty, { requirements: {}, surfaces: [] }).issues).toContainEqual(expect.objectContaining({ code: 'EMPTY_PILOT' }))
    })

    test('declared extension reference retains deterministic version fingerprint', () => {
        expect(fingerprint({ mode: 'fixture', name: 'extension' })).toEqual(fingerprint({ name: 'extension', mode: 'fixture' }))
    })
})
