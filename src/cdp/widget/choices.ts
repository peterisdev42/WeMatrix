import type { Option, Scalar, TreeOption } from '../core/values'
import { resolveValue } from '../core/values'

export function encode(value: Scalar): string {
    return typeof value + ':' + String(value)
}

export function present(option: Option) {
    return { value: encode(option.value), label: resolveValue(option.label), disabled: resolveValue(option.disabled ?? false) }
}

export function findOption(options: readonly Option[], key: unknown) {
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

export function numericDraft(value: string): number | null | undefined {
    const text = value.trim()
    if (!text) return null
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return
    const next = Number(text)
    if (Number.isFinite(next)) return next
}
