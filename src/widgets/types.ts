import type { IconName } from '@/icons'

interface WidgetValues {
    readonly: string
    'copy-text': string
    secret: string
    status: string
    tag: string
    avatar: string
    password: string
    number: number
    stepper: number
    radio: string
    multi: string[]
    cascade: [string, string]
    tree: [string, string]
    color: string
    'date-range': { start: string; end: string }
    time: string
    duration: number | null
    'file-upload': File | null
    'image-upload': File[]
    'avatar-upload': File | null
    'external-link': undefined
    'action-menu': undefined
    download: undefined
    share: undefined
    'danger-action': undefined
    slider: number
    'range-slider': [number, number]
    segmented: string
    text: string
    textarea: string
    switch: boolean
    checkbox: boolean
    'action-sheet': string
    picker: string
    calendar: string
    datetime: string
    'file-picker': File | null
    navigation: undefined
    'confirm-action': undefined
}

type WidgetKind = keyof WidgetValues
export type Widget<K extends WidgetKind = WidgetKind> = {
    [Kind in K]: {
        id: Kind extends 'textarea' ? Kind | 'textarea-limited' : Kind
        kind: Kind
        labelKey: string
        icon: IconName
        disabled?: boolean
        titleBadge?: number
        value: WidgetValues[Kind]
    } & (Kind extends 'textarea' ? { maxLength?: number } : unknown)
}[K]

export type WidgetValue = WidgetValues[WidgetKind]
export type WidgetAction = 'copy-text' | 'navigation' | 'external-link' | 'confirm-action' | 'download' | 'share' | 'danger-action' | 'operation-1' | 'operation-2'
