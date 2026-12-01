import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { accept, runCommand } from '../accept.mjs'
import { document, readJson, sha } from '../canonical.mjs'
import { compareBaseline } from '../diff.mjs'
import { context, evidence, provisionFixture, temp } from './helpers.mjs'
import { Registry } from '../../../src/mcr/core/registry.ts'

async function reviewed() {
    const fixture = provisionFixture()
    const inventory = fixture.extract()
    const input = fixture.classify(inventory)
    fixture.writeInput(input)
    const baseline = await fixture.cli('review-baseline', '--reason', 'Review independent healthy fixture')
    expect(baseline).toMatchObject({ exitCode: 0, report: { issues: [] } })
    const health = await fixture.cli('diff', '--strict')
    expect(health).toMatchObject({ exitCode: 0, report: { changes: [], issues: [] } })
    return { fixture, input, inventory }
}

function fault(result, id, expected) {
    expect(result.exitCode).toBe(1)
    for (const [code, source] of expected) {
        const issue = result.report.issues.find((item) => item.code === code && item.id === source)
        expect(issue, `${code} ${source}`).toBeDefined()
        expect(issue.detail).toBeTruthy()
    }
    evidence(id, result, { expectation: 'FAIL', expected })
}

const newField = 'sdk:type:ICreateRoomOpts/field/new_field'
const nameField = 'sdk:type:ICreateRoomOpts/field/name'

describe('Independent SDK declaration changes through CLI extraction and strict gates', () => {
    test('MUT-01 a new create field is pending and blocks acceptance', async () => {
        const { fixture } = await reviewed()
        fixture.write((text) => text.replace('choice: Visibility;', 'choice: Visibility; new_field?: boolean;'))
        const result = await fixture.cli('diff', '--strict')
        expect(result.exitCode).toBe(1)
        fault(result, 'MUT-01', [
            ['SOURCE_ADDED', newField],
            ['PILOT_PENDING', newField],
        ])
    })

    test('MUT-02 an added state field enters strict event coverage', async () => {
        const { fixture } = await reviewed()
        fixture.write((text) => text.replace('[EventType.Name]: { name: string }', '[EventType.Name]: { name: string; format?: string }'))
        const id = 'sdk:event:state/m.room.name/field/format'
        const result = await fixture.cli('diff', '--strict')
        expect(result.exitCode).toBe(1)
        fault(result, 'MUT-02', [
            ['SOURCE_ADDED', id],
            ['PILOT_PENDING', id],
        ])
    })

    test('MUT-03 new finite enum values appear in drift and option audit', async () => {
        const { fixture, input } = await reviewed()
        input.values[0].shape = { kind: 'enum', sourceIds: ['sdk:enum:Visibility/Private', 'sdk:enum:Visibility/Public', 'sdk:enum:Visibility/Limited'] }
        input.descriptors[0].unknownValue = 'readonly'
        input.descriptors[0].options = ['private', 'public'].map((value) => ({ value, labelKey: 'label', status: 'selectable' }))
        fixture.writeInput(input)
        fixture.write((text) => text.replace("Private = 'private'", "Private = 'private', Limited = 'limited'"))
        const id = 'sdk:enum:Visibility/Limited'
        const result = await fixture.cli('diff', '--strict')
        fault(result, 'MUT-03', [
            ['SOURCE_ADDED', id],
            ['PILOT_PENDING', id],
            ['ENUM_OPTIONS', 'text-input'],
        ])
        expect(result.report.changes).toContainEqual(expect.objectContaining({ id, after: { kind: 'literal', value: 'limited' } }))
    })

    test('MUT-04 deletion creates a diff and a dangling semantic reference', async () => {
        const { fixture, input } = await reviewed()
        input.capabilities[0].sourceIds.push(nameField)
        input.dispositions[nameField] = { status: 'mapped', capabilityIds: ['room.name'] }
        fixture.writeInput(input)
        expect((await fixture.cli('review-baseline', '--reason', 'Reviewed mapping to name')).exitCode).toBe(0)
        fixture.write((text) => text.replace('readonly name?: string', ''))
        fault(await fixture.cli('diff', '--strict'), 'MUT-04', [
            ['SOURCE_REMOVED', nameField],
            ['CAPABILITY_SOURCE', 'room.name'],
        ])
    })

    test('MUT-05 optional/type changes and an overload change are structural drift', async () => {
        const { fixture } = await reviewed()
        fixture.write((text) => text.replace('readonly name?: string', 'readonly name: number').replace('invite(id: number): Promise<void>', 'invite(id: number): Promise<boolean>'))
        const id = 'sdk:api:MatrixClient/invite'
        const result = await fixture.cli('diff', '--strict')
        fault(result, 'MUT-05', [
            ['SOURCE_CHANGED', nameField],
            ['SOURCE_CHANGED', id],
        ])
        expect(result.report.changes).toContainEqual(expect.objectContaining({ id: nameField, beforeOptional: true, afterOptional: false }))
    })

    test('MUT-06 new unrelated global export warns and stays unexposed while strict gate passes', async () => {
        const { fixture, input } = await reviewed()
        fixture.write((text) => text + '\nexport declare const GlobalTwo: boolean\n')
        const result = await fixture.cli('diff', '--strict')
        const id = 'sdk:type:GlobalTwo'
        expect(result).toMatchObject({ exitCode: 0, report: { issues: [], warnings: [expect.objectContaining({ id, code: 'SOURCE_ADDED' })] } })
        const audit = await fixture.cli('audit')
        expect(audit.report.globalPending).toContainEqual(expect.objectContaining({ id }))
        expect(new Registry(input).evaluateCapability(id, context(), 'room.create').canExecute).toBe(false)
        evidence('MUT-06', result, { expectation: 'PASS', warnings: result.report.warnings })
    })

    test('MUT-07 each invalid policy, missing reason and missing translation blocks the gate', async () => {
        const { fixture, input } = await reviewed()
        for (const [name, mutate, expected, id] of [
            [
                'allow-reason',
                (data) => {
                    delete data.allowReasons['room.name']
                },
                'MISSING_ALLOW_REASON',
                'room.name',
            ],
            [
                'deny-reason',
                (data) => {
                    data.allow = []
                    data.deny['room.name'] = ''
                },
                'MISSING_DENY_REASON',
                'room.name',
            ],
            [
                'conflict',
                (data) => {
                    data.deny['room.name'] = 'Conflicting include'
                },
                'POLICY_CONFLICT',
                'room.name',
            ],
            [
                'i18n',
                (data) => {
                    delete data.messages[0].label
                },
                'I18N_KEY',
                'text-input',
            ],
        ]) {
            const data = structuredClone(input)
            mutate(data)
            fixture.writeInput(data)
            const result = await fixture.cli('diff', '--strict')
            expect(result.exitCode).toBe(1)
            fault(result, 'MUT-07/' + name, [[expected, id]])
        }
    })

    test('MUT-08 stale generated artifact fails without repairing itself or the baseline', async () => {
        const { fixture } = await reviewed()
        expect((await fixture.cli('generate')).exitCode).toBe(0)
        const file = join(fixture.generated, 'sdk-metadata.json')
        appendFileSync(file, '\n')
        const original = [file, fixture.baseline].map((path) => sha(readFileSync(path)))
        const result = await fixture.cli('check')
        fault(result, 'MUT-08', [['STALE_GENERATED', 'sdk-metadata.json']])
        expect([file, fixture.baseline].map((path) => sha(readFileSync(path)))).toEqual(original)
    })

    test('MUT-09 acceptance fails with a report on exceptions, timeouts and missing prerequisites', async () => {
        for (const [name, launch, code, result] of [
            ['spawn-exception', () => runCommand(join(temp(), 'unavailable'), []), 'COMMAND_EXCEPTION', 'FAIL'],
            ['timeout', () => runCommand(process.execPath, ['--input-type=module', '-e', 'setInterval(() => {}, 1000)'], { timeoutMs: 100 }), 'COMMAND_TIMEOUT', 'FAIL'],
            [
                'missing-sdk',
                async () => {
                    const fixture = provisionFixture()
                    rmSync(fixture.sdk)
                    return await fixture.cli('generate')
                },
                'SDK_MISSING',
                'BLOCKED',
            ],
        ]) {
            const outputDir = temp()
            const exitCode = await accept({ outputDir, executor: async (_command, args) => (args.includes('preflight') ? await launch() : { exitCode: 0, durationMs: 0, output: '{"issues":[]}' }) })
            const report = readJson(join(outputDir, 'acceptance.json'))
            expect(exitCode).toBe(1)
            expect(report.result).toBe(result)
            expect(report.diagnostics).toContainEqual(expect.objectContaining({ code }))
            expect(report.gates).toContainEqual(expect.objectContaining({ id: 'diff-gate', status: 'not-run' }))
            expect(readFileSync(join(outputDir, 'acceptance.md'), 'utf8')).toContain(result)
            evidence('MUT-09/' + name, { exitCode, report: { issues: report.diagnostics } }, { expectation: result })
        }
    })

    test('MUT-10 explicit reviewed fix restores strict CLI acceptance', async () => {
        const { fixture, input } = await reviewed()
        const fileHash = sha(readFileSync(fixture.baseline))
        const formalHash = sha(readFileSync('scripts/mcr/baseline/sdk-reviewed.json'))
        fixture.write((text) => text.replace("Private = 'private'", "Private = 'private', Limited = 'limited'"))
        const failed = await fixture.cli('diff', '--strict')
        expect(failed.exitCode).toBe(1)
        expect(sha(readFileSync(fixture.baseline))).toBe(fileHash)
        const updated = fixture.classify()
        const values = fixture.extract().base.entries.filter(({ id }) => id.startsWith('sdk:enum:Visibility/'))
        updated.values[0].shape = { kind: 'enum', sourceIds: values.map(({ id }) => id) }
        updated.descriptors[0] = {
            ...input.descriptors[0],
            unknownValue: 'readonly',
            options: values.map(({ value }) => ({
                value,
                labelKey: 'label',
                status: value === 'limited' ? 'readonly' : 'selectable',
                ...(value === 'limited' ? { reason: 'Reviewed, no draft write in the fixture' } : {}),
            })),
        }
        const owner = 'sdk:enum:Visibility/Limited'
        updated.capabilities[0].sourceIds.push(owner)
        updated.dispositions[owner] = { status: 'mapped', capabilityIds: ['room.name'] }
        fixture.writeInput(updated)
        expect((await fixture.cli('review-baseline')).report.issues[0].code).toBe('REVIEW_REASON')
        expect((await fixture.cli('review-baseline', '--reason', 'Review Limited and make it readonly')).exitCode).toBe(0)
        const recovered = await fixture.cli('diff', '--strict')
        expect(recovered).toMatchObject({ exitCode: 0, report: { issues: [], changes: [] } })
        expect(sha(readFileSync(fixture.baseline))).not.toBe(fileHash)
        expect(sha(readFileSync('scripts/mcr/baseline/sdk-reviewed.json'))).toBe(formalHash)
        evidence('MUT-10', failed, { expectation: 'FAIL', recovered: recovered.exitCode === 0 })
    })

    test('MUT-11 position and unordered property movement cause zero semantic drift', async () => {
        const { fixture } = await reviewed()
        fixture.write((text) => '\n\n' + text.replace('readonly next?: Recursive; label: string', 'label: string; readonly next?: Recursive'))
        const result = await fixture.cli('diff', '--strict')
        expect(result).toMatchObject({ exitCode: 0, report: { changes: [], issues: [] } })
        evidence('MUT-11', result, { expectation: 'PASS' })
    })

    test('MUT-12 wildcard disposal and scope shrink each fail', async () => {
        const { fixture, input } = await reviewed()
        fixture.write((text) => text.replace('choice: Visibility;', 'choice: Visibility; new_field?: boolean;'))
        input.dispositions['sdk:type:ICreateRoomOpts/*'] = { status: 'excluded', reason: 'Hide unknown fields' }
        fixture.writeInput(input)
        const wildcard = await fixture.cli('diff', '--strict')
        expect(wildcard.exitCode).toBe(1)
        fault(wildcard, 'MUT-12/wildcard', [
            ['UNKNOWN_DISPOSITION_SOURCE', 'sdk:type:ICreateRoomOpts/*'],
            ['PILOT_PENDING', newField],
        ])
        const scope = readJson(fixture.scopeFile)
        scope.events = {}
        writeFileSync(fixture.scopeFile, document(scope))
        fault(await fixture.cli('diff', '--strict'), 'MUT-12/scope', [['PILOT_SCOPE_DRIFT', 'scope']])
    })

    test('MUT-13 dropping a global item referenced by an included capability is blocking', async () => {
        const { fixture, input } = await reviewed()
        const id = 'sdk:type:GlobalOne'
        input.capabilities[0].sourceIds.push(id)
        input.dispositions[id] = { status: 'mapped', capabilityIds: ['room.name'] }
        fixture.writeInput(input)
        expect((await fixture.cli('review-baseline', '--reason', 'GlobalOne now used by product')).exitCode).toBe(0)
        fixture.write((text) => text.replace('export declare const GlobalOne: string', ''))
        const result = await fixture.cli('diff', '--strict')
        expect(result.exitCode).toBe(1)
        fault(result, 'MUT-13', [
            ['SOURCE_REMOVED', id],
            ['CAPABILITY_SOURCE', 'room.name'],
        ])
        expect(result.report.changes).toContainEqual(expect.objectContaining({ id, scope: 'product', capabilities: ['room.name'] }))
    })

    test('MUT-14 illegal CLI input, missing contracts and unknown runtime targets fail closed', async () => {
        const { fixture, input } = await reviewed()
        const registry = new Registry(input)
        expect(registry.resolveSurface('unknown', context())).toBeUndefined()
        expect(registry.evaluateCapability('room.name', { invalid: true }, 'room.create').canExecute).toBe(false)
        expect(registry.evaluateCapability('room.name', context({ mode: 'create' }), 'room.create').canExecute).toBe(false)
        input.operations = []
        fixture.writeInput(input)
        fault(await fixture.cli('audit'), 'MUT-14', [['OPERATION_CONTRACT', 'room.name']])
        expect((await fixture.cli('diff', '--unsupported')).exitCode).toBe(1)
        expect((await fixture.cli('diff', '--baseline', join(temp(), 'missing'))).report.issues[0].code).toBe('ENOENT')
    })

    test('baseline structure and version/config cases are explicit', async () => {
        const { fixture, input, inventory } = await reviewed()
        const baseline = readJson(fixture.baseline)
        expect(compareBaseline(inventory, { ...baseline, reason: '' }, input).issues[0].code).toBe('BASELINE_SCHEMA')
        baseline.entries.push(baseline.entries[0])
        baseline.sdkVersion = '2.0.0'
        baseline.entriesResolved = {}
        const issueCodes = compareBaseline(inventory, baseline, input, fixture.options.settings, fixture.options.pilotScope).issues.map(({ code }) => code)
        expect(issueCodes).toEqual(expect.arrayContaining(['BASELINE_DUPLICATE', 'SDK_VERSION_DRIFT', 'DISCOVERY_CONFIG_DRIFT']))
    })
})
