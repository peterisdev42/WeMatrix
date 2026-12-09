import { createPinia, disposePinia } from 'pinia'
import { afterEach, expect, test } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import SettingsChoice from '@/components/SettingsChoice.vue'
import McrSurface from '@/components/mcr/McrSurface.vue'
import { i18n } from '@/i18n'
import { createMockMatrixService, type MockMcrOptions } from '@/matrix/mock-service'
import { createMatrixStore } from '@/stores/matrix'
import type { ConversationKind, McrCommit, McrTarget } from '@/mcr-ui/model'
import type { Json } from '@/mcr'
import { rememberOperation } from './evidence'

import oracle from '../../../scripts/mcr-ia/oracle.json'
import { specSurfaces } from './fixtures'
import { actor, peer, operationCases } from '../../../scripts/mcr-ui/operation-cases'

const cleanup: (() => void)[] = []
afterEach(() => cleanup.splice(0).forEach((fn) => fn()))

async function input(control: { element: Element }, value: string) {
    const element = control.element as HTMLInputElement | HTMLTextAreaElement
    element.value = value
    element.dispatchEvent(new InputEvent('input', { bubbles: true, data: value }))
    await flushPromises()
}

for (const item of operationCases) {
    for (const surface of item.surfaces) {
        test(`OPERATION ${surface}/${item.id} typed UI -> Pinia -> wire ${item.wire[0]}.${item.wire[1]}`, async () => {
            const [kind, phase] = surface.split('.') as [ConversationKind, 'create' | 'detail']
            let wire!: Parameters<NonNullable<MockMcrOptions['observeWire']>>[0]
            const service = createMockMatrixService(
                { user_id: actor, device_id: 'TEST', baseUrl: 'https://matrix.example' },
                {
                    observeWire: (value) => {
                        wire = value
                    },
                },
            )
            const pinia = createPinia()
            const matrix = createMatrixStore(() => service)(pinia)
            const create = (kind: ConversationKind, name: string) => service.createConversation({ kind, name, topic: '' })
            const target: McrTarget = { kind }
            if (phase === 'detail') target.roomId = await create(kind, 'Existing title')
            const id = target.roomId
            const commit = async (capability: string, value: Json, approve = false) => {
                const { generation, revision } = matrix.mcr!
                const intent = { target, values: { [capability]: value }, generation, revision }
                await service.commitMcr!(intent, approve ? service.confirmMcr!(intent) : undefined)
            }
            if (id && ['membership.kick', 'membership.unban', 'room.directMapping'].includes(item.id)) await commit('membership.invite', [peer])
            if (id && item.id === 'membership.unban') await commit('membership.ban', peer, true)
            const related = item.id.startsWith('space.') ? await create(item.id === 'space.childRoom' ? 'room' : 'space', 'Relation fixture') : undefined
            const wrapper = mount(McrSurface, {
                props: { target, title: 'MCR round trip' },
                global: {
                    plugins: [pinia, i18n],
                    stubs: {
                        VirtualList: { template: '<div><slot /></div>' },
                        TPopup: { props: ['visible'], template: '<div v-if="visible"><slot /></div>' },
                    },
                },
            })
            cleanup.push(() => {
                wrapper.unmount()
                disposePinia(pinia)
            })
            const field = (capability: string) => wrapper.get(`[data-capability="${capability}"]`)
            const goTo = async (id: string) => {
                const owner = oracle.owners[id as keyof typeof oracle.owners]?.[specSurfaces.findIndex((value) => value === surface)]
                await wrapper.setProps({ section: owner?.startsWith('root/') ? undefined : owner?.split('/')[0] })
            }
            const submit = async () => {
                await wrapper.setProps({ section: undefined })
                await wrapper.get('form').trigger('submit')
            }
            const dialog = () => wrapper.get('[role="dialog"]')
            const accept = async () => {
                await dialog().findAll('button').at(-1)!.trigger('click')
                await flushPromises()
            }
            const editText = async (id: string, value: string) => {
                await goTo(id)
                await field(id).get('[role="button"]').trigger('click')
                await input(dialog().get('input'), value)
                await accept()
            }
            if (phase === 'create') {
                await editText('room.name', 'New title')
                if (item.id === 'room.directMarker') await editText('membership.invite', peer)
            }
            await goTo(item.id)
            const current = field(item.id)
            const toggle = current.find('[role="switch"]')
            if (toggle.exists()) {
                const expected = item.value === 'false' ? 'false' : 'true'
                await toggle.trigger('click')
                if (toggle.attributes('aria-checked') !== expected) await toggle.trigger('click')
                await flushPromises()
                if (phase === 'create') await submit()
            } else {
                await current.get('[role="button"]').trigger('click')
                const choice = wrapper.findComponent(SettingsChoice)
                if (choice.exists()) {
                    choice.vm.$emit('select', JSON.stringify(item.value))
                    await flushPromises()
                } else {
                    const editor = dialog()
                    const controls = editor.findAll('textarea, input:not([type="radio"])')
                    const toggles = editor.findAll('[role="switch"]')
                    if (related) {
                        await input(controls[0]!, related)
                        await input(controls[1]!, 'matrix.example')
                        if (controls[2]) await input(controls[2], '04')
                        await toggles[0]?.trigger('click')
                    } else if (item.id === 'room.directMapping') {
                        await editor.get('input[type="radio"]').trigger('click')
                        await editor.get('[role="switch"]').trigger('click')
                    } else if (item.id === 'room.joinRules') {
                        const radio = editor.findAll('.t-radio').find((option) => /公开/.test(option.text()))
                        await radio!.get('input').trigger('click')
                    } else if (item.id === 'permission.powerLevels') {
                        await input(editor.get('[name="permission.powerLevels/ban"], [aria-label="ban"]'), String(item.value))
                    } else if (controls.length) {
                        const values = Array.isArray(item.value) ? item.value : [item.id === 'room.alias' && phase === 'detail' ? '#chosen:matrix.example' : item.value]
                        for (const [index, value] of values.entries()) await input(controls[index]!, value)
                        if (item.id === 'moderation.serverAcl') await toggles[0]?.trigger('click')
                    }
                    await accept()
                }
                if (phase === 'create') await submit()
            }
            await flushPromises()
            const confirmationVisible = wrapper.find('[role="dialog"]').exists()
            if (item.requiresConfirmation) await accept()
            await flushPromises()
            expect(confirmationVisible).toBe(Boolean(item.requiresConfirmation))
            const result = wrapper.emitted<McrCommit[]>('committed')?.[0]?.[0]
            expect(result).toBeDefined()
            const [type, key, expected] = item.wire
            const oldId = id ?? result!.roomId
            const events = wire.sync.rooms.join[oldId]?.state?.events ?? []
            let observed: unknown
            if (type === 'directory') observed = wire.directory.find((record) => record.room_id === oldId)?.[key as 'room_id']
            else if (type === 'direct') observed = wire.sync.account_data.events.find((event) => event.type === 'm.direct')?.content[peer]
            else if (type === 'push') observed = wire.sync.account_data.events.find((event) => event.type === 'm.push_rules')?.content.global.room.find((entry: { rule_id: string }) => entry.rule_id === oldId)?.actions
            else {
                const eventType = ['member', 'self'].includes(type) ? 'm.room.member' : type
                const stateKey = type === 'member' ? peer : type === 'self' ? actor : (related ?? '')
                observed = events.find((event) => event.type === eventType && event.state_key === stateKey)?.content[key]
            }
            const expectedWire = expected === '@room' ? result!.roomId : Array.isArray(expected) && expected[0] === '@room' ? [result!.roomId] : expected
            expect(observed).toEqual(expectedWire)
            expect(matrix.mcr?.rooms[result!.roomId]).toBeDefined()
            rememberOperation(`${surface}/${item.id}`, observed, expectedWire, type, key, related ?? item.value)
        })
    }
}
