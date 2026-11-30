import { describe, expect, it } from 'vitest'
import { boundedString, validContext, validOrigin } from '../../src/services/recovery/context'
import { credentialBytes, decode, encode, parseEnvelope } from '../../src/services/recovery/envelope'
import { binding, context, envelope } from './fixtures'

describe('envelope and deployment context', () => {
    it('U05 round trips boundary lengths and rejects noncanonical base64url', () => {
        for (const length of [1, 2, 3, 16, 32, 1023]) {
            const bytes = new Uint8Array(length).fill(255)
            expect(decode(encode(bytes), length)).toEqual(bytes)
        }
        for (const value of ['', 'A', 'AA=', 'AB', '_x', 'A+', 'A/', 'A ', 'AA\n', null, encode(new Uint8Array(1024))]) {
            expect(() => credentialBytes(value)).toThrow('INVALID_INPUT')
        }
        for (const length of [15, 17]) expect(() => decode(encode(new Uint8Array(length)), 16)).toThrow('CORRUPT_DATA')
    })

    it('U06 parses strict v1, distinguishes absence and future versions, and canonicalizes ASCII order', () => {
        const data = envelope()
        expect(parseEnvelope(null, context)).toBeNull()
        expect(parseEnvelope(data, context)).toEqual(data)
        expect(parseEnvelope({ ...data, state: 'disabled', bindings: [] }, context)?.bindings).toEqual([])
        const ordered = parseEnvelope({ ...data, bindings: ['eA', 'ZA', 'AA'].map((credentialId) => ({ ...binding, credentialId })) }, context)
        expect(ordered?.bindings.map(({ credentialId }) => credentialId)).toEqual(['AA', 'ZA', 'eA'])
        expect(() => parseEnvelope({ version: 2 }, context)).toThrow('UNSUPPORTED_VERSION')
        for (const wrong of [{}, [], undefined, Object.create({ version: 1 }), { ...data, version: 1.5 }, { ...data, version: '1' }, { ...data, state: 'broken' }, { ...data, state: 'disabled' }, { ...data, bindings: [] }, { ...data, bindings: Array(9).fill(binding) }, { ...data, bindings: [binding, binding] }, { ...data, bindings: [{}] }, { ...data, bindings: [null] }, { ...data, bindings: 'not-array' }, { ...data, bindings: [{ ...binding, unknown: 1 }] }, { ...data, bindings: [{ ...binding, iv: '' }] }, { ...data, unknown: true }, { ...data, userId: null }, { ...data, secretStorageKeyId: '' }, { ...data, algorithm: 'other' }, { ...data, origin: 'https://APP.example.test' }, { ...data, revision: 'AA' }, { version: 2, large: '界'.repeat(12000) }, Object.defineProperty({ ...data }, 'version', { get: () => 1 })]) expect(() => parseEnvelope(wrong, context)).toThrow('CORRUPT_DATA')
        const { revision, ...missing } = data
        expect(revision).toBeTruthy()
        expect(() => parseEnvelope(missing, context)).toThrow('CORRUPT_DATA')
        for (const change of [{ userId: '@other:example.test' }, { origin: 'https://other.test', rpId: 'other.test' }]) {
            expect(() => parseEnvelope({ ...data, ...change }, context)).toThrow('CONTEXT_MISMATCH')
        }
    })

    it('U06 enforces trusted context, canonical origin, host and UTF-8 limits', () => {
        expect(validContext(context)).toBe(true)
        expect(boundedString('é'.repeat(512))).toBe(true)
        expect(boundedString('é'.repeat(513))).toBe(false)
        expect(boundedString('a'.repeat(1025))).toBe(false)
        expect(validOrigin('http://localhost:8567', 'localhost')).toBe(true)
        expect(validOrigin('http://127.0.0.1:8765', '127.0.0.1')).toBe(true)
        for (const change of [{ rpId: 'example.test' }, { origin: 'invalid' }, { origin: 'http://app.example.test' }, { origin: context.origin + '/' }, { origin: 'https://user@app.example.test' }, { origin: context.origin + ':443' }, { eventType: 'm.secret.recovery' }, { eventType: 'not-a-namespace' }, { eventType: '' }, { origin: '' }, { rpId: '' }, { userId: '' }]) expect(validContext({ ...context, ...change })).toBe(false)
    })
})

it('U06 enforces the UTF-8 budget before version dispatch and refuses non-JSON structures without invoking accessors', () => {
    expect(() => parseEnvelope({ version: 2, payload: 'a'.repeat(32742) }, context)).toThrow('UNSUPPORTED_VERSION')
    expect(() => parseEnvelope({ version: 2, payload: 'a'.repeat(32743) }, context)).toThrow('CORRUPT_DATA')
    expect(() => parseEnvelope({ version: 2, nested: { small: [true, false, null, 63, -1.5, '界'] } }, context)).toThrow('UNSUPPORTED_VERSION')
    let accessed = false
    const hook = () => {
        accessed = true
        return binding
    }
    const cyclic: unknown[] = []
    cyclic.push(cyclic)
    for (const payload of [cyclic, [undefined], [NaN], new Date(), Array(1), Object.assign([binding], { extra: true }), Object.defineProperty([binding], '0', { get: hook }), Object.defineProperty({}, 'arbitrary', { enumerable: true, get: hook }), { toJSON: hook }]) expect(() => parseEnvelope({ version: 2, payload }, context)).toThrow('CORRUPT_DATA')
    expect(accessed).toBe(false)
})
