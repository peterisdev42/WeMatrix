import { boundedString, canonicalRpId, utf8, validOrigin } from './context'
import { fail } from './errors'
import type { BindingV1, BindingV2, EnvelopeV1, EnvelopeV2, ErrorCode, RecoveryEnvelope, TrustedContext } from './types'

export const algorithm = 'HKDF-SHA-256/AES-256-GCM'
export const bindingLimit = 8

export function encode(bytes: Uint8Array): string {
    return btoa(String.fromCharCode(...bytes))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replace(/=+$/, '')
}

export function decode(value: unknown, min: number, max = min, code: ErrorCode = 'CORRUPT_DATA'): Uint8Array<ArrayBuffer> {
    if (typeof value !== 'string' || value.length < Math.ceil((min * 4) / 3) || value.length > Math.ceil((max * 4) / 3) || !/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) fail(code)
    const bytes = Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0))
    if (bytes.length < min || bytes.length > max || encode(bytes) !== value) fail(code)
    return bytes
}

export function credentialBytes(id: unknown, code: ErrorCode = 'INVALID_INPUT') {
    return decode(id, 1, 1023, code)
}

function isDataProperty(value: object, key: PropertyKey): boolean {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    return descriptor?.enumerable === true && 'value' in descriptor
}

function plain(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype && Reflect.ownKeys(value).every((key) => typeof key === 'string' && isDataProperty(value, key))
}

/** Measure compact JSON without invoking accessors or serialization hooks on untrusted objects. */
function withinJsonLimit(value: unknown): boolean {
    let budget = 32 * 1024
    const pending = [value]
    function countString(text: string) {
        budget -= text.length <= budget ? utf8.encode(JSON.stringify(text)).length : budget + 1
    }

    while (pending.length && budget >= 0) {
        const item = pending.pop()
        if (typeof item === 'string') {
            countString(item)
        } else if (item === null || typeof item === 'boolean' || (typeof item === 'number' && Number.isFinite(item))) {
            budget -= JSON.stringify(item).length
        } else if (Array.isArray(item)) {
            const length = item.length
            budget -= 2 + (length ? length - 1 : 0)
            if (budget < 0 || Object.getPrototypeOf(item) !== Array.prototype || Reflect.ownKeys(item).length !== length + 1) return false
            for (let index = 0; index < length; index++) {
                if (!isDataProperty(item, index)) return false
                pending.push(item[index])
            }
        } else if (plain(item)) {
            const keys = Object.keys(item)
            budget -= 2 + keys.length + (keys.length ? keys.length - 1 : 0)
            for (const key of keys) {
                countString(key)
                if (budget < 0) return false
                pending.push(item[key])
            }
        } else {
            return false
        }
    }
    return budget >= 0
}

function fields(value: Record<string, unknown>, allowed: string[]) {
    if (Object.keys(value).length !== allowed.length || !allowed.every((key) => Object.hasOwn(value, key))) fail('CORRUPT_DATA')
}

function parseBinding(value: unknown): BindingV1 {
    if (!plain(value)) fail('CORRUPT_DATA')
    fields(value, ['credentialId', 'prfSalt', 'hkdfSalt', 'iv', 'ciphertext'])
    const { credentialId, prfSalt, hkdfSalt, iv, ciphertext } = value
    return {
        credentialId: encode(credentialBytes(credentialId, 'CORRUPT_DATA')),
        prfSalt: encode(decode(prfSalt, 32)),
        hkdfSalt: encode(decode(hkdfSalt, 32)),
        iv: encode(decode(iv, 12)),
        ciphertext: encode(decode(ciphertext, 48)),
    }
}

export function sortBindings<T extends BindingV1>(bindings: T[]) {
    return bindings.sort((a, b) => (a.credentialId < b.credentialId ? -1 : Number(a.credentialId > b.credentialId)))
}

export function parseEnvelope(value: unknown, trusted: TrustedContext): EnvelopeV1 | null {
    if (value === null) return null
    if (!plain(value) || !withinJsonLimit(value)) fail('CORRUPT_DATA')
    const { version, state, userId, origin, rpId, secretStorageKeyId, revision, bindings } = value
    if (typeof version !== 'number' || !Number.isInteger(version)) fail('CORRUPT_DATA')
    if (version !== 1) fail('UNSUPPORTED_VERSION')
    fields(value, ['version', 'state', 'userId', 'origin', 'rpId', 'secretStorageKeyId', 'algorithm', 'revision', 'bindings'])
    if (state !== 'active' && state !== 'disabled') fail('CORRUPT_DATA')
    if (!boundedString(userId) || !boundedString(origin) || !boundedString(rpId) || !boundedString(secretStorageKeyId) || !validOrigin(origin, rpId) || value.algorithm !== algorithm || !Array.isArray(bindings) || bindings.length > bindingLimit || (state === 'active' ? bindings.length === 0 : bindings.length !== 0)) fail('CORRUPT_DATA')
    const parsed: EnvelopeV1 = {
        version,
        state,
        userId,
        origin,
        rpId,
        secretStorageKeyId,
        algorithm,
        revision: encode(decode(revision, 16)),
        bindings: sortBindings(bindings.map(parseBinding)),
    }
    if (new Set(parsed.bindings.map((binding) => binding.credentialId)).size !== parsed.bindings.length) fail('CORRUPT_DATA')
    if (userId !== trusted.userId || origin !== trusted.origin || rpId !== trusted.rpId) fail('CONTEXT_MISMATCH')
    return parsed
}

export function isV2Binding(binding: BindingV1 | BindingV2): binding is BindingV2 {
    return 'rpId' in binding
}

export function parseRecoveryEnvelope(value: unknown, trusted: TrustedContext): RecoveryEnvelope | null {
    if (value === null) return null
    if (!plain(value) || !withinJsonLimit(value)) fail('CORRUPT_DATA')
    if (value.version !== 2) return parseEnvelope(value, trusted)
    fields(value, ['version', 'state', 'userId', 'secretStorageKeyId', 'algorithm', 'revision', 'bindings'])
    const { state, userId, secretStorageKeyId, revision, bindings } = value
    if (state !== 'active' && state !== 'disabled') fail('CORRUPT_DATA')
    if (!boundedString(userId) || !boundedString(secretStorageKeyId) || value.algorithm !== algorithm || !Array.isArray(bindings) || bindings.length > bindingLimit || (state === 'active' ? bindings.length === 0 : bindings.length !== 0)) fail('CORRUPT_DATA')
    const parsed: EnvelopeV2 = {
        version: 2,
        state,
        userId,
        secretStorageKeyId,
        algorithm,
        revision: encode(decode(revision, 16)),
        bindings: sortBindings(
            bindings.map((item: unknown): BindingV2 => {
                if (!plain(item)) fail('CORRUPT_DATA')
                fields(item, ['rpId', 'credentialId', 'prfSalt', 'hkdfSalt', 'iv', 'ciphertext'])
                const { rpId, ...rest } = item
                if (!canonicalRpId(rpId)) fail('CORRUPT_DATA')
                return { ...parseBinding(rest), rpId }
            }),
        ),
    }
    if (new Set(parsed.bindings.map((binding) => binding.credentialId)).size !== parsed.bindings.length) fail('CORRUPT_DATA')
    if (userId !== trusted.userId) fail('CONTEXT_MISMATCH')
    return parsed
}
