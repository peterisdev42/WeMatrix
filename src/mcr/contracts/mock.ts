import type { Registry } from '../core/registry.ts'
import type { RuntimeContext, ValueShape } from '../core/types.ts'
import { aclValid, compileRoomDraft, fields, joinRuleValid, mediaUri, parentLinkFailure, powerLevelsValid, relationEvent, relationValid, userId } from './room.ts'
import type { RoomDraft, StateEvent } from './room.ts'
import { acceptsRoomVersion } from '../domains/room-versions.ts'

export type MockResult = { kind: 'rejected'; reasons: readonly string[] } | { kind: 'draft-patch'; capabilityId: string; next: ReturnType<typeof compileRoomDraft> } | { kind: 'post-create-intent'; target: 'parent' | 'childRoom' | 'childSpace'; state: StateEvent } | { kind: 'mock-receipt'; operationId: string; scope: string; roomId: string; value: unknown; state?: StateEvent }

export const draftKeys: Readonly<Record<string, keyof RoomDraft>> = Object.freeze({
    'room.name': 'name',
    'room.topic': 'topic',
    'room.avatar': 'avatar',
    'room.alias': 'alias',
    'room.directory.visibility': 'visibility',
    'room.joinRules': 'joinRules',
    'room.historyVisibility': 'historyVisibility',
    'room.guestAccess': 'guestAccess',
    'room.encryption': 'encrypted',
    'room.version': 'version',
    'room.federation': 'federate',
    'room.preset': 'preset',
    'room.directMarker': 'direct',
    'permission.powerLevels': 'powerLevels',
    'membership.invite': 'invite',
    'moderation.serverAcl': 'serverAcl',
})
export const relationTargets: Readonly<Record<string, 'parent' | 'childRoom' | 'childSpace'>> = Object.freeze({
    'space.parent': 'parent',
    'space.childRoom': 'childRoom',
    'space.childSpace': 'childSpace',
})
const rejected = (...reasons: string[]): MockResult => ({ kind: 'rejected', reasons })

function valueValid(shape: ValueShape, value: unknown, context: RuntimeContext) {
    switch (shape.kind) {
        case 'text':
            return typeof value === 'string'
        case 'boolean':
            return typeof value === 'boolean'
        case 'unit':
            return value === null
        case 'member':
            return userId(value)
        case 'mxid-list':
            return Array.isArray(value) && value.length > 0 && Array.from(value).every(userId)
        case 'media-uri':
            return mediaUri(value)
        case 'power-levels':
            return powerLevelsValid(value)
        case 'server-acl':
            return aclValid(value)
        case 'join-rule':
            return joinRuleValid(value, context.roomVersion)
        case 'relation':
            return relationValid(value)
        case 'directory-alias':
            return typeof value === 'string' && (context.mode === 'create' ? /^[^\s:#]+$/.test(value) : /^#[^\s:]+:[^\s]+$/.test(value))
        case 'reason':
            return typeof value === 'string' && value.trim().length > 0
        case 'enum':
            return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    }
}

export function simulateOperation(
    registry: Registry,
    scope: {
        surfaceId: string
        capabilityId: string
        context: RuntimeContext
        draft?: RoomDraft
    },
    value: unknown,
): MockResult {
    const { surfaceId, capabilityId, context, draft } = scope
    const evaluation = registry.evaluateCapability(capabilityId, context, surfaceId)
    if (!evaluation.canExecute || !evaluation.descriptor) {
        return rejected(...(evaluation.reasons.length ? evaluation.reasons : ['READONLY']))
    }
    const descriptor = evaluation.descriptor
    const operation = registry.getOperation(descriptor.operationContractId!)!
    const contract = registry.getValue(operation.input)!
    const valueContext = context.mode === 'create' && draft?.version !== undefined ? { ...context, roomVersion: draft.version } : context
    if (!valueValid(contract.shape, value, valueContext)) return rejected('INVALID_VALUE')
    const option = contract.shape.kind === 'join-rule' && fields(value, ['value', 'allow']) ? value.value : value
    if (['room.version', 'room.upgrade'].includes(capabilityId) && typeof value === 'string' && !acceptsRoomVersion(value, context.serverFeatures)) return rejected('ROOM_VERSION_UNSUPPORTED')
    if (descriptor.options.length && !registry.canSelect(descriptor, option, valueContext)) return rejected('OPTION_NOT_AVAILABLE')
    if (capabilityId === 'room.encryption' && context.mode === 'detail' && value !== true) return rejected('ENCRYPTION_ENABLE_ONLY')

    if (operation.phase === 'draft') {
        const key = draftKeys[capabilityId]
        if (!key) return rejected('NO_DRAFT_CONTRACT')
        try {
            return { kind: 'draft-patch', capabilityId, next: compileRoomDraft({ ...draft, [key]: value }, context) }
        } catch (error) {
            return rejected(error instanceof Error ? error.message : 'INVALID_DRAFT')
        }
    }
    const target = relationTargets[capabilityId]
    let state
    if (target && relationValid(value)) {
        if (context.roomId === value.roomId) return rejected('SELF_RELATION')
        if (target === 'parent') {
            const failure = parentLinkFailure(context, value.roomId)
            if (failure) return rejected(failure)
        }
        try {
            state = relationEvent(target === 'parent' ? 'parent' : 'child', value)
        } catch {
            return rejected('INVALID_RELATION')
        }
        if (operation.phase === 'post-create') return { kind: 'post-create-intent', target, state }
    }
    return { kind: 'mock-receipt', operationId: operation.id, scope: operation.scope, roomId: context.roomId!, value: structuredClone(value), ...(state ? { state } : {}) }
}
