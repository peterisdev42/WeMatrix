import type { WidgetKind } from '../widget/types'

// Independent applicability inventory from Unification SPEC §§5.2–5.4 and the refinement baseline.
const common = ['default', 'icon', 'description', 'long-text', 'light', 'dark', 'skeleton'] as const
const value = ['value'] as const
const change = [...value, 'disabled', 'readonly', 'saving', 'error'] as const
const edit = [...change, 'cancel'] as const
const optional = [...edit, 'empty'] as const
const validated = [...optional, 'invalid'] as const
const action = ['disabled', 'pending', 'error', 'success'] as const
const confirm = [...action, 'cancel'] as const
const swipe = ['swipe-closed', 'swipe-open', 'swipe-switch', 'swipe-cancel', 'keyboard'] as const
const form = [...confirm, 'invalid', 'saving'] as const
export const widgetStateOracle = {
    readonly: value,
    'readonly-multiline': value,
    'readonly-collapse': [...value, 'collapsed', 'expanded'],
    'copy-text': [...value, ...action],
    secret: [...value, 'disabled', 'empty', 'hidden', 'shown', 'unmounted'],
    status: value,
    tag: value,
    avatar: value,
    text: validated,
    textarea: validated,
    password: validated,
    number: validated,
    stepper: change,
    switch: change,
    checkbox: change,
    'radio-group': edit,
    'checkbox-group': optional,
    'action-sheet': edit,
    picker: optional,
    cascader: optional,
    'tree-select': optional,
    segmented: change,
    slider: change,
    'range-slider': change,
    rate: change,
    'color-picker': edit,
    calendar: edit,
    'date-range': edit,
    'date-picker': edit,
    'time-picker': edit,
    'datetime-picker': edit,
    duration: optional,
    'file-picker': optional,
    'file-upload': validated,
    'image-upload': validated,
    'avatar-upload': validated,
    navigation: action,
    'external-link': action,
    action,
    'action-menu': confirm,
    'confirm-action': confirm,
    'danger-action': confirm,
    download: action,
    share: action,
    'swipe-navigation': [...confirm, ...swipe],
    'swipe-avatar': [...confirm, ...swipe],
    'swipe-status': [...value, ...confirm, ...swipe],
    'swipe-action': [...confirm, ...swipe],
    'form-dialog': form,
    'form-page': form,
    'swipe-form-page': [...form, ...swipe],
} as const satisfies Record<WidgetKind, readonly string[]>

export const widgetStateCases = Object.entries(widgetStateOracle).map(([kind, states]) => ({ kind, states: [...common, ...states] }))
