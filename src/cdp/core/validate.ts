import { icons } from '@/icons'
import { formFieldCatalog, isFormFieldKind } from '../form/catalog'
import { isWidgetKind, widgetRegistry } from '../widget/registry'
import type { PageConfig } from './page'
import type { WidgetConfig, WidgetKind } from '../widget/types'

type RecordValue = Record<string, unknown>
type Check = (value: unknown) => boolean
type Reference = (id: string, form?: boolean) => void

const own = Object.hasOwn
const record = (value: unknown): value is RecordValue => typeof value === 'object' && value !== null && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
const nonempty = (value: unknown): value is string => typeof value === 'string' && Boolean(value.trim())
const string = (value: unknown): boolean => typeof value === 'string'
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const positive = (value: unknown): boolean => number(value) && value > 0
const positiveInt = (value: unknown): boolean => number(value) && Number.isInteger(value) && value > 0
const boolean = (value: unknown): boolean => typeof value === 'boolean'
const callable = (value: unknown): boolean => typeof value === 'function'
const scalar = (value: unknown): boolean => string(value) || number(value) || boolean(value)
const icon = (value: unknown): boolean => typeof value === 'string' && own(icons, value)
const date = (value: unknown): boolean => value instanceof Date && !Number.isNaN(value.valueOf())
const source =
    (check: Check): Check =>
    (value) =>
        check(value) || callable(value)
const text = source(string)
const label = source(nonempty)
const toggle = source(boolean)
const timing = (value: unknown): boolean => string(value) || number(value)

function issue(path: string, message: string): never {
    throw new TypeError(`CDP ${path}: ${message}`)
}

function shape(value: unknown, path: string, required: readonly string[], optional: readonly string[] = []): RecordValue {
    if (!record(value)) return issue(path, 'expected an object')
    const keys = new Set([...required, ...optional])
    for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== 'string' || !keys.has(key)) issue(path, `unknown property ${String(key)}`)
    }
    for (const key of required) if (!own(value, key) || value[key] === undefined) issue(path, `missing ${key}`)
    return value
}

function fields(value: RecordValue, path: string, checks: Readonly<Record<string, Check>>) {
    for (const [key, check] of Object.entries(checks)) {
        if (value[key] !== undefined && !check(value[key])) issue(`${path}.${key}`, 'invalid value')
    }
}

function array(value: unknown, path: string): readonly unknown[] {
    if (!Array.isArray(value)) return issue(path, 'expected an array')
    return value
}

function identity(value: unknown, path: string, seen?: Set<string>): string {
    if (!nonempty(value)) return issue(path, 'expected a nonempty ID')
    if (seen?.has(value)) issue(path, `duplicate ID ${value}`)
    seen?.add(value)
    return value
}

function caption(value: RecordValue, path: string) {
    if (value.label === undefined && !nonempty(value.labelKey)) issue(path, 'label or labelKey is required')
    if (value.label !== undefined && (!label(value.label) || value.labelKey !== undefined)) issue(path, 'expected exactly one label or labelKey')
}

function actionId(value: unknown, path: string, reference: Reference, form?: boolean) {
    reference(identity(value, path), form)
}

function route(target: unknown, path: string) {
    if (typeof target === 'string') {
        if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) issue(path, 'expected an internal route')
        return
    }
    const config = shape(target, path, ['name'], ['params', 'query', 'hash'])
    fields(config, path, { name: nonempty, params: record, query: record, hash: string })
    for (const key of ['params', 'query'] as const) {
        const entries = config[key]
        if (!record(entries)) continue
        const valueAllowed = (value: unknown) => timing(value) || (key === 'query' && (value === null || value === undefined))
        if (Object.values(entries).some((value) => (Array.isArray(value) ? !value.every(valueAllowed) : !valueAllowed(value)))) {
            issue(`${path}.${key}`, 'invalid route parameter')
        }
    }
}

function confirmation(value: unknown, path: string) {
    const config = shape(value, path, ['title', 'message'], ['confirmLabel'])
    fields(config, path, { title: label, message: label, confirmLabel: label })
}

function actionOptions(value: unknown, path: string, reference: Reference) {
    const seen = new Set<string>()
    for (const item of array(value, path)) {
        const config = shape(item, path, ['actionId', 'label'], ['disabled', 'confirmation'])
        const id = identity(config.actionId, `${path}.actionId`, seen)
        reference(id, false)
        fields(config, path, { label, disabled: toggle })
        if (config.confirmation !== undefined) confirmation(config.confirmation, `${path}.confirmation`)
    }
}

function options(input: unknown, path: string, tree: boolean) {
    if (callable(input)) return
    const ids = new Set<string>()
    const values = new Set<unknown>()
    for (const item of array(input, path)) {
        const config = shape(item, path, ['id', 'value', 'label'], tree ? ['disabled', 'children', 'colorSwatch'] : ['disabled', 'colorSwatch'])
        identity(config.id, `${path}.id`, ids)
        if (values.has(config.value)) issue(path, 'duplicate option value')
        values.add(config.value)
        fields(config, path, { value: scalar, label, disabled: toggle, colorSwatch: (value) => typeof value === 'string' && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.test(value) })
        if (config.children !== undefined) options(config.children, `${path}.children`, true)
    }
}

function columns(input: unknown, path: string) {
    if (callable(input)) return
    const values = array(input, path)
    values.forEach((column, index) => options(column, `${path}[${index}]`, false))
}

function units(input: unknown, path: string) {
    const seen = new Set<string>()
    const multipliers = new Set<unknown>()
    const values = array(input, path)
    for (const item of values) {
        const unit = shape(item, path, ['id', 'label', 'milliseconds'])
        identity(unit.id, `${path}.id`, seen)
        fields(unit, path, { label, milliseconds: positive })
        if (multipliers.has(unit.milliseconds)) issue(path, 'duplicate duration multiplier')
        multipliers.add(unit.milliseconds)
    }
}

const valueChecks = {
    description: text,
    icon,
    visible: toggle,
    disabled: toggle,
    disabledReason: text,
    defaultExpanded: boolean,
    avatarPosition: (value: unknown) => value === 'left' || value === 'right',
    allowReveal: boolean,
    switchMode: (value: unknown) => value === 'month' || value === 'year-month' || value === 'none',
    allowPreview: toggle,
    placement: (value: unknown) => value === 'trailing' || value === 'inline',
    badgePlacement: (value: unknown) => value === 'trailing' || value === 'inline',
    tagPosition: (value: unknown) => value === 'right' || value === 'label',
    min: number,
    max: number,
    step: positive,
    title: label,
    start: timing,
    end: timing,
    minDate: date,
    maxDate: date,
    count: positiveInt,
    allowHalf: boolean,
    accept: string,
    maxFiles: positiveInt,
    maxSizeBytes: positiveInt,
    unavailableReason: label,
    actionLabel: text,
    help: text,
    readonly: toggle,
    placeholder: text,
    maxLength: positiveInt,
    enableAlpha: boolean,
    format: (value: unknown) => ['HEX', 'HEX8', 'RGB', 'RGBA', 'HSL', 'HSLA', 'HSV', 'HSVA', 'CMYK', 'CSS'].includes(String(value)),
    swatchColors: (value: unknown) => value === null || (Array.isArray(value) && value.every((color) => typeof color === 'string' && color.trim().length > 0)),
}

function constraints(config: RecordValue, path: string) {
    if (number(config.min) && number(config.max) && config.min > config.max) issue(path, 'min must not exceed max')
    if (config.minDate instanceof Date && config.maxDate instanceof Date && config.minDate > config.maxDate) issue(path, 'minDate must not exceed maxDate')
}

function avatar(value: unknown, path: string) {
    if (callable(value)) return
    const config = shape(value, path, ['fallback'], ['src'])
    fields(config, path, { fallback: label, src: string })
}

function safeExternal(value: unknown): boolean {
    if (callable(value)) return true
    if (typeof value !== 'string') return false
    try {
        const url = new URL(value)
        return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
        return false
    }
}

function nativeRules(input: unknown, path: string) {
    const allowed = ['boolean', 'date', 'email', 'enum', 'idcard', 'len', 'max', 'message', 'min', 'number', 'pattern', 'required', 'telnumber', 'trigger', 'type', 'url', 'validator', 'whitespace']
    for (const item of array(input, path)) {
        const config = shape(item, path, [], allowed)
        const numberRule = (value: unknown) => number(value) || boolean(value)
        const nativeOptions = (value: unknown) => boolean(value) || record(value)
        fields(config, path, {
            boolean,
            date: nativeOptions,
            email: nativeOptions,
            enum: (value) => Array.isArray(value) && value.every(string),
            idcard: boolean,
            len: numberRule,
            max: numberRule,
            min: numberRule,
            message: string,
            number: boolean,
            pattern: (value) => string(value) || value instanceof RegExp,
            required: boolean,
            telnumber: boolean,
            trigger: (value) => value === 'blur' || value === 'change' || value === 'submit' || value === 'all',
            type: (value) => value === 'error' || value === 'warning',
            url: nativeOptions,
            validator: callable,
            whitespace: boolean,
        })
    }
}

function collection(value: RecordValue, path: string, kind: string) {
    if (value.options !== undefined) options(value.options, `${path}.options`, kind === 'cascader' || kind === 'tree-select')
    if (value.columns !== undefined) columns(value.columns, `${path}.columns`)
    constraints(value, path)
}

function fieldValue(kind: string, value: unknown): boolean {
    switch (kind) {
        case 'number':
            return value === null || number(value)
        case 'stepper':
        case 'rate':
        case 'slider':
            return number(value)
        case 'range-slider':
            return Array.isArray(value) && value.length === 2 && value.every(number)
        case 'switch':
        case 'checkbox':
            return boolean(value)
        case 'radio-group':
            return scalar(value)
        case 'cascader':
        case 'tree-select':
        case 'checkbox-group':
        case 'picker':
            return Array.isArray(value) && value.every(scalar)
        case 'date-range':
            return record(value) && Reflect.ownKeys(value).length === 2 && string(value.start) && string(value.end)
        case 'upload':
            return Array.isArray(value) && value.every((file) => file instanceof File)
        default:
            return string(value)
    }
}

function form(input: unknown, path: string, reference: Reference) {
    const config = shape(input, path, ['id', 'fields', 'submitActionId', 'title'], ['initial', 'read', 'rules', 'description', 'groups'])
    identity(config.id, `${path}.id`)
    fields(config, path, { title: label, description: text, initial: record, read: callable, rules: record })
    if ((config.initial === undefined) === (config.read === undefined)) issue(path, 'expected exactly one of initial or read')
    actionId(config.submitActionId, `${path}.submitActionId`, reference, true)
    const names = new Map<string, string>()
    const inputs = array(config.fields, `${path}.fields`)
    if (!inputs.length) issue(path, 'invalid field count')
    const groups = new Set<string>()
    if (config.groups !== undefined) {
        for (const input of array(config.groups, path + '.groups')) {
            const group = shape(input, path + '.groups', ['id', 'title'])
            identity(group.id, path + '.groups.id', groups)
            fields(group, path + '.groups', { title: label })
        }
    }
    for (const input of inputs) {
        const kind = record(input) ? input.kind : undefined
        if (!isFormFieldKind(kind)) return issue(path, `unknown FormField kind ${String(kind)}`)
        const [, , required = [], optional = []] = formFieldCatalog[kind]
        const field = shape(input, path, ['kind', 'name', ...required], ['label', 'labelKey', 'help', 'rules', 'disabled', 'readonly', 'group', 'dependsOn', ...optional])
        const name = identity(field.name, `${path}.fields.name`)
        if (names.has(name)) issue(path, `duplicate field ${name}`)
        names.set(name, kind)
        const fieldPath = `${path}.fields.${name}`
        caption(field, fieldPath)
        fields(field, fieldPath, kind === 'textarea' ? { ...valueChecks, maxLength: (value) => positiveInt(value) || value === 0 } : valueChecks)
        collection(field, fieldPath, kind)
        if (field.rules !== undefined) nativeRules(field.rules, `${fieldPath}.rules`)
        if (field.group !== undefined && !groups.has(String(field.group))) issue(fieldPath, 'unknown field group')
        if (field.dependsOn !== undefined) {
            const dependencies = array(field.dependsOn, fieldPath + '.dependsOn')
            const availableNames = new Set(inputs.flatMap((candidate) => record(candidate) ? [candidate.name] : []))
            if (dependencies.some((dependency) => dependency === name || !availableNames.has(dependency))) issue(fieldPath, 'invalid field dependency')
        }
    }
    if (record(config.initial)) {
        const initial = shape(config.initial, `${path}.initial`, [...names.keys()])
        for (const [name, kind] of names) {
            if (!fieldValue(kind, initial[name])) issue(`${path}.initial.${name}`, 'value does not match the field kind')
        }
    }
    if (record(config.rules))
        for (const [name, rules] of Object.entries(config.rules)) {
            if (!names.has(name)) issue(path, `rules reference unknown field ${name}`)
            nativeRules(rules, `${path}.rules.${name}`)
        }
}

function binding(input: unknown, path: string, writable: boolean) {
    const value = shape(input, path, ['read'], ['available', 'readonly', 'error', ...(writable ? ['write'] : [])])
    fields(value, path, { read: callable, write: callable, available: toggle, readonly: toggle, error: text })
}

function widget(input: unknown, path: string, reference: Reference, knownKind?: WidgetKind) {
    const kind = record(input) ? input.kind : undefined
    if (!isWidgetKind(kind)) return issue(path, `unknown Widget kind ${String(kind)}`)
    if (knownKind !== undefined && kind !== knownKind) issue(path, `expected ${knownKind}, received ${kind}`)
    const entry = widgetRegistry[kind]
    const config = shape(input, path, ['kind', 'id', ...entry.required], ['label', 'labelKey', 'description', 'icon', 'visible', 'disabled', 'disabledReason', ...entry.optional])
    identity(config.id, `${path}.id`)
    caption(config, path)
    fields(config, path, valueChecks)
    collection(config, path, kind)
    if (config.badge !== undefined) {
        const badge = shape(config.badge, `${path}.badge`, ['placement', 'count'], ['maxCount', 'showZero'])
        fields(badge, `${path}.badge`, { placement: (value) => value === 'avatar', count: (value) => value === 0 || positiveInt(value), maxCount: positiveInt, showZero: boolean })
    }
    if (config.binding !== undefined) binding(config.binding, `${path}.binding`, entry.renderer === 'control' || entry.renderer === 'editor')
    if (config.editor !== undefined) {
        const editor = shape(config.editor, `${path}.editor`, [], ['title', 'description', 'placeholder', 'maxLength', 'validate', ...(kind === 'password' ? ['allowReveal'] : [])])
        fields(editor, path, { title: label, description: text, placeholder: text, maxLength: (value) => positiveInt(value) || (kind === 'textarea' && value === 0), validate: callable, allowReveal: boolean })
    }
    if (config.actionId !== undefined) actionId(config.actionId, `${path}.actionId`, reference, false)
    if (config.actions !== undefined) actionOptions(config.actions, `${path}.actions`, reference)
    if (config.target !== undefined) route(config.target, `${path}.target`)
    if (config.equivalent !== undefined) route(config.equivalent, `${path}.equivalent`)
    if (config.confirmation !== undefined) confirmation(config.confirmation, `${path}.confirmation`)
    if (config.form !== undefined) form(config.form, `${path}.form`, reference)
    if (config.avatar !== undefined) avatar(config.avatar, `${path}.avatar`)
    if (kind === 'navigation' && config.target === undefined && config.accountAvatar === undefined) issue(path, 'missing target')
    if (config.accountAvatar !== undefined) {
        avatar(config.accountAvatar, `${path}.accountAvatar`)
    }
    if (config.url !== undefined && !safeExternal(config.url)) issue(`${path}.url`, 'expected an HTTP(S) URL')
    if (config.amounts !== undefined) {
        const amounts = array(config.amounts, `${path}.amounts`)
        if (new Set(amounts).size !== amounts.length || !amounts.every((n) => number(n) && n >= 0)) {
            issue(`${path}.amounts`, 'expected unique nonnegative amounts')
        }
    }
    if (config.units !== undefined) units(config.units, `${path}.units`)
}

function actions(value: unknown, path: string): Reference {
    const types = new Map<string, boolean>()
    if (value !== undefined) {
        if (!record(value)) return issue(path, 'expected an action registry')
        for (const id of Object.keys(value)) {
            const action = shape(value[id], `${path}.${id}`, ['execute'], ['kind', 'available'])
            identity(id, path)
            fields(action, path, { execute: callable, available: toggle, kind: (value) => value === 'action' || value === 'form' })
            types.set(id, action.kind === 'form')
        }
    }
    return (id, form) => {
        const actual = types.get(id)
        if (actual === undefined || (form !== undefined && actual !== form)) issue(path, `unregistered or invalid action ${id}`)
    }
}

function navbar(input: unknown, path: string, reference: Reference) {
    const config = shape(input, path, ['title'], ['titleMaxLength', 'back', 'right'])
    fields(config, path, { title: label, titleMaxLength: positiveInt })
    if (config.back !== undefined && config.back !== false) {
        const back = shape(config.back, `${path}.back`, [], ['fallback'])
        if (back.fallback !== undefined) route(back.fallback, `${path}.back.fallback`)
    }
    if (config.right === undefined) return
    const raw = config.right
    const rightPath = `${path}.right`
    if (!record(raw) || (raw.kind !== 'text' && raw.kind !== 'icon')) return issue(rightPath, 'unknown navbar action kind')
    const right = shape(raw, rightPath, ['kind', 'actionId', ...(raw.kind === 'text' ? ['label'] : ['icon', 'ariaLabel'])], ['disabled', 'pending'])
    fields(right, rightPath, { label, ariaLabel: label, icon, disabled: toggle, pending: toggle })
    actionId(right.actionId, `${rightPath}.actionId`, reference)
}

function remote(input: unknown, path: string) {
    const config = shape(input, path, ['kind', 'id', 'rowKind', 'source', 'pagination', 'skeleton'], ['query', 'refreshVersion', 'group', 'paginationTrigger', 'emptyMessage', 'empty', 'visible'])
    const kind = config.rowKind
    if (!isWidgetKind(kind)) return issue(path, 'unknown remote row kind')
    fields(config, path, { pagination: (value) => value === 'cursor' || value === 'none', query: text, emptyMessage: text, refreshVersion: source(number) })
    if (config.paginationTrigger !== undefined) {
        fields(config, path, { paginationTrigger: (value) => config.pagination === 'cursor' && (value === 'scroll' || value === 'manual') })
    }
    fields(shape(config.source, `${path}.source`, ['load']), path, { load: callable })
    fields(config, path, { visible: toggle, empty: (value) => value === 'show' || value === 'hide' })
    if (config.empty === 'show' && config.emptyMessage === undefined) issue(path, 'empty: show requires emptyMessage')
    if (config.group !== undefined) fields(shape(config.group, `${path}.group`, ['title'], ['description', 'empty']), path, { title: label, description: text, empty: (value) => value === 'show' || value === 'hide' })
    const skeleton = shape(config.skeleton, `${path}.skeleton`, ['count', 'layout'])
    fields(skeleton, path, { count: positiveInt })
    const layout = shape(skeleton.layout, `${path}.skeleton.layout`, ['template'], ['description', 'icon', 'avatar', 'avatarPosition', 'lines'])
    if (layout.template !== widgetRegistry[kind].skeleton) issue(path, 'skeleton template differs from the registered row template')
    fields(layout, path, { description: boolean, icon: boolean, avatar: boolean, avatarPosition: valueChecks.avatarPosition, lines: positiveInt })
}

export function assertPageConfig(input: unknown): asserts input is PageConfig {
    const config = shape(input, 'page', ['id', 'navbar', 'blocks'], ['actions', 'pullToRefresh', 'search', 'segmented', 'description'])
    fields(config, 'page', { pullToRefresh: boolean, description: text })
    if (config.search !== undefined) {
        fields(shape(config.search, 'page.search', ['label'], ['placeholder', 'clearable', 'onChange', 'onSubmit']), 'page.search', { label, placeholder: text, clearable: boolean, onChange: callable, onSubmit: callable })
    }
    if (config.segmented !== undefined) {
        const segmented = shape(config.segmented, 'page.segmented', ['label', 'options', 'read', 'change'])
        fields(segmented, 'page.segmented', { label, options: (value) => Array.isArray(value) || callable(value), read: callable, change: callable })
        if (Array.isArray(segmented.options)) {
            for (const input of segmented.options) {
                const option = shape(input, 'page.segmented.options', ['value', 'label'], ['disabled'])
                fields(option, 'page.segmented.options', { value: (value) => typeof value === 'string' || number(value), label, disabled: toggle })
            }
        }
    }
    identity(config.id, 'page.id')
    const reference = actions(config.actions, 'page.actions')
    navbar(config.navbar, 'page.navbar', reference)
    const blockIds = new Set<string>()
    const widgetIds = new Set<string>()
    let navbarForms = 0
    const formIds = new Set<string>()
    const formActionIds = new Set<string>()
    for (const input of array(config.blocks, 'page.blocks')) {
        if (!record(input)) return issue('page.blocks', 'expected block object')
        const id = identity(input.id, 'page.blocks.id', blockIds)
        const path = `page.blocks.${id}`
        switch (input.kind) {
            case 'static':
            case 'group': {
                const grouped = input.kind === 'group'
                const config = shape(input, path, ['kind', 'id', 'widgets', ...(grouped ? ['title'] : [])], grouped ? ['description'] : [])
                fields(config, path, { title: label, description: text })
                for (const item of array(config.widgets, `${path}.widgets`)) {
                    const widgetId = identity(record(item) ? item.id : undefined, `${path}.widgets.id`, widgetIds)
                    widget(item, `${path}.${widgetId}`, reference)
                }
                break
            }
            case 'remote':
                remote(input, path)
                break
            case 'form': {
                const block = shape(input, path, ['id', 'kind', 'form'], ['title', 'submitLabel', 'presentation'])
                fields(block, path, { title: label, presentation: (value) => value === 'page' || value === 'sheet', submitLabel: (value) => value === false || label(value) })
                if (block.presentation !== 'sheet' && block.submitLabel === undefined && ++navbarForms > 1) return issue(path, 'expected one form submission domain')
                form(block.form, `${path}.form`, reference)
                if (record(block.form)) {
                    identity(block.form.id, `${path}.form.id`, formIds)
                    identity(block.form.submitActionId, `${path}.form.submitActionId`, formActionIds)
                }
                break
            }
            default:
                issue(path, `unknown block kind ${String(input.kind)}`)
        }
    }
}

export function assertRemoteWidget(input: unknown, kind: WidgetKind, page: PageConfig): asserts input is WidgetConfig {
    widget(input, 'remote row', actions(page.actions, 'page.actions'), kind)
}
