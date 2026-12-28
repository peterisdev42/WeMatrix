import { ref } from 'vue'
import { createFormFixture, fixtureOptions } from '@/cdp'
import type { FormConfig, FormData, FormFieldKind, FormFieldConfig, ListBlock, PageConfig, WidgetConfig } from '@/cdp'
import { scenarioId } from '../../pages/playground/catalog'
import type { DemoContext } from './family-demos'

export const formFieldGroups = [
    { id: 'fields-input', title: 'Input fields', kinds: ['text', 'password', 'number', 'textarea', 'stepper'] },
    { id: 'fields-direct', title: 'Direct controls', kinds: ['switch', 'checkbox', 'radio-group', 'checkbox-group', 'segmented', 'slider', 'range-slider', 'rate'] },
    { id: 'fields-selectors', title: 'Selector fields', kinds: ['picker', 'cascader', 'tree-select', 'calendar', 'date-range', 'date-picker', 'time-picker', 'datetime-picker', 'color-picker'] },
    { id: 'fields-file', title: 'File and read-only fields', kinds: ['upload', 'readonly'] },
] as const satisfies readonly { id: string; title: string; kinds: readonly FormFieldKind[] }[]

const validationModes = ['Validation', 'Cross-field', 'Server error', 'Dirty back', 'Submit pending'] as const

export function formBlocks(scenario: string, config: PageConfig, context: DemoContext): ListBlock[] {
    const { message, translate } = context
    const fieldGroup = formFieldGroups.find(({ id }) => id === scenario)
    const fieldState = ref<'enabled' | 'disabled' | 'readonly'>('enabled')
    const validatePreview = ref(false)
    const preview: WidgetConfig<'action-sheet'> = {
        id: 'form-field-state',
        kind: 'action-sheet',
        label: message('Preview field availability'),
        options: [
            { id: 'enabled', value: 'enabled', label: message('Enabled') },
            { id: 'disabled', value: 'disabled', label: message('Disabled') },
            { id: 'readonly', value: 'readonly', label: message('Read-only') },
        ],
        binding: {
            read: () => fieldState.value,
            write(value) {
                if (value !== 'enabled' && value !== 'disabled' && value !== 'readonly') return { ok: false, error: translate('Unavailable') }
                fieldState.value = value
                return { ok: true }
            },
        },
    }
    const validation: WidgetConfig<'switch'> = {
        id: 'form-field-validation',
        kind: 'switch',
        label: message('Validate draft changes'),
        binding: {
            read: () => validatePreview.value,
            write(value) {
                validatePreview.value = value
                return { ok: true }
            },
        },
    }
    const withFieldState = (form: FormConfig): FormConfig => ({
        ...form,
        get rules() {
            if (validatePreview.value) {
                const initial = form.initial ?? form.read?.() ?? {}
                const changedFields = form.fields.filter(({ kind }) => kind !== 'readonly')
                return Object.fromEntries(
                    changedFields.map(({ name }) => {
                        const startingValue = JSON.stringify(initial[name])
                        return [
                            name,
                            [
                                {
                                    validator: (value: unknown) => JSON.stringify(value) !== startingValue,
                                    message: translate('Change this value before submitting the example'),
                                },
                            ],
                        ]
                    }),
                )
            }
            return form.rules
        },
        fields: form.fields.map((field) => ({
            ...field,
            disabled: () => fieldState.value === 'disabled',
            readonly: () => fieldState.value === 'readonly',
        })),
    })
    const fieldControls: ListBlock = { id: 'field-availability', kind: 'group', title: message('Availability'), widgets: [preview, ...(fieldGroup ? [validation] : [])] }
    const link = (id: string, title: string, section: string, scenario: string): WidgetConfig<'navigation'> => ({
        id,
        kind: 'navigation',
        label: message(title),
        target: { name: 'widget-gallery', query: { section, scenario } },
    })
    const group = (id: string, title: string, widgets: WidgetConfig[]): ListBlock => ({ id, kind: 'group', title: message(title), widgets })
    function submit(form: FormConfig, title = 'Edit example'): ListBlock {
        config.navbar.title = message(title)
        config.navbar.right = { kind: 'text', label: message('Save'), actionId: form.submitActionId }
        return { kind: 'form', id: 'form', form }
    }

    switch (scenario) {
        case '':
            config.navbar.title = message('Form')
            return [
                group(
                    'form-cases',
                    'Form examples',
                    ['Composition', 'Field Catalog', 'Validation & Submit'].map((title, index) => {
                        const id = ['composition', 'field-catalog', 'validation-submit'][index] ?? 'composition'
                        return link(id, title, 'form', id)
                    }),
                ),
            ]
        case 'password-permission':
            return [
                fieldControls,
                submit(
                    withFieldState({
                        id: 'password-permission',
                        title: message('Password'),
                        submitActionId: 'fixture-submit',
                        initial: { allowed: 'sample-only', concealed: 'sample-only' },
                        fields: [
                            { kind: 'password', name: 'allowed', label: message('Password'), allowReveal: true },
                            { kind: 'password', name: 'concealed', label: message('Password without reveal'), allowReveal: false },
                        ],
                    }),
                    'Password',
                ),
            ]
        case 'composition':
            return [group('form-compositions', 'Composition', [link('form-entry', 'Dialog and page', 'family', 'form-entry'), link('swipe-page', 'Swipe page', 'family', 'swipe-cell')]), submit({ ...createFormFixture('playground-standalone', true, translate), description: message('Standalone form block') }, 'Composition')]
        case 'field-catalog':
            config.navbar.title = message('Field Catalog')
            return [group('form-fields', 'Field Catalog', [...formFieldGroups.map(({ id, title }) => link(id, title, 'form', id)), link('password-permission', 'Password reveal', 'form', 'password-permission')])]
        case 'validation-submit':
            config.navbar.title = message('Validation & Submit')
            return [
                group(
                    'form-validation',
                    'Validation & Submit',
                    validationModes.map((title) => link(scenarioId(title), title, 'form', scenarioId(title))),
                ),
            ]
        case 'edit':
            return [submit(withFieldState(createFormFixture('playground-page-form', true, translate))), fieldControls]
        case 'swipe-edit':
            return [submit(withFieldState(createFormFixture('playground-swipe-form', true, translate))), fieldControls]
    }

    if (fieldGroup) {
        const source = createFormFixture(fieldGroup.id, false, translate)
        const fields: FormFieldConfig[] = fieldGroup.kinds.flatMap((name): FormFieldConfig[] => {
            const field = source.fields.find((entry) => entry.kind === name)
            if (!field) throw new Error('Missing FormField fixture ' + name)
            switch (field.kind) {
                case 'text':
                case 'password':
                    return [{ ...field, maxLength: 40 }]
                case 'number':
                    return [{ ...field, min: 0, max: 100, step: 1 }]
                case 'textarea':
                    return [{ ...field, maxLength: 80 }]
                case 'stepper':
                    return [{ ...field, min: 0, max: 10, step: 2 }]
                case 'slider':
                case 'range-slider':
                    return [{ ...field, min: 0, max: 100, step: 5 }]
                case 'rate':
                    return [field, { ...field, name: 'half-rate', labelKey: undefined, label: message('Half-star rating'), count: 4, allowHalf: true }]
                case 'radio-group':
                    return [field, { ...field, name: 'radio-group-empty', labelKey: undefined, label: message('No radio option selected') }]
                case 'checkbox-group':
                    return [field, { ...field, name: 'checkbox-group-empty', labelKey: undefined, label: message('No checkbox option selected') }]
                case 'picker':
                    return [field, { ...field, name: 'picker-empty', labelKey: undefined, label: message('No picker option selected') }, { ...field, name: 'multi-picker', labelKey: undefined, label: message('Two columns'), columns: [fixtureOptions(translate), fixtureOptions(translate)] }]
                case 'cascader':
                case 'tree-select':
                    return [
                        { ...field, options: () => [...(typeof field.options === 'function' ? field.options() : field.options), { id: 'disabled', value: 'unavailable', label: message('Unavailable'), disabled: true }] },
                        { ...field, name: field.kind + '-empty', labelKey: undefined, label: message(field.kind === 'cascader' ? 'Empty cascader' : 'No tree node selected') },
                        { ...field, name: field.kind + '-no-options', labelKey: undefined, label: message(field.kind === 'cascader' ? 'No Cascader choices' : 'No TreeSelect choices'), options: [] },
                    ]
                case 'calendar':
                    return [
                        { ...field, minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) },
                        { ...field, name: 'calendar-empty', labelKey: undefined, label: message('No date selected'), minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) },
                    ]
                case 'date-range':
                    return [
                        { ...field, minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) },
                        { ...field, name: 'date-range-empty', labelKey: undefined, label: message('No date range selected'), minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) },
                    ]
                case 'date-picker':
                    return [{ ...field, start: '2026/12/08', end: '2026/12/20' }]
                case 'datetime-picker':
                    return [{ ...field, start: '2026/12/08 09:15', end: '2026/12/20 11:45' }]
                case 'upload':
                    return [{ ...field, accept: 'image/*', maxFiles: 2, maxSizeBytes: 100_000 }]
                default:
                    return [field]
            }
        })
        const variants: FormData = {
            'calendar-empty': '',
            'date-range-empty': { start: '', end: '' },
            'radio-group-empty': '',
            'checkbox-group-empty': [],
            'picker-empty': [],
            'cascader-empty': [],
            'cascader-no-options': [],
            'tree-select-empty': [],
            'tree-select-no-options': [],
            'half-rate': 2.5,
            'multi-picker': ['automatic', 'manual'],
        }
        return [
            submit(
                withFieldState({
                    id: source.id,
                    title: message(fieldGroup.title),
                    submitActionId: source.submitActionId,
                    fields,
                    read: () => {
                        const initial = source.read?.() ?? source.initial ?? {}
                        return Object.fromEntries(
                            fields.map(({ name }) => {
                                const value = variants[name] ?? initial[name]
                                if (value === undefined) throw new Error('Missing initial FormField value: ' + name)
                                return [name, value]
                            }),
                        )
                    },
                }),
                fieldGroup.title,
            ),
            fieldControls,
        ]
    }

    const compact = createFormFixture('playground-editor', true, translate)
    const names = scenario === 'cross-field' ? ['text', 'number'] : ['text']
    return [
        submit({
            id: compact.id,
            title: message('Edit example'),
            submitActionId: compact.submitActionId,
            fields: compact.fields.filter(({ name }) => names.includes(name)),
            initial: scenario === 'cross-field' ? { text: 'Demo', number: 5 } : { text: '' },
            get rules(): FormConfig['rules'] {
                return {
                    text: [
                        { required: true, message: translate('Enter a name') },
                        {
                            pattern: /^[\p{L}][\p{L} .'-]*$/u,
                            message: translate('Use letters for the example name'),
                        },
                    ],
                    ...(scenario === 'cross-field'
                        ? {
                              number: [
                                  {
                                      validator: (value: unknown, context?: { formData: Record<string, unknown> }) => typeof value === 'number' && value >= String(context?.formData.text ?? '').length,
                                      message: translate('Budget must be at least the length of the name'),
                                  },
                              ],
                          }
                        : {}),
                }
            },
        }),
    ]
}
