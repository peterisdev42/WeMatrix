import type { FormFieldKind, WidgetKind } from '../index'

const activate = ['enabled', 'disabled'] as const
const edit = [...activate, 'readonly', 'unavailable'] as const
const populated = ['populated'] as const
const optional = ['empty', ...populated] as const
const draft = ['opened', 'canceled'] as const
const lifecycle = ['pending', 'success', 'error', 'retry', 'aborted'] as const
const persisted = [...edit, ...lifecycle] as const
const input = [...persisted, ...optional, ...draft, 'invalid'] as const
const selector = [...edit, ...populated, ...draft, 'disabled-option'] as const
const action = [...activate, 'unavailable', ...lifecycle] as const
const swipe = [...action, 'swipe-closed', 'swipe-open', 'disabled-option', 'keyboard', 'canceled'] as const
const form = [...action, ...draft, 'pristine', 'dirty', 'invalid', 'readonly-fields', 'disabled-fields'] as const

// The applicability oracle is maintained against the approved SPEC independently of the Playground.
export const interactiveWidgetOracle = {
    readonly: [...optional, 'long'],
    'readonly-multiline': [...optional, 'long'],
    'readonly-collapse': [...activate, ...optional, 'long', 'expanded', 'collapsed'],
    'copy-text': [...action, ...optional],
    secret: [...activate, ...optional, 'concealed', 'revealed', 'remount'],
    status: ['neutral', 'success-tone', 'warning', 'error-tone'],
    tag: ['tag-themes', 'single', 'multiple', 'note-placement', 'label-placement'],
    avatar: ['image', 'missing-image', 'image-loading', 'image-error', 'fallback'],
    text: input,
    textarea: [...input, 'max-length'],
    password: input,
    number: [...input, 'bounds'],
    stepper: [...persisted, 'minimum', 'populated', 'maximum', 'step'],
    switch: [...persisted, 'on', 'off', 'rollback'],
    checkbox: [...persisted, 'checked', 'unchecked'],
    'checkbox-group': [...persisted, ...optional, ...draft, 'partial', 'disabled-option'],
    'radio-group': [...persisted, ...optional, ...draft, 'disabled-option'],
    segmented: [...edit, ...populated, 'disabled-option'],
    slider: [...edit, 'minimum', 'maximum', 'step', 'drag'],
    'range-slider': [...edit, 'minimum', 'maximum', 'step', 'drag', 'ordered'],
    rate: [...edit, ...optional, 'half', 'maximum'],
    'action-sheet': selector,
    'action-menu': [...action, ...draft, 'disabled-option', 'destructive'],
    picker: [...selector, ...lifecycle, 'empty', 'multiple'],
    duration: [...edit, ...populated, ...draft, ...lifecycle, 'empty', 'milliseconds'],
    cascader: [...selector, 'empty', 'empty-result'],
    'tree-select': [...selector, 'empty', 'empty-result'],
    calendar: [...selector, 'empty', 'bounds'],
    'date-range': [...selector, 'empty', 'bounds', 'ordered'],
    'date-picker': [...edit, ...populated, ...draft, 'bounds'],
    'time-picker': [...edit, ...populated, ...draft, 'bounds'],
    'datetime-picker': [...edit, ...populated, ...draft, 'bounds'],
    'color-picker': [...edit, ...populated, ...draft, 'preset'],
    'file-picker': [...persisted, ...optional, 'invalid-type', 'canceled'],
    'file-upload': [...persisted, ...optional, ...draft, 'invalid-type', 'invalid-size', 'remove'],
    'image-upload': [...persisted, ...optional, ...draft, 'invalid-type', 'invalid-size', 'invalid-count', 'multiple', 'preview', 'remove'],
    'avatar-upload': [...persisted, ...optional, ...draft, 'invalid-type', 'invalid-size', 'preview', 'remove'],
    navigation: action,
    'external-link': action,
    action,
    'confirm-action': [...action, ...draft],
    'danger-action': [...action, ...draft, 'destructive'],
    download: action,
    share: action,
    'swipe-navigation': swipe,
    'swipe-avatar': swipe,
    'swipe-status': [...swipe, 'neutral', 'success-tone', 'warning', 'error-tone'],
    'swipe-action': swipe,
    'form-dialog': form,
    'form-page': [...form, 'back-guard'],
    'swipe-form-page': [...new Set([...form, ...swipe, 'back-guard'])],
} as const satisfies Record<WidgetKind, readonly string[]>

const field = [...activate, 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock'] as const
const fieldSelector = [...field, ...draft, ...populated] as const
export const interactiveFieldOracle = {
    text: [...field, ...optional, 'max-length'],
    textarea: [...field, ...optional, 'max-length'],
    password: [...field, ...optional, 'max-length', 'concealed'],
    number: [...field, ...optional, 'bounds'],
    stepper: [...field, 'minimum', 'maximum', 'step'],
    switch: [...field, 'on', 'off'],
    checkbox: [...field, 'checked', 'unchecked'],
    'radio-group': [...field, ...optional, 'disabled-option'],
    'checkbox-group': [...field, ...optional, 'partial', 'disabled-option'],
    picker: [...fieldSelector, 'empty', 'multiple', 'disabled-option'],
    cascader: [...fieldSelector, 'empty', 'empty-result', 'disabled-option'],
    'tree-select': [...fieldSelector, 'empty', 'empty-result', 'disabled-option'],
    calendar: [...fieldSelector, 'empty', 'bounds'],
    'date-range': [...fieldSelector, 'empty', 'ordered', 'bounds'],
    'date-picker': [...fieldSelector, 'bounds'],
    'time-picker': [...fieldSelector, 'bounds'],
    'datetime-picker': [...fieldSelector, 'bounds'],
    'color-picker': [...fieldSelector, 'preset'],
    slider: [...field, 'minimum', 'maximum', 'step', 'drag'],
    'range-slider': [...field, 'minimum', 'maximum', 'step', 'drag', 'ordered'],
    rate: [...field, ...optional, 'half', 'maximum'],
    segmented: [...field, ...populated, 'disabled-option'],
    upload: [...field, ...optional, 'multiple', 'invalid-type', 'invalid-size', 'invalid-count', 'remove'],
    readonly: ['populated', 'readonly'],
} as const satisfies Record<FormFieldKind, readonly string[]>
