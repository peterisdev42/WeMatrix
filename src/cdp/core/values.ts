import type { IconName } from '@/icons'

export type CdpIconName = IconName
export type ValueSource<T> = T | (() => T)
export type LocalText = ValueSource<string>
export type Scalar = string | number | boolean
export type Range = [number, number]
export type DateRange = { start: string; end: string }

export type Caption = { label: LocalText; labelKey?: never } | { label?: never; labelKey: string }

export type Option = { id: string; label: LocalText; value: Scalar; disabled?: ValueSource<boolean>; colorSwatch?: string }
export type TreeOption = Option & { children?: readonly TreeOption[] }
export type NumericLimits = { min?: number; max?: number; step?: number }
export type CalendarLimits = { minDate?: Date; maxDate?: Date; switchMode?: 'month' | 'year-month' | 'none' }
export type ColorOptions = { swatchColors?: readonly string[] | null; enableAlpha?: boolean; format?: 'HEX' | 'HEX8' | 'RGB' | 'RGBA' | 'HSL' | 'HSLA' | 'HSV' | 'HSVA' | 'CMYK' | 'CSS' }
export type FileLimits = { accept?: string; maxFiles?: number; maxSizeBytes?: number }

export type WriteFailure = { ok: false; error: string; kind?: 'toast' | 'field' | 'business' }
export type WriteResult = { ok: true } | WriteFailure
export type RowState = 'idle' | 'loading' | 'saving' | 'error' | 'disabled' | 'readonly'

export interface WidgetBinding<T> {
    read: () => T
    write?: (value: T, signal: AbortSignal) => WriteResult | Promise<WriteResult>
    available?: ValueSource<boolean>
    readonly?: ValueSource<boolean>
    error?: ValueSource<string | undefined>
}

export type Validator<T> = (value: T) => string | undefined | Promise<string | undefined>

export function resolveValue<T>(value: ValueSource<T>): T
export function resolveValue(value: unknown): unknown {
    return typeof value === 'function' ? value() : value
}
