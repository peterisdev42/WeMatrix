import { expect, test } from 'vitest'
import { ia, projectIa, type RootItem, type SurfaceId } from '@/mcr-ui/ia/config'
import { adaptSurface } from '@/mcr-ui/adapter'
import { productionRegistry } from '@/mcr-ui/model'
import oracle from '../../../scripts/mcr-ia/oracle.json'
import { specSlots, specSurfaces } from './fixtures'

function audit(surface: SurfaceId, config: readonly RootItem[]) {
    const column = specSurfaces.indexOf(surface)
    const owners = new Map<string, string[]>()
    const order = (items: readonly { id: string; order: number }[]) => {
        expect(new Set(items.map(({ id }) => id)).size).toBe(items.length)
        expect(items.every(({ order }, index) => index === 0 || order > items[index - 1]!.order)).toBe(true)
    }
    const add = (id: string, owner: string) => owners.set(id, [...(owners.get(id) ?? []), owner])
    order(config)
    const shortcuts = config.flatMap((item) => ('field' in item ? [item.field.id] : []))
    expect(shortcuts.every((id) => specSlots[id as keyof typeof specSlots][column] === 'V')).toBe(true)
    expect(config.map(({ id }) => id)).toEqual(oracle.root[surface])
    for (const item of config) {
        if ('field' in item) {
            add(item.field.id, `root/${item.id}`)
            continue
        }
        expect(item.page.id).toBe(item.id)
        order(item.page.sections)
        for (const group of item.page.sections) {
            order(group.fields)
            const owner = item.id === 'advanced' ? `advanced/${group.id}` : item.id
            expect(group.fields.map(({ id }) => id)).toEqual(oracle.fields[owner as keyof typeof oracle.fields].filter((id) => oracle.owners[id as keyof typeof oracle.owners][column] === owner))
            group.fields.forEach(({ id }) => add(id, owner))
        }
    }
    const registered = productionRegistry.getSurface(surface)!.entries
    expect(registered.map(({ capabilityId }) => capabilityId).sort()).toEqual(Object.keys(oracle.owners).sort())
    for (const [id, columns] of Object.entries(oracle.owners)) {
        const owner = columns[column]
        expect(owners.get(id) ?? [], `${surface}/${id}`).toEqual(owner ? [owner] : [])
        expect(owner === null).toBe(specSlots[id as keyof typeof specSlots][column] === 'H')
    }
}

test.each(specSurfaces)('IA02 %s audits all canonical owners and explicit order', (surface) => expect(() => audit(surface, ia[surface])).not.toThrow())

test.each(['missing', 'duplicate', 'order', 'owner', 'depth', 'hidden'] as const)('IA07 IA oracle rejects %s mutation', (change) => {
    const surface = 'room.detail'
    const config = structuredClone(ia[surface])
    const next = [...config]
    if (change === 'missing') next.splice(0, 1)
    if (change === 'duplicate') next.push(next[0]!)
    if (change === 'order') next.reverse()
    if (change === 'owner') [next[0], next[1]] = [next[1]!, next[0]!]
    if (change === 'depth') next[2] = { id: 'mute', order: 30, field: { id: 'room.historyVisibility', order: 30 }, fallback: 'advanced' }
    if (change === 'hidden') next[2] = { id: 'mute', order: 30, field: { id: 'room.preset', order: 30 }, fallback: 'advanced' }
    expect(() => audit(surface, next)).toThrow(/expected/)
})

test('IA02 runtime projection withholds unknown fields and moves an advanced root switch into its configured fallback', () => {
    const fields = adaptSurface(productionRegistry, 'room.create', { target: 'room', mode: 'create', roomVersion: '12', encryption: 'unknown', environment: 'mock', serverFeatures: {}, roomFeatures: {}, permissions: {} }, {}, 'en-US')!
    const encryption = fields.find((field) => field.capabilityId === 'room.encryption')!
    const next = fields.map((field) => (field === encryption ? { ...field, presentation: 'advanced' as const } : field))
    const projection = projectIa('room.create', [...next, { ...encryption, capabilityId: 'unknown.example' }])
    expect(projection.unknown).toEqual(['unknown.example'])
    expect(projection.root.some(({ id }) => id === 'encryption')).toBe(false)
    expect(
        projection.pages
            .find(({ id }) => id === 'advanced')
            ?.sections.at(-1)
            ?.items.map(({ id }) => id),
    ).toEqual(['room.encryption'])
    expect(projectIa('room.create', []).root).toEqual([])
})

test('IA04 member order uses creator facts, observed power, localized name and MXID, and does not promote the actor', async () => {
    const { sortMembers } = await import('@/components/mcr/member-view')
    type Member = import('@/mcr-ui/model').McrMember
    const member = (id: string, displayName: string, authority?: Member['authority']): Member => ({ id, displayName, authority, membership: 'join', actions: { 'membership.kick': { status: 'no' }, 'membership.ban': { status: 'no' }, 'membership.unban': { status: 'no' } } })
    const members = [member('@z:example.org', 'Alex', { kind: 'power', value: 19 }), member('@c:example.org', 'Zed', { kind: 'creator' }), member('@b:example.org', 'Alex', { kind: 'power', value: 19 }), member('@d:example.org', 'Alex', { kind: 'power', value: 22 }), member('@e:example.org', 'Alex'), member('@a:example.org', 'Abe', { kind: 'creator' }), member('@actor:example.org', 'Abe', { kind: 'power', value: -4 })]
    expect(sortMembers(members, 'en-US').map(({ id }) => id)).toEqual(['@a:example.org', '@c:example.org', '@d:example.org', '@b:example.org', '@z:example.org', '@actor:example.org', '@e:example.org'])
})
