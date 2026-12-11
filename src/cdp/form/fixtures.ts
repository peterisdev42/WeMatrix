import type { FormConfig, FormData, FormFieldConfig, FormFieldKind, FormFieldValues } from './types'

export const sampleOptions = [
    { id: 'automatic', label: 'Automatic', value: 'automatic' },
    { id: 'manual', label: 'Manual', value: 'manual' },
    { id: 'disabled', label: 'Unavailable', value: 'unavailable', disabled: true },
] as const

export const sampleTree = [
    { id: 'team', label: 'Team', value: 'team', children: [{ id: 'design', label: 'Design', value: 'design' }] },
    { id: 'operations', label: 'Operations', value: 'operations' },
] as const

const date = '2026-12-11'
const name = <K extends string>(kind: K, label: string) => ({ name: kind, kind, label })

const allFields = {
    text: name('text', 'Name'),
    textarea: name('textarea', 'Notes'),
    password: name('password', 'Password'),
    number: name('number', 'Budget'),
    stepper: name('stepper', 'Quantity'),
    switch: name('switch', 'Enabled'),
    checkbox: name('checkbox', 'Opt in'),
    'radio-group': { ...name('radio-group', 'Radio'), options: sampleOptions },
    'checkbox-group': { ...name('checkbox-group', 'Checkbox group'), options: sampleOptions },
    picker: { ...name('picker', 'Picker'), columns: [sampleOptions] },
    cascader: { ...name('cascader', 'Cascader'), options: sampleTree },
    'tree-select': { ...name('tree-select', 'Tree select'), options: sampleTree },
    calendar: name('calendar', 'Calendar'),
    'date-range': name('date-range', 'Date range'),
    'date-picker': name('date-picker', 'Date picker'),
    'time-picker': name('time-picker', 'Time picker'),
    'datetime-picker': name('datetime-picker', 'Date and time'),
    'color-picker': name('color-picker', 'Color'),
    slider: name('slider', 'Slider'),
    'range-slider': name('range-slider', 'Range slider'),
    rate: name('rate', 'Rating'),
    segmented: { ...name('segmented', 'Segmented'), options: sampleOptions },
    upload: name('upload', 'Upload'),
    readonly: name('readonly', 'Read-only detail'),
} satisfies { [K in FormFieldKind]: FormFieldConfig<K> }

export function createFormFixture(id: string, compact = false): FormConfig {
    const values: FormFieldValues = {
        text: 'Example',
        textarea: 'Visible notes',
        password: '',
        number: 5,
        stepper: 2,
        switch: true,
        checkbox: false,
        'radio-group': 'automatic',
        'checkbox-group': ['manual'],
        picker: ['automatic'],
        cascader: ['team', 'design'],
        'tree-select': ['team', 'design'],
        calendar: date,
        'date-range': { start: date, end: '2026-12-16' },
        'date-picker': date,
        'time-picker': '10:30',
        'datetime-picker': date + ' 10:30',
        'color-picker': '#0052d9',
        slider: 40,
        'range-slider': [20, 60],
        rate: 3,
        segmented: 'manual',
        upload: [],
        readonly: 'Visible but not editable',
    }
    const fields: readonly FormFieldConfig[] = compact ? [allFields.text, allFields.number, allFields.switch] : Object.values(allFields)
    const initial: FormData = {}
    for (const field of fields) initial[field.name] = values[field.kind]
    return {
        id,
        fields,
        initial,
        submitActionId: 'fixture-submit',
        title: 'Edit example',
        rules: { text: [{ required: true, message: 'Enter a name' }] },
    }
}
