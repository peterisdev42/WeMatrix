import type { FormFieldKind } from '../form/types'
import type { WidgetKind } from '../widget/types'

// Transcribed from Playground Refinement SPEC §§3–4 and §6.3.
export const specPlaygroundFamilies = {
    information: {
        'read-only': ['readonly', 'readonly-multiline', 'readonly-collapse'],
        'copy-text': ['copy-text'],
        secret: ['secret'],
        status: ['status'],
        tag: ['tag'],
        avatar: ['avatar'],
    },
    'input-controls': {
        input: ['text', 'password', 'number'],
        textarea: ['textarea'],
        stepper: ['stepper'],
        switch: ['switch'],
        checkbox: ['checkbox', 'checkbox-group'],
        radio: ['radio-group'],
        segmented: ['segmented'],
        slider: ['slider', 'range-slider'],
        rate: ['rate'],
    },
    selectors: {
        'action-sheet': ['action-sheet', 'action-menu'],
        picker: ['picker', 'duration'],
        cascader: ['cascader'],
        'tree-select': ['tree-select'],
        calendar: ['calendar', 'date-range'],
        'datetime-picker': ['date-picker', 'time-picker', 'datetime-picker'],
        'color-picker': ['color-picker'],
    },
    'file-media': {
        'file-picker': ['file-picker'],
        upload: ['file-upload', 'image-upload', 'avatar-upload'],
    },
    'navigation-actions': {
        navigation: ['navigation'],
        'external-link': ['external-link'],
        action: ['action'],
        'confirm-action': ['confirm-action', 'danger-action'],
        download: ['download'],
        share: ['share'],
    },
    swipe: {
        'swipe-cell': ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page'],
    },
    forms: {
        'form-entry': ['form-dialog', 'form-page'],
    },
} as const satisfies Record<string, Record<string, readonly WidgetKind[]>>

export const specPlaygroundFieldGroups = [
    ['text', 'password', 'number', 'textarea', 'stepper'],
    ['switch', 'checkbox', 'radio-group', 'checkbox-group', 'segmented', 'slider', 'range-slider', 'rate'],
    ['picker', 'cascader', 'tree-select', 'calendar', 'date-range', 'date-picker', 'time-picker', 'datetime-picker', 'color-picker'],
    ['upload', 'readonly'],
] as const satisfies readonly (readonly FormFieldKind[])[]

export const specPlaygroundSharedPages = ['cell-layout', 'theme-locale', 'skeleton-layout', 'editing-binding', 'operation-feedback'] as const
