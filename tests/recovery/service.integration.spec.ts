import { webcrypto } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { createRecoveryService, RecoveryError } from '../../src/services/recovery'
import type { ErrorCode, RecoveryDependencies, Result, UnlockProof } from '../../src/services/recovery'
import { seal } from '../../src/services/recovery/crypto'
import { decode, encode } from '../../src/services/recovery/envelope'
import { barrier, exceptionText, FakeAccountData, FakeMatrix, FakeSession, fault, fixtureKey, HmacAuthenticator } from './fakes'
import { context, keyId, recoveryKey } from './fixtures'

const crypto = webcrypto as Crypto

function make(overrides: Partial<RecoveryDependencies> = {}) {
    const accountData = new FakeAccountData()
    const matrix = new FakeMatrix()
    const passkeys = new HmacAuthenticator(crypto)
    const session = new FakeSession()
    const deps = { context, accountData, matrix, passkeys, session, crypto, ...overrides }
    return { service: createRecoveryService(deps), accountData, matrix, passkeys, session, deps }
}

function unwrap<T>(result: Result<T>) {
    expect(result.ok ? 'OK' : result.error.code).toBe('OK')
    if (!result.ok) throw new Error(result.error.code)
    return result.value
}

function rejected(result: Result<unknown>, code: ErrorCode) {
    expect(result).toEqual({ ok: false, error: { code, retryable: expect.any(Boolean) } })
    expect(JSON.stringify(result)).not.toContain(exceptionText)
}

const manual = (): UnlockProof => ({ kind: 'manual', recoveryKey: fixtureKey() })
const passkey = (credentialId: string): UnlockProof => ({ kind: 'passkey', credentialId })

async function configured() {
    const env = make()
    const { credentialId } = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    return { ...env, credentialId }
}

async function twice() {
    const env = await configured()
    const { credentialId: secondId } = unwrap(await env.service.addPasskey({ proof: manual() }))
    return { ...env, secondId }
}

it('I01 uses the same setup for both accounts with an initialized default key', async () => {
    for (const userId of ['@new:example.test', '@existing:example.test']) {
        const env = make({ context: { ...context, userId } })
        unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
        expect(env.accountData.value?.userId).toBe(userId)
        expect([env.matrix.verifies, env.passkeys.creates, env.passkeys.evaluates, env.accountData.writes, env.matrix.handoffs]).toEqual([1, 1, 2, 1, 0])
    }
})

it('I02 leaves accounts without an initialized or valid 4S key untouched', async () => {
    const env = make()
    env.matrix.keyId = null
    rejected(await env.service.setup({ recoveryKey: fixtureKey() }), 'NO_SECRET_STORAGE_KEY')
    env.matrix.keyId = keyId
    rejected(await env.service.setup({ recoveryKey: undefined as unknown as Uint8Array }), 'INVALID_INPUT')
    rejected(await env.service.setup({ recoveryKey: new Uint8Array(32) }), 'INVALID_RECOVERY_KEY')
    expect([env.passkeys.creates, env.passkeys.evaluates, env.accountData.writes, env.matrix.handoffs]).toEqual([0, 0, 0, 0])
})

it('I03 independently evaluates the same credential twice before its first write', async () => {
    const env = make()
    env.accountData.onWrite = async (record) => {
        expect(env.passkeys.evaluates).toBe(2)
        env.accountData.value = record
    }
    const { credentialId } = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    expect(env.accountData.value?.bindings[0]?.credentialId).toBe(credentialId)
    expect(env.accountData.text).not.toContain(recoveryKey)
    expect(env.accountData.value?.state).toBe('active')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([1, 0])
})

it('I04 restores a fresh service using only persisted JSON and independent authenticator state', async () => {
    const original = await configured()
    const accountData = new FakeAccountData(original.accountData.text)
    const passkeys = new HmacAuthenticator(crypto, new Map(original.passkeys.credentials))
    const matrix = new FakeMatrix()
    const service = createRecoveryService({ ...original.deps, matrix, accountData, passkeys, session: new FakeSession() })
    expect(unwrap(await service.recover({}))).toEqual({ keyId })
    expect(matrix.lastHandoffValid).toBe(true)
    expect([accountData.writes, matrix.handoffs, original.matrix.handoffs]).toEqual([0, 1, 0])
})

it('I05 refuses different authentication material even under the same credential ID', async () => {
    const env = await configured()
    const replacement = new HmacAuthenticator(crypto)
    const { credentialId: otherId } = await replacement.create({ context, excludeIds: [] })
    const service = createRecoveryService({ ...env.deps, passkeys: replacement })
    rejected(await service.recover({ credentialId: otherId }), 'BINDING_NOT_FOUND')
    rejected(await service.recover({}), 'CREDENTIAL_UNAVAILABLE')
    replacement.credentials.set(env.credentialId, replacement.credentials.get(otherId)!)
    rejected(await service.recover({}), 'DECRYPT_FAILED')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([1, 0])
})

it('I06 accepts two credential proofs and independently hands off the same validated key', async () => {
    const env = await configured()
    const { credentialId: second } = unwrap(await env.service.addPasskey({ proof: passkey(env.credentialId) }))
    expect(second).not.toBe(env.credentialId)
    for (const credentialId of [env.credentialId, second]) {
        expect(unwrap(await env.service.recover({ credentialId }))).toEqual({ keyId })
        expect(env.matrix.lastHandoffValid).toBe(true)
    }
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([2, 2])
})

it('I07 preserves the original binding, rejects duplicate IDs and caps the list at eight', async () => {
    const env = await configured()
    const original = env.accountData.value!.bindings[0]
    env.passkeys.forcedId = env.credentialId
    rejected(await env.service.addPasskey({ proof: manual() }), 'DUPLICATE_CREDENTIAL')
    delete env.passkeys.forcedId
    let eighth = env.credentialId
    for (let i = 1; i < 8; i++) eighth = unwrap(await env.service.addPasskey({ proof: manual() })).credentialId
    rejected(await env.service.addPasskey({ proof: manual() }), 'BINDING_LIMIT')
    expect(env.accountData.value?.bindings).toHaveLength(8)
    expect(env.accountData.value?.bindings.find((binding) => binding.credentialId === env.credentialId)).toEqual(original)
    expect(unwrap(await env.service.recover({ credentialId: eighth }))).toEqual({ keyId })
    expect([env.passkeys.creates, env.accountData.writes, env.matrix.handoffs]).toEqual([9, 8, 1])
})

it('I08 requires proof from a retained credential or manual key and protects the final binding', async () => {
    const env = await twice()
    const retained = env.accountData.value?.bindings.find((item) => item.credentialId === env.secondId)
    rejected(await env.service.removePasskey({ credentialId: env.credentialId, proof: passkey(env.credentialId) }), 'INVALID_INPUT')
    rejected(await env.service.removePasskey({ credentialId: env.credentialId, proof: { kind: 'manual', recoveryKey: new Uint8Array(32) } }), 'INVALID_RECOVERY_KEY')
    rejected(await env.service.removePasskey({ credentialId: 'AA', proof: manual() }), 'BINDING_NOT_FOUND')
    expect(unwrap(await env.service.removePasskey({ credentialId: env.credentialId, proof: passkey(env.secondId) }))).toBeUndefined()
    expect(env.accountData.value?.bindings).toEqual([retained])
    rejected(await env.service.removePasskey({ credentialId: env.secondId, proof: manual() }), 'LAST_BINDING')
    expect(unwrap(await env.service.recover({}))).toEqual({ keyId })
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([3, 1])
})

it('I09 writes an empty tombstone only with a valid manual key and allows setup after rotation', async () => {
    const empty = make()
    rejected(await empty.service.disable({ manualRecoveryKey: fixtureKey() }), 'NOT_CONFIGURED')
    const env = await configured()
    const revision = env.accountData.value?.revision
    rejected(await env.service.disable({ manualRecoveryKey: new Uint8Array(32) }), 'INVALID_RECOVERY_KEY')
    rejected(await env.service.disable({ manualRecoveryKey: new Uint8Array(31) }), 'INVALID_INPUT')
    unwrap(await env.service.disable({ manualRecoveryKey: fixtureKey() }))
    const tombstone = env.accountData.value!
    expect(tombstone).toMatchObject({ state: 'disabled', bindings: [], secretStorageKeyId: keyId })
    expect(tombstone.revision).not.toBe(revision)
    rejected(await env.service.recover({}), 'NOT_CONFIGURED')
    env.matrix.keyId = null
    unwrap(await env.service.disable({ manualRecoveryKey: new Uint8Array(0) }))
    expect(env.accountData.value).toEqual(tombstone)
    env.matrix.keyId = 'rotated'
    unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    expect(env.accountData.value?.secretStorageKeyId).toBe('rotated')
    expect([empty.accountData.writes, env.accountData.writes, env.matrix.handoffs]).toEqual([0, 3, 0])
})

it('I10 refuses repeated setup and requires explicit selection with multiple bindings', async () => {
    const env = await twice()
    rejected(await env.service.setup({ recoveryKey: fixtureKey() }), 'ALREADY_CONFIGURED')
    rejected(await env.service.recover({}), 'INVALID_INPUT')
    rejected(await env.service.recover({ credentialId: 'AA=' }), 'INVALID_INPUT')
    rejected(await env.service.addPasskey({ proof: {} as UnlockProof }), 'INVALID_INPUT')
    expect([env.passkeys.creates, env.passkeys.evaluates, env.accountData.writes, env.matrix.handoffs]).toEqual([2, 4, 2, 0])
})

it('I11 propagates read errors and refuses to prompt or replace rejected records', async () => {
    const env = await configured()
    const initial = env.accountData.value!
    env.accountData.onRead = () => {
        throw fault()
    }
    rejected(await env.service.getStatus(), 'READ_FAILED')
    rejected(await env.service.setup({ recoveryKey: fixtureKey() }), 'READ_FAILED')
    delete env.accountData.onRead
    for (const [record, code] of [
        [{}, 'CORRUPT_DATA'],
        [{ version: 2 }, 'UNSUPPORTED_VERSION'],
        [{ ...initial, userId: '@different:example.test' }, 'CONTEXT_MISMATCH'],
        [{ ...initial, state: 'disabled', bindings: [], origin: 'https://another.test', rpId: 'another.test' }, 'CONTEXT_MISMATCH'],
    ] as const) {
        env.accountData.text = JSON.stringify(record)
        rejected(await env.service.setup({ recoveryKey: fixtureKey() }), code)
        rejected(await env.service.recover({}), code)
        expect(env.accountData.text).toBe(JSON.stringify(record))
    }
    expect([env.passkeys.creates, env.passkeys.evaluates, env.accountData.writes, env.matrix.handoffs]).toEqual([1, 2, 1, 0])
})

it('I12 refuses rotated or missing IDs and refuses an authentic ciphertext for the wrong Matrix key', async () => {
    const env = await configured()
    for (const current of ['rotated', null]) {
        env.matrix.keyId = current
        rejected(await env.service.recover({}), 'STALE_SECRET_STORAGE_KEY')
        rejected(await env.service.disable({ manualRecoveryKey: fixtureKey() }), 'STALE_SECRET_STORAGE_KEY')
    }
    expect(env.passkeys.evaluates).toBe(2)
    env.matrix.keyId = keyId
    const before = env.accountData.value!
    const binding = before.bindings[0]!
    const prf = await env.passkeys.evaluate({ context, credentialId: env.credentialId, prfSalt: decode(binding.prfSalt, 32) })
    try {
        const ciphertext = await seal(crypto, context, keyId, binding, prf, new Uint8Array(32))
        env.accountData.value = { ...before, bindings: [ciphertext] }
    } finally {
        prf.fill(0)
    }
    rejected(await env.service.recover({}), 'INVALID_RECOVERY_KEY')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([1, 0])
})

it('I13 leaves old bindings untouched after credential creation if PRF, repeat PRF or encryption fails', async () => {
    const env = await configured()
    const before = env.accountData.text
    env.passkeys.beforeEvaluate = () => {
        throw new RecoveryError('PRF_UNAVAILABLE')
    }
    rejected(await env.service.addPasskey({ proof: manual() }), 'PRF_UNAVAILABLE')
    delete env.passkeys.beforeEvaluate
    env.passkeys.onEvaluate = (prf) => {
        if (env.passkeys.evaluates === 5) prf[0] = prf[0]! ^ 1
    }
    rejected(await env.service.addPasskey({ proof: manual() }), 'DECRYPT_FAILED')
    delete env.passkeys.onEvaluate
    vi.spyOn(crypto.subtle, 'encrypt').mockRejectedValueOnce(fault())
    rejected(await env.service.addPasskey({ proof: manual() }), 'INTERNAL_ERROR')
    expect([env.accountData.text, env.passkeys.creates, env.accountData.writes, env.matrix.handoffs]).toEqual([before, 4, 1, 0])
})

it('I14 distinguishes failed writes, lost acknowledgements, uncertainty, late commits and competing readback', async () => {
    const env = make()
    const late = barrier()
    let pending: Promise<void> | undefined
    env.accountData.onWrite = async (record) => {
        pending = late.hold().then(() => {
            env.accountData.value = record
        })
        throw fault()
    }
    rejected(await env.service.setup({ recoveryKey: fixtureKey() }), 'WRITE_FAILED')
    expect(env.accountData.value).toBeNull()
    await late.entered
    late.leave()
    await pending
    expect(unwrap(await env.service.getStatus()).configuration).toBe('enabled')
    expect(env.accountData.writes).toBe(1)

    env.accountData.onWrite = async (record) => {
        env.accountData.value = record
        throw fault()
    }
    unwrap(await env.service.addPasskey({ proof: manual() }))
    expect(env.accountData.value?.bindings).toHaveLength(2)
    env.accountData.onWrite = async (record) => {
        env.accountData.value = record
        env.accountData.onRead = () => {
            throw fault()
        }
    }
    rejected(await env.service.disable({ manualRecoveryKey: fixtureKey() }), 'WRITE_UNCERTAIN')
    expect(env.accountData.value?.state).toBe('disabled')
    delete env.accountData.onRead

    env.accountData.onWrite = async () => {}
    rejected(await env.service.setup({ recoveryKey: fixtureKey() }), 'WRITE_UNCERTAIN')
    expect(env.accountData.value?.state).toBe('disabled')
    env.accountData.onWrite = async (record) => {
        env.accountData.value = { ...record, revision: encode(crypto.getRandomValues(new Uint8Array(16))) }
        throw fault()
    }
    rejected(await env.service.setup({ recoveryKey: fixtureKey() }), 'CONFLICT')
    expect(env.accountData.value?.state).toBe('active')
    env.accountData.onWrite = async () => {
        env.accountData.text = '{}'
    }
    rejected(await env.service.disable({ manualRecoveryKey: fixtureKey() }), 'WRITE_UNCERTAIN')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([6, 0])
})

it('I15 serializes same-account operations and detects external replacement without blocking another account', async () => {
    const env = await configured()
    const parallel = createRecoveryService(env.deps)
    const wait = barrier()
    env.passkeys.onCreate = wait.hold
    const adding = env.service.addPasskey({ proof: manual() })
    await wait.entered
    rejected(await env.service.removePasskey({ credentialId: env.credentialId, proof: manual() }), 'BUSY')
    rejected(await parallel.recover({}), 'BUSY')
    expect(unwrap(await parallel.getStatus()).configuration).toBe('enabled')
    const other = make({ context: { ...context, userId: '@independent:example.test' } })
    unwrap(await other.service.setup({ recoveryKey: fixtureKey() }))
    const external = { ...env.accountData.value!, revision: encode(crypto.getRandomValues(new Uint8Array(16))) }
    env.accountData.value = external
    wait.leave()
    rejected(await adding, 'CONFLICT')
    expect(env.accountData.value).toEqual(external)
    expect([env.accountData.writes, other.accountData.writes, env.matrix.handoffs]).toEqual([1, 1, 0])
    delete env.passkeys.onCreate

    const unordered = Object.fromEntries(Object.entries(external).reverse())
    env.matrix.onVerify = () => {
        env.accountData.text = JSON.stringify(unordered)
    }
    unwrap(await parallel.recover({}))
    expect(env.matrix.handoffs).toBe(1)
    env.matrix.onVerify = () => {
        env.accountData.text = '{}'
    }
    rejected(await env.service.recover({}), 'CONFLICT')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([1, 1])
})

it('I16 detects readback before reporting success while later replacement and rollback remain possible', async () => {
    const env = await configured()
    const previous = env.accountData.text
    const externalWrite = barrier()
    let pending: Promise<void> | undefined
    env.accountData.onWrite = async (record) => {
        env.accountData.value = record
        pending = externalWrite.hold().then(() => {
            env.accountData.text = previous
        })
    }
    unwrap(await env.service.disable({ manualRecoveryKey: fixtureKey() }))
    expect(unwrap(await env.service.getStatus()).configuration).toBe('disabled')
    externalWrite.leave()
    await pending
    expect(unwrap(await env.service.getStatus()).configuration).toBe('enabled')
    expect(unwrap(await env.service.recover({}))).toEqual({ keyId })
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([2, 1])
})

it('I17 U08 handles abort before work, during evaluation, before write and after write with cleanup', async () => {
    const early = make()
    const earlyController = new AbortController()
    earlyController.abort(fault())
    rejected(await early.service.setup({ recoveryKey: fixtureKey(), signal: earlyController.signal }), 'ABORTED')
    expect([early.matrix.descriptors, early.passkeys.creates, early.accountData.writes]).toEqual([0, 0, 0])

    const env = await configured()
    const wait = barrier()
    const during = new AbortController()
    let transferred: Uint8Array | undefined
    env.passkeys.onEvaluate = (bytes) => {
        transferred = bytes
        return wait.hold()
    }
    const attempt = env.service.recover({ signal: during.signal })
    await wait.entered
    during.abort(fault())
    wait.leave()
    rejected(await attempt, 'ABORTED')
    expect(transferred?.every((byte) => byte === 0)).toBe(true)
    delete env.passkeys.onEvaluate

    const before = new AbortController()
    env.matrix.onDefault = () => {
        if (env.matrix.descriptors === 5) before.abort()
    }
    rejected(await env.service.disable({ manualRecoveryKey: fixtureKey(), signal: before.signal }), 'ABORTED')
    expect(env.accountData.writes).toBe(1)
    delete env.matrix.onDefault

    const after = new AbortController()
    let readAtWrite = 0
    env.accountData.onWrite = async (record) => {
        readAtWrite = env.accountData.reads
        env.accountData.value = record
        after.abort()
    }
    rejected(await env.service.disable({ manualRecoveryKey: fixtureKey(), signal: after.signal }), 'WRITE_UNCERTAIN')
    expect(env.accountData.reads).toBe(readAtWrite + 1)
    expect(env.accountData.value?.state).toBe('disabled')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([2, 0])
})

it('I18 refuses a logged-out session before work, after a pending assertion and after write dispatch', async () => {
    const env = await configured()
    const wait = barrier()
    env.passkeys.beforeEvaluate = wait.hold
    const pending = env.service.recover({})
    await wait.entered
    env.session.current = false
    wait.leave()
    rejected(await pending, 'SESSION_CHANGED')
    rejected(await env.service.isSupported(), 'SESSION_CHANGED')
    expect(env.matrix.handoffs).toBe(0)

    const second = await configured()
    second.accountData.onWrite = async (record) => {
        second.accountData.value = record
        second.session.current = false
    }
    rejected(await second.service.disable({ manualRecoveryKey: fixtureKey() }), 'WRITE_UNCERTAIN')
    expect(second.accountData.value?.state).toBe('disabled')
    rejected(await second.service.recover({}), 'SESSION_CHANGED')
    expect([second.accountData.writes, second.matrix.handoffs]).toEqual([2, 0])
})

it('I19 maps Matrix read/verify/handoff exceptions and clears the handoff copy', async () => {
    const env = await configured()
    env.matrix.onDefault = () => {
        throw fault()
    }
    rejected(await env.service.recover({}), 'MATRIX_VALIDATION_FAILED')
    delete env.matrix.onDefault
    env.matrix.keyId = ''
    rejected(await env.service.getStatus(), 'MATRIX_VALIDATION_FAILED')
    env.matrix.keyId = keyId
    env.matrix.onVerify = () => {
        throw fault()
    }
    rejected(await env.service.recover({}), 'MATRIX_VALIDATION_FAILED')
    delete env.matrix.onVerify
    let handed: Uint8Array | undefined
    env.matrix.onHandoff = (bytes) => {
        handed = bytes
        throw fault()
    }
    rejected(await env.service.recover({}), 'MATRIX_HANDOFF_FAILED')
    expect(handed?.every((byte) => byte === 0)).toBe(true)
    expect([env.accountData.writes, env.matrix.handoffs, env.matrix.lastHandoffValid]).toEqual([1, 1, true])
})

it('I20 reports each configuration independently of capability and current key presence without prompting', async () => {
    const env = await configured()
    const active = env.accountData.value!
    const reads = [env.passkeys.creates, env.passkeys.evaluates, env.matrix.verifies, env.accountData.writes, env.matrix.handoffs]
    for (const capability of ['available', 'unsupported', 'unknown'] as const) {
        env.passkeys.capability = capability
        expect(unwrap(await env.service.isSupported())).toBe(capability)
        for (const current of [null, 'rotated', keyId]) {
            env.matrix.keyId = current
            for (const [raw, configuration, bindings] of [
                [null, 'unconfigured', []],
                [active, current === keyId ? 'enabled' : 'stale', [{ credentialId: env.credentialId }]],
                [{ ...active, state: 'disabled', bindings: [] }, 'disabled', []],
                [{}, 'corrupt', []],
                [{ version: 2 }, 'unsupported-version', []],
                [{ ...active, userId: '@other:example.test' }, 'context-mismatch', []],
            ] as const) {
                env.accountData.text = raw === null ? null : JSON.stringify(raw)
                expect(unwrap(await env.service.getStatus())).toEqual({ configuration, capability, secretStorage: current === null ? 'absent' : 'present', bindings })
            }
        }
    }
    expect([env.passkeys.creates, env.passkeys.evaluates, env.matrix.verifies, env.accountData.writes, env.matrix.handoffs]).toEqual(reads)
})

it('I21 U08 keeps secrets out of results and persisted format, clears temporary copies and preserves caller input', async () => {
    const env = make()
    const original = fixtureKey()
    const portCopies: Uint8Array[] = []
    const sensitive = [recoveryKey, exceptionText]
    env.matrix.onVerify = (bytes) => {
        portCopies.push(bytes)
    }
    env.matrix.onHandoff = (bytes) => {
        portCopies.push(bytes)
    }
    env.passkeys.onEvaluate = (bytes) => {
        portCopies.push(bytes)
        sensitive.push(encode(bytes))
    }
    const encrypt = vi.spyOn(crypto.subtle, 'encrypt')
    const decrypt = vi.spyOn(crypto.subtle, 'decrypt')
    const exportKey = vi.spyOn(crypto.subtle, 'exportKey')
    const created = await env.service.setup({ recoveryKey: original })
    const status = await env.service.getStatus()
    const recovered = await env.service.recover({})
    expect(unwrap(recovered)).toEqual({ keyId })
    expect(original).toEqual(fixtureKey())
    expect(portCopies).toHaveLength(6)
    expect(portCopies.every((bytes) => bytes.every((byte) => byte === 0))).toBe(true)
    const encryptBytes = encrypt.mock.calls[0]![2] as Uint8Array
    expect(encryptBytes.every((byte) => byte === 0)).toBe(true)
    for (const outcome of decrypt.mock.results) {
        const bytes = new Uint8Array((await outcome.value) as ArrayBuffer)
        expect(bytes.every((byte) => byte === 0)).toBe(true)
    }
    expect(exportKey).not.toHaveBeenCalled()
    const results = JSON.stringify([env.accountData.text, created, status, recovered])
    expect(sensitive.every((secret) => !results.includes(secret))).toBe(true)
    expect(results).not.toMatch(/recoveryKey|authenticatorData|clientDataJSON|private-exception-fixture|accessToken/)
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([1, 1])
})

it('I22 rechecks default key during add, remove and disable, including a rotation after acknowledged write', async () => {
    const env = await twice()
    const initial = env.accountData.text
    for (const action of [() => env.service.addPasskey({ proof: manual() }), () => env.service.removePasskey({ credentialId: env.secondId, proof: manual() }), () => env.service.disable({ manualRecoveryKey: fixtureKey() })]) {
        const readAtStart = env.accountData.reads
        env.accountData.onRead = () => {
            if (env.accountData.reads === readAtStart + 2) env.matrix.keyId = 'rotated'
        }
        rejected(await action(), 'STALE_SECRET_STORAGE_KEY')
        expect(env.accountData.text).toBe(initial)
        env.matrix.keyId = keyId
    }
    expect(env.accountData.writes).toBe(2)
    delete env.accountData.onRead
    env.accountData.onWrite = async (record) => {
        env.accountData.value = record
        env.matrix.keyId = 'rotated'
    }
    rejected(await env.service.addPasskey({ proof: manual() }), 'STALE_SECRET_STORAGE_KEY')
    expect(unwrap(await env.service.getStatus()).configuration).toBe('stale')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([3, 0])
})

it('I23 demonstrates that a retained old ciphertext can still be opened by its removed credential', async () => {
    const env = await twice()
    const copy = env.accountData.text
    unwrap(await env.service.removePasskey({ credentialId: env.credentialId, proof: manual() }))
    rejected(await env.service.recover({ credentialId: env.credentialId }), 'BINDING_NOT_FOUND')
    const restored = new FakeAccountData(copy)
    const historical = createRecoveryService({ ...env.deps, accountData: restored })
    expect(unwrap(await historical.recover({ credentialId: env.credentialId }))).toEqual({ keyId })
    expect([env.accountData.writes, restored.writes, env.matrix.handoffs]).toEqual([3, 0, 1])
})

it('U08 isolates a caller buffer immediately and clears Matrix/PRF buffers across cancellation and crypto rejection', async () => {
    const env = make()
    const wait = barrier()
    env.matrix.onDefault = wait.hold
    const caller = fixtureKey()
    const pending = env.service.setup({ recoveryKey: caller })
    await wait.entered
    caller.fill(0)
    wait.leave()
    unwrap(await pending)
    expect(caller.every((byte) => byte === 0)).toBe(true)
    delete env.matrix.onDefault
    const cancelled = new AbortController()
    const hold = barrier()
    let checked: Uint8Array | undefined
    env.matrix.onVerify = (bytes) => {
        checked = bytes
        return hold.hold()
    }
    const verifying = env.service.recover({ signal: cancelled.signal })
    await hold.entered
    cancelled.abort()
    hold.leave()
    rejected(await verifying, 'ABORTED')
    expect(checked?.every((byte) => byte === 0)).toBe(true)
    delete env.matrix.onVerify
    let prf: Uint8Array | undefined
    env.passkeys.onEvaluate = (bytes) => {
        prf = bytes
    }
    vi.spyOn(crypto.subtle, 'encrypt').mockRejectedValueOnce(fault())
    rejected(await env.service.addPasskey({ proof: manual() }), 'INTERNAL_ERROR')
    expect(prf?.every((byte) => byte === 0)).toBe(true)
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([1, 0])
})

it('U12 and I20 preserve read-only status and refuse cryptographic actions when Web Crypto is unavailable', async () => {
    const env = await configured()
    vi.stubGlobal('crypto', undefined)
    const service = createRecoveryService({ ...env.deps, crypto: undefined })
    expect(unwrap(await service.isSupported())).toBe('unsupported')
    expect(unwrap(await service.getStatus()).configuration).toBe('enabled')
    rejected(await service.recover({}), 'UNSUPPORTED_ENVIRONMENT')
    rejected(await service.disable({ manualRecoveryKey: fixtureKey() }), 'UNSUPPORTED_ENVIRONMENT')
    expect([env.passkeys.evaluates, env.accountData.writes, env.matrix.handoffs]).toEqual([2, 1, 0])
    const invalidContext = createRecoveryService({ ...env.deps, context: { ...context, eventType: 'm.recovery' } })
    rejected(await invalidContext.getStatus(), 'CONTEXT_MISMATCH')
})

it('I17 clears authenticated plaintext when cancelled at the Web Crypto boundary and does not undo an issued handoff', async () => {
    const env = await configured()
    const controller = new AbortController()
    const realDecrypt = crypto.subtle.decrypt.bind(crypto.subtle)
    let plaintext: Uint8Array | undefined
    vi.spyOn(crypto.subtle, 'decrypt').mockImplementationOnce(async (...args) => {
        const result = await realDecrypt(...args)
        plaintext = new Uint8Array(result)
        controller.abort()
        return result
    })
    rejected(await env.service.recover({ signal: controller.signal }), 'ABORTED')
    expect(plaintext?.every((byte) => byte === 0)).toBe(true)
    expect(env.matrix.handoffs).toBe(0)
    const issued = new AbortController()
    env.matrix.onHandoff = () => {
        issued.abort()
    }
    rejected(await env.service.recover({ signal: issued.signal }), 'ABORTED')
    expect([env.accountData.writes, env.matrix.handoffs, env.matrix.lastHandoffValid]).toEqual([1, 1, true])
})

it('I14 reports uncertainty when checking the default key after matching readback fails', async () => {
    const env = await configured()
    env.accountData.onWrite = async (record) => {
        env.accountData.value = record
        env.matrix.onDefault = () => {
            throw fault()
        }
    }
    rejected(await env.service.disable({ manualRecoveryKey: fixtureKey() }), 'WRITE_UNCERTAIN')
    expect(env.accountData.value?.state).toBe('disabled')
    expect([env.accountData.writes, env.matrix.handoffs]).toEqual([2, 0])
})
