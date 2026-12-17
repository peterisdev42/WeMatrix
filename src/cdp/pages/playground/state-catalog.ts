import type { FamilyId } from './catalog'
import type { WidgetKind } from '@/cdp'

interface FamilyStateDemo {
    availability?: readonly WidgetKind[]
    persistence?: readonly WidgetKind[]
    adapter?: readonly WidgetKind[]
}

// These are the controls on which a family offers special scenarios, independent of the test oracle.
export const familyStateDemos = {
    'read-only': { availability: ['readonly-collapse'] },
    'copy-text': { availability: ['copy-text'], adapter: ['copy-text'] },
    secret: { availability: ['secret'] },
    status: {},
    tag: {},
    avatar: {},
    input: { availability: ['text', 'password', 'number'], persistence: ['text', 'password', 'number'] },
    textarea: { availability: ['textarea'], persistence: ['textarea'] },
    stepper: { availability: ['stepper'], persistence: ['stepper'] },
    switch: { availability: ['switch'], persistence: ['switch'] },
    checkbox: { availability: ['checkbox', 'checkbox-group'], persistence: ['checkbox', 'checkbox-group'] },
    radio: { availability: ['radio-group'], persistence: ['radio-group'] },
    segmented: { availability: ['segmented'] },
    slider: { availability: ['slider', 'range-slider'] },
    rate: { availability: ['rate'] },
    'action-sheet': { availability: ['action-sheet', 'action-menu'], adapter: ['action-menu'] },
    picker: { availability: ['picker', 'duration'], persistence: ['picker', 'duration'] },
    cascader: { availability: ['cascader'] },
    'tree-select': { availability: ['tree-select'] },
    calendar: { availability: ['calendar', 'date-range'] },
    'datetime-picker': { availability: ['date-picker', 'time-picker', 'datetime-picker'] },
    'color-picker': { availability: ['color-picker'] },
    'file-picker': { availability: ['file-picker'], persistence: ['file-picker'] },
    upload: { availability: ['file-upload', 'image-upload', 'avatar-upload'], persistence: ['file-upload', 'image-upload', 'avatar-upload'] },
    navigation: { availability: ['navigation'], adapter: ['navigation'] },
    'external-link': { availability: ['external-link'], adapter: ['external-link'] },
    action: { availability: ['action'], adapter: ['action'] },
    'confirm-action': { availability: ['confirm-action', 'danger-action'], adapter: ['confirm-action', 'danger-action'] },
    download: { availability: ['download'], adapter: ['download'] },
    share: { availability: ['share'], adapter: ['share'] },
    'swipe-cell': { availability: ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page'], adapter: ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page'] },
    'form-entry': { availability: ['form-dialog', 'form-page'], adapter: ['form-dialog', 'form-page'] },
} as const satisfies Record<FamilyId, FamilyStateDemo>
