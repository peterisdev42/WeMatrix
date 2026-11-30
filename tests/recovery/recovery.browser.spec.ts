import { fileURLToPath } from 'node:url'
import { test as base, expect } from '@playwright/test'
import type { CDPSession, Page } from '@playwright/test'
import { build } from 'vite'
import { context as trusted, keyId, recoveryKey } from './fixtures'

const moduleUrl = trusted.origin + '/harness.js'
const entry = fileURLToPath(new URL('./browser-entry.ts', import.meta.url))
let bundle: string

base.beforeAll(async ({ browser }) => {
    const output = await build({
        configFile: false,
        publicDir: false,
        logLevel: 'error',
        build: { write: false, minify: false, lib: { entry, formats: ['es'] } },
    })
    const result = Array.isArray(output) ? output[0] : output
    if (!result || !('output' in result)) throw new Error('Unexpected harness build output')
    const chunk = result.output.find((file) => file.type === 'chunk')
    if (!chunk) throw new Error('Missing harness module')
    bundle = chunk.code
    const session = await browser.newBrowserCDPSession()
    try {
        const { product, protocolVersion } = await session.send('Browser.getVersion')
        console.info(`Recovery Chromium ${product}, CDP ${protocolVersion}`)
    } finally {
        await session.detach()
    }
})

const test = base.extend<{ authenticator: { cdp: CDPSession; id: string }; prfEnabled: boolean; harness: URL }>({
    prfEnabled: [true, { option: true }],
    harness: async ({ page, context }, use) => {
        const blocked: string[] = []
        const messages: string[] = []
        const track = (target: Page) => {
            target.on('console', (message) => messages.push(message.type()))
            target.on('pageerror', () => messages.push('pageerror'))
        }
        track(page)
        context.on('page', track)
        await context.route('**/*', async (route) => {
            const url = route.request().url()
            if (url === trusted.origin + '/') {
                await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Recovery test</title><link rel="icon" href="data:,">' })
            } else if (url === moduleUrl) {
                await route.fulfill({ contentType: 'text/javascript', body: bundle })
            } else {
                blocked.push(new URL(url).origin)
                await route.abort()
            }
        })
        await page.goto(trusted.origin)
        await use(new URL(moduleUrl))
        expect(blocked, 'all page requests were fulfilled locally').toEqual([])
        expect(messages, 'no console output or page errors').toEqual([])
    },
    authenticator: async ({ context, page, harness, prfEnabled }, use) => {
        expect(harness.origin).toBe(trusted.origin)
        await withVirtualAuthenticator(await context.newCDPSession(page), prfEnabled, use)
    },
})

async function withVirtualAuthenticator(cdp: CDPSession, hasPrf: boolean, use: (authenticator: { cdp: CDPSession; id: string }) => Promise<void>) {
    await cdp.send('WebAuthn.enable')
    try {
        const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
            options: {
                protocol: 'ctap2',
                ctap2Version: 'ctap2_1',
                transport: 'internal',
                hasResidentKey: true,
                hasUserVerification: true,
                hasPrf,
                automaticPresenceSimulation: true,
                isUserVerified: true,
            },
        })
        try {
            await use({ cdp, id: authenticatorId })
        } finally {
            await cdp.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId })
        }
    } finally {
        try {
            await cdp.send('WebAuthn.disable')
        } finally {
            await cdp.detach()
        }
    }
}

test('B01 U09 native WebAuthn emits 32-byte PRFs bound to the input salt', async ({ page, authenticator, harness }) => {
    expect(authenticator.id).toBeTruthy()
    const outcome = await page.evaluate(async (url) => {
        const entry: typeof import('./browser-entry') = await import(url)
        return entry.compareNativePrfSalts()
    }, harness.href)
    expect(outcome).toEqual({ lengths: [32, 32, 32], same: true, different: true })
})

test('B02 recovers with a fresh page, service and store loaded from ciphertext JSON', async ({ page, authenticator, harness }) => {
    expect(authenticator.id).toBeTruthy()
    const first = await page.evaluate(async (url) => {
        const entry: typeof import('./browser-entry') = await import(url)
        const env = entry.newHarness()
        return { created: await env.setup(), ...env.inspect() }
    }, harness.href)
    expect(first.created).toMatchObject({ ok: true, value: { credentialId: expect.any(String) } })
    expect(first.writes).toBe(1)
    expect(first.handoffs).toBe(0)
    expect(first.persisted).toBeTruthy()
    expect(first.persisted?.includes(recoveryKey)).toBe(false)

    await page.reload()
    const recovered = await page.evaluate(
        async ({ url, persisted }) => {
            const entry: typeof import('./browser-entry') = await import(url)
            const env = entry.newHarness(persisted)
            return { recovered: await env.recover(), ...env.inspect() }
        },
        { url: harness.href, persisted: first.persisted },
    )
    expect(recovered).toEqual({ recovered: { ok: true, value: { keyId } }, persisted: first.persisted, writes: 0, handoffs: 1, lastHandoffValid: true })
})

test('B03 compares independent native PRFs and preserves the other binding when the original credential is removed', async ({ page, authenticator, harness }) => {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(32)))
    const initial = await page.evaluate(
        async ({ url, salt }) => {
            const entry: typeof import('./browser-entry') = await import(url)
            const env = entry.newHarness()
            const result = await env.setup()
            if (!result.ok) throw new Error(result.error.code)
            const id = result.value.credentialId
            return { id, prf: await entry.fingerprintPrf(id, salt), ...env.inspect() }
        },
        { url: harness.href, salt },
    )
    expect([initial.writes, initial.handoffs, initial.prf.length]).toEqual([1, 0, 32])

    const other = await page.context().newPage()
    try {
        await other.goto(trusted.origin)
        await withVirtualAuthenticator(await other.context().newCDPSession(other), true, async () => {
            const next = await other.evaluate(
                async ({ url, salt, persisted }) => {
                    const entry: typeof import('./browser-entry') = await import(url)
                    const env = entry.newHarness(persisted)
                    const result = await env.add()
                    if (!result.ok) throw new Error(result.error.code)
                    const id = result.value.credentialId
                    return { id, prf: await entry.fingerprintPrf(id, salt), ...env.inspect() }
                },
                { url: harness.href, salt, persisted: initial.persisted },
            )
            expect([next.writes, next.handoffs, next.prf.length]).toEqual([1, 0, 32])
            expect(initial.id === next.id).toBe(false)
            expect(initial.prf.fingerprint.some((byte, index) => byte !== next.prf.fingerprint[index])).toBe(true)
            initial.prf.fingerprint.fill(0)
            next.prf.fingerprint.fill(0)
            await authenticator.cdp.send('WebAuthn.removeCredential', {
                authenticatorId: authenticator.id,
                credentialId: Buffer.from(initial.id, 'base64url').toString('base64'),
            })
            const removed = await recoverIn(page, initial.id, next.persisted, harness, 700)
            const intact = await recoverIn(other, next.id, next.persisted, harness, 3_000)
            expect(removed.result.ok).toBe(false)
            if (!removed.result.ok) {
                expect(['ABORTED', 'USER_CANCELLED_OR_TIMEOUT', 'CREDENTIAL_UNAVAILABLE']).toContain(removed.result.error.code)
            }
            expect([removed.writes, removed.handoffs]).toEqual([0, 0])
            expect(intact).toEqual({
                result: { ok: true, value: { keyId } },
                persisted: next.persisted,
                writes: 0,
                handoffs: 1,
                lastHandoffValid: true,
            })
        })
    } finally {
        await other.close()
    }
})

async function recoverIn(page: Page, id: string, persisted: string | null, harness: URL, timeout: number) {
    return page.evaluate(
        async ({ url, id, persisted, timeout }) => {
            const entry: typeof import('./browser-entry') = await import(url)
            const env = entry.newHarness(persisted)
            return { result: await env.recover(id, AbortSignal.timeout(timeout)), ...env.inspect() }
        },
        { url: harness.href, id, persisted, timeout },
    )
}

test.describe('authenticator without PRF', () => {
    test.use({ prfEnabled: false })
    test('B04 rejects setup when a real virtual authenticator lacks PRF', async ({ page, authenticator, harness }) => {
        expect(authenticator.id).toBeTruthy()
        const outcome = await page.evaluate(async (url) => {
            const entry: typeof import('./browser-entry') = await import(url)
            const env = entry.newHarness()
            return { result: await env.setup(AbortSignal.timeout(3000)), ...env.inspect() }
        }, harness.href)
        expect(outcome).toEqual({
            result: { ok: false, error: { code: 'PRF_UNAVAILABLE', retryable: false } },
            persisted: null,
            writes: 0,
            handoffs: 0,
            lastHandoffValid: false,
        })
    })
})

test('B05 aborted native registration and assertion leave ciphertext and handoff untouched', async ({ page, authenticator, harness }) => {
    const initial = await page.evaluate(async (url) => {
        const entry: typeof import('./browser-entry') = await import(url)
        const env = entry.newHarness()
        return { result: await env.setup(), ...env.inspect() }
    }, harness.href)
    expect(initial.result.ok).toBe(true)
    await authenticator.cdp.send('WebAuthn.setAutomaticPresenceSimulation', {
        authenticatorId: authenticator.id,
        enabled: false,
    })
    await authenticator.cdp.send('WebAuthn.setUserVerified', {
        authenticatorId: authenticator.id,
        isUserVerified: false,
    })
    const cancelled = await page.evaluate(
        async ({ url, persisted }) => {
            const entry: typeof import('./browser-entry') = await import(url)
            const empty = entry.newHarness()
            const seeded = entry.newHarness(persisted)
            return {
                registration: await empty.setup(AbortSignal.timeout(500)),
                assertion: await seeded.recover(undefined, AbortSignal.timeout(500)),
                empty: empty.inspect(),
                seeded: seeded.inspect(),
            }
        },
        { url: harness.href, persisted: initial.persisted },
    )
    const aborted = { ok: false, error: { code: 'ABORTED', retryable: true } }
    expect(cancelled.registration).toEqual(aborted)
    expect(cancelled.assertion).toEqual(aborted)
    expect(cancelled.empty).toEqual({ persisted: null, writes: 0, handoffs: 0, lastHandoffValid: false })
    expect(cancelled.seeded).toEqual({ persisted: initial.persisted, writes: 0, handoffs: 0, lastHandoffValid: false })
})

test('B06 runs a blank isolated harness with clean browser storage and locally fulfilled requests only', async ({ page, authenticator, harness }) => {
    expect(authenticator.id).toBeTruthy()
    expect(await page.locator('body').textContent()).toBe('')
    const state = await page.evaluate(async (url) => {
        const entry: typeof import('./browser-entry') = await import(url)
        const env = entry.newHarness()
        return {
            result: await env.status(),
            ...env.inspect(),
            localItems: localStorage.length,
            sessionItems: sessionStorage.length,
            databases: (await indexedDB.databases()).length,
            isSecureContext: window.isSecureContext,
        }
    }, harness.href)
    expect(state).toEqual({
        result: { ok: true, value: { capability: 'available', configuration: 'unconfigured', secretStorage: 'present', bindings: [] } },
        persisted: null,
        writes: 0,
        handoffs: 0,
        lastHandoffValid: false,
        localItems: 0,
        sessionItems: 0,
        databases: 0,
        isSecureContext: true,
    })
})

test('B07 v2 uses native WebAuthn PRF and restores portable envelope on a fresh same-origin page', async ({ page, authenticator, harness }) => {
    expect(authenticator.id).toBeTruthy()
    const first = await page.evaluate(async (url) => {
        const entry: typeof import('./browser-entry') = await import(url)
        const env = entry.newV2Harness()
        return { created: await env.setup(), ...env.inspect() }
    }, harness.href)
    expect(first.created).toMatchObject({ ok: true })
    expect(JSON.parse(first.persisted ?? '{}')).toMatchObject({ version: 2, bindings: [{ rpId: trusted.rpId }] })
    expect(first.persisted).not.toContain(recoveryKey)
    await page.reload()
    const restored = await page.evaluate(
        async ({ url, persisted }) => {
            const entry: typeof import('./browser-entry') = await import(url)
            const env = entry.newV2Harness(persisted)
            return { result: await env.recover(), ...env.inspect() }
        },
        { url: harness.href, persisted: first.persisted },
    )
    expect(restored).toMatchObject({ result: { ok: true, value: { keyId } }, handoffs: 1, lastHandoffValid: true, persisted: first.persisted })
})
