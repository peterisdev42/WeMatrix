import SettingsChoice from '@/components/SettingsChoice.vue'
import { createPinia, disposePinia } from 'pinia'
import { afterEach, describe, expect, test } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { Registry, type RuntimeContext, type SurfaceEntry } from '@/mcr'
import { adaptSurface, mcrMessages } from '@/mcr-ui/adapter'
import { contextFor, productionRegistry, type McrTarget } from '@/mcr-ui/model'
import { mcrRegistryKey } from '@/mcr-ui/vue'
import { createMatrixStore } from '@/stores/matrix'
import { createMockMatrixService, type MockMcrOptions } from '@/matrix/mock-service'
import { i18n, setLocale } from '@/i18n'
import McrSurface from '@/components/mcr/McrSurface.vue'
import { rememberMutation } from './evidence'
import { mutableInput, mutateEntry, specSlots, specSurfaces } from './fixtures'

const session = { user_id: '@demo:matrix.example', device_id: 'TEST', baseUrl: 'https://matrix.example' }
const cleanup: (() => void)[] = []
afterEach(() => {
    cleanup.splice(0).forEach((dispose) => dispose())
    setLocale('zh-CN')
})

function mounted(target: McrTarget, options: MockMcrOptions = {}) {
    const pinia = createPinia()
    const service = createMockMatrixService(session, options)
    const matrix = createMatrixStore(() => service)(pinia)
    const wrapper = mount(McrSurface, {
        props: { target, title: 'Matrix' },
        global: {
            plugins: [pinia, i18n],
            provide: { [mcrRegistryKey as symbol]: options.registry ?? productionRegistry },
            stubs: { VirtualList: { template: '<div><slot /></div>' }, TPopup: { props: ['visible'], template: '<div v-if="visible"><slot /></div>' } },
        },
    })
    cleanup.push(() => {
        wrapper.unmount()
        disposePinia(pinia)
    })
    return { wrapper, service, matrix }
}

async function typeIn(control: { element: Element }, value: string) {
    const input = control.element as HTMLInputElement
    input.value = value
    input.dispatchEvent(new InputEvent('input', { bubbles: true, data: value }))
    await flushPromises()
}

async function editDraft(wrapper: ReturnType<typeof mounted>['wrapper'], id: string, value: string) {
    await wrapper.get(`[data-capability="${id}"] [role="button"]`).trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    await typeIn(dialog.get('input, textarea'), value)
    await dialog.findAll('button').at(-1)!.trigger('click')
}

const hidden: Partial<SurfaceEntry> = { presentation: 'hidden', mode: 'readonly', descriptorId: undefined, reason: 'Internal fixture' }

function lookup(kind: 'room' | 'space' = 'room') {
    const { matrix } = mounted({ kind })
    return contextFor(matrix.mcr, { kind })!
}

describe('Registry UI adaptation', () => {
    test.each(specSurfaces)('AD-01 %s verifies every independently specified placement and the minimum capability inventory', async (id) => {
        const [kind, phase] = id.split('.') as ['room' | 'space', 'create' | 'detail']
        const { wrapper, service, matrix } = mounted({ kind })
        const roomId = phase === 'detail' ? await service.createConversation({ kind, name: 'Matrix', topic: '' }) : undefined
        if (roomId) await wrapper.setProps({ target: { kind, roomId } })
        const position = specSurfaces.indexOf(id)
        const surface = productionRegistry.getSurface(id)!
        const current = contextFor(matrix.mcr, { kind, roomId })!
        const fields = adaptSurface(productionRegistry, id, current, {}, 'en-US')
        expect(fields).toBeDefined()
        expect(surface.entries.map((entry) => entry.capabilityId).sort()).toEqual(Object.keys(specSlots).sort())
        expect(new Set(surface.entries.map(({ capabilityId }) => capabilityId)).size).toBe(33)
        expect(Object.keys(specSlots).filter((key) => key !== 'room.avatar.upload')).toHaveLength(32)
        expect(wrapper.find('[data-capability="room.rawStateEditor"]').exists()).toBe(false)
        const byCapability = (key: string) => wrapper.find(`[data-capability="${key}"]`)
        const advanced = wrapper.find('button[aria-expanded]')
        expect(advanced.attributes('aria-expanded')).toBe('false')
        for (const [key, columns] of Object.entries(specSlots)) {
            const slot = columns[position]!
            const field = fields!.find(({ capabilityId }) => capabilityId === key)
            const presentation = { A: 'advanced', E: 'advanced', H: undefined, V: 'visible', R: 'visible', D: 'visible' }[slot]
            expect({ capability: key, presentation: field?.presentation }).toEqual({ capability: key, presentation })
            expect(slot !== 'R' || (field?.mode === 'readonly' && !field.editable)).toBe(true)
            expect(!['D', 'E'].includes(slot) || (field?.reasons.includes('NO_IMPLEMENTATION') && !field.editable)).toBe(true)
            expect(byCapability(key).exists()).toBe(!['A', 'E', 'H'].includes(slot))
        }
        await advanced.trigger('click')
        for (const [key, columns] of Object.entries(specSlots)) {
            const slot = columns[position]!
            const row = byCapability(key)
            expect(row.exists()).toBe(slot !== 'H')
            expect(!['D', 'E', 'R'].includes(slot) || !row.find('button, input, select, textarea').exists()).toBe(true)
        }
    })

    test('AD-02 actual component removes hidden and collapsed fields and uses a stable descriptor key', async () => {
        const { wrapper } = mounted({ kind: 'space' })
        expect(wrapper.find('[data-capability="room.encryption"]').exists()).toBe(false)
        expect(wrapper.find('[data-capability="room.version"]').exists()).toBe(false)
        await wrapper.find('button[aria-expanded]').trigger('click')
        expect(wrapper.find('[data-capability="room.version"] [role=button]').exists()).toBe(true)
        expect(wrapper.find('[data-capability="room.encryption"]').exists()).toBe(false)
    })

    test('AD-03 MU-04 group and order changes move real fields while their typed input stays attached', async () => {
        const registry = mutateEntry('room.topic', { group: 'membership', order: -1 })
        const { wrapper } = mounted({ kind: 'room' }, { registry })
        const topic = wrapper.get('[data-mcr-group="membership"] [data-capability="room.topic"]')
        await editDraft(wrapper, 'room.topic', 'scope-specific text')
        expect(wrapper.findAll('[data-mcr-group="membership"] [data-capability]').map((item) => item.attributes('data-capability'))[0]).toBe('room.topic')
        expect(registry.getSurface('room.create')?.entries.find(({ capabilityId }) => capabilityId === 'room.topic')?.descriptorId).toBe('room.create/room.topic')
        setLocale('en-US')
        await flushPromises()
        expect(topic.text()).toContain('scope-specific text')
        rememberMutation('MU-04', { capability: 'room.topic', group: 'membership', order: -1 }, { first: 'room.topic', valuePreserved: true })
    })

    test('AD-04 MU-05 global deny prevents display and the old creation API cannot bypass it', async () => {
        const input = mutableInput()
        const registry = new Registry({ ...input, allow: input.allow.filter((id) => id !== 'room.topic'), deny: { ...input.deny, 'room.topic': 'Explicit test deny.' } })
        expect(registry.validateRegistry()).toEqual([])
        const { wrapper, service } = mounted({ kind: 'room' }, { registry })
        expect(wrapper.find('[data-capability="room.name"] [role=button]').exists()).toBe(true)
        expect(wrapper.find('[data-capability="room.topic"]').exists()).toBe(false)
        expect(registry.evaluateCapability('room.rawStateEditor', lookup(), 'room.create').canExecute).toBe(false)
        expect(registry.evaluateCapability('unknown', lookup(), 'room.create').canExecute).toBe(false)
        await expect(service.createConversation({ kind: 'room', name: 'Room', topic: 'Hidden' })).rejects.toThrow(/MCR_INVALID_OPERATION|MCR_STALE|请先登录/)
        rememberMutation('MU-05', { deny: 'room.topic' }, { foundInDom: false, facadeRejected: true })
    })

    test('AD-05 a missing reader or incompatible widget fails closed', () => {
        const input = mutableInput()
        const bad = new Registry({ ...input, descriptors: input.descriptors.map((descriptor) => (descriptor.id === 'room.create/room.name' ? { ...descriptor, widgetKind: 'switch' } : descriptor)) })
        const { wrapper } = mounted({ kind: 'room' }, { registry: bad })
        expect(wrapper.find('[role="alert"]').text()).toContain('这些设置当前不可用')
        expect(wrapper.find('input, textarea').exists()).toBe(false)
    })

    test('AD-06 evaluates excluded, readonly, version-limited, and confirmable Registry options', () => {
        const current = lookup()
        const fields = adaptSurface(productionRegistry, 'room.create', { ...current, roomVersion: '7' }, {}, 'en-US')!
        const join = fields.find(({ capabilityId }) => capabilityId === 'room.joinRules')!
        expect(join.options.find(({ value }) => value === 'private')).toMatchObject({ disabled: true })
        expect(join.options.find(({ value }) => value === 'restricted')).toMatchObject({ disabled: true, confirm: false })
        expect(join.options.find(({ value }) => value === 'knock')).toMatchObject({ disabled: false })
        expect(fields.find(({ capabilityId }) => capabilityId === 'room.preset')?.options.find(({ value }) => value === 'trusted_private_chat')).toMatchObject({ confirm: true, disabled: false })
    })

    test('AD-07 and UX-01 distinguish known and unknown permissions as snapshots change', async () => {
        const { wrapper, service, matrix } = mounted({ kind: 'room' })
        const id = await service.createConversation({ kind: 'room', name: 'Matrix', topic: '' })
        const target = { kind: 'room', roomId: id } as const
        await wrapper.setProps({ target })
        expect(wrapper.find('[data-capability="room.name"] [role=button]').exists()).toBe(true)
        const context = contextFor(matrix.mcr, target)!
        const read = (patch: Partial<RuntimeContext>) => adaptSurface(productionRegistry, 'room.detail', { ...context, ...patch }, {}, 'en-US')?.find(({ capabilityId }) => capabilityId === 'room.name')
        expect(read({ permissions: {} })).toMatchObject({ availability: 'unknown', editable: false })
        expect(read({ permissions: { 'room.name': 'no' } })).toMatchObject({ availability: 'forbidden', editable: false })
        const intent = { target, generation: matrix.mcr!.generation, revision: matrix.mcr!.revision, values: { 'membership.leave': null } }
        await service.commitMcr!(intent, service.confirmMcr!(intent))
        await flushPromises()
        expect(wrapper.find('[data-capability="room.name"] [role=button]').exists()).toBe(false)
    })

    test('AD-08 UX-06 both locales resolve flat dotted keys and locale changes preserve input', async () => {
        expect(Object.keys(mcrMessages['zh-CN']).sort()).toEqual(Object.keys(mcrMessages['en-US']).sort())
        expect(mcrMessages['en-US']['mcr.option.io.element.video']).toBe('Video room')
        const { wrapper } = mounted({ kind: 'room' })
        await wrapper.get('[data-capability="room.name"] [role=button]').trigger('click')
        const input = wrapper.get('[role="dialog"] input')
        await input.setValue('typed draft')
        const chinese = wrapper.find('[data-capability="room.joinRules"]').text()
        setLocale('en-US')
        await flushPromises()
        expect((input.element as HTMLInputElement).value).toBe('typed draft')
        expect(wrapper.find('[data-capability="room.joinRules"]').text()).not.toBe(chinese)
    })

    test('AD-09 fails closed for a missing Registry, surface, detail ID and incompatible schema', () => {
        const context = lookup()
        expect(adaptSurface(undefined, 'room.create', context, {}, 'en-US')).toBeUndefined()
        expect(adaptSurface(productionRegistry, 'incorrect', context, {}, 'en-US')).toBeUndefined()
        expect(adaptSurface(productionRegistry, 'room.detail', { ...context, mode: 'detail' }, {}, 'en-US')).toBeUndefined()
        expect(adaptSurface(productionRegistry, 'room.create', { ...context, target: 'space' }, {}, 'en-US')).toBeUndefined()
    })

    test('AD-10 adapter accepts a new allowed surface without new renderer branches', () => {
        const input = mutableInput()
        const base = input.surfaces[0]!
        const registry = new Registry({ ...input, surfaces: [...input.surfaces, { ...base, id: 'account.test' }] })
        expect(registry.validateRegistry()).toEqual([])
        const fields = adaptSurface(registry, 'account.test', lookup(), {}, 'en-US')
        expect(fields?.find(({ capabilityId }) => capabilityId === 'room.name')?.descriptor.widgetKind).toBe('input')
    })

    test('MU-01 field disappears in the mounted renderer and the stale draft fails at commit', async () => {
        const registry = mutateEntry('room.topic', hidden)
        const { wrapper, matrix } = mounted({ kind: 'room' }, { registry })
        expect(registry.validateRegistry()).toEqual([])
        expect(wrapper.find('[data-capability="room.topic"]').exists()).toBe(false)
        const { generation, revision } = matrix.mcr!
        const result = await matrix.commitMcr({ target: { kind: 'room' }, generation, revision, values: { 'room.name': 'Name', 'room.topic': 'hidden value' } })
        expect(result.ok).toBe(false)
        expect(mounted({ kind: 'room' }).wrapper.find('[data-capability="room.topic"]').exists()).toBe(true)
        rememberMutation('MU-01', { capability: 'room.topic', from: 'visible', to: 'hidden' }, { foundInDom: false, staleDraftRejected: true, restored: true })
    })

    test('MU-02 field automatically moves from regular to advanced and retains its value when closed', async () => {
        const registry = mutateEntry('room.topic', { presentation: 'advanced' })
        const { wrapper } = mounted({ kind: 'room' }, { registry })
        expect(wrapper.find('[data-capability="room.topic"]').exists()).toBe(false)
        const advanced = wrapper.get('button[aria-expanded]')
        await advanced.trigger('click')
        const topic = '[data-mcr-area="advanced"] [data-capability="room.topic"]'
        await editDraft(wrapper, 'room.topic', 'advanced draft')
        await advanced.trigger('click')
        expect(wrapper.find(topic).exists()).toBe(false)
        await advanced.trigger('click')
        expect(wrapper.get(topic).text()).toContain('advanced draft')
        rememberMutation('MU-02', { capability: 'room.topic', from: 'visible', to: 'advanced' }, { foundByDefault: false, foundByExpansion: true, draftPreserved: true })
    })

    test('MU-03 disabled option follows Registry and Facade rejects stale wire values', async () => {
        const input = mutableInput()
        const registry = new Registry({
            ...input,
            descriptors: input.descriptors.map((descriptor) =>
                descriptor.id === 'room.create/room.directory.visibility'
                    ? {
                          ...descriptor,
                          options: descriptor.options.map((option) => (option.value === 'public' ? { ...option, status: 'excluded', reason: 'Explicit test restriction.' } : option)),
                      }
                    : descriptor,
            ),
        })
        const { wrapper, matrix } = mounted({ kind: 'room' }, { registry })
        await wrapper.get('[data-capability="room.directory.visibility"] [role=button]').trigger('click')
        const choice = wrapper.getComponent(SettingsChoice)
        expect(choice.props('options').find((option) => option.label === '公开')?.disabled).toBe(true)
        const { generation, revision } = matrix.mcr!
        const result = await matrix.commitMcr({ target: { kind: 'room' }, generation, revision, values: { 'room.name': 'Name', 'room.directory.visibility': 'public' } })
        expect(result.ok).toBe(false)
        rememberMutation('MU-03', { capability: 'room.directory.visibility', option: 'public', to: 'excluded' }, { optionDisabled: true, facadeRejected: true })
    })

    test('MU-06 invalid widget and unavailable i18n fail the real renderer', () => {
        const input = mutableInput()
        const registry = new Registry({ ...input, descriptors: input.descriptors.map((descriptor) => (descriptor.id === 'room.create/room.name' ? { ...descriptor, labelKey: 'unknown.key' } : descriptor)) })
        const { wrapper } = mounted({ kind: 'room' }, { registry })
        expect(registry.validateRegistry()).toContainEqual(expect.objectContaining({ code: 'I18N_KEY' }))
        rememberMutation('MU-06', { labelKey: 'unknown.key' }, { blockedWith: 'I18N_KEY' })
        expect(wrapper.find('[role="alert"]').exists()).toBe(true)
        expect(wrapper.find('input, textarea').exists()).toBe(false)
    })
})

test('CR-01 CR-05 CR-09 creation retains edits on rejection and supports resetting an explicit value', async () => {
    const { wrapper } = mounted({ kind: 'room' })
    const forId = (id: string) => wrapper.get(`[data-capability="${id}"]`)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('请输入房间名称')
    await editDraft(wrapper, 'room.name', 'New title')
    await wrapper.get('button[aria-expanded]').trigger('click')
    const version = forId('room.version')
    await version.get('[role="button"]').trigger('click')
    wrapper.getComponent(SettingsChoice).vm.$emit('select', JSON.stringify('7'))
    await flushPromises()
    const join = forId('room.joinRules')
    await join.get('[role="button"]').trigger('click')
    const rule = wrapper
        .get('[role="dialog"]')
        .findAll('.t-radio')
        .find((option) => option.text().includes('受限'))
    expect(rule?.get('input').attributes('disabled')).toBeDefined()
    await wrapper.get('[role="dialog"]').get('button').trigger('click')
    await version.get('button').trigger('click')
    await join.get('[role="button"]').trigger('click')
    const available = wrapper
        .get('[role="dialog"]')
        .findAll('.t-radio')
        .find((option) => option.text().trim() === '受限')
    await available!.get('input').trigger('click')
    await typeIn(wrapper.get('[role="dialog"]').get('input:not([type="radio"])'), '!target:matrix.example, !peer:matrix.example')
    await wrapper.get('[role="dialog"]').findAll('button').at(-1)!.trigger('click')
    await editDraft(wrapper, 'room.avatar', 'not-an-mxc')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('请检查输入')
    expect(forId('room.name').text()).toContain('New title')
    await forId('room.avatar').get('button').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.emitted('committed')).toHaveLength(1)
})

test('DT-02 UX-02 editor cancel and stale save preserve the subscribed fields', async () => {
    const { wrapper, service } = mounted({ kind: 'room' })
    const roomId = await service.createConversation({ kind: 'room', name: 'Room label', topic: '' })
    await wrapper.setProps({ target: { kind: 'room', roomId } })
    const name = wrapper.get('[data-capability="room.name"] [role=button]')
    const dialog = () => wrapper.get('[role="dialog"]')
    await name.trigger('click')
    await typeIn(dialog().get('input'), 'Discard this draft')
    await dialog().get('button').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    await name.trigger('click')
    await typeIn(dialog().get('input'), 'Stale draft')
    await service.setPresence('online')
    await dialog().findAll('button').at(-1)!.trigger('click')
    await flushPromises()
    expect(dialog().get('[role="alert"]').text()).toContain('会话状态已更改')
    expect(name.text()).toContain('Room label')
})

test('AD-11 UX-05 confirmation cancellation and invalid approval publish no changes', async () => {
    const { wrapper, matrix } = mounted({ kind: 'room' })
    const field = (id: string) => wrapper.get(`[data-capability="${id}"]`)
    await editDraft(wrapper, 'room.name', 'Safe draft')
    await field('room.encryption').get('[role="switch"]').trigger('keydown', { key: 'Enter' })
    const dialog = () => wrapper.get('[role="dialog"]')
    await wrapper.get('form').trigger('submit')
    expect(dialog().text()).toContain('确认更改')
    await dialog().get('button').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    await field('room.encryption').get('[role="switch"]').trigger('keydown', { key: ' ' })
    await field('room.encryption').get('[role="switch"]').trigger('click')
    await editDraft(wrapper, 'room.avatar', 'invalid URI')
    await wrapper.get('form').trigger('submit')
    await dialog().findAll('button').at(-1)!.trigger('click')
    await flushPromises()
    expect(dialog().get('[role="alert"]').text()).toContain('请检查输入')
    expect(matrix.joinedRooms.map(({ name }) => name)).not.toContain('Safe draft')
})

test('UX-03 UX-04 async duplicate submission and route reset cancel a pending creation', async () => {
    let release: (() => void) | undefined
    const { wrapper, matrix } = mounted(
        { kind: 'room' },
        {
            beforeMcrCommit: () =>
                new Promise<void>((resolve) => {
                    release = resolve
                }),
        },
    )
    await editDraft(wrapper, 'room.name', 'Pending room')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(matrix.pendingActions).toBe(1)
    await wrapper.setProps({ target: { kind: 'space' } })
    release?.()
    await flushPromises()
    expect(matrix.pendingActions).toBe(0)
    expect(wrapper.emitted('committed')).toBeUndefined()
    expect(matrix.joinedRooms.map(({ name }) => name)).not.toContain('Pending room')
})

test('DT-12 an unrecognized current option is displayed verbatim as read-only', async () => {
    const { wrapper } = mounted(
        { kind: 'room' },
        {
            setupFixture({ sync }) {
                const source = sync.rooms.join['!weekend:matrix.example']
                const rules = source?.state?.events.find((event) => event.type === 'm.room.join_rules')
                if (rules) rules.content.join_rule = 'future_wire_value'
            },
        },
    )
    await wrapper.setProps({ target: { kind: 'room', roomId: '!weekend:matrix.example' } })
    const rule = wrapper.get('[data-capability="room.joinRules"]')
    expect(rule.text()).toContain('当前值无法识别（future_wire_value）')
    expect(rule.find('[role="button"]').exists()).toBe(false)
})
