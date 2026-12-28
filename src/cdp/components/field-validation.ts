import { onScopeDispose } from 'vue'

export const fieldValidationDelay = 300

export function useFieldValidation<T>(validate: () => T | Promise<T>, apply: (result: T) => void, failed: (cause: unknown) => T) {
    let timer: ReturnType<typeof setTimeout> | undefined
    let generation = 0
    let edited = false

    function invalidate() {
        clearTimeout(timer)
        timer = undefined
        return ++generation
    }

    async function flush() {
        const version = invalidate()
        let result: T
        try {
            result = await validate()
        } catch (cause) {
            result = failed(cause)
        }
        if (version !== generation) return
        apply(result)
        return { result }
    }

    function change() {
        edited = true
        invalidate()
        timer = setTimeout(() => void flush(), fieldValidationDelay)
    }

    function blur() {
        if (edited) return flush()
    }

    function reset() {
        edited = false
        invalidate()
    }

    onScopeDispose(invalidate)
    return { change, blur, flush, reset, invalidate }
}

export function validationMessage(cause: unknown) {
    return cause instanceof Error ? cause.message : String(cause)
}
