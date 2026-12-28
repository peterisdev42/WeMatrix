import { onScopeDispose, ref } from 'vue'
import { Toast } from 'tdesign-mobile-vue'
import { labels } from './text'

export type Outcome = 'ok' | 'network' | 'duplicate' | 'business' | 'aborted'
type Value = string | boolean | number | readonly (string | boolean | number)[] | Record<string, string | number | boolean>
type Request = { id: number; action: string; value: Value }
type TestDriver = {
    request: (request: Request, signal: AbortSignal) => Promise<Outcome>
    record: (event: string, value?: Value) => void
    fixtures: EventTarget
}
declare global {
    interface Window {
        cdpReferenceDriver?: TestDriver
    }
}
let serial = 0

export function record(event: string, value?: Value) {
    if (import.meta.env.MODE === 'cdp-test' && import.meta.env.DEV) window.cdpReferenceDriver?.record(event, value)
}

export function fixture<T>(event: string, handler: (value: T) => void) {
    if (import.meta.env.MODE !== 'cdp-test' || !import.meta.env.DEV) return
    const target = window.cdpReferenceDriver?.fixtures
    if (!target) return
    const listener = (change: Event) => handler((change as CustomEvent<T>).detail)
    target.addEventListener(event, listener)
    onScopeDispose(() => target.removeEventListener(event, listener))
}

export function feedback(message = labels.failure, placement: 'top' | 'middle' | 'bottom' = 'middle') {
    record('toast', message)
    Toast({ message, placement, duration: 2200, className: placement === 'top' ? 'reference-feedback reference-feedback--above' : 'reference-feedback' })
}

export function useRequest() {
    const pending = ref(false)
    let active: AbortController | undefined
    const abort = () => active?.abort()
    onScopeDispose(abort)

    async function send(action: string, value: Value, fallback: Outcome = 'ok', delay = 450): Promise<Outcome> {
        if (pending.value) return 'aborted'
        const controller = new AbortController()
        active = controller
        pending.value = true
        try {
            const outcome = await requestOutcome(action, value, controller.signal, fallback, delay)
            return controller.signal.aborted ? 'aborted' : outcome
        } catch {
            return controller.signal.aborted ? 'aborted' : 'network'
        } finally {
            pending.value = false
            active = undefined
        }
    }
    return { pending, send, abort }
}

export async function requestOutcome(action: string, value: Value, signal: AbortSignal, fallback: Outcome, delay: number): Promise<Outcome> {
    if (signal.aborted) return 'aborted'
    const request = { id: ++serial, action, value: structuredClone(value) }
    const driver = import.meta.env.MODE === 'cdp-test' && import.meta.env.DEV ? window.cdpReferenceDriver : undefined
    if (driver) return driver.request(request, signal)
    return new Promise<Outcome>((resolve) => {
        const timeout = window.setTimeout(() => {
            signal.removeEventListener('abort', abort)
            resolve(fallback)
        }, delay)
        function abort() {
            window.clearTimeout(timeout)
            resolve('aborted')
        }
        signal.addEventListener('abort', abort, { once: true })
    })
}
