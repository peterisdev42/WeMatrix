import { webcrypto } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { createBrowserPasskeyPort } from '../../src/services/recovery/browser-passkey'
import { utf8 } from '../../src/services/recovery/context'
import { decode, encode } from '../../src/services/recovery/envelope'
import { binding, context } from './fixtures'

const crypto = webcrypto as Crypto
const id = decode(binding.credentialId, 16)
const prfSalt = decode(binding.prfSalt, 32)
const createInput = { context, excludeIds: ['AA'] }
const getInput = { context, credentialId: binding.credentialId, prfSalt }

class SimulatedCredential {
    type = 'public-key'
    constructor(
        readonly rawId: ArrayBuffer,
        readonly response: { clientDataJSON?: ArrayBuffer; authenticatorData?: ArrayBuffer },
        private readonly outputs: AuthenticationExtensionsClientOutputs,
    ) {}

    getClientExtensionResults() {
        return this.outputs
    }
    toJSON() {
        throw new Error('credential serialization is forbidden')
    }
}

async function response(challenge: BufferSource, type: string) {
    const auth = new Uint8Array(37)
    auth.set(new Uint8Array(await crypto.subtle.digest('SHA-256', utf8.encode(context.rpId))))
    auth[32] = 0x05
    return new SimulatedCredential(
        id.buffer,
        {
            clientDataJSON: utf8.encode(
                JSON.stringify({
                    type,
                    origin: context.origin,
                    challenge: encode(new Uint8Array(challenge as ArrayBuffer)),
                    crossOrigin: false,
                }),
            ).buffer,
            authenticatorData: auth.buffer,
        },
        type === 'webauthn.create' ? {} : { prf: { results: { first: new Uint8Array(32).fill(41).buffer } } },
    )
}

type Transform = (credential: SimulatedCredential) => unknown

function browser(options: { create?: Transform; get?: Transform } = {}) {
    const create = vi.fn<(input: CredentialCreationOptions) => Promise<unknown>>(async ({ publicKey }) => {
        const credential = await response(publicKey!.challenge, 'webauthn.create')
        return options.create ? options.create(credential) : credential
    })
    const get = vi.fn<(input: CredentialRequestOptions) => Promise<unknown>>(async ({ publicKey }) => {
        const credential = await response(publicKey!.challenge, 'webauthn.get')
        return options.get ? options.get(credential) : credential
    })
    class PublicKeyStub extends SimulatedCredential {}
    Object.defineProperty(PublicKeyStub, Symbol.hasInstance, { value: (obj: unknown) => obj instanceof SimulatedCredential })
    const environment = {
        isSecureContext: true,
        location: { origin: context.origin },
        navigator: { credentials: { create, get } },
        PublicKeyCredential: PublicKeyStub as typeof PublicKeyStub & { getClientCapabilities?: () => Promise<Record<string, boolean>> },
        crypto,
        top: undefined as unknown,
    }
    environment.top = environment
    vi.stubGlobal('window', environment)
    return { create, get, environment, port: createBrowserPasskeyPort() }
}

function updatedClient(credential: SimulatedCredential, change: Record<string, unknown>) {
    const client = JSON.parse(new TextDecoder().decode(credential.response.clientDataJSON))
    credential.response.clientDataJSON = utf8.encode(JSON.stringify({ ...client, ...change })).buffer
    return credential
}

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

it('U09 sends independent random challenges, opaque user ID, required UV and exact RP/credential constraints', async () => {
    const { port, create, get } = browser()
    const { signal } = new AbortController()
    for (let i = 0; i < 2; i++) {
        expect(await port.create({ ...createInput, signal })).toEqual({ credentialId: binding.credentialId })
        const result = await port.evaluate({ ...getInput, signal })
        expect(result.length).toBe(32)
        result.fill(0)
    }
    const expectedHandle = await crypto.subtle.digest('SHA-256', utf8.encode(JSON.stringify(['WeMatrix.Recovery.User.v1', context.origin, context.eventType, context.userId])))
    expect(create.mock.calls[0]![0]).toMatchObject({
        signal,
        publicKey: {
            rp: { id: context.rpId, name: 'WeMatrix Recovery' },
            user: { id: expectedHandle, name: context.userId, displayName: context.userId },
            authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
            attestation: 'none',
            pubKeyCredParams: [
                { type: 'public-key', alg: -7 },
                { type: 'public-key', alg: -257 },
            ],
            excludeCredentials: [{ id: new Uint8Array([0]), type: 'public-key' }],
            timeout: 60_000,
            extensions: { prf: {} },
        },
    })
    expect(create.mock.calls[0]![0].publicKey?.authenticatorSelection).not.toHaveProperty('authenticatorAttachment')
    expect(get.mock.calls[0]![0]).toMatchObject({
        signal,
        publicKey: {
            rpId: context.rpId,
            userVerification: 'required',
            timeout: 60_000,
            allowCredentials: [{ id, type: 'public-key' }],
            extensions: { prf: { eval: { first: prfSalt } } },
        },
    })
    const challenges = [...create.mock.calls, ...get.mock.calls].map(([options]) => new Uint8Array(options.publicKey!.challenge as ArrayBuffer))
    expect(challenges.map((challenge) => challenge.length)).toEqual([32, 32, 32, 32])
    expect(new Set(challenges.map(encode)).size).toBe(4)
})

it('U10 rejects untrusted client data and assertions with incorrect RP hash or presence/verification flags', async () => {
    for (const change of [{ origin: 'https://another.test' }, { challenge: 'AA' }, { type: 'webauthn.create' }, { crossOrigin: true }, { crossOrigin: null }]) {
        const { port } = browser({ get: (credential) => updatedClient(credential, change) })
        await expect(port.evaluate(getInput)).rejects.toThrow('CONTEXT_MISMATCH')
    }
    const badCreation = browser({ create: (credential) => updatedClient(credential, { type: 'webauthn.get' }) })
    await expect(badCreation.port.create(createInput)).rejects.toThrow('CONTEXT_MISMATCH')
    const invalidJson = browser({
        get: (credential) => {
            credential.response.clientDataJSON = new Uint8Array([255]).buffer
            return credential
        },
    })
    await expect(invalidJson.port.evaluate(getInput)).rejects.toThrow('CONTEXT_MISMATCH')

    for (const [offset, value] of [
        [0, 0],
        [32, 0x01],
        [32, 0x04],
    ] as const) {
        const { port } = browser({
            get: (credential) => {
                const bytes = new Uint8Array(credential.response.authenticatorData!)
                bytes[offset] = offset === 0 ? bytes[offset]! ^ 1 : value
                return credential
            },
        })
        await expect(port.evaluate(getInput)).rejects.toThrow('CONTEXT_MISMATCH')
    }

    const invalidCredentials: Transform[] = [
        () => null,
        () => ({}),
        (credential) => Object.assign(credential, { type: 'password' }),
        ...[null, new ArrayBuffer(0), new ArrayBuffer(1024), new ArrayBuffer(16)].map((rawId) => (credential: SimulatedCredential) => Object.assign(credential, { rawId })),
        ...[undefined, new ArrayBuffer(36)].map((authenticatorData) => (credential: SimulatedCredential) => {
            credential.response.authenticatorData = authenticatorData
            return credential
        }),
    ]
    for (const transform of invalidCredentials) {
        const { port } = browser({ get: transform })
        await expect(port.evaluate(getInput)).rejects.toThrow('CREDENTIAL_UNAVAILABLE')
    }
    const { port, environment, get } = browser()
    await expect(port.evaluate({ ...getInput, context: { ...context, rpId: 'example.test' } })).rejects.toThrow('CONTEXT_MISMATCH')
    environment.location.origin = 'https://different.test'
    await expect(port.evaluate(getInput)).rejects.toThrow('CONTEXT_MISMATCH')
    expect(get).not.toHaveBeenCalled()
})

it('U11 requires PRF, permits a creation without PRF results, and clears malformed output', async () => {
    const { port } = browser()
    await expect(port.create(createInput)).resolves.toEqual({ credentialId: binding.credentialId })
    const bytes = await port.evaluate(getInput)
    expect(bytes.byteLength).toBe(32)
    bytes.fill(0)

    const disabled = browser({
        create: (credential) => {
            credential.getClientExtensionResults = () => ({ prf: { enabled: false } })
            return credential
        },
    })
    await expect(disabled.port.create(createInput)).rejects.toThrow('PRF_UNAVAILABLE')
    for (const first of [undefined, new Uint8Array(31).fill(3).buffer, new Uint8Array(33).fill(5).buffer, new ArrayBuffer(0)]) {
        const { port } = browser({
            get: (credential) => {
                credential.getClientExtensionResults = () => (first ? { prf: { results: { first } } } : {})
                return credential
            },
        })
        await expect(port.evaluate(getInput)).rejects.toThrow('PRF_UNAVAILABLE')
        expect(new Uint8Array(first ?? new ArrayBuffer(0)).every((byte) => byte === 0)).toBe(true)
    }
    await expect(port.evaluate({ ...getInput, prfSalt: new Uint8Array(31) })).rejects.toThrow('INVALID_INPUT')
})

it('U11 maps DOM failures and abort without exposing platform exception text', async () => {
    for (const [name, code] of [
        ['NotAllowedError', 'USER_CANCELLED_OR_TIMEOUT'],
        ['TimeoutError', 'USER_CANCELLED_OR_TIMEOUT'],
        ['AbortError', 'ABORTED'],
        ['NotSupportedError', 'PRF_UNAVAILABLE'],
        ['SecurityError', 'CONTEXT_MISMATCH'],
        ['NotFoundError', 'CREDENTIAL_UNAVAILABLE'],
        ['InvalidStateError', 'DUPLICATE_CREDENTIAL'],
        ['UnexpectedError', 'INTERNAL_ERROR'],
    ]) {
        const { port, create } = browser()
        create.mockRejectedValueOnce(new DOMException('sensitive browser fixture', name))
        await expect(port.create(createInput)).rejects.toMatchObject({ code, message: code })
    }
    const { port, get } = browser()
    const controller = new AbortController()
    controller.abort(new Error('sensitive abort fixture'))
    await expect(port.evaluate({ ...getInput, signal: controller.signal })).rejects.toMatchObject({ code: 'ABORTED', message: 'ABORTED' })
    expect(get).not.toHaveBeenCalled()
    const later = new AbortController()
    get.mockImplementationOnce(async ({ publicKey }) => {
        later.abort()
        return response(publicKey!.challenge, 'webauthn.get')
    })
    await expect(port.evaluate({ ...getInput, signal: later.signal })).rejects.toThrow('ABORTED')
    get.mockRejectedValueOnce(new Error('sensitive browser fixture'))
    await expect(port.evaluate(getInput)).rejects.toMatchObject({ code: 'INTERNAL_ERROR', message: 'INTERNAL_ERROR' })
})

it('U12 lazily imports in Node and probes supported, unsupported and unknown without prompting', async () => {
    expect(typeof window).toBe('undefined')
    const { createBrowserPasskeyPort: browserPort } = await import('../../src/services/recovery')
    await expect(browserPort().probe()).resolves.toBe('unsupported')
    await expect(browserPort().create(createInput)).rejects.toThrow('UNSUPPORTED_ENVIRONMENT')
    const { environment, port, create, get } = browser()
    await expect(port.probe()).resolves.toBe('unknown')
    environment.PublicKeyCredential.getClientCapabilities = async () => ({ 'extension:prf': true })
    await expect(port.probe()).resolves.toBe('available')
    environment.PublicKeyCredential.getClientCapabilities = async () => ({ 'extension:prf': false })
    await expect(port.probe()).resolves.toBe('unsupported')
    environment.PublicKeyCredential.getClientCapabilities = async () => {
        throw new Error('private fixture')
    }
    await expect(port.probe()).resolves.toBe('unknown')
    environment.top = {}
    await expect(port.probe()).resolves.toBe('unsupported')
    environment.top = environment
    environment.isSecureContext = false
    await expect(port.probe()).resolves.toBe('unsupported')
    environment.isSecureContext = true
    Object.assign(environment, { PublicKeyCredential: undefined })
    await expect(port.probe()).resolves.toBe('unsupported')
    expect(create).not.toHaveBeenCalled()
    expect(get).not.toHaveBeenCalled()
})
