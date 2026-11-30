import { afterEach, expect, it, vi } from 'vitest'
import { createBrowserRpDiscoveryPort } from '../../src/services/recovery'
import { homeserverRpId } from '../../src/services/recovery/rp-discovery'
import { validCeremonyContext } from '../../src/services/recovery/context'
import { context } from './fixtures'

afterEach(() => vi.unstubAllGlobals())

function browser() {
    const network = vi.fn<typeof globalThis.fetch>()
    const getClientCapabilities = vi.fn<() => Promise<Record<string, boolean>>>().mockResolvedValue({ relatedOrigins: true })
    const window = { location: { origin: context.origin }, isSecureContext: true, PublicKeyCredential: { getClientCapabilities }, fetch: network }
    vi.stubGlobal('window', { ...window, top: undefined })
    const current = globalThis.window
    Object.defineProperty(current, 'top', { value: current, configurable: true })
    return { network, getClientCapabilities, port: createBrowserRpDiscoveryPort() }
}

const response = (value: unknown) => new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } })

it('V210 extracts canonical Matrix server names without interpreting the API base URL', () => {
    expect(homeserverRpId('@alice:EXAMPLE.test:8448')).toBe('example.test')
    for (const bad of ['alice:example.test', '@a:', '@a:https://example.test', '@a:[::1]', '@a:127.0.0.1', '@a:example.test:99999', '@a:example.test/path']) expect(homeserverRpId(bad)).toBeUndefined()
    expect(validCeremonyContext({ ...context, protocol: 2, rpId: 'example.test' })).toBe(true)
    expect(validCeremonyContext({ ...context, protocol: 2, rpId: 'https://example.test' })).toBe(false)
    expect(validCeremonyContext({ ...context, rpId: 'example.test' })).toBe(false)
})

it('V211 capability discovery distinguishes supported, unsupported and unknown', async () => {
    const { port, getClientCapabilities } = browser()
    expect(await port.capability()).toBe('available')
    getClientCapabilities.mockResolvedValue({ relatedOrigins: false })
    expect(await port.capability()).toBe('unsupported')
    getClientCapabilities.mockResolvedValue({})
    expect(await port.capability()).toBe('unknown')
    getClientCapabilities.mockRejectedValue(new Error('test'))
    expect(await port.capability()).toBe('unknown')
    vi.stubGlobal('window', undefined)
    expect(await port.capability()).toBe('unsupported')
})

it('V212 reads exact HTTPS well-known origins with no credentials or referrer', async () => {
    const { port, network } = browser()
    network.mockResolvedValueOnce(response({ origins: [context.origin] }))
    expect(await port.authorization('example.test', context.origin)).toBe('authorized')
    expect(network).toHaveBeenCalledWith('https://example.test/.well-known/webauthn', expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', method: 'GET' }))
    network.mockResolvedValueOnce(response({ origins: ['https://other.test'] }))
    expect(await port.authorization('example.test', context.origin)).toBe('denied')
    network.mockResolvedValueOnce(new Response(null, { status: 404 }))
    expect(await port.authorization('example.test', context.origin)).toBe('denied')
})

it('V213 malformed, oversized, CORS and unavailable responses remain unknown', async () => {
    const { port, network } = browser()
    for (const item of [null, {}, { origins: [] }, { origins: [123] }, { origins: ['x'.repeat(17000)] }]) {
        network.mockResolvedValueOnce(response(item))
        expect(await port.authorization('example.test', context.origin)).toBe('unknown')
    }
    network.mockResolvedValueOnce(new Response('bad', { headers: { 'Content-Type': 'application/json' } }))
    expect(await port.authorization('example.test', context.origin)).toBe('unknown')
    network.mockResolvedValueOnce(new Response('bad'))
    expect(await port.authorization('example.test', context.origin)).toBe('unknown')
    network.mockRejectedValueOnce(new TypeError('CORS'))
    expect(await port.authorization('example.test', context.origin)).toBe('unknown')
    const calls = network.mock.calls.length
    expect(await port.authorization('https://example.test', context.origin)).toBe('unknown')
    expect(await port.authorization('example.test', 'https://other.test')).toBe('unknown')
    expect(network.mock.calls.length).toBe(calls)
})
