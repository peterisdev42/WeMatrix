import type { CompositionPattern } from '../widget/registry'
import type { FormFieldKind } from './types'

type FieldEntry = readonly [control: string, value: string, required?: readonly string[], optional?: readonly string[]]
const text = ['placeholder', 'maxLength'] as const
const numeric = ['min', 'max', 'step'] as const
const choices = ['options'] as const
const calendar = ['minDate', 'maxDate', 'switchMode'] as const
const time = ['start', 'end'] as const
const definitions = {
    text: ['form-input', 'Cell + Input', 'string', [], text],
    textarea: ['form-input', 'Cell → Sheet + Form + FormItem + Textarea', 'string', [], text],
    password: ['form-input', 'Cell + password input', 'string', [], [...text, 'allowReveal']],
    number: ['form-input', 'Cell + Input(type=number)', 'number | null', [], [...text, ...numeric]],
    stepper: ['inline-control', 'Cell note + Stepper', 'number', [], numeric],
    switch: ['inline-control', 'Cell rightIcon + Switch', 'boolean'],
    checkbox: ['inline-control', 'Cell rightIcon + square Checkbox', 'boolean'],
    'radio-group': ['popup-input', 'Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons', 'scalar', choices],
    'checkbox-group': ['popup-input', 'Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons', 'scalar[]', choices],
    picker: ['popup-input', 'Cell(arrow) → Popup(bottom) + Picker', 'scalar[]', ['columns']],
    cascader: ['popup-input', 'Cell(arrow) → Cascader', 'scalar[]', choices],
    'tree-select': ['popup-input', 'Cell(arrow) → Popup + TreeSelect + Buttons', 'scalar[]', choices],
    calendar: ['popup-input', 'Cell(arrow) → Calendar(single)', 'YYYY-MM-DD', [], calendar],
    'date-range': ['popup-input', 'Cell(arrow) → Calendar(range)', 'DateRange', [], calendar],
    'date-picker': ['popup-input', 'Cell(arrow) → Popup(bottom) + DateTimePicker(date)', 'YYYY-MM-DD', [], time],
    'time-picker': ['popup-input', 'Cell(arrow) → Popup(bottom) + DateTimePicker(time)', 'HH:mm', [], time],
    'datetime-picker': ['popup-input', 'Cell(arrow) → Popup(bottom) + DateTimePicker(datetime)', 'YYYY-MM-DD HH:mm', [], time],
    'color-picker': ['popup-input', 'Cell → Popup + palette/RGBA/HEX + Buttons', 'color string', [], ['swatchColors', 'enableAlpha', 'format']],
    slider: ['inline-control', 'Cell description + Slider; live note', 'number', [], numeric],
    'range-slider': ['inline-control', 'Cell description + Slider(range); live note', '[number, number]', [], numeric],
    rate: ['inline-control', 'Cell note + Rate', 'number', [], ['count', 'allowHalf']],
    segmented: ['inline-control', 'Cell description + Segmented (legacy only)', 'scalar', choices],
    upload: ['file-media', 'Cell → chooser or Popup + Upload(autoUpload=false)', 'File[]', [], ['accept', 'maxFiles', 'maxSizeBytes']],
    readonly: ['display', 'Cell + note', 'string'],
} as const satisfies Record<FormFieldKind, readonly [CompositionPattern, ...FieldEntry]>

export const formFieldCatalog: Readonly<Record<FormFieldKind, FieldEntry>> = Object.freeze(Object.fromEntries(Object.entries(definitions).map(([kind, [, ...entry]]) => [kind, entry as FieldEntry])) as Record<FormFieldKind, FieldEntry>)

export function formFieldPattern(kind: FormFieldKind): CompositionPattern {
    return definitions[kind][0]
}

export function isFormFieldKind(kind: unknown): kind is FormFieldKind {
    return typeof kind === 'string' && Object.hasOwn(formFieldCatalog, kind)
}
