import { boundedString, canonicalRpId, validContext } from './context'
import { equalBytes, isKey, newParameters, randomBytes, requireKey, seal, unseal } from './crypto'
import { algorithm, bindingLimit, credentialBytes, decode, encode, isV2Binding, parseEnvelope, parseRecoveryEnvelope, sortBindings } from './envelope'
import { codeOf, fail, result } from './errors'
import { discoverRpIds, rpCandidates } from './rp-discovery'
import type { AccountDataPort, BindingV1, BindingV2, Capability, ConfigState, ErrorCode, OperationOptions, RecoveryDependencies, RecoveryEnvelope, RecoveryService, RecoveryServiceV2, RecoveryV2Dependencies, RpCandidate, TrustedContext, UnlockProof } from './types'

type Binding = BindingV1 | BindingV2
type InternalDependencies = Omit<RecoveryDependencies, 'accountData'> & { accountData: AccountDataPort<RecoveryEnvelope>; v2?: Pick<RecoveryV2Dependencies, 'discovery' | 'policy'> }

const busyAccounts = new Set<string>()
const invalidStates: Partial<Record<ErrorCode, ConfigState>> = {
    CORRUPT_DATA: 'corrupt',
    UNSUPPORTED_VERSION: 'unsupported-version',
    CONTEXT_MISMATCH: 'context-mismatch',
}

function active(snapshot: RecoveryEnvelope | null): RecoveryEnvelope {
    if (snapshot?.state !== 'active') fail('NOT_CONFIGURED')
    return snapshot
}

function selected(snapshot: RecoveryEnvelope, credentialId?: string): Binding {
    if (credentialId === undefined) {
        if (snapshot.bindings.length !== 1) fail('INVALID_INPUT')
        return snapshot.bindings[0]!
    }
    credentialBytes(credentialId)
    const binding = snapshot.bindings.find((item) => item.credentialId === credentialId)
    if (!binding) fail('BINDING_NOT_FOUND')
    return binding
}

function same(left: RecoveryEnvelope | null, right: RecoveryEnvelope | null) {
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
        private readonly ports: InternalDependencies,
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

    private parse(value: unknown) {
        return this.ports.v2 ? parseRecoveryEnvelope(value, this.context) : parseEnvelope(value, this.context)
    }

    async candidates(): Promise<RpCandidate[]> {
        this.check()
        const config = this.ports.v2
        if (!config) fail('UNSUPPORTED_ENVIRONMENT')
        try {
            return await discoverRpIds(this.context, config.discovery, config.policy, this.signal)
        } finally {
            this.check()
        }
    }

    private bindingContext(rpId: string): TrustedContext {
        if (!canonicalRpId(rpId) || !this.ports.v2 || !rpCandidates(this.context, this.ports.v2.policy).some((item) => item.rpId === rpId)) fail('RP_ID_UNAVAILABLE')
        return { ...this.context, rpId, protocol: 2 }
    }

    async snapshot() {
        this.check()
        try {
            return this.parse(await this.rawSnapshot())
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

    private async withPrf<T>(binding: Pick<BindingV1, 'credentialId' | 'prfSalt'>, action: (prf: Uint8Array) => Promise<T>, context = this.context) {
        this.check()
        let prf: Uint8Array | undefined
        try {
            try {
                prf = await this.ports.passkeys.evaluate({
                    context,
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

    async decrypt(keyId: string, binding: Binding) {
        const crypto = this.crypto
        let key: Uint8Array | undefined
        try {
            const context = isV2Binding(binding) ? this.bindingContext(binding.rpId) : this.context
            key = await this.withPrf(binding, (prf) => unseal(crypto, context, keyId, binding, prf, isV2Binding(binding) ? 2 : 1), context)
            this.check()
            return key
        } catch (error) {
            key?.fill(0)
            this.check()
            throw error
        }
    }

    async newBinding(keyId: string, key: Uint8Array, existing: Binding[], targetRpId?: string): Promise<Binding> {
        let context = this.context
        if (this.ports.v2) {
            const rpId = targetRpId ?? this.context.rpId
            context = this.bindingContext(rpId)
            if (rpId !== this.context.rpId) {
                const target = (await this.candidates()).find((item) => item.rpId === rpId)
                if (target?.access !== 'direct' && target?.access !== 'authorized') fail('RP_ID_UNAVAILABLE')
            }
        } else if (targetRpId !== undefined) fail('INVALID_INPUT')
        if ((await this.capability()) === 'unsupported') fail('UNSUPPORTED_ENVIRONMENT')
        this.check()
        let credentialId: string
        try {
            const created = await this.ports.passkeys.create({
                context,
                excludeIds: existing.filter((item) => (isV2Binding(item) ? item.rpId : this.context.rpId) === context.rpId).map((item) => item.credentialId),
                signal: this.signal,
            })
            credentialId = created.credentialId
        } finally {
            this.check()
        }
        credentialBytes(credentialId, 'CREDENTIAL_UNAVAILABLE')
        if (existing.some((binding) => binding.credentialId === credentialId)) fail('DUPLICATE_CREDENTIAL')
        const parameters = newParameters(this.crypto, credentialId)
        let binding: Binding
        try {
            const sealed = await this.withPrf(parameters, (prf) => seal(this.crypto, context, keyId, parameters, prf, key, this.ports.v2 ? 2 : 1), context)
            binding = this.ports.v2 ? { ...sealed, rpId: context.rpId } : sealed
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

    async ensureUnchanged(previous: RecoveryEnvelope | null) {
        try {
            if (!same(previous, await this.snapshot())) fail('CONFLICT')
        } catch (error) {
            if (invalidStates[codeOf(error)]) fail('CONFLICT')
            throw error
        }
    }

    async save(previous: RecoveryEnvelope | null, keyId: string, bindings: Binding[]) {
        const { userId, origin, rpId } = this.context
        const common = { state: bindings.length ? 'active' : 'disabled', userId, secretStorageKeyId: keyId, algorithm, revision: encode(randomBytes(this.crypto, 16)) } as const
        let target: RecoveryEnvelope
        if (this.ports.v2 && bindings.every(isV2Binding)) {
            target = { version: 2, ...common, bindings: sortBindings(bindings) }
        } else {
            if (bindings.some(isV2Binding)) fail('LEGACY_MIGRATION_REQUIRED')
            target = { version: 1, state: common.state, userId, origin, rpId, secretStorageKeyId: keyId, algorithm, revision: common.revision, bindings: sortBindings(bindings) }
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

        let actual: RecoveryEnvelope | null
        try {
            this.assertSession()
            actual = this.parse(await this.rawSnapshot())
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

function createService(dependencies: InternalDependencies): RecoveryServiceV2 {
    const { userId, origin, rpId, eventType } = dependencies.context
    const context = Object.freeze({ userId, origin, rpId, eventType })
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

    async function withProof<T>(op: Operation, proof: UnlockProof, removeId: string | undefined, use: (snapshot: RecoveryEnvelope, key: Uint8Array) => Promise<T>): Promise<T> {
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
            } else {
                if (dependencies.v2 && before.version === 1) fail('LEGACY_MIGRATION_REQUIRED')
                if (before.bindings.length >= bindingLimit) fail('BINDING_LIMIT')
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

        discoverRpIds: (options = {}) => run(options, false, (op) => op.candidates()),

        getStatus: (options = {}) =>
            run(options, false, async (op) => {
                const capability = await op.capability()
                const keyId = await op.defaultKey()
                const secretStorage = keyId === null ? 'absent' : 'present'
                let snapshot: RecoveryEnvelope | null
                try {
                    snapshot = await op.snapshot()
                } catch (error) {
                    const configuration = invalidStates[codeOf(error)]
                    if (!configuration) throw error
                    return { capability, configuration, secretStorage, bindings: [] }
                }
                const configuration = !snapshot ? 'unconfigured' : snapshot.state === 'disabled' ? 'disabled' : snapshot.secretStorageKeyId === keyId ? 'enabled' : 'stale'
                const bindings = snapshot?.bindings.map((binding) => (dependencies.v2 ? { credentialId: binding.credentialId, rpId: isV2Binding(binding) ? binding.rpId : context.rpId } : { credentialId: binding.credentialId })) ?? []
                return { capability, configuration, secretStorage, bindings, ...(dependencies.v2 && snapshot ? { version: snapshot.version } : {}) }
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
                    const binding = await op.newBinding(keyId, key, [], input.rpId)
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
                    const binding = await op.newBinding(before.secretStorageKeyId, key, before.bindings, input.rpId)
                    await op.save(before, before.secretStorageKeyId, [...before.bindings, binding])
                    return { credentialId: binding.credentialId }
                }),
            ),

        migratePasskey: (input) =>
            run(input, true, async (op) => {
                if (!dependencies.v2) fail('UNSUPPORTED_ENVIRONMENT')
                credentialBytes(input.credentialId)
                if (!canonicalRpId(input.targetRpId) || (input.retainOld !== undefined && typeof input.retainOld !== 'boolean') || (input.replaceLegacy !== undefined && typeof input.replaceLegacy !== 'boolean')) fail('INVALID_INPUT')
                const proof = input.proof
                if (proof?.kind !== 'manual' && proof?.kind !== 'passkey') fail('INVALID_INPUT')
                if (proof.kind === 'passkey') credentialBytes(proof.credentialId)
                const manual = proof.kind === 'manual' ? copyKey(proof.recoveryKey) : undefined
                try {
                    const before = active(await op.snapshot())
                    const source = selected(before, input.credentialId)
                    const oldRp = isV2Binding(source) ? source.rpId : context.rpId
                    if (before.version === 2 && oldRp === input.targetRpId) fail('INVALID_INPUT')
                    if (before.version === 1 && (input.retainOld || (before.bindings.length > 1 && input.replaceLegacy !== true))) fail('LEGACY_MIGRATION_REQUIRED')
                    if (input.retainOld && before.bindings.length >= bindingLimit) fail('BINDING_LIMIT')
                    const keyId = before.secretStorageKeyId
                    await op.currentKey(keyId)
                    const key = manual ?? (await op.decrypt(keyId, selected(before, proof.kind === 'passkey' ? proof.credentialId : undefined)))
                    return await useOwned(key, async () => {
                        await op.verify(keyId, key)
                        const binding = await op.newBinding(keyId, key, before.bindings, input.targetRpId)
                        const kept = before.version === 1 ? [] : before.bindings.filter((item) => input.retainOld || item.credentialId !== source.credentialId)
                        await op.save(before, keyId, [...kept, binding])
                        return { credentialId: binding.credentialId }
                    })
                } finally {
                    manual?.fill(0)
                }
            }),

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

/** Frozen v1 behavior for existing callers and historical regression tests. */
export function createRecoveryService(dependencies: RecoveryDependencies): RecoveryService {
    const { accountData } = dependencies
    return createService({
        ...dependencies,
        accountData: {
            read: () => accountData.read(),
            write: (envelope) => {
                if (envelope.version !== 1) fail('UNSUPPORTED_VERSION')
                return accountData.write(envelope)
            },
        },
    })
}

/** Preferred entry for new integration; supports legacy read and explicit v2 migration. */
export function createRecoveryServiceV2(dependencies: RecoveryV2Dependencies): RecoveryServiceV2 {
    return createService({ ...dependencies, v2: { discovery: dependencies.discovery, policy: Object.freeze({ ...dependencies.policy }) } })
}
