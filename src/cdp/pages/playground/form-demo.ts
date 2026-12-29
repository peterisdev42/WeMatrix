import { createFormFixture, type FormConfig, type FormData, type FormFieldConfig, type FormFieldKind, type FormWriteResult } from '@/cdp'
import { requestOutcome } from './workflows/adapter'

const sections = {
    Information: ['readonly'],
    'Text editors': ['text', 'password', 'number', 'textarea'],
    'Direct controls': ['stepper', 'switch', 'checkbox', 'slider', 'range-slider', 'rate'],
    Selectors: ['radio-group', 'checkbox-group', 'picker', 'cascader', 'tree-select', 'color-picker', 'segmented'],
    'Date and time': ['calendar', 'date-range', 'date-picker', 'time-picker', 'datetime-picker'],
    'File & Media': ['upload'],
} satisfies Record<string, readonly FormFieldKind[]>

export function fullFormDemo(translate: (text: string) => string): FormConfig {
    const text = (key: string) => () => translate(key)
    const base = createFormFixture('complete-form', false, translate)
    const groups = Object.entries(sections).map(([title, kinds], index) => ({ id: 'form-group-' + index, title: text(title), kinds: kinds as readonly FormFieldKind[] }))
    const fields = base.fields.map((field): FormFieldConfig => {
        const group = groups.find(({ kinds }) => kinds.includes(field.kind))?.id
        if (field.kind === 'number') return { ...field, group, labelKey: undefined, label: text('Member limit'), min: 0, help: text('0 means unlimited.') }
        if (field.kind === 'text') return { ...field, group, placeholder: text('Enter a name') }
        if (field.kind === 'password') return { ...field, group, placeholder: text('Enter password') }
        if (field.kind === 'upload') return { ...field, group, maxFiles: 3 }
        return { ...field, group }
    })
    fields.splice(fields.findIndex(({ kind }) => kind === 'password') + 1, 0, {
        kind: 'password', name: 'confirmation', label: text('Confirm password'), group: groups[1]?.id, dependsOn: ['password'],
        rules: [{ validator: (value, context) => value === context?.formData.password, message: translate('Passwords must match') }],
    })
    const read = () => ({ ...(base.initial ?? base.read()), confirmation: '' })
    return { ...base, initial: undefined, read, title: text('Form'), groups: groups.map(({ id, title }) => ({ id, title })), fields }
}

export async function submitFormDemo(draft: Readonly<FormData>, signal: AbortSignal, translate: (text: string) => string): Promise<FormWriteResult> {
    const outcome = await requestOutcome('form.save', { name: String(draft.text), limit: Number(draft.number) }, signal, 'ok', 450)
    if (outcome === 'ok') return { ok: true }
    if (outcome === 'duplicate') {
        const error = translate('That name is already in use')
        return { ok: false, error, fields: { text: error } }
    }
    if (outcome === 'business') return { ok: false, kind: 'business', error: translate('Review the form details and try again.') }
    return { ok: false, error: translate('Example write failed') }
}
