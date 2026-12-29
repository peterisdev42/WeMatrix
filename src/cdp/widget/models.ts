import { computed, watch } from 'vue'
import type { ComputedRef } from 'vue'
import { resolveValue } from '../core/values'
import type { DateRange, Range, Scalar, WriteResult } from '../core/values'
import { useOperation } from '../runtime/operation'
import type { WidgetConfig } from './types'

export type EditorValue = string | number | boolean | File | File[] | Scalar[] | Range | DateRange | null

export const isScalar = (value: unknown): value is Scalar => typeof value === 'boolean' || typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))
export const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
export const isRange = (value: unknown): value is Range => Array.isArray(value) && value.length === 2 && value.every(isNumber)
export const isSelection = (value: unknown): value is Scalar[] => Array.isArray(value) && value.every(isScalar)
export const isDateRange = (value: unknown): value is DateRange => typeof value === 'object' && value !== null && 'start' in value && 'end' in value && typeof value.start === 'string' && typeof value.end === 'string'
export const isFiles = (value: unknown): value is File[] => Array.isArray(value) && value.every((file) => file instanceof File)

export function bindingOf(widget: WidgetConfig) {
    return 'binding' in widget ? widget.binding : undefined
}

export function useWidgetModel(widget: ComputedRef<WidgetConfig>, t: (key: string) => string) {
    const op = useOperation()
    const bound = computed(() => bindingOf(widget.value))
    const value = computed<unknown>(() => bound.value?.read())
    const unavailable = computed(() => !resolveValue(bound.value?.available ?? true))
    const disabled = computed(() => resolveValue(widget.value.disabled ?? false) || unavailable.value)
    const readonly = computed(() => Boolean(bound.value && (resolveValue(bound.value.readonly ?? false) || !bound.value.write)))
    const error = computed(() => op.error.value ?? resolveValue(bound.value?.error))
    watch(
        [disabled, readonly],
        ([disabled, readonly]) => {
            if (disabled || readonly) op.cancel()
        },
        { flush: 'sync' },
    )
    watch([() => widget.value.id, bound], op.cancel, { flush: 'sync' })

    function commit(next: EditorValue) {
        return op.run((signal) => {
            const config = widget.value
            if (disabled.value || readonly.value || signal.aborted) return { ok: false, error: t('cdp.unavailable') }
            const invalid: WriteResult = { ok: false, error: t('cdp.invalidValue') }
            switch (config.kind) {
                case 'text':
                case 'textarea':
                case 'password':
                case 'color-picker':
                case 'calendar':
                case 'date-picker':
                case 'time-picker':
                case 'datetime-picker':
                    return typeof next === 'string' ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'number':
                case 'duration':
                    return next === null || isNumber(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'slider':
                case 'stepper':
                case 'rate':
                    return isNumber(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'checkbox':
                case 'switch':
                    return typeof next === 'boolean' ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'radio-group':
                case 'action-sheet':
                case 'segmented':
                    return isScalar(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'picker':
                case 'cascader':
                case 'tree-select':
                case 'checkbox-group':
                    return isSelection(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'range-slider':
                    return isRange(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'date-range':
                    return isDateRange(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'avatar-upload':
                case 'file-picker':
                    return next === null || next instanceof File ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                case 'file-upload':
                case 'image-upload':
                    return isFiles(next) ? (config.binding.write?.(next, signal) ?? invalid) : invalid
                default:
                    return invalid
            }
        })
    }
    return { value, error, failure: op.failure, pending: op.pending, disabled, unavailable, readonly, commit, reset: op.cancel }
}
