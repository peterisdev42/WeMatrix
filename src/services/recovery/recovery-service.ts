import { boundedString, validContext } from './context'
import { equalBytes, isKey, newParameters, randomBytes, requireKey, seal, unseal } from './crypto'
import { algorithm, bindingLimit, credentialBytes, decode, encode, parseEnvelope, sortBindings } from './envelope'
import { codeOf, fail, result } from './errors'
import type { BindingV1, Capability, ConfigState, EnvelopeV1, ErrorCode, OperationOptions, RecoveryDependencies, RecoveryService, TrustedContext, UnlockProof } from './types'

const busyAccounts = new Set<string>()
const invalidStates: Partial<Record<ErrorCode, ConfigState>> = {
    CORRUPT_DATA: 'corrupt',
    UNSUPPORTED_VERSION: 'unsupported-version',
    CONTEXT_MISMATCH: 'context-mismatch',
}

function active(snapshot: EnvelopeV1 | null): EnvelopeV1 {
    if (snapshot?.state !== 'active') fail('NOT_CONFIGURED')
    return snapshot
}

function selected(snapshot: EnvelopeV1, credentialId?: string): BindingV1 {
    if (credentialId === undefined) {
        if (snapshot.bindings.length !== 1) fail('INVALID_INPUT')
        return snapshot.bindings[0]!
    }
    credentialBytes(credentialId)
    const binding = snapshot.bindings.find((item) => item.credentialId === credentialId)
    if (!binding) fail('BINDING_NOT_FOUND')
    return binding
}

function same(left: EnvelopeV1 | null, right: EnvelopeV1 | null) {
    // The codec rebuilds both snapshots with a fixed field and binding order.
    return JSON.stringify(left) === JSON.stringify(right)
}

function copyKey(key: Uint8Array) {
    requireKey(key, 'INVALID_INPUT')
    return new Uint8Array(key)
}

class Operation {
    private readonly context: TrustedContext

    constructor(
        private readonly ports: RecoveryDependencies,
        private readonly signal?: AbortSignal,
    ) {
        this.context = ports.context
    }

    private assertSession() {
        try {
            this.ports.session.assertCurrent()
        } catch {
            fail('SESSION_CHANGED')
        }
    }

    check() {
        this.assertSession()
        if (this.signal?.aborted) fail('ABORTED')
    }

    private get webCrypto(): Crypto | undefined {
        const crypto = this.ports.crypto ?? globalThis.crypto
        return crypto?.subtle && typeof crypto.getRandomValues === 'function' ? crypto : undefined
    }

    private get crypto(): Crypto {
        const crypto = this.webCrypto
        if (!crypto) fail('UNSUPPORTED_ENVIRONMENT')
        return crypto
    }

    async capability(): Promise<Capability> {
        this.check()
        if (!this.webCrypto) return 'unsupported'
        try {
            return await this.ports.passkeys.probe()
        } finally {
            this.check()
        }
    }

    private async rawSnapshot() {
        try {
            return await this.ports.accountData.read()
        } catch {
            fail('READ_FAILED')
        }
    }

    async snapshot() {
        this.check()
        try {
            return parseEnvelope(await this.rawSnapshot(), this.context)
        } finally {
            this.check()
        }
    }

    async defaultKey() {
        this.check()
        try {
            const descriptor = await this.ports.matrix.currentDefaultKey()
            if (descriptor === null) return null
            if (!boundedString(descriptor.keyId)) fail('MATRIX_VALIDATION_FAILED')
            return descriptor.keyId
        } catch {
            fail('MATRIX_VALIDATION_FAILED')
        } finally {
            this.check()
        }
    }

    async currentKey(expected: string) {
        if ((await this.defaultKey()) !== expected) fail('STALE_SECRET_STORAGE_KEY')
    }

    async verify(keyId: string, key: Uint8Array) {
        this.check()
        const temporary = copyKey(key)
        let valid: boolean
        try {
            valid = await this.ports.matrix.verifyKey(keyId, temporary)
        } catch {
            fail('MATRIX_VALIDATION_FAILED')
        } finally {
            temporary.fill(0)
            this.check()
        }
        if (valid !== true) fail('INVALID_RECOVERY_KEY')
    }

    async handoff(keyId: string, key: Uint8Array) {
        this.check()
        const temporary = copyKey(key)
        try {
            await this.ports.matrix.acceptRecoveredKey(keyId, temporary)
        } catch {
            fail('MATRIX_HANDOFF_FAILED')
        } finally {
            temporary.fill(0)
            this.check()
        }
    }

    private async withPrf<T>(binding: Pick<BindingV1, 'credentialId' | 'prfSalt'>, action: (prf: Uint8Array) => Promise<T>) {
        this.check()
        let prf: Uint8Array | undefined
        try {
            try {
                prf = await this.ports.passkeys.evaluate({
                    context: this.context,
                    credentialId: binding.credentialId,
                    prfSalt: decode(binding.prfSalt, 32),
                    signal: this.signal,
                })
            } finally {
                this.check()
            }
            requireKey(prf, 'PRF_UNAVAILABLE')
            return await action(prf)
        } finally {
            if (prf instanceof Uint8Array) prf.fill(0)
        }
    }

    async decrypt(keyId: string, binding: BindingV1) {
        const crypto = this.crypto
        let key: Uint8Array | undefined
        try {
            key = await this.withPrf(binding, (prf) => unseal(crypto, this.context, keyId, binding, prf))
            this.check()
            return key
        } catch (error) {
            key?.fill(0)
            this.check()
            throw error
        }
    }

    async newBinding(keyId: string, key: Uint8Array, existing: BindingV1[]) {
        if ((await this.capability()) === 'unsupported') fail('UNSUPPORTED_ENVIRONMENT')
        this.check()
        let credentialId: string
        try {
            const created = await this.ports.passkeys.create({
                context: this.context,
                excludeIds: existing.map((item) => item.credentialId),
                signal: this.signal,
            })
            credentialId = created.credentialId
        } finally {
            this.check()
        }
        credentialBytes(credentialId, 'CREDENTIAL_UNAVAILABLE')
        if (existing.some((binding) => binding.credentialId === credentialId)) fail('DUPLICATE_CREDENTIAL')
        const parameters = newParameters(this.crypto, credentialId)
        let binding: BindingV1
        try {
            binding = await this.withPrf(parameters, (prf) => seal(this.crypto, this.context, keyId, parameters, prf, key))
        } finally {
            this.check()
        }
        const reopened = await this.decrypt(keyId, binding)
        try {
            if (!equalBytes(reopened, key)) fail('DECRYPT_FAILED')
            return binding
        } finally {
            reopened.fill(0)
        }
    }

    async ensureUnchanged(previous: EnvelopeV1 | null) {
        try {
            if (!same(previous, await this.snapshot())) fail('CONFLICT')
        } catch (error) {
            if (invalidStates[codeOf(error)]) fail('CONFLICT')
            throw error
        }
    }

    async save(previous: EnvelopeV1 | null, keyId: string, bindings: BindingV1[]) {
        const { userId, origin, rpId } = this.context
        const target: EnvelopeV1 = {
            version: 1,
            state: bindings.length ? 'active' : 'disabled',
            userId,
            origin,
            rpId,
            secretStorageKeyId: keyId,
            algorithm,
            revision: encode(randomBytes(this.crypto, 16)),
            bindings: sortBindings(bindings),
        }
        await this.ensureUnchanged(previous)
        await this.currentKey(keyId)
        this.check()
        let acknowledged = false
        try {
            await this.ports.accountData.write(target)
            acknowledged = true
        } catch {
            // A missing acknowledgement does not imply the server rejected the write.
        }

        let actual: EnvelopeV1 | null
        try {
            this.assertSession()
            actual = parseEnvelope(await this.rawSnapshot(), this.context)
            this.check()
        } catch {
            fail('WRITE_UNCERTAIN')
        }
        if (!same(actual, target)) {
            if (!same(actual, previous)) fail('CONFLICT')
            fail(acknowledged ? 'WRITE_UNCERTAIN' : 'WRITE_FAILED')
        }
        try {
            await this.currentKey(keyId)
        } catch (error) {
            if (codeOf(error) === 'STALE_SECRET_STORAGE_KEY') throw error
            fail('WRITE_UNCERTAIN')
        }
    }
}

export function createRecoveryService(dependencies: RecoveryDependencies): RecoveryService {
    const context = Object.freeze({ ...dependencies.context })
    const ports = { ...dependencies, context }

    function run<T>(options: OperationOptions, secure: boolean, operation: (op: Operation) => Promise<T>) {
        return result(async () => {
            if (!validContext(context)) fail('CONTEXT_MISMATCH')
            const op = new Operation(ports, options.signal)
            op.check()
            if (!secure) return operation(op)
            if (busyAccounts.has(context.userId)) fail('BUSY')
            busyAccounts.add(context.userId)
            try {
                return await operation(op)
            } finally {
                busyAccounts.delete(context.userId)
            }
        })
    }

    async function useOwned<T>(owned: Uint8Array, use: (key: Uint8Array) => Promise<T>) {
        try {
            return await use(owned)
        } finally {
            owned.fill(0)
        }
    }

    async function withProof<T>(op: Operation, proof: UnlockProof, removeId: string | undefined, use: (snapshot: EnvelopeV1, key: Uint8Array) => Promise<T>): Promise<T> {
        if (proof?.kind !== 'manual' && proof?.kind !== 'passkey') fail('INVALID_INPUT')
        const manual = proof.kind === 'manual' ? copyKey(proof.recoveryKey) : undefined
        try {
            const credentialId = proof.kind === 'passkey' ? proof.credentialId : undefined
            if (proof.kind === 'passkey') credentialBytes(credentialId)
            const before = active(await op.snapshot())
            await op.currentKey(before.secretStorageKeyId)
            if (removeId !== undefined) {
                selected(before, removeId)
                if (before.bindings.length === 1) fail('LAST_BINDING')
                if (credentialId === removeId) fail('INVALID_INPUT')
            } else if (before.bindings.length >= bindingLimit) {
                fail('BINDING_LIMIT')
            }
            const key = manual ?? (await op.decrypt(before.secretStorageKeyId, selected(before, credentialId)))
            return await useOwned(key, async () => {
                await op.verify(before.secretStorageKeyId, key)
                return use(before, key)
            })
        } finally {
            manual?.fill(0)
        }
    }

    return {
        isSupported: () => run({}, false, (op) => op.capability()),

        getStatus: (options = {}) =>
            run(options, false, async (op) => {
                const capability = await op.capability()
                const keyId = await op.defaultKey()
                const secretStorage = keyId === null ? 'absent' : 'present'
                let snapshot: EnvelopeV1 | null
                try {
                    snapshot = await op.snapshot()
                } catch (error) {
                    const configuration = invalidStates[codeOf(error)]
                    if (!configuration) throw error
                    return { capability, configuration, secretStorage, bindings: [] }
                }
                const configuration = !snapshot ? 'unconfigured' : snapshot.state === 'disabled' ? 'disabled' : snapshot.secretStorageKeyId === keyId ? 'enabled' : 'stale'
                const bindings = snapshot?.bindings.map(({ credentialId }) => ({ credentialId })) ?? []
                return { capability, configuration, secretStorage, bindings }
            }),

        setup: (input) =>
            run(input, true, async (op) => {
                // Copy caller-owned bytes before the first awaited port call.
                const key = isKey(input.recoveryKey) ? new Uint8Array(input.recoveryKey) : undefined
                try {
                    const keyId = await op.defaultKey()
                    if (keyId === null) fail('NO_SECRET_STORAGE_KEY')
                    requireKey(key, 'INVALID_INPUT')
                    await op.verify(keyId, key)
                    const before = await op.snapshot()
                    if (before?.state === 'active') fail('ALREADY_CONFIGURED')
                    const binding = await op.newBinding(keyId, key, [])
                    await op.save(before, keyId, [binding])
                    return { credentialId: binding.credentialId }
                } finally {
                    key?.fill(0)
                }
            }),

        recover: (input) =>
            run(input, true, async (op) => {
                const before = active(await op.snapshot())
                const keyId = before.secretStorageKeyId
                await op.currentKey(keyId)
                const key = await op.decrypt(keyId, selected(before, input.credentialId))
                return useOwned(key, async () => {
                    await op.verify(keyId, key)
                    await op.ensureUnchanged(before)
                    await op.currentKey(keyId)
                    await op.handoff(keyId, key)
                    return { keyId }
                })
            }),

        addPasskey: (input) =>
            run(input, true, (op) =>
                withProof(op, input.proof, undefined, async (before, key) => {
                    const binding = await op.newBinding(before.secretStorageKeyId, key, before.bindings)
                    await op.save(before, before.secretStorageKeyId, [...before.bindings, binding])
                    return { credentialId: binding.credentialId }
                }),
            ),

        removePasskey: (input) =>
            run(input, true, (op) => {
                const removeId = input.credentialId
                credentialBytes(removeId)
                return withProof(op, input.proof, removeId, async (before) => {
                    await op.save(
                        before,
                        before.secretStorageKeyId,
                        before.bindings.filter(({ credentialId }) => credentialId !== removeId),
                    )
                })
            }),

        disable: (input) =>
            run(input, true, async (op) => {
                // An existing tombstone is idempotent even when no default key remains.
                const inputKey = input.manualRecoveryKey
                const owned = isKey(inputKey) ? new Uint8Array(inputKey) : undefined
                try {
                    const before = await op.snapshot()
                    if (before?.state === 'disabled') return
                    const current = active(before)
                    await op.currentKey(current.secretStorageKeyId)
                    requireKey(owned, 'INVALID_INPUT')
                    await op.verify(current.secretStorageKeyId, owned)
                    await op.save(current, current.secretStorageKeyId, [])
                } finally {
                    owned?.fill(0)
                }
            }),
    }
}
