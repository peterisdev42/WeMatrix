import type { Availability, Evaluation, RuntimeContext, Rule, Tri } from './types.ts'

export const validRoomId = (value: unknown): value is string => typeof value === 'string' && /^![^\s:]+(?::[^\s]+)?$/.test(value)

const triValues = new Set(['yes', 'no', 'unknown'])
const isFacts = (value: unknown): value is Readonly<Record<string, unknown>> => {
    if (!isMap(value)) return false
    const prototype = Object.getPrototypeOf(value)
    return (prototype === Object.prototype || prototype === null) && Object.values(value).every((item) => typeof item === 'string' && triValues.has(item))
}
const isMap = (value: unknown): value is Readonly<Record<string, unknown>> => !!value && typeof value === 'object' && !Array.isArray(value)

export function validContext(value: unknown): value is RuntimeContext {
    if (!isMap(value)) return false
    const { mode, target, encryption, serverFeatures, permissions, roomFeatures, confirmations, environment, roomId, roomVersion, membership } = value
    return (mode === 'create' || mode === 'detail') && typeof target === 'string' && target.length > 0 && (environment === 'mock' || environment === 'live') && (encryption === 'enabled' || encryption === 'disabled' || encryption === 'unknown') && [roomId, roomVersion, membership].every((item) => item === undefined || typeof item === 'string') && [serverFeatures, permissions, roomFeatures, confirmations ?? {}].every((map) => isFacts(map))
}

function checkTri(value: Tri | undefined, reason: string, status: Availability): EvaluationFailure | undefined {
    if (value === 'yes') return
    return value === 'no' ? { status, reason } : { status: 'unknown', reason: reason + '_UNKNOWN' }
}

interface EvaluationFailure {
    status: Availability
    reason: string
}

export function contextFact(facts: Readonly<Record<string, Tri>> | undefined, key: string): Tri | undefined {
    return facts && Object.hasOwn(facts, key) ? facts[key] : undefined
}

export function ruleFailure(rule: Rule, context: RuntimeContext): EvaluationFailure | undefined {
    switch (rule.kind) {
        case 'feature':
            return checkTri(contextFact(context.serverFeatures, rule.key), `SERVER_FEATURE:${rule.key}`, 'unsupported')
        case 'permission':
            return checkTri(contextFact(context.permissions, rule.key), `PERMISSION:${rule.key}`, 'forbidden')
        case 'room-feature':
            return checkTri(contextFact(context.roomFeatures, rule.key), `ROOM_FEATURE:${rule.key}`, 'unsupported')
        case 'confirmation':
            return checkTri(contextFact(context.confirmations, rule.key), `CONFIRMATION:${rule.key}`, 'forbidden')
        case 'membership':
            if (!context.membership || context.membership === 'unknown') return { status: 'unknown', reason: 'MEMBERSHIP_UNKNOWN' }
            if (!rule.allowed.includes(context.membership)) {
                return { status: 'forbidden', reason: 'MEMBERSHIP_NOT_ALLOWED' }
            }
            return
        case 'room-version':
            if (!context.roomVersion) return { status: 'unknown', reason: 'ROOM_VERSION_UNKNOWN' }
            if (!rule.allowed.includes(context.roomVersion)) return { status: 'unsupported', reason: 'ROOM_VERSION_UNSUPPORTED' }
            return
        case 'unencrypted':
            if (context.encryption === 'enabled') return { status: 'forbidden', reason: 'ENCRYPTION_IRREVERSIBLE' }
            if (context.encryption === 'unknown') return { status: 'unknown', reason: 'ENCRYPTION_UNKNOWN' }
    }
}

export function hidden(capabilityId: string, reason: string): Evaluation {
    return {
        capabilityId,
        reasons: [reason],
        presentation: 'hidden',
        mode: 'readonly',
        availability: 'forbidden',
        canExecute: false,
    }
}
