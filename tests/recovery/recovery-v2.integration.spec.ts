import { webcrypto } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { createRecoveryService, createRecoveryServiceV2 } from '../../src/services/recovery'
import type { RecoveryV2Dependencies, Result, RpDiscoveryPort, UnlockProof } from '../../src/services/recovery'
import { FakeAccountData, FakeMatrix, FakeRecoveryData, FakeSession, fixtureKey, HmacAuthenticator } from './fakes'
import { context as legacyContext, keyId, recoveryKey } from './fixtures'

const crypto = webcrypto as Crypto
const context = { ...legacyContext, origin: 'https://chat.wematrix.test', rpId: 'chat.wematrix.test' }
const home = 'example.test'
const manual = (): UnlockProof => ({ kind: 'manual', recoveryKey: fixtureKey() })
const proof = (credentialId: string): UnlockProof => ({ kind: 'passkey', credentialId })

function unwrap<T>(result: Result<T>) {
    if (!result.ok) throw new Error(result.error.code)
    return result.value
}

function make(overrides: Partial<RecoveryV2Dependencies> = {}) {
    const accountData = new FakeRecoveryData()
    const matrix = new FakeMatrix()
    const passkeys = new HmacAuthenticator(crypto)
    const session = new FakeSession()
    const discovery = {
        capability: vi.fn<RpDiscoveryPort['capability']>().mockResolvedValue('available'),
        authorization: vi.fn<RpDiscoveryPort['authorization']>().mockResolvedValue('authorized'),
    }
    const deps = { context, accountData, matrix, passkeys, session, discovery, crypto, ...overrides }
    return { service: createRecoveryServiceV2(deps), accountData, matrix, passkeys, session, discovery, deps }
}

it('V201 discovers only trusted account/client domains without credential prompts', async () => {
    const env = make({ policy: { clientParentRpId: 'wematrix.test', homeserverParentRpId: 'unrelated.test' } })
    expect(unwrap(await env.service.discoverRpIds())).toEqual([
        { rpId: context.rpId, kind: 'client', access: 'direct' },
        { rpId: home, kind: 'homeserver', access: 'authorized' },
        { rpId: 'wematrix.test', kind: 'advanced', access: 'direct' },
    ])
    expect(env.discovery.authorization).toHaveBeenCalledWith(home, context.origin, undefined)
    expect(env.passkeys.creates).toBe(0)
    env.discovery.capability.mockResolvedValue('unsupported')
    expect(unwrap(await env.service.discoverRpIds())[1]?.access).toBe('unsupported')
    env.discovery.capability.mockResolvedValue('unknown')
    expect(unwrap(await env.service.discoverRpIds())[1]?.access).toBe('unknown')
})

it('V202 stores portable v2 ciphertext and restores on another authorized origin', async () => {
    const env = make()
    const created = unwrap(await env.service.setup({ recoveryKey: fixtureKey(), rpId: home }))
    expect(env.accountData.value).toMatchObject({ version: 2, bindings: [{ rpId: home, credentialId: created.credentialId }] })
    expect(env.accountData.value).not.toHaveProperty('origin')
    expect(env.accountData.text).not.toContain(recoveryKey)
    const other = { ...context, origin: 'https://other.example.test', rpId: 'other.example.test' }
    const matrix = new FakeMatrix()
    const service = createRecoveryServiceV2({ ...env.deps, context: other, matrix, session: new FakeSession() })
    expect(unwrap(await service.recover({}))).toEqual({ keyId })
    expect(matrix.lastHandoffValid).toBe(true)
    expect(unwrap(await service.getStatus())).toMatchObject({ version: 2, configuration: 'enabled', bindings: [{ rpId: home }] })
})

it('V203 keeps different RP IDs in the same envelope and recovers each binding', async () => {
    const env = make()
    const first = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    const second = unwrap(await env.service.addPasskey({ proof: proof(first.credentialId), rpId: home }))
    expect(unwrap(await env.service.getStatus()).bindings).toEqual(
        expect.arrayContaining([
            { credentialId: first.credentialId, rpId: context.rpId },
            { credentialId: second.credentialId, rpId: home },
        ]),
    )
    expect(await env.service.recover({})).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } })
    unwrap(await env.service.recover(first))
    unwrap(await env.service.recover(second))
    unwrap(await env.service.removePasskey({ ...first, proof: proof(second.credentialId) }))
    expect(unwrap(await env.service.getStatus()).bindings).toEqual([{ ...second, rpId: home }])
})

it('V204 migrates in one confirmed write and optionally retains an old binding', async () => {
    const env = make()
    const first = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    const second = unwrap(await env.service.migratePasskey({ ...first, targetRpId: home, proof: proof(first.credentialId) }))
    expect(env.accountData.writes).toBe(2)
    expect(unwrap(await env.service.getStatus()).bindings).toEqual([{ ...second, rpId: home }])
    unwrap(await env.service.recover(second))
    const third = unwrap(await env.service.migratePasskey({ ...second, targetRpId: context.rpId, proof: manual(), retainOld: true }))
    expect(unwrap(await env.service.getStatus()).bindings).toEqual(
        expect.arrayContaining([
            { ...second, rpId: home },
            { ...third, rpId: context.rpId },
        ]),
    )
    unwrap(await env.service.recover(third))
    unwrap(await env.service.recover(second))
})

it('V205 failed target discovery, creation or decryption does not overwrite the old envelope', async () => {
    const env = make()
    const first = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    const before = env.accountData.text
    env.discovery.authorization.mockResolvedValue('denied')
    expect(await env.service.migratePasskey({ ...first, targetRpId: home, proof: manual() })).toMatchObject({ ok: false, error: { code: 'RP_ID_UNAVAILABLE' } })
    expect(env.accountData.text).toBe(before)
    env.discovery.authorization.mockResolvedValue('authorized')
    env.passkeys.onCreate = () => {
        throw new Error('test failure')
    }
    expect(await env.service.migratePasskey({ ...first, targetRpId: home, proof: manual() })).toMatchObject({ ok: false })
    expect(env.accountData.text).toBe(before)
    env.passkeys.onCreate = undefined
    env.passkeys.onEvaluate = (output) => {
        output.fill(env.passkeys.evaluates % 2)
    }
    expect(await env.service.migratePasskey({ ...first, targetRpId: home, proof: manual() })).toMatchObject({ ok: false, error: { code: 'DECRYPT_FAILED' } })
    expect(env.accountData.text).toBe(before)
})

it('V206 rejects unrelated RP before prompting and permits manual migration when old credential is missing', async () => {
    const env = make()
    expect(await env.service.setup({ recoveryKey: fixtureKey(), rpId: 'unrelated.test' })).toMatchObject({ ok: false, error: { code: 'RP_ID_UNAVAILABLE' } })
    expect(env.passkeys.creates).toBe(0)
    const first = unwrap(await env.service.setup({ recoveryKey: fixtureKey(), rpId: home }))
    env.passkeys.credentials.delete(first.credentialId)
    expect(await env.service.recover(first)).toMatchObject({ ok: false, error: { code: 'CREDENTIAL_UNAVAILABLE' } })
    const second = unwrap(await env.service.migratePasskey({ ...first, targetRpId: context.rpId, proof: manual() }))
    unwrap(await env.service.recover(second))
})

it('V207 reads v1 only in original context and upgrades explicitly without changing the 4S key', async () => {
    const env = make({ context: legacyContext })
    const legacyData = new FakeAccountData()
    const legacy = createRecoveryService({ ...env.deps, accountData: legacyData })
    const first = unwrap(await legacy.setup({ recoveryKey: fixtureKey() }))
    env.accountData.text = legacyData.text
    expect(unwrap(await env.service.getStatus()).version).toBe(1)
    unwrap(await env.service.recover(first))
    expect(await env.service.addPasskey({ proof: manual(), rpId: home })).toMatchObject({ ok: false, error: { code: 'LEGACY_MIGRATION_REQUIRED' } })
    expect(await env.service.migratePasskey({ ...first, targetRpId: home, proof: manual(), retainOld: true })).toMatchObject({ ok: false, error: { code: 'LEGACY_MIGRATION_REQUIRED' } })
    const next = unwrap(await env.service.migratePasskey({ ...first, targetRpId: home, proof: manual() }))
    expect(unwrap(await env.service.getStatus()).version).toBe(2)
    unwrap(await env.service.recover(next))
})

it('V208 protects account and RP binding against tampering and supports opt-out', async () => {
    const env = make()
    const first = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    const original = env.accountData.text
    const value = env.accountData.value
    if (value?.version !== 2) throw new Error('expected v2')
    value.bindings[0]!.rpId = home
    env.accountData.value = value
    expect(await env.service.recover(first)).toMatchObject({ ok: false, error: { code: 'DECRYPT_FAILED' } })
    value.userId = '@mallory:example.test'
    env.accountData.value = value
    expect(unwrap(await env.service.getStatus()).configuration).toBe('context-mismatch')
    env.accountData.text = original
    unwrap(await env.service.disable({ manualRecoveryKey: fixtureKey() }))
    expect(unwrap(await env.service.getStatus())).toMatchObject({ version: 2, configuration: 'disabled', bindings: [] })
})

it('V209 cancellation, invalid proof, same RP and write uncertainty do not report migration success', async () => {
    const env = make()
    const first = unwrap(await env.service.setup({ recoveryKey: fixtureKey() }))
    const previous = env.accountData.text
    const target = { ...first, targetRpId: home, proof: manual() }
    expect(await env.service.migratePasskey({ ...target, targetRpId: context.rpId })).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } })
    expect(await env.service.migratePasskey({ ...target, proof: { kind: 'manual', recoveryKey: new Uint8Array(32) } })).toMatchObject({ ok: false, error: { code: 'INVALID_RECOVERY_KEY' } })
    const controller = new AbortController()
    controller.abort()
    expect(await env.service.migratePasskey({ ...target, signal: controller.signal })).toMatchObject({ ok: false, error: { code: 'ABORTED' } })
    env.accountData.onWrite = async () => undefined
    expect(await env.service.migratePasskey(target)).toMatchObject({ ok: false, error: { code: 'WRITE_UNCERTAIN' } })
    expect(env.accountData.text).toBe(previous)
})
