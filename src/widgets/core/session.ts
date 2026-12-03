import { cloneValue, equalValue } from './values'

let sequence = 0
export const widgetRequestId = (id: string) => id + '-' + ++sequence

export function createSession(id: string, value: unknown) {
    const controller = new AbortController()
    const original = cloneValue(value)
    let draft = cloneValue(value)
    let submitted = false
    return {
        id: widgetRequestId(id),
        signal: controller.signal,
        original,
        get draft() {
            return draft
        },
        get dirty() {
            return !equalValue(original, draft)
        },
        set(value: unknown) {
            if (!controller.signal.aborted && !submitted) draft = cloneValue(value)
        },
        submit() {
            if (controller.signal.aborted || submitted) return false
            submitted = true
            return true
        },
        close() {
            controller.abort()
        },
    }
}
