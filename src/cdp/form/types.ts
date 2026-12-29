import type { FormRule } from 'tdesign-mobile-vue/es/form/type'
import type { CalendarLimits, Caption, ColorOptions, DateRange, FileLimits, LocalText, NumericLimits, Option, Range, Scalar, TreeOption, ValueSource } from '../core/values'

export interface FormFieldValues {
    text: string
    textarea: string
    password: string
    number: number | null
    stepper: number
    switch: boolean
    checkbox: boolean
    'radio-group': Scalar
    'checkbox-group': Scalar[]
    picker: Scalar[]
    cascader: Scalar[]
    'tree-select': Scalar[]
    calendar: string
    'date-range': DateRange
    'date-picker': string
    'time-picker': string
    'datetime-picker': string
    'color-picker': string
    slider: number
    'range-slider': Range
    rate: number
    segmented: Scalar
    upload: File[]
    readonly: string
}

type TextLimits = { placeholder?: LocalText; maxLength?: number }
type Options = { options: ValueSource<readonly Option[]> }
type Tree = { options: ValueSource<readonly TreeOption[]> }
type DateTimeLimits = { start?: string | number; end?: string | number }

interface FormFieldOptions {
    text: TextLimits
    textarea: TextLimits
    password: TextLimits & { allowReveal?: boolean }
    number: TextLimits & NumericLimits
    stepper: NumericLimits
    switch: object
    checkbox: object
    'radio-group': Options
    'checkbox-group': Options
    picker: { columns: ValueSource<readonly (readonly Option[])[]> }
    cascader: Tree
    'tree-select': Tree
    calendar: CalendarLimits
    'date-range': CalendarLimits
    'date-picker': DateTimeLimits
    'time-picker': DateTimeLimits
    'datetime-picker': DateTimeLimits
    'color-picker': ColorOptions
    slider: NumericLimits
    'range-slider': NumericLimits
    rate: { count?: number; allowHalf?: boolean }
    segmented: Options
    upload: FileLimits
    readonly: object
}

export type FormFieldKind = keyof FormFieldValues
export type FormValue = FormFieldValues[FormFieldKind]
export type FormData = Record<string, FormValue>

export type FormFieldConfig<K extends FormFieldKind = FormFieldKind, N extends string = string> = {
    [Kind in K]: Caption & {
        kind: Kind
        name: N
        help?: LocalText
        rules?: readonly FormRule[]
        dependsOn?: readonly string[]
        group?: string
        disabled?: ValueSource<boolean>
        readonly?: ValueSource<boolean>
    } & FormFieldOptions[Kind]
}[K]

type FieldFor<Value, Name extends string> = {
    [K in FormFieldKind]: [Value] extends [FormFieldValues[K]] ? FormFieldConfig<K, Name> : never
}[FormFieldKind]

type FormRules<T extends FormData> = { [N in keyof T]?: readonly FormRule[] }

export type FormConfig<T extends FormData = FormData> = {
    id: string
    fields: readonly (string extends keyof T
        ? FormFieldConfig
        : {
              [N in keyof T & string]: FieldFor<T[N], N>
          }[keyof T & string])[]
    groups?: readonly { id: string; title: LocalText }[]
    rules?: FormRules<T>
    submitActionId: string
    title: LocalText
    description?: LocalText
} & ({ initial: T; read?: never } | { initial?: never; read: () => T })
