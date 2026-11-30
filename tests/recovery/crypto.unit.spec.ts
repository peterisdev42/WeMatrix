import { webcrypto } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { equalBytes, newParameters, seal, unseal } from '../../src/services/recovery/crypto'
import { decode, encode, parseEnvelope } from '../../src/services/recovery/envelope'
import { binding, context, envelope, keyId, prf, recoveryKey } from './fixtures'

const crypto = webcrypto as Crypto
const prfValue = () => decode(prf, 32)
const key = () => decode(recoveryKey, 32)

function flip(value: string, length: number, index: number) {
    const bytes = decode(value, length)
    bytes[index] = bytes[index]! ^ 1
    return encode(bytes)
}

it('U01 exactly matches the independent HKDF and AES-GCM vector in both directions', async () => {
    expect(await seal(crypto, context, keyId, binding, prfValue(), key())).toEqual(binding)
    expect(await unseal(crypto, context, keyId, binding, prfValue())).toEqual(key())
})

it('U02 creates independent random parameters and nonextractable single-usage AES keys', async () => {
    const encrypt = vi.spyOn(crypto.subtle, 'encrypt')
    const decrypt = vi.spyOn(crypto.subtle, 'decrypt')
    const exportKey = vi.spyOn(crypto.subtle, 'exportKey')
    try {
        const first = await seal(crypto, context, keyId, newParameters(crypto, binding.credentialId), prfValue(), key())
        const next = await seal(crypto, context, keyId, newParameters(crypto, binding.credentialId), prfValue(), key())
        for (const field of ['iv', 'prfSalt', 'hkdfSalt', 'ciphertext'] as const) expect(first[field]).not.toBe(next[field])
        expect(await unseal(crypto, context, keyId, first, prfValue())).toEqual(key())
        expect(exportKey).not.toHaveBeenCalled()
        for (const [spy, usage] of [
            [encrypt, 'encrypt'],
            [decrypt, 'decrypt'],
        ] as const) {
            const derived = spy.mock.calls[0]![1]
            expect(derived.extractable).toBe(false)
            expect(derived.usages).toEqual([usage])
            expect(derived.algorithm).toEqual({ name: 'AES-GCM', length: 256 })
            await expect(crypto.subtle.exportKey('raw', derived)).rejects.toMatchObject({ name: 'InvalidAccessError' })
        }
    } finally {
        vi.restoreAllMocks()
    }
})

it('U03 rejects wrong PRF, salts, IV, ciphertext and tag independently', async () => {
    await expect(unseal(crypto, context, keyId, binding, decode(flip(prf, 32, 0), 32))).rejects.toThrow('DECRYPT_FAILED')
    for (const [field, len, offset] of [
        ['prfSalt', 32, 0],
        ['hkdfSalt', 32, 0],
        ['iv', 12, 0],
        ['ciphertext', 48, 0],
        ['ciphertext', 48, 47],
    ] as const) {
        await expect(unseal(crypto, context, keyId, { ...binding, [field]: flip(binding[field], len, offset) }, prfValue())).rejects.toThrow('DECRYPT_FAILED')
    }
    const fresh = await seal(crypto, context, keyId, newParameters(crypto, binding.credentialId), prfValue(), key())
    const editedSalt = { ...fresh, prfSalt: flip(fresh.prfSalt, 32, 0) }
    await expect(unseal(crypto, context, keyId, editedSalt, prfValue())).rejects.toThrow('DECRYPT_FAILED')
})

it('U04 rejects substitutions in every trusted context field, binding ID or algorithm', async () => {
    for (const field of ['eventType', 'userId', 'origin', 'rpId'] as const) {
        await expect(unseal(crypto, { ...context, [field]: context[field] + 'x' }, keyId, binding, prfValue())).rejects.toThrow('DECRYPT_FAILED')
    }
    await expect(unseal(crypto, context, keyId + '-new', binding, prfValue())).rejects.toThrow('DECRYPT_FAILED')
    await expect(unseal(crypto, context, keyId, { ...binding, credentialId: 'AA' }, prfValue())).rejects.toThrow('DECRYPT_FAILED')
    expect(() => parseEnvelope({ ...envelope(), algorithm: 'AES-128-GCM' }, context)).toThrow('CORRUPT_DATA')
})

it('U07 refuses invalid PRF and recovery material before calling crypto', async () => {
    for (const invalid of [new Uint8Array(0), new Uint8Array(31), new Uint8Array(33), new Uint8Array(new SharedArrayBuffer(32)), {}, 'secret']) {
        await expect(seal(crypto, context, keyId, binding, invalid as Uint8Array, key())).rejects.toThrow('PRF_UNAVAILABLE')
        await expect(seal(crypto, context, keyId, binding, prfValue(), invalid as Uint8Array)).rejects.toThrow('INVALID_INPUT')
    }
    expect(equalBytes(new Uint8Array(1), new Uint8Array(2))).toBe(false)
})

it('U07 clears unexpected plaintext length on the defensive decrypt path', async () => {
    const bytes = new Uint8Array(31).fill(7)
    const decrypt = vi.spyOn(crypto.subtle, 'decrypt').mockResolvedValueOnce(bytes.buffer)
    try {
        await expect(unseal(crypto, context, keyId, binding, prfValue())).rejects.toThrow('DECRYPT_FAILED')
        expect(bytes).toEqual(new Uint8Array(31))
    } finally {
        decrypt.mockRestore()
    }
})
