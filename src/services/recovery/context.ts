import type { TrustedContext } from './types'

export const utf8 = new TextEncoder()

export function boundedString(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0 && value.length <= 1024 && utf8.encode(value).length <= 1024
}

export function validOrigin(origin: string, rpId: string): boolean {
    try {
        const url = new URL(origin)
        const loopback = /^(?:localhost|[a-z0-9.-]+\.localhost|127(?:\.\d{1,3}){3}|\[::1\])$/
        return url.origin === origin && url.hostname === rpId && rpId.length > 0 && (url.protocol === 'https:' || (url.protocol === 'http:' && loopback.test(rpId)))
    } catch {
        return false
    }
}

export function validContext(context: TrustedContext): boolean {
    const { userId, origin, rpId, eventType } = context
    return boundedString(userId) && boundedString(origin) && boundedString(rpId) && boundedString(eventType) && !eventType.toLowerCase().startsWith('m.') && /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:[-_][a-z0-9]+)*){2,}$/i.test(eventType) && validOrigin(origin, rpId)
}
