import type { Action, Attachment, Choice, Entry, Interval, Json, Media, RepeatedRecord, Scalar } from './contracts'

export const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
export const string = (value: unknown): value is string => typeof value === 'string'
export const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
export const boolean = (value: unknown): value is boolean => typeof value === 'boolean'
export const scalar = (value: unknown): value is Scalar => string(value) || finite(value)
export const whole = (value: unknown): value is number => finite(value) && Number.isSafeInteger(value) && value >= 0
export const nonempty = (value: unknown): value is string => string(value) && value.trim().length > 0
export const identifier = (value: unknown): value is string => string(value) && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(value)
export const optional = <T>(value: unknown, check: (input: unknown) => input is T): value is T | undefined => value === undefined || check(value)
export const array =
    <T>(check: (input: unknown) => input is T) =>
    (value: unknown): value is T[] =>
        Array.isArray(value) && value.length <= 1000 && Array.from(value).every(check)
export const hasOnly = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).every((key) => keys.includes(key))
export const url = (value: unknown): value is string => {
    if (!string(value) || !/^https?:\/\//i.test(value)) return false
    try {
        const parsed = new URL(value)
        return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password
    } catch (error) {
        if (!(error instanceof TypeError)) throw error
        return false
    }
}

export function json(value: unknown): value is Json {
    let budget = 20_000
    const visit = (entry: unknown, depth: number): boolean => {
        budget -= string(entry) ? entry.length + 1 : 1
        if (depth > 12 || budget < 0) return false
        if (scalar(entry) || entry === null || boolean(entry)) return true
        if (Array.isArray(entry)) return Array.from(entry).every((item) => visit(item, depth + 1))
        return object(entry) && Object.entries(entry).every(([key, item]) => key.length <= 256 && visit(item, depth + 1))
    }
    return visit(value, 0)
}

export function choices(value: unknown, depth = 0): value is readonly Choice[] {
    if (!Array.isArray(value) || value.length > 1000 || depth > 8) return false
    const ids = new Set<Scalar>()
    for (const option of value) {
        if (!object(option) || !hasOnly(option, ['value', 'label', 'description', 'disabled', 'reason', 'children'])) return false
        if (!scalar(option.value) || ids.has(option.value) || !nonempty(option.label) || !optional(option.description, string) || !optional(option.disabled, boolean) || !optional(option.reason, string) || (option.children !== undefined && !choices(option.children, depth + 1))) return false
        ids.add(option.value)
    }
    return true
}

export const file = (value: unknown): value is File => typeof File !== 'undefined' && value instanceof File
export const media = (value: unknown): value is Media => object(value) && hasOnly(value, ['src', 'label']) && string(value.label) && optional(value.src, url)
export const attachment = (value: unknown): value is Attachment => object(value) && hasOnly(value, ['id', 'name', 'size', 'type', 'file', 'reference', 'progress', 'status']) && identifier(value.id) && nonempty(value.name) && whole(value.size) && string(value.type) && optional(value.reference, identifier) && optional(value.file, file) && optional(value.progress, finite) && (value.progress === undefined || (value.progress >= 0 && value.progress <= 100)) && ['queued', 'uploading', 'done', 'failed', 'canceled'].some((status) => status === value.status)
export const entry = (value: unknown): value is Entry => object(value) && hasOnly(value, ['id', 'key', 'value']) && identifier(value.id) && string(value.key) && string(value.value)

export function repeatedRecord(value: unknown): value is RepeatedRecord {
    return object(value) && hasOnly(value, ['id', 'fields']) && identifier(value.id) && object(value.fields) && json(value.fields)
}

export function flattenChoices(options: readonly Choice[], depth = 0, inheritedDisabled = false): { option: Choice; depth: number; disabled: boolean }[] {
    return options.flatMap((option) => {
        const disabled = inheritedDisabled || Boolean(option.disabled)
        return [{ option, depth, disabled }, ...flattenChoices(option.children ?? [], depth + 1, disabled)]
    })
}

export function action(value: unknown): value is Action {
    if (!object(value) || !hasOnly(value, ['actionId', 'payload', 'confirmation']) || !identifier(value.actionId) || (value.payload !== undefined && !json(value.payload))) return false
    const rule = value.confirmation
    if (rule === undefined) return true
    if (!object(rule) || !optional(rule.message, string)) return false
    switch (rule.kind) {
        case 'none':
            return hasOnly(rule, ['kind', 'message'])
        case 'confirm':
        case 'destructive':
            return hasOnly(rule, ['kind', 'message']) && nonempty(rule.message)
        case 'typed-confirm':
            return hasOnly(rule, ['kind', 'message', 'text']) && nonempty(rule.message) && nonempty(rule.text)
        case 'reauthenticate':
        case 'custom':
            return hasOnly(rule, ['kind', 'message', 'extensionId']) && nonempty(rule.message) && identifier(rule.extensionId)
        default:
            return false
    }
}

export const year = (value: unknown): value is string => string(value) && /^(?!0000)\d{4}$/.test(value)
export const month = (value: unknown): value is string => string(value) && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && year(value.slice(0, 4))
export function date(value: unknown): value is string {
    if (!string(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !month(value.slice(0, 7))) return false
    const parsed = new Date(value + 'T00:00:00Z')
    return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}
export const time = (value: unknown): value is string => string(value) && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)
export const datetime = (value: unknown): value is string => string(value) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value) && date(value.slice(0, 10)) && time(value.slice(11).split(/[Z+.-]/)[0]) && Number.isFinite(Date.parse(value))
export const interval =
    (check: (value: unknown) => value is string) =>
    (value: unknown): value is Interval =>
        object(value) && hasOnly(value, ['start', 'end']) && check(value.start) && check(value.end)
export const color = (value: unknown): value is string => string(value) && /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value)

export function cloneValue<T>(value: T): T
export function cloneValue(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(cloneValue)
    if (object(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneValue(item)]))
    return value
}

export function equalValue(left: unknown, right: unknown): boolean {
    if (Object.is(left, right)) return true
    if (Array.isArray(left) && Array.isArray(right)) return left.length === right.length && left.every((item, index) => equalValue(item, right[index]))
    if (object(left) && object(right)) return Object.keys(left).length === Object.keys(right).length && Object.entries(left).every(([key, item]) => Object.prototype.hasOwnProperty.call(right, key) && equalValue(item, right[key]))
    return false
}

export function inspectValue(value: unknown, secret = false): unknown {
    if (secret) return value === undefined ? undefined : '[redacted]'
    if (file(value)) return { name: value.name, size: value.size, type: value.type }
    if (Array.isArray(value)) return value.map((item) => inspectValue(item))
    if (object(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, /password|secret|token|blobUrl/i.test(key) ? '[redacted]' : inspectValue(item)]))
    if (string(value) && value.startsWith('blob:')) return '[redacted]'
    return value
}
