import type { Option, Scalar, TreeOption } from '../core/values'
import { resolveValue } from '../core/values'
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
    return options.map((option) => ({ ...present(option), children: option.children && treeOptions(option.children) }))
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
    const values = isSelection(value) ? value : isScalar(value) ? [value] : []
    return values
        .map((key) => {
            const option = options.find((candidate) => candidate.value === key)
            return option ? resolveValue(option.label) : unknown
        })
        .join(', ')
}

export function pickerSummary(columns: readonly (readonly Option[])[], values: readonly Scalar[], unknown: string): string {
    return values
        .map((value, index) => {
            const option = columns[index]?.find((candidate) => candidate.value === value)
            return option ? resolveValue(option.label) : unknown
        })
        .join(' / ')
}

export function treeSummary(options: readonly TreeOption[], values: readonly Scalar[], unknown: string): string {
    let level = options
    const labels: string[] = []
    for (const value of values) {
        const option = findOption(level, encode(value))
        if (!option) return unknown
        labels.push(resolveValue(option.label))
        level = option.children ?? []
    }
    return labels.join(' / ')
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
