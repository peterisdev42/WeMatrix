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

const actor = '@demo:matrix.example'
const peer = '@test-peer:matrix.example'

type OperationCase = {
    id: string
    surfaces: string[]
    value: string | string[]
    wire: [type: string, field: string, expected: Json]
    requiresConfirmation?: boolean
}

const every = ['room.create', 'space.create', 'room.detail', 'space.detail']
const details = ['room.detail', 'space.detail']
const creates = ['room.create', 'space.create']
const spaces = ['space.create', 'space.detail']

// Independent UI inputs and wire expectations. The Registry supplies runtime availability and layout.
const operationCases: OperationCase[] = [
    { id: 'room.name', surfaces: every, value: 'Edited title', wire: ['m.room.name', 'name', 'Edited title'] },
    { id: 'room.topic', surfaces: every, value: 'Edited description', wire: ['m.room.topic', 'topic', 'Edited description'] },
    { id: 'room.avatar', surfaces: every, value: 'mxc://matrix.example/avatar', wire: ['m.room.avatar', 'url', 'mxc://matrix.example/avatar'] },
    { id: 'room.alias', surfaces: every, value: 'chosen', wire: ['m.room.canonical_alias', 'alias', '#chosen:matrix.example'] },
    { id: 'room.directory.visibility', surfaces: every, value: 'public', wire: ['directory', 'room_id', '@room'] },
    { id: 'room.joinRules', surfaces: every, value: 'public', wire: ['m.room.join_rules', 'join_rule', 'public'] },
    { id: 'room.historyVisibility', surfaces: ['room.create', 'room.detail'], value: 'joined', wire: ['m.room.history_visibility', 'history_visibility', 'joined'] },
    { id: 'room.guestAccess', surfaces: every, value: 'forbidden', wire: ['m.room.guest_access', 'guest_access', 'forbidden'] },
    { id: 'room.encryption', surfaces: ['room.create', 'room.detail'], value: 'enable', wire: ['m.room.encryption', 'algorithm', 'm.megolm.v1.aes-sha2'], requiresConfirmation: true },
    { id: 'room.version', surfaces: creates, value: '11', wire: ['m.room.create', 'room_version', '11'] },
    { id: 'room.federation', surfaces: creates, value: 'false', wire: ['m.room.create', 'm.federate', false] },
    { id: 'room.preset', surfaces: creates, value: 'public_chat', wire: ['m.room.join_rules', 'join_rule', 'public'] },
    { id: 'room.directMarker', surfaces: ['room.create'], value: 'true', wire: ['member', 'is_direct', true] },
    { id: 'room.directMapping', surfaces: ['room.detail'], value: peer, wire: ['direct', 'rooms', ['@room']] },
    { id: 'permission.powerLevels', surfaces: every, value: '66', wire: ['m.room.power_levels', 'ban', 66], requiresConfirmation: true },
    { id: 'membership.invite', surfaces: every, value: peer, wire: ['member', 'membership', 'invite'] },
    { id: 'membership.kick', surfaces: details, value: [peer, 'testing removal'], wire: ['member', 'membership', 'leave'], requiresConfirmation: true },
    { id: 'membership.ban', surfaces: details, value: [peer, 'testing ban'], wire: ['member', 'membership', 'ban'], requiresConfirmation: true },
    { id: 'membership.unban', surfaces: details, value: [peer, 'testing unban'], wire: ['member', 'membership', 'leave'], requiresConfirmation: true },
    { id: 'moderation.serverAcl', surfaces: every, value: ['*', 'denied.example'], wire: ['m.room.server_acl', 'deny', ['denied.example']], requiresConfirmation: true },
    { id: 'space.parent', surfaces: every, value: 'parent', wire: ['m.space.parent', 'via', ['matrix.example']] },
    { id: 'space.childRoom', surfaces: spaces, value: 'childRoom', wire: ['m.space.child', 'via', ['matrix.example']] },
    { id: 'space.childSpace', surfaces: spaces, value: 'childSpace', wire: ['m.space.child', 'via', ['matrix.example']] },
    { id: 'notification.roomPreferences', surfaces: details, value: 'true', wire: ['push', 'actions', ['dont_notify']] },
    { id: 'room.upgrade', surfaces: details, value: '11', wire: ['m.room.tombstone', 'replacement_room', '@room'], requiresConfirmation: true },
    { id: 'membership.leave', surfaces: details, value: 'leave', wire: ['self', 'membership', 'leave'], requiresConfirmation: true },
]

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
            const submit = () => wrapper.get('form').trigger('submit')
            const dialog = () => wrapper.get('[role="dialog"]')
            const accept = async () => {
                await dialog().findAll('button').at(-1)!.trigger('click')
                await flushPromises()
            }
            const editText = async (id: string, value: string) => {
                await field(id).get('[role="button"]').trigger('click')
                await input(dialog().get('input'), value)
                await accept()
            }
            if (phase === 'create') {
                await editText('room.name', 'New title')
                if (item.id === 'room.directMarker') await editText('membership.invite', peer)
            }
            if (!wrapper.find(`[data-capability="${item.id}"]`).exists()) await wrapper.get('button[aria-expanded]').trigger('click')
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
