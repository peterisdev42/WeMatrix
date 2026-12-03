import { shallowRef, onBeforeUnmount } from 'vue'
import { initialState, type WidgetEvent, type WidgetState } from '../core/contracts'
import { inspectValue } from '../core/values'

export type MockMode = 'success' | 'delay' | 'error'
export function waitForMock(delay: number, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
        signal.throwIfAborted()
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', abort)
            resolve()
        }, delay)
        function abort() {
            clearTimeout(timer)
            reject(new DOMException('Mock operation canceled', 'AbortError'))
        }
        signal.addEventListener('abort', abort, { once: true })
    })
}

export function useMockWidget(options: { initial: () => unknown; secret: () => boolean; mode: () => MockMode }) {
    const value = shallowRef(options.initial())
    const draft = shallowRef<unknown>()
    const state = shallowRef<WidgetState>({ ...initialState })
    type LogEntry = { sequence: number; type: string; requestId: string; summary?: unknown }
    const log = shallowRef<LogEntry[]>([])
    let sequence = 0
    let transaction: AbortController | undefined
    let staged: { value: unknown; requestId: string } | undefined
    function append(type: string, requestId: string, summary?: unknown) {
        log.value = [...log.value.slice(-49), { sequence: ++sequence, type, requestId, summary }]
    }
    function patch(next: Partial<WidgetState>) {
        state.value = { ...state.value, ...next }
    }
    async function save(next: unknown, requestId: string) {
        if (transaction || state.value.writeStatus === 'conflict') return
        const active = new AbortController()
        transaction = active
        patch({ writeStatus: 'pending' })
        try {
            await waitForMock(options.mode() === 'delay' ? 1500 : 35, active.signal)
            if (options.mode() === 'error') {
                patch({ writeStatus: 'failed' })
                append('reject', requestId)
                return
            }
            value.value = next
            draft.value = undefined
            staged = undefined
            patch({ dirty: false, writeStatus: 'saved' })
            append('resolve', requestId)
        } catch (error) {
            if (!(error instanceof DOMException) || error.name !== 'AbortError') throw error
        } finally {
            if (transaction === active) transaction = undefined
        }
    }
    function receive(event: WidgetEvent) {
        const summary = 'value' in event ? inspectValue(event.value, options.secret()) : 'action' in event ? event.action.actionId : 'targetId' in event ? event.targetId : undefined
        append(event.type, event.requestId, summary)
        if (event.type === 'draft') {
            draft.value = event.value
            patch({ dirty: true })
        } else if (event.type === 'commit') {
            if (event.intent === 'on-submit') staged = { value: event.value, requestId: event.requestId }
            else void save(event.value, event.requestId)
        } else if (event.type === 'cancel') {
            draft.value = undefined
            patch({ dirty: false })
        } else if (event.type === 'retry-read') patch({ readStatus: 'idle' })
    }
    function submit() {
        if (staged) void save(staged.value, staged.requestId)
    }
    function reset() {
        transaction?.abort()
        transaction = undefined
        staged = undefined
        value.value = options.initial()
        draft.value = undefined
        log.value = []
        sequence = 0
        state.value = { ...initialState }
    }
    function cancelSave() {
        if (!transaction) return
        transaction.abort()
        transaction = undefined
        patch({ writeStatus: 'failed' })
    }
    function conflict(next: unknown) {
        transaction?.abort()
        transaction = undefined
        value.value = next
        patch({ writeStatus: 'conflict' })
    }
    onBeforeUnmount(reset)
    return { value, draft, state, log, receive, patch, submit, reset, cancelSave, conflict, append }
}
