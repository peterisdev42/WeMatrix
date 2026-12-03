import { intents, type Combo, type WidgetState } from './contracts'
import { isWidgetId, registry, sameCombo, type WidgetConfig } from './registry'
import * as v from './values'

const layouts = new Set(['cell', 'expanded', 'standalone'])
const editors = new Set(['none', 'inline', 'dialog', 'sheet', 'page', 'native'])
const icons = new Set(['info', 'edit', 'file', 'calendar', 'link'])
function combo(value: unknown): value is Combo {
    return v.object(value) && v.hasOnly(value, ['layout', 'editor', 'variant']) && v.string(value.layout) && layouts.has(value.layout) && v.string(value.editor) && editors.has(value.editor) && v.optional(value.variant, v.string)
}

export function isWidgetConfig(value: unknown): value is WidgetConfig {
    if (!v.object(value) || !v.hasOnly(value, ['widget', 'id', 'label', 'description', 'icon', 'combo', 'props', 'value', 'intent'])) return false
    const { widget, id, label, description, icon, combo: tuple, props, intent } = value
    if (!isWidgetId(widget) || !v.identifier(id) || !v.nonempty(label) || !v.optional(description, v.string) || (icon !== undefined && (!v.string(icon) || !icons.has(icon))) || !combo(tuple)) return false
    const definition = registry[widget]
    return definition.supportedCombos.some((allowed) => sameCombo(tuple, allowed)) && intents.some((item) => item === intent) && definition.supportedCommitIntents.some((item) => item === intent) && definition.validateProps(props) && (value.value === undefined || validateValue({ widget, props, combo: tuple }, value.value))
}

export function validateValue(config: { widget: unknown; props: unknown; combo?: unknown }, value: unknown, forWrite = false): boolean {
    if (!isWidgetId(config.widget) || !v.object(config.props) || !registry[config.widget].validateValue(value)) return false
    const { widget, props } = config
    if (v.boolean(props.multiple) && props.multiple !== Array.isArray(value)) return false
    if (v.finite(value) && !inBounds(value, props)) return false
    if (widget === 'range-slider' && Array.isArray(value) && !value.every((item) => v.finite(item) && inBounds(item, props))) return false
    if (v.string(value) && !validText(value, props)) return false
    if (widget === 'otp' && v.string(value) && !/^\d*$/.test(value)) return false
    if (widget === 'tag-input' && v.array(v.string)(value) && (!value.every((item) => v.nonempty(item) && validText(item, props)) || new Set<unknown>(value).size !== value.length)) return false
    if (['editable-list', 'key-value-editor'].includes(widget) && v.array(v.entry)(value)) {
        if (new Set(value.map((item) => item.id)).size !== value.length) return false
        if (widget === 'key-value-editor' && (value.some((item) => !v.nonempty(item.key)) || new Set(value.map((item) => item.key)).size !== value.length)) return false
    }
    if (widget === 'repeater' && v.array(v.repeatedRecord)(value) && new Set(value.map((item) => item.id)).size !== value.length) return false
    if (registry[widget].category === 'temporal' && widget !== 'duration' && !validTemporal(value, props)) return false
    if (widget === 'cascade-select' && forWrite && v.choices(props.options) && v.array(v.scalar)(value)) {
        let branches = props.options
        for (const id of value) {
            const branch = branches.find((option) => option.value === id && !option.disabled)
            if (!branch) return false
            branches = branch.children ?? []
        }
        return value.length > 0 && branches.length === 0
    }
    if (registry[widget].category === 'selection' || widget === 'entity-picker') {
        if (Array.isArray(value) && widget !== 'cascade-select') {
            if (new Set<unknown>(value).size !== value.length) return false
            if (v.whole(props.minSelections) && value.length < props.minSelections) return false
            if (v.whole(props.maxSelections) && value.length > props.maxSelections) return false
        }
        if (forWrite && v.choices(props.options)) {
            const options =
                widget === 'tree-select'
                    ? v
                          .flattenChoices(props.options)
                          .filter((item) => !item.disabled)
                          .map((item) => item.option)
                    : props.options.filter((item) => !item.disabled)
            const allowed = new Set(options.map((item) => item.value))
            if (!(Array.isArray(value) ? value.every((item) => v.scalar(item) && allowed.has(item)) : v.scalar(value) && allowed.has(value))) return false
        }
    }
    if (registry[widget].category === 'media') {
        const files = Array.isArray(value) ? value : value === null ? [] : [value]
        const max = combo(config.combo) && config.combo.variant === 'single' ? 1 : props.maxFiles
        return (!v.whole(max) || files.length <= max) && files.every((item) => (v.file(item) || v.attachment(item)) && matchesFile(item, props))
    }
    return true
}

function inBounds(value: number, props: Record<string, unknown>) {
    return (!v.finite(props.min) || value >= props.min) && (!v.finite(props.max) || value <= props.max) && (!v.whole(props.precision) || Number(value.toFixed(Math.min(12, props.precision))) === value)
}

function validText(value: string, props: Record<string, unknown>) {
    if ((v.whole(props.minLength) && value.length < props.minLength) || (v.whole(props.maxLength) && value.length > props.maxLength)) return false
    if (!value) return true
    switch (props.format) {
        case 'email':
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        case 'tel':
            return /^\+?[\d\s().-]+$/.test(value)
        case 'url':
            return v.url(value)
        case 'hostname':
            return /^[\w-]+(?:\.[\w-]+)*$/.test(value)
        case 'username':
            return /^[\w.-]+$/.test(value)
        case 'regex':
            return v.string(props.pattern) && new RegExp(props.pattern, 'u').test(value)
        default:
            return true
    }
}

function validTemporal(value: unknown, props: Record<string, unknown>) {
    const isTimestamp: (value: unknown) => boolean = v.datetime
    const comparable = (item: string) => (isTimestamp(item) ? Date.parse(item) : item.length === 5 && v.time(item) ? item + ':00' : item)
    const between = (item: string) => (!v.string(props.min) || comparable(item) >= comparable(props.min)) && (!v.string(props.max) || comparable(item) <= comparable(props.max))
    if (v.string(value)) return between(value)
    return v.object(value) && v.string(value.start) && v.string(value.end) && between(value.start) && between(value.end) && ((props.overnight === true && v.time(value.start) && v.time(value.end)) || comparable(value.start) <= comparable(value.end))
}

export function matchesFile(file: { name: string; size: number; type: string }, limits: Record<string, unknown>) {
    if (v.whole(limits.maxBytes) && file.size > limits.maxBytes) return false
    return (
        !v.nonempty(limits.accept) ||
        limits.accept
            .toLowerCase()
            .split(',')
            .some((item) => {
                const rule = item.trim()
                if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule)
                if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1))
                return rule === file.type.toLowerCase()
            })
    )
}

export function canEdit(state: WidgetState) {
    return state.visible && state.access === 'editable' && state.availability === 'available' && state.readStatus === 'idle' && state.writeStatus !== 'pending'
}

export function hasValue(value: unknown): boolean {
    return value !== undefined && value !== null && (typeof value !== 'string' || value.trim() !== '') && (!Array.isArray(value) || value.length > 0)
}
