import { utf8 } from './context'
import { algorithm, decode, encode } from './envelope'
import { fail } from './errors'
import type { BindingV1, TrustedContext } from './types'

type Parameters = Omit<BindingV1, 'ciphertext'>

export function randomBytes(crypto: Crypto, length: number) {
    return crypto.getRandomValues(new Uint8Array(length))
}

export function newParameters(crypto: Crypto, credentialId: string): Parameters {
    return {
        credentialId,
        prfSalt: encode(randomBytes(crypto, 32)),
        hkdfSalt: encode(randomBytes(crypto, 32)),
        iv: encode(randomBytes(crypto, 12)),
    }
}

export function isKey(bytes: unknown): bytes is Uint8Array<ArrayBuffer> {
    return bytes instanceof Uint8Array && bytes.byteLength === 32 && bytes.buffer instanceof ArrayBuffer
}

export function requireKey(bytes: unknown, code: 'INVALID_INPUT' | 'PRF_UNAVAILABLE'): asserts bytes is Uint8Array<ArrayBuffer> {
    if (!isKey(bytes)) fail(code)
}

export function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
    if (left.length !== right.length) return false
    let difference = 0
    for (const [index, byte] of left.entries()) difference |= byte ^ right[index]!
    return difference === 0
}

async function prepare(crypto: Crypto, trusted: TrustedContext, keyId: string, binding: Parameters, prf: Uint8Array, usage: 'encrypt' | 'decrypt', version: 1 | 2) {
    requireKey(prf, 'PRF_UNAVAILABLE')
    const context = version === 1 ? ['WeMatrix.Recovery.v1', trusted.eventType, trusted.userId, trusted.origin, trusted.rpId, keyId, binding.credentialId, algorithm] : ['WeMatrix.Recovery.v2', trusted.eventType, trusted.userId, trusted.rpId, keyId, binding.credentialId, algorithm]
    const ikm = await crypto.subtle.importKey('raw', prf, 'HKDF', false, ['deriveKey'])
    const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: decode(binding.hkdfSalt, 32), info: utf8.encode(JSON.stringify(context)) }, ikm, { name: 'AES-GCM', length: 256 }, false, [usage])
    const parameters: AesGcmParams = {
        name: 'AES-GCM',
        iv: decode(binding.iv, 12),
        tagLength: 128,
        additionalData: utf8.encode(JSON.stringify([...context, binding.prfSalt, binding.hkdfSalt])),
    }
    return { key, parameters }
}

export async function seal(crypto: Crypto, trusted: TrustedContext, keyId: string, binding: Parameters, prf: Uint8Array, recoveryKey: Uint8Array, version: 1 | 2 = 1): Promise<BindingV1> {
    requireKey(recoveryKey, 'INVALID_INPUT')
    const { key, parameters } = await prepare(crypto, trusted, keyId, binding, prf, 'encrypt', version)
    const ciphertext = await crypto.subtle.encrypt(parameters, key, recoveryKey)
    return { ...binding, ciphertext: encode(new Uint8Array(ciphertext)) }
}

export async function unseal(crypto: Crypto, trusted: TrustedContext, keyId: string, binding: BindingV1, prf: Uint8Array, version: 1 | 2 = 1): Promise<Uint8Array<ArrayBuffer>> {
    const { key, parameters } = await prepare(crypto, trusted, keyId, binding, prf, 'decrypt', version)
    let bytes: Uint8Array<ArrayBuffer>
    try {
        bytes = new Uint8Array(await crypto.subtle.decrypt(parameters, key, decode(binding.ciphertext, 48)))
    } catch {
        fail('DECRYPT_FAILED')
    }
    if (bytes.length !== 32) {
        bytes.fill(0)
        fail('DECRYPT_FAILED')
    }
    return bytes
}
