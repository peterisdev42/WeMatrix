import { equalBytes } from '../../src/services/recovery/crypto'
import { decode, encode } from '../../src/services/recovery/envelope'
import { RecoveryError } from '../../src/services/recovery/errors'
import type { AccountDataPort, Capability, EnvelopeV1, MatrixRecoveryPort, PasskeyPort, RecoveryEnvelope, SessionGuard } from '../../src/services/recovery/types'
import { keyId as fixtureKeyId, recoveryKey } from './fixtures'

export const exceptionText = 'private-exception-fixture'
export const fixtureKey = () => decode(recoveryKey, 32)
export const fault = () => new Error(exceptionText)

export class FakeAccountData implements AccountDataPort {
    text: string | null = null
    reads = 0
    writes = 0
    onRead?: () => void | Promise<void>
    onWrite?: (value: EnvelopeV1) => Promise<void>

    constructor(text: string | null = null) {
        this.text = text
    }

    get value(): EnvelopeV1 | null {
        return this.text === null ? null : JSON.parse(this.text)
    }
    set value(value: EnvelopeV1 | null) {
        this.text = value === null ? null : JSON.stringify(value)
    }

    async read() {
        this.reads++
        await this.onRead?.()
        return this.value
    }

    async write(envelope: EnvelopeV1) {
        this.writes++
        if (this.onWrite) await this.onWrite(structuredClone(envelope))
        else this.value = envelope
    }
}

export class FakeMatrix implements MatrixRecoveryPort {
    keyId: string | null = fixtureKeyId
    descriptors = 0
    verifies = 0
    handoffs = 0
    lastHandoffValid = false
    onDefault?: () => void | Promise<void>
    onVerify?: (key: Uint8Array) => void | Promise<void>
    onHandoff?: (key: Uint8Array) => void | Promise<void>
    private readonly key: Uint8Array

    constructor(key = fixtureKey()) {
        this.key = key.slice()
    }

    async currentDefaultKey() {
        this.descriptors++
        await this.onDefault?.()
        return this.keyId === null ? null : { keyId: this.keyId }
    }

    async verifyKey(id: string, key: Uint8Array) {
        this.verifies++
        await this.onVerify?.(key)
        return id === this.keyId && equalBytes(this.key, key)
    }

    async acceptRecoveredKey(id: string, key: Uint8Array) {
        this.handoffs++
        this.lastHandoffValid = id === this.keyId && equalBytes(this.key, key)
        await this.onHandoff?.(key)
        if (!this.lastHandoffValid) throw fault()
    }
}

export class FakeSession implements SessionGuard {
    current = true
    assertCurrent() {
        if (!this.current) throw fault()
    }
}

export class HmacAuthenticator implements PasskeyPort {
    capability: Capability = 'unknown'
    creates = 0
    evaluates = 0
    probes = 0
    forcedId?: string
    onCreate?: () => void | Promise<void>
    onEvaluate?: (output: Uint8Array) => void | Promise<void>
    beforeEvaluate?: () => void | Promise<void>

    constructor(
        private readonly crypto: Crypto,
        readonly credentials = new Map<string, Uint8Array<ArrayBuffer>>(),
    ) {}

    async probe() {
        this.probes++
        return this.capability
    }

    async create(_input: Parameters<PasskeyPort['create']>[0]) {
        this.creates++
        await this.onCreate?.()
        if (this.forcedId) return { credentialId: this.forcedId }
        const credentialId = encode(this.crypto.getRandomValues(new Uint8Array(24)))
        this.credentials.set(credentialId, this.crypto.getRandomValues(new Uint8Array(32)))
        return { credentialId }
    }

    async evaluate({ credentialId, prfSalt }: Parameters<PasskeyPort['evaluate']>[0]) {
        this.evaluates++
        await this.beforeEvaluate?.()
        const secret = this.credentials.get(credentialId)
        if (!secret) throw new RecoveryError('CREDENTIAL_UNAVAILABLE')
        const key = await this.crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
        const output = new Uint8Array(await this.crypto.subtle.sign('HMAC', key, new Uint8Array(prfSalt)))
        try {
            await this.onEvaluate?.(output)
            return output
        } catch (error) {
            output.fill(0)
            throw error
        }
    }
}

export function barrier() {
    const entered = Promise.withResolvers<void>()
    const release = Promise.withResolvers<void>()
    return {
        entered: entered.promise,
        leave: () => release.resolve(),
        hold: () => {
            entered.resolve()
            return release.promise
        },
    }
}

/** v2 wire storage round trips JSON; never aliases caller-owned records. */
export class FakeRecoveryData implements AccountDataPort<RecoveryEnvelope> {
    text: string | null = null
    writes = 0
    onWrite?: (value: RecoveryEnvelope) => Promise<void>

    get value(): RecoveryEnvelope | null {
        return this.text === null ? null : JSON.parse(this.text)
    }

    set value(value: RecoveryEnvelope | null) {
        this.text = value === null ? null : JSON.stringify(value)
    }

    async read() {
        return this.value
    }

    async write(value: RecoveryEnvelope) {
        this.writes++
        if (this.onWrite) await this.onWrite(structuredClone(value))
        else this.value = value
    }
}
