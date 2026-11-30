import { utf8, validCeremonyContext } from './context'
import { equalBytes, randomBytes, requireKey } from './crypto'
import { credentialBytes, encode } from './envelope'
import { fail, RecoveryError } from './errors'
import type { ErrorCode, PasskeyPort, TrustedContext } from './types'

const timeout = 60_000

function browserAvailable() {
    return typeof window !== 'undefined' && window.isSecureContext && window.top === window && typeof window.PublicKeyCredential === 'function' && !!window.crypto?.subtle && typeof window.navigator.credentials?.create === 'function' && typeof window.navigator.credentials?.get === 'function'
}

function checkSignal(signal?: AbortSignal) {
    if (signal?.aborted) fail('ABORTED')
}

function environment(context: TrustedContext, signal?: AbortSignal) {
    checkSignal(signal)
    if (!browserAvailable()) fail('UNSUPPORTED_ENVIRONMENT')
    if (!validCeremonyContext(context) || window.location.origin !== context.origin) fail('CONTEXT_MISMATCH')
    return window
}

const browserCodes = new Map<string, ErrorCode>([
    ['AbortError', 'ABORTED'],
    ['NotAllowedError', 'USER_CANCELLED_OR_TIMEOUT'],
    ['TimeoutError', 'USER_CANCELLED_OR_TIMEOUT'],
    ['NotSupportedError', 'PRF_UNAVAILABLE'],
    ['SecurityError', 'CONTEXT_MISMATCH'],
    ['NotFoundError', 'CREDENTIAL_UNAVAILABLE'],
])

async function ceremony<T>(kind: 'create' | 'get', signal: AbortSignal | undefined, operation: () => Promise<T>) {
    try {
        return await operation()
    } catch (error) {
        checkSignal(signal)
        if (error instanceof RecoveryError) throw error
        if (error instanceof DOMException) {
            if (kind === 'create' && error.name === 'InvalidStateError') fail('DUPLICATE_CREDENTIAL')
            fail(browserCodes.get(error.name) ?? 'INTERNAL_ERROR')
        }
        fail('INTERNAL_ERROR')
    }
}

function verifyCredential(value: Credential | null, type: string, challenge: Uint8Array, origin: string) {
    if (!(value instanceof window.PublicKeyCredential) || value.type !== 'public-key' || !(value.rawId instanceof ArrayBuffer) || value.rawId.byteLength < 1 || value.rawId.byteLength > 1023) {
        fail('CREDENTIAL_UNAVAILABLE')
    }
    try {
        const client = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(value.response.clientDataJSON))
        if (client?.type !== type || client.challenge !== encode(challenge) || client.origin !== origin || (client.crossOrigin !== undefined && client.crossOrigin !== false)) fail('CONTEXT_MISMATCH')
    } catch {
        fail('CONTEXT_MISMATCH')
    }
    return value
}

export function createBrowserPasskeyPort(): PasskeyPort {
    return {
        async probe() {
            if (!browserAvailable()) return 'unsupported'
            try {
                const capabilities = await window.PublicKeyCredential.getClientCapabilities?.()
                switch (capabilities?.['extension:prf']) {
                    case true:
                        return 'available'
                    case false:
                        return 'unsupported'
                    default:
                        return 'unknown'
                }
            } catch {
                return 'unknown'
            }
        },

        create({ context, excludeIds, signal }) {
            return ceremony('create', signal, async () => {
                const { crypto, navigator } = environment(context, signal)
                const challenge = randomBytes(crypto, 32)
                const id = await crypto.subtle.digest('SHA-256', utf8.encode(JSON.stringify(context.protocol === 2 ? ['WeMatrix.Recovery.User.v2', context.rpId, context.eventType, context.userId] : ['WeMatrix.Recovery.User.v1', context.origin, context.eventType, context.userId])))
                checkSignal(signal)
                const credential = verifyCredential(
                    await navigator.credentials.create({
                        signal,
                        publicKey: {
                            challenge,
                            timeout,
                            rp: { id: context.rpId, name: 'WeMatrix Recovery' },
                            user: { id, name: context.userId, displayName: context.userId },
                            pubKeyCredParams: [
                                { type: 'public-key', alg: -7 },
                                { type: 'public-key', alg: -257 },
                            ],
                            authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
                            attestation: 'none',
                            excludeCredentials: excludeIds.map((excludeId) => ({ type: 'public-key', id: credentialBytes(excludeId) })),
                            extensions: { prf: {} },
                        },
                    }),
                    'webauthn.create',
                    challenge,
                    context.origin,
                )
                checkSignal(signal)
                if (credential.getClientExtensionResults().prf?.enabled === false) fail('PRF_UNAVAILABLE')
                return { credentialId: encode(new Uint8Array(credential.rawId)) }
            })
        },

        evaluate({ context, credentialId, prfSalt, signal }) {
            return ceremony('get', signal, async () => {
                const { crypto, navigator } = environment(context, signal)
                requireKey(prfSalt, 'INVALID_INPUT')
                const id = credentialBytes(credentialId)
                const challenge = randomBytes(crypto, 32)
                const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', utf8.encode(context.rpId)))
                checkSignal(signal)
                const credential = verifyCredential(
                    await navigator.credentials.get({
                        signal,
                        publicKey: {
                            challenge,
                            timeout,
                            rpId: context.rpId,
                            userVerification: 'required',
                            allowCredentials: [{ type: 'public-key', id }],
                            extensions: { prf: { eval: { first: prfSalt } } },
                        },
                    }),
                    'webauthn.get',
                    challenge,
                    context.origin,
                )
                checkSignal(signal)
                if (!equalBytes(new Uint8Array(credential.rawId), id)) fail('CREDENTIAL_UNAVAILABLE')
                const response = credential.response as Partial<AuthenticatorAssertionResponse>
                const authData = response.authenticatorData
                if (!(authData instanceof ArrayBuffer) || authData.byteLength < 37) fail('CREDENTIAL_UNAVAILABLE')
                const flags = new Uint8Array(authData, 32, 1)[0]!
                if (!equalBytes(new Uint8Array(authData, 0, 32), rpHash) || (flags & 0x05) !== 0x05) fail('CONTEXT_MISMATCH')
                const first = credential.getClientExtensionResults().prf?.results?.first
                if (!(first instanceof ArrayBuffer)) fail('PRF_UNAVAILABLE')
                const bytes = new Uint8Array(first)
                if (bytes.length !== 32) {
                    bytes.fill(0)
                    fail('PRF_UNAVAILABLE')
                }
                return bytes
            })
        },
    }
}
