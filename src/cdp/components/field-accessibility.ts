import { nextTick, type Directive } from 'vue'
import type { FormRule } from 'tdesign-mobile-vue'

type NativeField = { label: string; error?: string; errorId?: string; inputId?: string; required?: boolean }

function nameInput(root: HTMLElement, { value }: { value: NativeField }) {
    const input = root.matches('input, textarea') ? root : root.querySelector('input, textarea')
    if (!input) return
    input.setAttribute('aria-label', value.label)
    if (value.inputId) input.id = value.inputId
    if (value.required) input.setAttribute('aria-required', 'true')
    if (!value.errorId) return
    if (value.error && value.errorId) {
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', value.errorId)
        void nextTick(() => {
            if (input.getAttribute('aria-describedby') !== value.errorId) return
            const error = root.closest('.t-form__item')?.querySelector('.t-form__item-extra')
            if (error) {
                error.id = value.errorId!
                error.setAttribute('role', 'alert')
            }
        })
    } else {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
    }
}

// Input and Textarea put fallthrough attributes on their wrapper in 1.17.2.
export const vFieldName: Directive<HTMLElement, NativeField> = { mounted: nameInput, updated: nameInput }

export function fieldRules(error: () => string): FormRule[] {
    return [
        {
            trigger: 'submit',
            validator: () => {
                const message = error()
                return message ? { result: false, message } : true
            },
        },
    ]
}
