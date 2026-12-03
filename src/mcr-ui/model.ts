import { createPilotRegistry, type Json, type Registry, type RuntimeContext, type Tri } from '@/mcr'

export const productionRegistry = createPilotRegistry()

export type ConversationKind = 'room' | 'space'
export type CapabilityValues = Readonly<Record<string, Json>>
export type McrTarget = { kind: ConversationKind; roomId?: string }
export type McrIntent = {
    target: McrTarget
    values: CapabilityValues
    generation: string
    revision: number
}
export type McrCommit = { roomId: string; navigation?: 'created' | 'replacement' | 'left' }

export interface McrRoom {
    readonly kind: ConversationKind
    readonly membership?: string
    readonly version?: string
    readonly encryption: RuntimeContext['encryption']
    readonly permissions: Readonly<Record<string, Tri>>
    readonly values: CapabilityValues
    readonly members: Readonly<Record<string, string>>
}

export interface McrSnapshot {
    readonly generation: string
    readonly revision: number
    readonly actor: string
    readonly defaultVersion?: string
    readonly features: Readonly<Record<string, Tri>>
    readonly creation: Readonly<Record<ConversationKind, Tri>>
    readonly rooms: Readonly<Record<string, McrRoom>>
}

export function surfaceId(target: McrTarget) {
    return `${target.kind}.${target.roomId === undefined ? 'create' : 'detail'}`
}

export function contextFor(snapshot: McrSnapshot | undefined, target: McrTarget): RuntimeContext | undefined {
    if (!snapshot || !['room', 'space'].includes(target.kind)) return
    const room = target.roomId !== undefined && Object.hasOwn(snapshot.rooms, target.roomId) ? snapshot.rooms[target.roomId] : undefined
    if (target.roomId !== undefined && room?.kind !== target.kind) return
    const linkedSpaces = Object.entries(snapshot.rooms).flatMap(([id, item]) => (item.kind === 'space' && item.membership === 'join' ? ([[`hierarchy.linkParent:${id}`, item.permissions['hierarchy.linkChild'] ?? 'unknown']] as const) : []))
    return {
        target: target.kind,
        mode: room ? 'detail' : 'create',
        roomId: target.roomId,
        roomVersion: room ? room.version : snapshot.defaultVersion,
        membership: room?.membership,
        encryption: room?.encryption ?? 'unknown',
        serverFeatures: snapshot.features,
        roomFeatures: {},
        environment: 'mock',
        permissions: {
            ...(room?.permissions ?? {
                [`create.${target.kind}`]: snapshot.creation[target.kind],
                'hierarchy.linkParent': snapshot.creation[target.kind],
                'hierarchy.linkChild': snapshot.creation[target.kind],
            }),
            ...Object.fromEntries(linkedSpaces),
        },
    }
}

export function confirmationKeys(registry: Registry, surface: string, capability: string, context: RuntimeContext, value?: Json): string[] {
    const evaluation = registry.evaluateCapability(capability, context, surface)
    const descriptor = evaluation.descriptor
    if (!descriptor) return []
    const option = descriptor.options.find((option) => option.value === (typeof value === 'object' && value && 'value' in value ? value.value : value))
    const entry = registry.getSurface(surface)?.entries.find((entry) => entry.capabilityId === capability)
    const operation = descriptor.operationContractId && registry.getOperation(descriptor.operationContractId)
    return [
        ...new Set([
            ...evaluation.reasons.flatMap((reason) => (reason.startsWith('CONFIRMATION:') ? [reason.slice('CONFIRMATION:'.length).replace(/_UNKNOWN$/, '')] : [])),
            ...[...(entry?.ruleIds ?? []), ...(option?.ruleIds ?? []), ...(operation ? operation.ruleIds : [])].flatMap((id) => {
                const rule = registry.getRule(id)
                return rule?.kind === 'confirmation' ? [rule.key] : []
            }),
        ]),
    ]
}

export function withConfirmations(context: RuntimeContext, keys: readonly string[]): RuntimeContext {
    return { ...context, confirmations: Object.fromEntries(keys.map((key) => [key, 'yes'])) }
}
