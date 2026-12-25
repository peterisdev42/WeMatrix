import { nextTick, watchPostEffect, type Ref } from 'vue'
import type { FormInstanceFunctions, FormRule } from 'tdesign-mobile-vue'

// A submit-only native rule keeps blur from clearing service feedback before a retry click.
export const editorFeedbackRules: FormRule[] = [{ trigger: 'submit', validator: () => true }]

export function useEditorFeedback(form: Ref<FormInstanceFunctions | null>, error: () => string | undefined, descriptionId: () => string | undefined, errorId: string) {
    watchPostEffect((onCleanup) => {
        const instance = form.value
        const message = error()
        const description = descriptionId()
        if (!instance) return
        // The Form instance exposes validation but its root belongs to the component.
        const root = (instance as FormInstanceFunctions & { $el?: HTMLElement }).$el
        if (!root) return

        let active = true
        onCleanup(() => {
            active = false
        })
        const applyFeedback = async () => {
            if (message) {
                // FormItem starts with feedback hidden until native validation enables it.
                await instance.validate({ fields: ['value'], trigger: 'submit', showErrorMessage: true })
                if (!active) return
                instance.setValidateMessage({ value: [{ type: 'error', message }] })
            } else {
                instance.clearValidate(['value'])
            }
            await nextTick()
            if (!active) return
            const input = root.querySelector('input, textarea')
            const feedback = message ? root.querySelector<HTMLElement>('.t-form__item-extra') : null
            if (feedback) {
                feedback.id = errorId
                feedback.setAttribute('role', 'alert')
                input?.setAttribute('aria-invalid', 'true')
            } else {
                input?.removeAttribute('aria-invalid')
            }
            const ids = [description, feedback?.id].filter(Boolean).join(' ')
            if (ids) input?.setAttribute('aria-describedby', ids)
            else input?.removeAttribute('aria-describedby')
        }
        void applyFeedback()
    })
}
