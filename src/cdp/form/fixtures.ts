import type { LocalText } from '../core/values'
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

export type FixtureTranslate = (text: string) => string

export function fixtureOptions(translate: FixtureTranslate) {
    return sampleOptions.map((option) => ({ ...option, label: () => translate(option.label) }))
}
export function fixtureTree(translate: FixtureTranslate) {
    return sampleTree.map((option) => ({
        ...option,
        label: () => translate(option.label),
        children: 'children' in option ? option.children.map((child) => ({ ...child, label: () => translate(child.label) })) : undefined,
    }))
}

const date = '2026-12-11'
export const fixtureCalendarMonths = { minDate: new Date(2026, 10, 1), maxDate: new Date(2027, 0, 31) }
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
    calendar: { ...name('calendar', 'Calendar'), ...fixtureCalendarMonths },
    'date-range': { ...name('date-range', 'Date range'), ...fixtureCalendarMonths },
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

function localizeField(field: FormFieldConfig, translate: FixtureTranslate): FormFieldConfig {
    const localizedText = (text: LocalText): LocalText => (typeof text === 'string' ? () => translate(text) : text)
    const caption = { label: localizedText(field.label ?? field.name), labelKey: undefined }
    switch (field.kind) {
        case 'radio-group':
        case 'checkbox-group':
        case 'segmented':
            return { ...field, ...caption, options: fixtureOptions(translate) }
        case 'picker':
            return { ...field, ...caption, columns: [fixtureOptions(translate)] }
        case 'cascader':
        case 'tree-select':
            return { ...field, ...caption, options: fixtureTree(translate) }
        default:
            return { ...field, ...caption }
    }
}

export function createFormFieldFixture<K extends FormFieldKind>(kind: K, translate: FixtureTranslate) {
    // Localization preserves the kind and only replaces captions and option sources.
    const field = localizeField(allFields[kind], translate)
    const initial = values[kind]
    const value = typeof initial === 'string' && (kind === 'text' || kind === 'textarea' || kind === 'readonly') ? translate(initial) : structuredClone(initial)
    return { field, value: value as FormFieldValues[K] }
}

export function createFormFixture(id: string, compact = false, translate?: FixtureTranslate): FormConfig {
    const fields: readonly FormFieldConfig[] = compact ? [allFields.text, allFields.number, allFields.switch] : Object.values(allFields)
    const localizedText = (text: LocalText): LocalText => (translate && typeof text === 'string' ? () => translate(text) : text)
    const getInitial = () => {
        const initial: FormData = {}
        for (const field of fields) {
            const value = values[field.kind]
            initial[field.name] = translate && typeof value === 'string' && ['text', 'textarea', 'readonly'].includes(field.kind) ? translate(value) : value
        }
        return initial
    }
    return {
        id,
        fields: translate ? fields.map((field) => localizeField(field, translate)) : fields,
        ...(translate ? { read: getInitial } : { initial: getInitial() }),
        submitActionId: 'fixture-submit',
        title: localizedText('Edit example'),
        get rules() {
            return { text: [{ required: true, message: translate?.('Enter a name') ?? 'Enter a name' }] }
        },
    }
}
