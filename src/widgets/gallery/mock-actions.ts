import { onBeforeUnmount, shallowRef } from 'vue'
import type { WidgetEvent } from '../core/contracts'
import { url } from '../core/values'
import { waitForMock, type MockMode } from './mock'

type Operation = Extract<WidgetEvent, { type: 'action' | 'navigate' | 'external-link' }>
type Result = 'success' | 'error' | 'canceled'
type OperationLog = (type: string, requestId: string, summary?: unknown) => void

export function useMockActions(mode: () => MockMode, append: OperationLog) {
    const response = shallowRef<Result>()
    const target = shallowRef<string>()
    const pending = shallowRef(false)
    const clipboard = shallowRef<string>()
    let controller: AbortController | undefined

    function execute(event: Operation): boolean {
        switch (event.type) {
            case 'navigate':
                if (event.targetId !== 'sample.details') return false
                target.value = event.targetId
                return true
            case 'external-link':
                if (!url(event.url)) return false
                target.value = event.url
                return true
            case 'action': {
                const { actionId, payload } = event.action
                if (actionId === 'sample.run' || actionId === 'sample.preview') return true
                if (actionId === 'sample.copy' && typeof payload === 'string') {
                    clipboard.value = payload
                    return true
                }
                if (actionId === 'sample.share' && typeof payload === 'string') {
                    if (!navigator.canShare?.({ text: payload })) {
                        clipboard.value = payload
                        append('share-fallback', event.requestId, 'sample.copy')
                    }
                    return true
                }
                if (actionId !== 'sample.download' || payload !== 'sample.txt') return false
                const href = URL.createObjectURL(new Blob(['WeMatrix synthetic download\n'], { type: 'text/plain' }))
                const link = document.createElement('a')
                link.href = href
                link.download = payload
                document.body.append(link)
                link.click()
                link.remove()
                // The browser consumes the Blob URL when the queued download begins.
                setTimeout(() => URL.revokeObjectURL(href), 250)
                return true
            }
        }
    }
    async function dispatch(event: Operation) {
        if (controller) return
        const active = new AbortController()
        controller = active
        pending.value = true
        response.value = undefined
        target.value = undefined
        try {
            if (mode() === 'delay') await waitForMock(1500, active.signal)
            if (active.signal.aborted) return
            const ok = mode() !== 'error' && execute(event)
            response.value = ok ? 'success' : 'error'
            append(ok ? 'resolve' : 'reject', event.requestId, event.type)
        } catch (error) {
            if (!(error instanceof DOMException) || error.name !== 'AbortError') throw error
            if (controller === active) append('action-cancel', event.requestId)
        } finally {
            if (controller === active) {
                controller = undefined
                pending.value = false
            }
        }
    }
    function cancel() {
        controller?.abort()
        response.value = 'canceled'
    }
    function reset() {
        controller?.abort()
        controller = undefined
        pending.value = false
        clipboard.value = undefined
        target.value = undefined
        response.value = undefined
    }
    onBeforeUnmount(reset)
    return { dispatch, cancel, reset, pending, response, target }
}
