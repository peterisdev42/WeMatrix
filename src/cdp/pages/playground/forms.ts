import { createFormFixture, fixtureOptions } from '@/cdp'
import type { FormConfig, FormFieldKind, FormFieldConfig, ListBlock, PageConfig, WidgetConfig } from '@/cdp'
import { scenarioId } from './catalog'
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
        case 'composition':
            return [group('form-compositions', 'Composition', [link('form-entry', 'Dialog and page', 'family', 'form-entry'), link('swipe-page', 'Swipe page', 'family', 'swipe-cell')]), submit({ ...createFormFixture('playground-standalone', true, translate), description: message('Standalone form block') }, 'Composition')]
        case 'field-catalog':
            config.navbar.title = message('Field Catalog')
            return [
                group(
                    'form-fields',
                    'Field Catalog',
                    formFieldGroups.map(({ id, title }) => link(id, title, 'form', id)),
                ),
            ]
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
            return [submit(createFormFixture('playground-page-form', true, translate))]
        case 'swipe-edit':
            return [submit(createFormFixture('playground-swipe-form', true, translate))]
    }

    const fieldGroup = formFieldGroups.find(({ id }) => id === scenario)
    if (fieldGroup) {
        const source = createFormFixture(fieldGroup.id, false, translate)
        const fields: FormFieldConfig[] = fieldGroup.kinds.flatMap((name): FormFieldConfig[] => {
            const field = source.fields.find((entry) => entry.kind === name)
            if (!field) throw new Error('Missing FormField fixture ' + name)
            switch (field.kind) {
                case 'text':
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
                case 'picker':
                    return [field, { ...field, name: 'multi-picker', labelKey: undefined, label: message('Two columns'), columns: [fixtureOptions(translate), fixtureOptions(translate)] }]
                case 'calendar':
                case 'date-range':
                    return [{ ...field, minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) }]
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
        return [
            submit(
                {
                    id: source.id,
                    title: message(fieldGroup.title),
                    submitActionId: source.submitActionId,
                    fields,
                    read: () => {
                        const initial = source.read?.() ?? source.initial ?? {}
                        return Object.fromEntries(
                            fields.map(({ name }) => {
                                const value = name === 'half-rate' ? 2.5 : name === 'multi-picker' ? ['automatic', 'manual'] : initial[name]
                                if (value === undefined) throw new Error('Missing initial FormField value: ' + name)
                                return [name, value]
                            }),
                        )
                    },
                },
                fieldGroup.title,
            ),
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
