import { ref, type Ref } from 'vue'
import type { FormInstanceFunctions } from 'tdesign-mobile-vue'
import { useFieldValidation, validationMessage } from '@/cdp'
import { labels, t } from './text'

export { fieldRules, vFieldName } from '@/cdp'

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

export function useFieldError(form: Ref<FormInstanceFunctions | null>, name: string, rule: () => string) {
    const error = ref('')
    let serverError = ''
    function display(message: string) {
        error.value = message
        const instance = form.value
        if (message) {
            // The initial native FormItem has its message renderer turned off.
            // The submit-only rule remains untouched by this visibility update.
            void instance?.validate({ fields: [name], trigger: 'change', showErrorMessage: true })
            instance?.setValidateMessage({ [name]: [{ type: 'error', message }] })
        }
        else instance?.clearValidate([name])
    }

    const validation = useFieldValidation(rule, (message) => display(message || serverError), validationMessage)
    return {
        error,
        set(message: string) {
            serverError = message
            display(message)
        },
        change: validation.change,
        blur: validation.blur,
        reset() {
            validation.reset()
            serverError = ''
            display('')
        },
        validate() {
            validation.invalidate()
            const message = rule()
            display(message || serverError)
            return !message
        },
    }
}
