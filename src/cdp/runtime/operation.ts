import { onScopeDispose, ref, shallowRef } from 'vue'
import type { WriteResult } from '../core/values'

export function useOperation() {
    const pending = ref(false)
    const error = shallowRef<string>()
    let active: AbortController | undefined

    function cancel() {
        active?.abort()
        active = undefined
        pending.value = false
        error.value = undefined
    }

    async function run<Result extends WriteResult>(work: (signal: AbortSignal) => Result | Promise<Result>) {
        if (pending.value) return
        const request = new AbortController()
        active = request
        pending.value = true
        error.value = undefined
        try {
            const result = await work(request.signal)
            if (active !== request || request.signal.aborted) return
            if (!result.ok) error.value = result.error
            return result
        } catch (cause) {
            if (active !== request || request.signal.aborted) return
            error.value = cause instanceof Error ? cause.message : String(cause)
        } finally {
            if (active === request) {
                pending.value = false
                active = undefined
            }
        }
    }

    onScopeDispose(cancel)
    return { pending, error, cancel, run }
}
