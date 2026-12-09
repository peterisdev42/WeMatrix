import { shallowRef, type ShallowRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import type { CapabilityValues, ConversationKind, McrTarget } from '../model'

interface CreationSession {
    generation: string
    kind: ConversationKind
    draft: ShallowRef<CapabilityValues>
}
const sessions = new WeakMap<object, CreationSession>()

export function creationSession(owner: object, kind: ConversationKind, generation: string, start: boolean) {
    const session = sessions.get(owner)
    if (session?.kind === kind && session.generation === generation) return session
    if (!start) return
    const next = { generation, kind, draft: shallowRef<CapabilityValues>({}) }
    sessions.set(owner, next)
    return next
}
export function discardCreation(owner: object, session: CreationSession) {
    if (sessions.get(owner) === session) sessions.delete(owner)
}

export function surfaceLocation(target: McrTarget, section?: string, member?: string): RouteLocationRaw {
    const { kind, roomId } = target
    if (roomId === undefined && member) return { name: 'create-member', params: { kind, member } }
    if (roomId === undefined) return section ? { name: 'create-section', params: { kind, section } } : { name: `create-${kind}` }
    const query = { id: roomId }
    if (member) return { name: 'setting-member', params: { kind, member }, query }
    return section ? { name: 'setting-section', params: { kind, section }, query } : { name: 'setting', params: { category: kind }, query }
}
