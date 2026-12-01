import { expect, test } from 'vitest'
import { compareBaseline, reviewedBaseline } from '../diff.mjs'
import { fixtureScope, fixtureSettings, provisionFixture } from './helpers.mjs'

test('diff distinguishes unreferenced global additions and previously governed changes', () => {
    const fixture = provisionFixture()
    const a = fixture.extract()
    const input = fixture.classify(a)
    const id = 'sdk:type:GlobalOne'
    input.capabilities[0].sourceIds.push(id)
    input.dispositions[id] = { status: 'mapped', capabilityIds: ['room.name'] }
    const baseline = reviewedBaseline(a, input, 'Reviewed linked global', fixtureSettings, fixtureScope)
    expect(baseline.entries.find((entry) => entry.id === id)).toMatchObject({
        scope: 'product',
        disposition: { status: 'mapped', capabilityIds: ['room.name'] },
    })
    expect(baseline.entries.some(({ disposition }) => disposition.status === 'pending')).toBe(true)

    fixture.write((text) => text.replace('GlobalOne: string', 'GlobalOne: number') + '\nexport declare const GlobalTwo: boolean\n')
    const b = fixture.extract()
    const changed = compareBaseline(b, baseline, input, fixtureSettings, fixtureScope)
    expect(changed.changes).toEqual(expect.arrayContaining([expect.objectContaining({ id, scope: 'product', capabilities: ['room.name'], surfaces: ['room.create'], before: { kind: 'primitive', name: 'string' }, after: { kind: 'primitive', name: 'number' } })]))
    expect(changed.warnings).toEqual([expect.objectContaining({ id: 'sdk:type:GlobalTwo', code: 'SOURCE_ADDED' })])

    const altered = structuredClone(input)
    altered.allow = []
    delete altered.dispositions[id]
    const result = compareBaseline(b, baseline, altered, fixtureSettings, fixtureScope)
    expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ id, code: 'SOURCE_CHANGED' }), expect.objectContaining({ code: 'REGISTRY_REVIEW_DRIFT' })]))
    expect(result.changes.find((entry) => entry.id === id).scope).toBe('product')
})

test('diff prevents scope shrink even for the last historical pilot event', () => {
    const fixture = provisionFixture()
    const first = fixture.extract()
    const input = fixture.classify(first)
    const scope = structuredClone(fixtureScope)
    const baseline = reviewedBaseline(first, input, 'Pilot event was reviewed', fixtureSettings, scope)
    fixture.write((text) => text.replace('[EventType.Name]: { name: string }', ''))
    delete scope.events.state
    const checked = compareBaseline(fixture.extract(), baseline, input, fixtureSettings, scope)
    expect(checked.issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'PILOT_SCOPE_DRIFT' }), expect.objectContaining({ id: 'sdk:event:state/m.room.name', code: 'SOURCE_REMOVED' })]))
    expect(checked.changes.find(({ id }) => id === 'sdk:event:state/m.room.name')).toMatchObject({
        scope: 'pilot',
        change: 'removed',
        refs: expect.any(Array),
    })
})

test('diff reports deprecation with the same signature shape and keeps enum provenance', () => {
    const fixture = provisionFixture()
    const a = fixture.extract()
    const input = fixture.classify(a)
    const baseline = reviewedBaseline(a, input, 'Reviewed enum positions', fixtureSettings, fixtureScope)
    fixture.write((text) => text.replace("Public = 'public', Private", "Public = 'public',\n /** @deprecated fixture */\n Private"))
    const b = fixture.extract()
    const checked = compareBaseline(b, baseline, input, fixtureSettings, fixtureScope)
    const id = 'sdk:enum:Visibility/Private'
    expect(checked.changes.find((item) => item.id === id)).toMatchObject({
        beforeStability: 'unknown',
        afterStability: 'deprecated',
        before: { kind: 'literal', value: 'private' },
        after: { kind: 'literal', value: 'private' },
        refs: expect.any(Array),
    })
})

test('diff never emits a semantic change for a version-only upgrade', () => {
    const fixture = provisionFixture()
    const a = fixture.extract()
    const input = fixture.classify(a)
    const baseline = reviewedBaseline(a, input, 'Reviewed pre-upgrade', fixtureSettings, fixtureScope)
    const b = { ...a, metadata: { ...a.metadata, sdkVersion: '2.0.0' } }
    const result = compareBaseline(b, baseline, input, fixtureSettings, fixtureScope)
    expect(result).toMatchObject({ changes: [], issues: [{ code: 'SDK_VERSION_DRIFT' }], warnings: [] })
})
