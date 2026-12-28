import type { Option, Scalar, TreeOption } from '../core/values'
import { resolveValue } from '../core/values'
import type { WidgetConfig } from './types'
import type { FormFieldConfig } from '../form/types'
import { isScalar, isSelection } from './models'

export function dateDisplay(value: string) {
    return value.replace(/^(\d{4})-(\d{2})-(\d{2})/u, '$1/$2/$3')
}

export function encode(value: Scalar): string {
    return typeof value + ':' + String(value)
}

export function present(option: Option) {
    return { value: encode(option.value), label: resolveValue(option.label), disabled: resolveValue(option.disabled ?? false) }
}

export function findOption<T extends Option>(options: readonly T[], key: unknown) {
    return options.find(({ value, disabled }) => encode(value) === key && !resolveValue(disabled ?? false))
}

export function treeOptions(options: readonly TreeOption[]): Array<ReturnType<typeof present> & { children?: ReturnType<typeof treeOptions> }> {
    return options.map((option) => {
        const children = option.children && treeOptions(option.children)
        return { ...present(option), children, disabled: !hasTreeChoice([option]) }
    })
}

export function treePath(options: readonly TreeOption[], keys: readonly unknown[]): Scalar[] | undefined {
    const out: Scalar[] = []
    let level = options
    for (const key of keys) {
        const option = level.find(({ value, disabled }) => encode(value) === key && !resolveValue(disabled ?? false))
        if (!option) return
        out.push(option.value)
        level = option.children ?? []
    }
    return out
}

export function choiceSummary(options: readonly Option[], value: unknown, unknown: string) {
    const single = isScalar(value)
    const values = isSelection(value) ? value : single ? [value] : []
    const labels: string[] = []
    for (const key of values) {
        const option = options.find((candidate) => candidate.value === key)
        if (!option) return single && key === '' ? '' : unknown
        labels.push(resolveValue(option.label))
    }
    return labels.join(', ')
}

export function pickerSummary(columns: readonly (readonly Option[])[], values: readonly Scalar[], unknown: string): string {
    if (!values.length) return ''
    if (values.length !== columns.length) return unknown
    const labels: string[] = []
    for (const [index, value] of values.entries()) {
        const option = columns[index]?.find((candidate) => candidate.value === value)
        if (!option) return unknown
        labels.push(resolveValue(option.label))
    }
    return labels.join(' / ')
}

export function treeSummary(options: readonly TreeOption[], values: readonly Scalar[], unknown: string): string {
    let level = options
    const labels: string[] = []
    for (const value of values) {
        const option = level.find((candidate) => candidate.value === value)
        if (!option) return unknown
        labels.push(resolveValue(option.label))
        level = option.children ?? []
    }
    return labels.join(' / ')
}

export function optionEnabled(option: Pick<Option, 'disabled'>) {
    return !resolveValue(option.disabled ?? false)
}

function hasTreeChoice(options: readonly TreeOption[]): boolean {
    return options.some((option) => optionEnabled(option) && (!option.children || hasTreeChoice(option.children)))
}

export function canSelect(config: WidgetConfig | FormFieldConfig, actionAvailable?: (id: string) => boolean): boolean {
    switch (config.kind) {
        case 'action-menu':
            return config.actions.some((option) => optionEnabled(option) && actionAvailable?.(option.actionId))
        case 'action-sheet':
        case 'radio-group':
        case 'checkbox-group':
        case 'segmented':
            return resolveValue(config.options).some(optionEnabled)
        case 'picker': {
            const columns = resolveValue(config.columns)
            return columns.length > 0 && columns.every((column) => column.some(optionEnabled))
        }
        case 'duration':
            return config.amounts.length > 0 && config.units.length > 0
        case 'cascader':
        case 'tree-select':
            return hasTreeChoice(resolveValue(config.options))
        case 'calendar':
        case 'date-range':
            return (!config.minDate || Number.isFinite(config.minDate.getTime()))
                && (!config.maxDate || Number.isFinite(config.maxDate.getTime()))
                && (!config.minDate || !config.maxDate || config.minDate <= config.maxDate)
        case 'date-picker':
        case 'time-picker':
        case 'datetime-picker':
            return config.start === undefined || config.end === undefined || config.start <= config.end
        default:
            return true
    }
}

export function numericDraft(value: string): number | null | undefined {
    const text = value.trim()
    if (!text) return null
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return
    const next = Number(text)
    if (Number.isFinite(next)) return next
}

export function textareaSummary(value: string) {
    return value.split(/\r\n|\r|\n/u).find((line) => line.trim())?.trim() ?? ''
}
