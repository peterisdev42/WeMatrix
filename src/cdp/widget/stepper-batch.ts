import { onScopeDispose, shallowRef, watch } from 'vue'

const burstInterval = 250

export function useStepperBatch({ read, enabled, write }: {
    read: () => unknown
    enabled: () => boolean
    write: (value: number) => Promise<boolean>
}) {
    const preview = shallowRef<number>()
    let timer: ReturnType<typeof setTimeout> | undefined
    let writing: Promise<boolean> | undefined

    function clear() {
        clearTimeout(timer)
        preview.value = undefined
    }

    function flush() {
        if (writing) return writing
        const value = preview.value
        if (value === undefined) return true
        if (!enabled() || value === read()) {
            clear()
            return true
        }
        clearTimeout(timer)
        writing = write(value).finally(() => {
            writing = undefined
            clear()
        })
        return writing
    }

    function queue(value: number) {
        if (!enabled() || writing) return
        clear()
        if (value === read()) return
        preview.value = value
        timer = setTimeout(() => { void flush() }, burstInterval)
    }

    watch(enabled, (allowed) => { if (!allowed) clear() }, { flush: 'sync' })
    onScopeDispose(clear)
    return { preview, queue, flush, clear }
}
