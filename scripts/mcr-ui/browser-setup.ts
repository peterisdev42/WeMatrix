import { useMatrixStore } from '../../src/stores/matrix'
import type { Json } from '../../src/mcr/index'
import type { McrTarget } from '../../src/mcr-ui/model'
import { actor, peer } from './operation-cases'
import { clearIntents, readWire } from './browser-wire'

export async function seed(surface: string, capability: string) {
    const [kind, phase] = surface.split('.') as ['room' | 'space', 'create' | 'detail']
    const matrix = useMatrixStore()
    const target: McrTarget = { kind }
    const create = async (kind: 'room' | 'space', name: string) => {
        const result = await matrix.createConversation({ kind, name, topic: '' })
        if (!result.ok) throw new Error(result.error)
        return result.value
    }
    async function setup(capabilityId: string, value: Json, confirm = false) {
        const { revision, generation } = matrix.mcr!
        const intent = { target, revision, generation, values: { [capabilityId]: value } }
        const approval = confirm ? await matrix.confirmMcr(intent) : undefined
        if (approval && !approval.ok) throw new Error(approval.error)
        const result = await matrix.commitMcr(intent, approval?.value)
        if (!result.ok) throw new Error(result.error)
    }
    if (matrix.mcr?.actor !== actor) throw new Error('Unexpected demo actor')
    if (phase === 'detail') target.roomId = await create(kind, 'Existing title')
    if (target.roomId && ['membership.kick', 'membership.ban', 'membership.unban', 'room.directMapping'].includes(capability)) await setup('membership.invite', [peer])
    if (target.roomId && capability === 'membership.unban') await setup('membership.ban', peer, true)
    const related = capability.startsWith('space.') ? await create(capability === 'space.childRoom' ? 'room' : 'space', 'Related title') : undefined
    clearIntents()
    return { roomId: target.roomId, related, revision: matrix.mcr!.revision }
}

export function observation() {
    const snapshot = useMatrixStore().mcr
    const { wire, confirmations, submissions } = readWire()
    return {
        wire,
        confirmations,
        revision: snapshot?.revision,
        rooms: snapshot?.rooms,
        submissions: submissions.map(({ target, values }) => ({ target, values })),
    }
}

export async function advanceRevision(roomId: string) {
    const matrix = useMatrixStore()
    const { generation, revision } = matrix.mcr!
    const result = await matrix.commitMcr({ generation, revision, target: { kind: 'room', roomId }, values: { 'room.topic': 'Independent update' } })
    if (!result.ok) throw new Error(result.error)
}
