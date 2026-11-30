import type { BindingV1, EnvelopeV1, TrustedContext } from '../../src/services/recovery/types'

export const context: TrustedContext = {
    eventType: 'com.example.wematrix.recovery.passkey',
    userId: '@alice:example.test',
    origin: 'https://app.example.test',
    rpId: 'app.example.test',
}
export const keyId = 'ssk-test-1'
export const vector = {
    credentialId: 'jI2Oj5CRkpOUlZaXmJmamw',
    prf: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8',
    recoveryKey: 'ICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8',
    prfSalt: 'QEFCQ0RFRkdISUpLTE1OT1BRUlNUVVZXWFlaW1xdXl8',
    hkdfSalt: 'YGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn8',
    iv: 'gIGCg4SFhoeIiYqL',
    ciphertext: 'UaLGX1OlNWmx_r7_uZQ8nGA86BNgoOe6Mrm6kEzTnC6-BYwvCwvire9R6NlY2-GG',
} as const
export const { prf, recoveryKey, ...binding }: BindingV1 & typeof vector = vector
export function envelope(): EnvelopeV1 {
    return {
        version: 1,
        state: 'active',
        userId: context.userId,
        origin: context.origin,
        rpId: context.rpId,
        secretStorageKeyId: keyId,
        algorithm: 'HKDF-SHA-256/AES-256-GCM',
        revision: 'AAAAAAAAAAAAAAAAAAAAAA',
        bindings: [{ ...binding }],
    }
}
