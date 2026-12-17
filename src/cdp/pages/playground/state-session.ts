import { ref } from 'vue'
import type { WriteResult } from '@/cdp'

export function createStateSession(lifetime: AbortSignal, translate: (text: string) => string) {
    const controlled = ref(false)
    const dialogResponse = ref<'success' | 'failure'>('success')
    const started = ref(0)
    const submitted = ref(0)
    const pending = ref(0)
    const requests = new Set<(result: WriteResult) => void>()
    const canceled = () => ({ ok: false as const, error: translate('Canceled') })

    function wait(signal: AbortSignal = lifetime, modal = false): Promise<WriteResult> {
        if (signal.aborted || lifetime.aborted) return Promise.resolve(canceled())
        if (!controlled.value) return Promise.resolve({ ok: true })
        started.value++
        pending.value++
        const response = dialogResponse.value
        if (modal) dialogResponse.value = 'success'
        return new Promise((resolve) => {
            // A modal traps focus. Its scenario releases the planned mock response on the demo clock.
            const timer = modal ? globalThis.setTimeout(() => settle(response === 'success' ? { ok: true } : rejection()), 2000) : undefined
            function abort() {
                settle(canceled())
            }
            function settle(result: WriteResult) {
                if (!requests.delete(settle)) return
                globalThis.clearTimeout(timer)
                pending.value--
                signal.removeEventListener('abort', abort)
                lifetime.removeEventListener('abort', abort)
                resolve(result)
            }
            requests.add(settle)
            lifetime.addEventListener('abort', abort, { once: true })
            if (signal !== lifetime) signal.addEventListener('abort', abort, { once: true })
        })
    }

    const rejection = () => ({ ok: false as const, error: translate('Mock operation rejected') })
    function release(ok: boolean) {
        const result: WriteResult = ok ? { ok: true } : rejection()
        for (const resolve of requests) resolve(result)
    }

    return { controlled, dialogResponse, started, submitted, pending, wait, release }
}
export type StateSession = ReturnType<typeof createStateSession>
