import type { IconName } from '@/icons'

interface WidgetValues {
    readonly: string | undefined
    editor: undefined
    'copy-text': string
    secret: string
    status: string
    tag: string
    avatar: string
    password: string
    number: number | undefined
    stepper: number
    radio: ChoiceValue | undefined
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
    'action-sheet': ChoiceValue | undefined
    picker: ChoiceValue | undefined
    calendar: string
    datetime: string
    'file-picker': File | null
    navigation: undefined
    'confirm-action': undefined
}

export type ChoiceValue = string | number | boolean
export type WidgetLabel = { label: string; labelKey?: never } | { labelKey: string; label?: never }
export interface WidgetOption {
    value: ChoiceValue
    label: string
    disabled?: boolean
}
export interface WidgetBranch {
    value: string
    label: string
    children: { value: string; label: string }[]
}
export interface NumberConstraints {
    min?: number
    max?: number
    step?: number
    integer?: boolean
    optional?: boolean
}
type WidgetKind = keyof WidgetValues
type ChoiceKind = 'action-sheet' | 'picker' | 'radio'
type TextKind = 'text' | 'textarea' | 'password' | 'number'

export type Widget<K extends WidgetKind = WidgetKind> = {
    [Kind in K]: WidgetLabel & {
        id: string
        kind: Kind
        icon?: IconName
        description?: string
        disabled?: boolean
        disabledReason?: string
        readOnly?: boolean
        note?: string
        ariaLabel?: string
        titleBadge?: number
        commit?: 'inline' | 'controlled'
        value: WidgetValues[Kind]
    } & (Kind extends TextKind ? { maxLength?: number; name?: string; placeholder?: string; inputMode?: 'text' | 'url' | 'decimal' | 'numeric' } : unknown) &
        (Kind extends ChoiceKind ? { options: readonly WidgetOption[] } : unknown) &
        (Kind extends 'number' ? { constraints?: NumberConstraints; draft?: string } : unknown) &
        (Kind extends 'multi' ? { options: readonly WidgetOption[] } : unknown) &
        (Kind extends 'segmented' ? { options: { value: string; label: string }[] } : unknown) &
        (Kind extends 'tree' | 'cascade' ? { branches: WidgetBranch[] } : unknown) &
        (Kind extends 'action-menu' ? { actions: { id: WidgetAction; label: string }[] } : unknown) &
        (Kind extends 'confirm-action' | 'danger-action' ? { message?: string } : unknown) &
        (Kind extends 'editor' ? { danger?: boolean } : unknown)
}[K]

export type WidgetValue = WidgetValues[WidgetKind]
export type WidgetAction = 'copy-text' | 'navigation' | 'external-link' | 'confirm-action' | 'download' | 'share' | 'danger-action' | 'operation-1' | 'operation-2'
