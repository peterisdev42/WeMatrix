import type { FormFieldKind } from './types'

type FieldEntry = readonly [control: string, value: string, required?: readonly string[], optional?: readonly string[]]
const text = ['placeholder', 'maxLength'] as const
const numeric = ['min', 'max', 'step'] as const
const choices = ['options'] as const
const calendar = ['minDate', 'maxDate'] as const
const time = ['start', 'end'] as const
const source = {
    text: ['Input', 'string', [], text],
    textarea: ['Textarea', 'string', [], text],
    password: ['Input(type=password)', 'string', [], text],
    number: ['Input(type=number)', 'number | null', [], [...text, ...numeric]],
    stepper: ['Stepper', 'number', [], numeric],
    switch: ['Switch', 'boolean'],
    checkbox: ['Checkbox', 'boolean'],
    'radio-group': ['RadioGroup + Radio', 'scalar', choices],
    'checkbox-group': ['CheckboxGroup + Checkbox', 'scalar[]', choices],
    picker: ['Arrow → Popup(bottom) + Picker', 'scalar[]', ['columns']],
    cascader: ['Arrow → Cascader', 'scalar[]', choices],
    'tree-select': ['Arrow → Popup + TreeSelect + Buttons', 'scalar[]', choices],
    calendar: ['Arrow → Calendar(single)', 'YYYY-MM-DD', [], calendar],
    'date-range': ['Arrow → Calendar(range)', 'DateRange', [], calendar],
    'date-picker': ['Arrow → Popup(bottom) + DateTimePicker(date)', 'YYYY-MM-DD', [], time],
    'time-picker': ['Arrow → Popup(bottom) + DateTimePicker(time)', 'HH:mm', [], time],
    'datetime-picker': ['Arrow → Popup(bottom) + DateTimePicker(datetime)', 'YYYY-MM-DD HH:mm', [], time],
    'color-picker': ['Arrow → Popup + ColorPicker + Buttons', 'color string', [], ['swatchColors']],
    slider: ['Slider', 'number', [], numeric],
    'range-slider': ['Slider(range)', '[number, number]', [], numeric],
    rate: ['Rate', 'number', [], ['count', 'allowHalf']],
    segmented: ['Segmented', 'scalar', choices],
    upload: ['Upload(autoUpload=false)', 'File[]', [], ['accept', 'maxFiles', 'maxSizeBytes']],
    readonly: ['Plain text', 'string'],
} as const satisfies Record<FormFieldKind, FieldEntry>

export const formFieldCatalog: Readonly<Record<FormFieldKind, FieldEntry>> = Object.freeze(source)

export function isFormFieldKind(kind: unknown): kind is FormFieldKind {
    return typeof kind === 'string' && Object.hasOwn(formFieldCatalog, kind)
}
