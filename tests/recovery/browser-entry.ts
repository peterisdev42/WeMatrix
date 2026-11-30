import { createBrowserPasskeyPort, createBrowserRpDiscoveryPort, createRecoveryService, createRecoveryServiceV2 } from '../../src/services/recovery'
import { FakeAccountData, FakeMatrix, FakeRecoveryData, FakeSession, fixtureKey } from './fakes'
import { context } from './fixtures'

const port = createBrowserPasskeyPort()

export function newHarness(persisted: string | null = null) {
    const accountData = new FakeAccountData(persisted)
    const matrix = new FakeMatrix()
    const service = createRecoveryService({ context, accountData, matrix, passkeys: port, session: new FakeSession() })
    return {
        setup: (signal?: AbortSignal) => service.setup({ recoveryKey: fixtureKey(), signal }),
        recover: (credentialId?: string, signal?: AbortSignal) => service.recover({ credentialId, signal }),
        add: () => service.addPasskey({ proof: { kind: 'manual', recoveryKey: fixtureKey() } }),
        status: () => service.getStatus(),
        inspect: () => ({
            persisted: accountData.text,
            writes: accountData.writes,
            handoffs: matrix.handoffs,
            lastHandoffValid: matrix.lastHandoffValid,
        }),
    }
}

export async function compareNativePrfSalts() {
    const { credentialId } = await port.create({ context, excludeIds: [] })
    const prfSalt = crypto.getRandomValues(new Uint8Array(32))
    const input = { context, credentialId, prfSalt }
    const outputs: Uint8Array[] = []
    try {
        const first = await port.evaluate(input)
        outputs.push(first)
        const repeat = await port.evaluate(input)
        outputs.push(repeat)
        const different = await port.evaluate({ ...input, prfSalt: crypto.getRandomValues(new Uint8Array(32)) })
        outputs.push(different)
        return {
            lengths: outputs.map((bytes) => bytes.length),
            same: first.every((byte, index) => byte === repeat[index]),
            different: first.some((byte, index) => byte !== different[index]),
        }
    } finally {
        for (const bytes of outputs) bytes.fill(0)
    }
}

export async function fingerprintPrf(credentialId: string, salt: number[]) {
    const output = await port.evaluate({ context, credentialId, prfSalt: Uint8Array.from(salt) })
    try {
        // Compare independent targets without transferring raw PRF output.
        return { length: output.length, fingerprint: Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(output)))) }
    } finally {
        output.fill(0)
    }
}

export function newV2Harness(persisted: string | null = null) {
    const accountData = new FakeRecoveryData()
    accountData.text = persisted
    const matrix = new FakeMatrix()
    const service = createRecoveryServiceV2({ context, accountData, matrix, passkeys: port, session: new FakeSession(), discovery: createBrowserRpDiscoveryPort() })
    return {
        setup: () => service.setup({ recoveryKey: fixtureKey() }),
        recover: () => service.recover({}),
        inspect: () => ({ persisted: accountData.text, handoffs: matrix.handoffs, lastHandoffValid: matrix.lastHandoffValid }),
    }
}
