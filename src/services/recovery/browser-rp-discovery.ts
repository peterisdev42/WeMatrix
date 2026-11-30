import { canonicalRpId } from './context'
import type { RpDiscoveryPort } from './types'

const maxBytes = 16 * 1024

/** Only public, credential-free discovery. WebAuthn itself makes the authoritative authorization decision. */
export function createBrowserRpDiscoveryPort(): RpDiscoveryPort {
    return {
        async capability() {
            try {
                if (typeof window === 'undefined' || !window.isSecureContext || window.top !== window || !window.PublicKeyCredential) return 'unsupported'
                const supported = (await window.PublicKeyCredential.getClientCapabilities?.())?.relatedOrigins
                return supported === true ? 'available' : supported === false ? 'unsupported' : 'unknown'
            } catch {
                return 'unknown'
            }
        },
        async authorization(rpId, origin, signal) {
            if (typeof window === 'undefined' || window.location.origin !== origin || !canonicalRpId(rpId) || !rpId.includes('.')) return 'unknown'
            try {
                const timeout = AbortSignal.timeout(5000)
                const response = await window.fetch('https://' + rpId + '/.well-known/webauthn', {
                    method: 'GET',
                    credentials: 'omit',
                    referrerPolicy: 'no-referrer',
                    redirect: 'error',
                    cache: 'no-store',
                    signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
                })
                if (response.status === 404) return 'denied'
                if (!response.ok || !response.body || response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return 'unknown'
                const reader = response.body.getReader()
                const decoder = new TextDecoder('utf-8', { fatal: true })
                let size = 0
                let body = ''
                try {
                    while (true) {
                        const chunk = await reader.read()
                        if (chunk.done) break
                        size += chunk.value.length
                        if (size > maxBytes) return 'unknown'
                        body += decoder.decode(chunk.value, { stream: true })
                    }
                    body += decoder.decode()
                } finally {
                    await reader.cancel().catch(() => undefined)
                    reader.releaseLock()
                }
                const data: unknown = JSON.parse(body)
                if (!data || typeof data !== 'object' || !('origins' in data) || !Array.isArray(data.origins) || !data.origins.length || !data.origins.every((item: unknown) => typeof item === 'string')) return 'unknown'
                return data.origins.includes(origin) ? 'authorized' : 'denied'
            } catch {
                return 'unknown'
            }
        },
    }
}
