import { nextTick, ref, type Directive, type Ref } from 'vue'
import type { FormInstanceFunctions, FormRule } from 'tdesign-mobile-vue'
import { labels, t } from './text'

type NativeField = { label: string; error?: string; errorId?: string; inputId?: string; required?: boolean }

function nameInput(root: HTMLElement, { value }: { value: NativeField }) {
    const input = root.matches('input, textarea') ? root : root.querySelector('input, textarea')
    if (!input) return
    input.setAttribute('aria-label', value.label)
    if (value.inputId) input.id = value.inputId
    if (value.required) input.setAttribute('aria-required', 'true')
    if (value.error && value.errorId) {
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', value.errorId)
        void nextTick(() => {
            if (input.getAttribute('aria-describedby') !== value.errorId) return
            const error = root.closest('.t-form__item')?.querySelector('.t-form__item-extra')
            if (error) {
                error.id = value.errorId!
                error.setAttribute('aria-live', 'polite')
            }
        })
    } else {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
    }
}

// Input and Textarea put fallthrough attributes on their wrapper in 1.17.2.
export const vFieldName: Directive<HTMLElement, NativeField> = { mounted: nameInput, updated: nameInput }

export function nicknameError(value: string) {
    if (!value.trim()) return labels.nicknameRequired
    if (Array.from(value.trim()).length > 32) return labels.nicknameLong
    return ''
}

export function limitError(value: string) {
    if (!value.trim()) return t('请输入人数上限', 'Enter the member limit')
    if (!/^\d+$/.test(value) || Number(value) > 5000) {
        return t('请输入 0 至 5000 的整数。填写 0 表示房间不限制人数，请勿使用小数、负数或其他字符。', 'Enter a whole number from 0 to 5000. Use 0 for unlimited members. Remove decimal points, minus signs and other characters.')
    }
    return ''
}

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

export function useFieldError(form: Ref<FormInstanceFunctions | null>, name: string, rule: () => string) {
    const error = ref('')
    let edited = false

    function set(message: string) {
        error.value = message
        // A native blur/change runs after our handlers. The submit-only rule
        // keeps it from clearing this message, while the Form enables its renderer.
        void form.value?.validate({ fields: [name], trigger: 'change', showErrorMessage: true })
        form.value?.setValidateMessage({ [name]: message ? [{ type: 'error', message }] : [] })
        return !message
    }
    function change() {
        edited = true
        if (error.value) set(rule())
    }
    function blur() {
        if (edited) set(rule())
    }
    function reset() {
        edited = false
        set('')
    }

    return { error, set, change, blur, reset, validate: () => set(rule()) }
}
