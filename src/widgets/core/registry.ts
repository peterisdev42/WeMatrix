import { intents, type Action, type ChoiceProps, type Combo, type CommitIntent, type FileProps, type NumericProps, type TemporalProps, type TextProps } from './contracts'
import * as v from './values'

type Kind = 'field' | 'information' | 'action' | 'navigation' | 'custom'
type Category = 'input' | 'selection' | 'temporal' | 'media' | 'information' | 'action' | 'composite'
type Implementation = Category | 'native-file'
type Guard<Value> = (value: unknown) => value is Value
type EmptyProps = Record<string, never>
const noProps = (value: unknown): value is EmptyProps => v.object(value) && !Object.keys(value).length
const allStates = ['normal', 'focused', 'required', 'readonly', 'disabled', 'hidden', 'invalid', 'warning', 'loading', 'pending', 'dirty', 'saved', 'failed', 'unsupported', 'unknown', 'conflict'] as const
const displayStates = ['normal', 'readonly', 'disabled', 'hidden', 'warning', 'loading', 'failed', 'unsupported', 'unknown'] as const

function def<Value, Props, const Combos extends readonly [Combo, ...Combo[]], const NodeKind extends Kind>(category: Category, kind: NodeKind, implementation: Implementation, supportedCombos: Combos, validateValue: Guard<Value>, defaults: () => NoInfer<Value>, validateProps: Guard<Props>, defaultsProps: () => NoInfer<Props>, tdesign: readonly string[], options: { aliases?: readonly string[]; sensitive?: boolean } = {}) {
    const defaultCombo = supportedCombos[0]
    return {
        category,
        kind,
        implementation,
        supportedCombos,
        defaultCombo,
        validateValue,
        defaults,
        validateProps,
        defaultsProps,
        tdesign,
        aliases: options.aliases ?? [],
        sensitive: options.sensitive ?? false,
        priority: 'R1',
        states: kind === 'field' || kind === 'custom' ? allStates : displayStates,
        supportedCommitIntents: kind === 'field' || kind === 'custom' ? intents : (['none'] as const),
    } as const
}

const C0 = { layout: 'cell', editor: 'none' } as const
const CI = { layout: 'cell', editor: 'inline' } as const
const CD = { layout: 'cell', editor: 'dialog' } as const
const CS = { layout: 'cell', editor: 'sheet' } as const
const CP = { layout: 'cell', editor: 'page' } as const
const CN = { layout: 'cell', editor: 'native' } as const
const E0 = { layout: 'expanded', editor: 'none' } as const
const EI = { layout: 'expanded', editor: 'inline' } as const
const SI = { layout: 'standalone', editor: 'inline' } as const

const formats = ['plain', 'email', 'tel', 'url', 'hostname', 'username', 'matrix-user-id', 'matrix-room-id', 'matrix-room-alias', 'mxc-uri', 'regex']
const textProps = (value: unknown): value is TextProps => v.object(value) && v.hasOnly(value, ['format', 'minLength', 'maxLength', 'pattern']) && (value.format === undefined || (v.string(value.format) && formats.includes(value.format))) && v.optional(value.minLength, v.whole) && v.optional(value.maxLength, v.whole) && (value.minLength === undefined || value.maxLength === undefined || value.minLength <= value.maxLength) && v.optional(value.pattern, v.string) && (value.format !== 'regex' || (v.string(value.pattern) && value.pattern.length <= 128 && validPattern(value.pattern)))
function validPattern(pattern: string) {
    try {
        new RegExp(pattern, 'u')
        return true
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        return false
    }
}
const numericProps = (value: unknown): value is NumericProps => v.object(value) && v.hasOnly(value, ['min', 'max', 'step', 'precision']) && v.optional(value.min, v.finite) && v.optional(value.max, v.finite) && v.optional(value.step, v.finite) && v.optional(value.precision, v.whole) && (value.min === undefined || value.max === undefined || value.min <= value.max) && (value.step === undefined || value.step > 0) && (value.precision === undefined || value.precision <= 12)
const choiceProps = (value: unknown): value is ChoiceProps => v.object(value) && v.hasOnly(value, ['options', 'minSelections', 'maxSelections']) && v.choices(value.options) && v.optional(value.minSelections, v.whole) && v.optional(value.maxSelections, v.whole) && (value.minSelections === undefined || value.maxSelections === undefined || value.minSelections <= value.maxSelections)
type ModeChoiceProps = ChoiceProps & { multiple: boolean }
const modeChoiceProps = (value: unknown): value is ModeChoiceProps => {
    if (!v.object(value)) return false
    const { multiple, ...rest } = value
    return v.boolean(multiple) && choiceProps(rest)
}
const fileProps = (value: unknown): value is FileProps => v.object(value) && v.hasOnly(value, ['accept', 'maxBytes', 'maxFiles']) && v.optional(value.accept, v.string) && v.optional(value.maxBytes, v.whole) && v.optional(value.maxFiles, v.whole)
type PickerProps = FileProps & { multiple: boolean }
const pickerProps = (value: unknown): value is PickerProps => {
    if (!v.object(value)) return false
    const { multiple, ...rest } = value
    return v.boolean(multiple) && fileProps(rest)
}
const temporalProps =
    (check: Guard<string>) =>
    (value: unknown): value is TemporalProps =>
        v.object(value) && v.hasOnly(value, ['min', 'max', 'overnight']) && v.optional(value.min, check) && v.optional(value.max, check) && v.optional(value.overnight, v.boolean)
type CustomProps = { customId: 'sample.counter' }
const customProps = (value: unknown): value is CustomProps => v.object(value) && v.hasOnly(value, ['customId']) && value.customId === 'sample.counter'
type DisplayProps = { format?: 'plain' | 'long-text' | 'number' | 'date' | 'datetime' }
const displayProps = (value: unknown): value is DisplayProps => v.object(value) && v.hasOnly(value, ['format']) && (value.format === undefined || ['plain', 'long-text', 'number', 'date', 'datetime'].some((f) => f === value.format))
const strings = v.array(v.string)
const scalars = v.array(v.scalar)
const entries = v.array(v.entry)
const repeated = v.array(v.repeatedRecord)
const attachments = v.array(v.attachment)
const mediaList = v.array(v.media)
const nullableNumber = (value: unknown): value is number | null => value === null || v.finite(value)
const pair = (value: unknown): value is [number, number] => Array.isArray(value) && value.length === 2 && v.finite(value[0]) && v.finite(value[1]) && value[0] <= value[1]
const scalarMode = (value: unknown): value is string | number | (string | number)[] => v.scalar(value) || scalars(value)
const fileMode = (value: unknown): value is File | File[] => v.file(value) || v.array(v.file)(value)
const duration = (value: unknown): value is number | { unlimited: true } => v.whole(value) || (v.object(value) && v.hasOnly(value, ['unlimited']) && value.unlimited === true)
const percent = (value: unknown): value is number => v.finite(value) && value >= 0 && value <= 100
const nullableAttachment = (value: unknown): value is import('./contracts').Attachment | null => value === null || v.attachment(value)
const tone = (value: unknown): value is 'info' | 'success' | 'warning' | 'error' => ['info', 'success', 'warning', 'error'].some((item) => item === value)
type Tone = 'info' | 'success' | 'warning' | 'error'
type TagValue = string | string[]
type BadgeValue = number | { status: Tone; label: string }
type ProgressValue = number | { percentage: number; status: 'active' | 'success' | 'error'; label?: string }
type CountdownValue = number | { end: string }
const tagValue = (value: unknown): value is TagValue => v.string(value) || strings(value)
const badgeValue = (value: unknown): value is BadgeValue => v.whole(value) || (v.object(value) && v.hasOnly(value, ['status', 'label']) && tone(value.status) && v.nonempty(value.label))
const progressValue = (value: unknown): value is ProgressValue => percent(value) || (v.object(value) && v.hasOnly(value, ['percentage', 'status', 'label']) && percent(value.percentage) && ['active', 'success', 'error'].some((item) => item === value.status) && v.optional(value.label, v.string))
const countdownValue = (value: unknown): value is CountdownValue => v.whole(value) || (v.object(value) && v.hasOnly(value, ['end']) && v.datetime(value.end))
const status = (value: unknown): value is { tone: 'info' | 'success' | 'warning' | 'error'; label: string } => v.object(value) && v.hasOnly(value, ['tone', 'label']) && tone(value.tone) && v.string(value.label)
const profile = (value: unknown): value is { title: string; subtitle: string; avatar: import('./contracts').Media } => v.object(value) && v.hasOnly(value, ['title', 'subtitle', 'avatar']) && v.string(value.title) && v.string(value.subtitle) && v.media(value.avatar)
const table = (value: unknown): value is { columns: string[]; rows: (string | number)[][] } => v.object(value) && v.hasOnly(value, ['columns', 'rows']) && strings(value.columns) && new Set(value.columns).size === value.columns.length && v.array(scalars)(value.rows) && value.rows.every((row) => row.length === (Array.isArray(value.columns) ? value.columns.length : 0))

const empty = () => ({})
const list = () => []
const sampleChoices = (): ChoiceProps => ({
    options: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C', disabled: true },
    ],
})
const treeChoices = (): ChoiceProps => ({
    options: [
        { value: 'north', label: 'North', children: sampleChoices().options },
        { value: 'south', label: 'South', children: [{ value: 'd', label: 'D' }] },
    ],
})
const modeChoices = (): ModeChoiceProps => ({ ...sampleChoices(), multiple: false })
const treeModes = (): ModeChoiceProps => ({ ...treeChoices(), multiple: false })
const sampleAction = (): Action => ({ actionId: 'sample.run' })
const sampleMedia = () => ({ label: 'WM' })
const sampleStatus = (): { tone: 'info'; label: string } => ({ tone: 'info', label: 'Ready' })
const numericDefaults = (): NumericProps => ({ min: 0, max: 100, step: 1 })
const imageProps = (): FileProps => ({ accept: 'image/png,image/jpeg,image/webp', maxBytes: 1048576, maxFiles: 4 })
const textDefaults = (): TextProps => ({ maxLength: 256 })

export const registry = {
    text: def('input', 'field', 'input', [CD, CI, EI, CS, CP, SI], v.string, () => '', textProps, textDefaults, ['Input'], { aliases: ['input'] }),
    textarea: def('input', 'field', 'input', [EI, CD, CS, CP, SI], v.string, () => '', textProps, textDefaults, ['Textarea']),
    password: def('input', 'field', 'input', [CD, EI, SI], v.string, () => '', textProps, textDefaults, ['Input'], { sensitive: true }),
    number: def('input', 'field', 'input', [CD, CI, EI, SI], nullableNumber, () => 0, numericProps, numericDefaults, ['Input']),
    stepper: def('input', 'field', 'input', [CI, EI, CD], v.finite, () => 0, numericProps, numericDefaults, ['Stepper']),
    slider: def('input', 'field', 'input', [EI, CS], v.finite, () => 25, numericProps, numericDefaults, ['Slider']),
    'range-slider': def('input', 'field', 'input', [EI, CS], pair, (): [number, number] => [25, 75], numericProps, numericDefaults, ['Slider']),
    search: def('input', 'field', 'input', [EI, SI], v.string, () => '', textProps, textDefaults, ['Search']),
    otp: def(
        'input',
        'field',
        'input',
        [EI, SI],
        v.string,
        () => '0123',
        textProps,
        () => ({ maxLength: 6 }),
        ['Input'],
    ),
    autocomplete: def('input', 'field', 'input', [EI, CS, CP], v.string, () => '', choiceProps, sampleChoices, ['Input', 'List']),
    'tag-input': def('input', 'field', 'input', [EI, CP], strings, list, textProps, textDefaults, ['Input', 'Tag']),
    switch: def('selection', 'field', 'selection', [CI], v.boolean, () => false, noProps, empty, ['Switch']),
    checkbox: def('selection', 'field', 'selection', [CI, SI], v.boolean, () => false, noProps, empty, ['Checkbox']),
    'radio-group': def('selection', 'field', 'selection', [EI, CD, CS, CP], v.scalar, () => 'a', choiceProps, sampleChoices, ['RadioGroup', 'Radio']),
    'checkbox-group': def('selection', 'field', 'selection', [EI, CD, CS, CP], scalars, list, choiceProps, sampleChoices, ['CheckboxGroup', 'Checkbox']),
    'single-select': def('selection', 'field', 'selection', [{ ...CS, variant: 'action-sheet' }, { ...CS, variant: 'wheel' }, { ...CS, variant: 'list' }, CD, EI, CP], v.scalar, () => 'a', choiceProps, sampleChoices, ['ActionSheet', 'Picker', 'RadioGroup', 'List'], { aliases: ['action-sheet', 'picker'] }),
    'multi-select': def('selection', 'field', 'selection', [CS, CD, EI, CP], scalars, list, choiceProps, sampleChoices, ['CheckboxGroup', 'Popup', 'List']),
    segmented: def('selection', 'field', 'selection', [EI, CI], v.scalar, () => 'a', choiceProps, sampleChoices, ['Segmented']),
    'cascade-select': def('selection', 'field', 'selection', [CS, CP], scalars, () => ['north', 'a'], choiceProps, treeChoices, ['Cascader']),
    'tree-select': def('selection', 'field', 'selection', [CP, CS], scalarMode, () => 'a', modeChoiceProps, treeModes, ['TreeSelect', 'RadioGroup', 'CheckboxGroup']),
    'tag-select': def('selection', 'field', 'selection', [EI, CS, CP], scalarMode, () => 'a', modeChoiceProps, modeChoices, ['CheckTag']),
    'color-picker': def('selection', 'field', 'selection', [CS, EI], v.color, () => '#0052d9', noProps, empty, ['ColorPicker']),
    date: def(
        'temporal',
        'field',
        'temporal',
        [
            { ...CS, variant: 'calendar' },
            { ...CS, variant: 'wheel' },
        ],
        v.date,
        () => '2028-02-29',
        temporalProps(v.date),
        empty,
        ['Calendar', 'DateTimePicker'],
        { aliases: ['calendar'] },
    ),
    time: def('temporal', 'field', 'temporal', [CS], v.time, () => '09:30', temporalProps(v.time), empty, ['DateTimePicker']),
    datetime: def('temporal', 'field', 'temporal', [CS], v.datetime, () => '2028-02-29T09:30:00Z', temporalProps(v.datetime), empty, ['DateTimePicker'], { aliases: ['date-time'] }),
    'date-range': def('temporal', 'field', 'temporal', [CS, CP], v.interval(v.date), () => ({ start: '2028-02-28', end: '2028-02-29' }), temporalProps(v.date), empty, ['Calendar']),
    'time-range': def('temporal', 'field', 'temporal', [CS], v.interval(v.time), () => ({ start: '09:30', end: '10:30' }), temporalProps(v.time), empty, ['DateTimePicker']),
    'datetime-range': def('temporal', 'field', 'temporal', [CS, CP], v.interval(v.datetime), () => ({ start: '2028-02-29T09:30:00Z', end: '2028-02-29T10:30:00Z' }), temporalProps(v.datetime), empty, ['DateTimePicker']),
    month: def('temporal', 'field', 'temporal', [CS], v.month, () => '2028-02', temporalProps(v.month), empty, ['DateTimePicker']),
    year: def('temporal', 'field', 'temporal', [CS], v.year, () => '2028', temporalProps(v.year), empty, ['DateTimePicker']),
    duration: def(
        'temporal',
        'field',
        'temporal',
        [CS, CI, CD],
        duration,
        () => 60000,
        numericProps,
        () => ({ min: 0, step: 1000 }),
        ['Stepper'],
    ),
    'file-picker': def('media', 'field', 'native-file', [CN], fileMode, list, pickerProps, () => ({ multiple: true, maxFiles: 4, maxBytes: 1048576 }), ['Cell'], { aliases: ['file'] }),
    'file-upload': def('media', 'field', 'media', [EI, CS, CP], attachments, list, fileProps, () => ({ maxFiles: 4, maxBytes: 1048576 }), ['Upload']),
    'avatar-upload': def('media', 'field', 'media', [CS, EI, CP], nullableAttachment, () => null, fileProps, imageProps, ['Avatar', 'Upload']),
    'image-upload': def(
        'media',
        'field',
        'media',
        [
            { ...EI, variant: 'single' },
            { ...EI, variant: 'gallery' },
            { ...CS, variant: 'single' },
            { ...CS, variant: 'gallery' },
            { ...CP, variant: 'single' },
            { ...CP, variant: 'gallery' },
        ],
        attachments,
        list,
        fileProps,
        imageProps,
        ['Upload', 'Image'],
        { aliases: ['gallery-upload'] },
    ),
    'media-picker': def('media', 'field', 'native-file', [CN], v.array(v.file), list, fileProps, () => ({ accept: 'image/*,video/*,audio/*', maxFiles: 4 }), ['Cell']),
    'display-text': def('information', 'information', 'information', [C0, E0], v.scalar, () => 'WeMatrix', displayProps, empty, ['Cell', 'Text'], { aliases: ['readonly', 'long-text'] }),
    'copyable-text': def('information', 'information', 'information', [C0], v.string, () => 'DEMO-014', noProps, empty, ['Button', 'Cell']),
    'secret-text': def('information', 'information', 'information', [C0], v.string, () => '', noProps, empty, ['Button', 'Cell'], { sensitive: true }),
    status: def('information', 'information', 'information', [C0], status, sampleStatus, noProps, empty, ['Tag']),
    tag: def('information', 'information', 'information', [C0, E0], tagValue, () => ['Alpha', 'Beta'], noProps, empty, ['Tag']),
    badge: def('information', 'information', 'information', [C0], badgeValue, () => 3, noProps, empty, ['Badge']),
    avatar: def('information', 'information', 'information', [C0, E0], v.media, sampleMedia, noProps, empty, ['Avatar']),
    'avatar-group': def('information', 'information', 'information', [C0, E0], mediaList, () => [{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D' }], noProps, empty, ['AvatarGroup', 'Avatar']),
    profile: def('information', 'information', 'information', [C0, E0], profile, () => ({ title: 'Alex', subtitle: '@sample', avatar: sampleMedia() }), noProps, empty, ['Cell', 'Avatar']),
    image: def('information', 'information', 'information', [E0, C0], v.media, sampleMedia, noProps, empty, ['Image']),
    'image-gallery': def('information', 'information', 'information', [E0], mediaList, () => [{ label: 'A' }, { label: 'B' }], noProps, empty, ['Image', 'ImageViewer']),
    progress: def('information', 'information', 'information', [E0, C0], progressValue, () => 45, noProps, empty, ['Progress']),
    qrcode: def('information', 'information', 'information', [E0], v.string, () => 'WeMatrix sample', noProps, empty, ['QRCode']),
    countdown: def('information', 'information', 'information', [C0, E0], countdownValue, () => 60000, noProps, empty, ['CountDown']),
    'key-value-list': def('information', 'information', 'information', [E0], entries, () => [{ id: 'a', key: 'Region', value: 'North' }], noProps, empty, ['Cell']),
    table: def(
        'information',
        'information',
        'information',
        [E0],
        table,
        () => ({
            columns: ['Region', 'Count'],
            rows: [
                ['North', 1],
                ['South', 2],
            ],
        }),
        noProps,
        empty,
        ['Table'],
    ),
    result: def('information', 'information', 'information', [E0], status, sampleStatus, noProps, empty, ['Result']),
    navigation: def('action', 'navigation', 'action', [C0], v.identifier, () => 'sample.details', noProps, empty, ['Cell']),
    'external-link': def('action', 'navigation', 'action', [C0], v.url, () => 'https://example.com/', noProps, empty, ['Cell', 'Link'], { aliases: ['link'] }),
    action: def(
        'action',
        'action',
        'action',
        [
            { ...C0, variant: 'row' },
            { ...E0, variant: 'button' },
            { ...E0, variant: 'icon-button' },
        ],
        v.action,
        sampleAction,
        noProps,
        empty,
        ['Button', 'Cell'],
        { aliases: ['confirmation'] },
    ),
    'action-menu': def('action', 'action', 'action', [CS], v.array(v.action), () => [{ actionId: 'sample.run' }, { actionId: 'sample.preview' }], noProps, empty, ['ActionSheet']),
    'copy-action': def('action', 'action', 'action', [C0], v.action, () => ({ actionId: 'sample.copy', payload: 'DEMO-014' }), noProps, empty, ['Button', 'Cell']),
    'download-action': def('action', 'action', 'action', [C0], v.action, () => ({ actionId: 'sample.download', payload: 'sample.txt' }), noProps, empty, ['Button', 'Cell']),
    'share-action': def('action', 'action', 'action', [C0], v.action, () => ({ actionId: 'sample.share', payload: 'DEMO-014' }), noProps, empty, ['Button', 'Cell']),
    'swipe-action': def('action', 'action', 'action', [C0], v.action, sampleAction, noProps, empty, ['SwipeCell', 'Button']),
    'editable-list': def('composite', 'field', 'composite', [CP, EI, CS], entries, () => [{ id: 'a', key: '', value: 'Alpha' }], noProps, empty, ['List', 'Input']),
    'key-value-editor': def('composite', 'field', 'composite', [CP, EI, CS], entries, () => [{ id: 'a', key: 'Region', value: 'North' }], noProps, empty, ['List', 'Input']),
    repeater: def('composite', 'field', 'composite', [CP, EI], repeated, () => [{ id: 'a', fields: { name: 'Alpha', enabled: true } }], noProps, empty, ['List', 'Textarea']),
    'sortable-list': def('composite', 'field', 'composite', [CP, EI], strings, () => ['a', 'b', 'c'], noProps, empty, ['List', 'Button']),
    'entity-picker': def('composite', 'field', 'composite', [CP, CS], scalarMode, () => 'a', modeChoiceProps, modeChoices, ['Search', 'List']),
    'json-editor': def('composite', 'field', 'composite', [CP, EI], v.json, () => ({ sample: true }), noProps, empty, ['Textarea']),
    custom: def(
        'composite',
        'custom',
        'composite',
        [EI, CP],
        v.whole,
        () => 0,
        customProps,
        (): CustomProps => ({ customId: 'sample.counter' }),
        ['Button'],
    ),
} as const

export type WidgetId = keyof typeof registry
type Registry = typeof registry
export type ValueOf<K extends WidgetId> = ReturnType<Registry[K]['defaults']>
export type PropsOf<K extends WidgetId> = ReturnType<Registry[K]['defaultsProps']>
export type ComboOf<K extends WidgetId> = Registry[K]['supportedCombos'][number]
type BaseConfig<K extends WidgetId> = {
    widget: K
    id: string
    label: string
    description?: string
    icon?: 'info' | 'edit' | 'file' | 'calendar' | 'link'
    combo: ComboOf<K>
    props: PropsOf<K>
    intent: Registry[K]['supportedCommitIntents'][number]
}
type ModeBinding<K extends WidgetId, SingleProps, SingleValue, MultipleValue> = Omit<BaseConfig<K>, 'props'> & ({ props: SingleProps & { multiple: false }; value?: SingleValue } | { props: SingleProps & { multiple: true }; value?: MultipleValue })
export type WidgetConfig<K extends WidgetId = WidgetId> = {
    [Key in K]: Key extends 'file-picker' ? ModeBinding<Key, FileProps, File, File[]> : Key extends 'tree-select' | 'tag-select' | 'entity-picker' ? ModeBinding<Key, ChoiceProps, string | number, (string | number)[]> : BaseConfig<Key> & { value?: ValueOf<Key> }
}[K]
export const widgetIds = Object.keys(registry).filter(isWidgetId)
export function isWidgetId(id: unknown): id is WidgetId {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(registry, id)
}
export function resolveWidgetId(id: string): WidgetId | undefined {
    return isWidgetId(id) ? id : widgetIds.find((key) => registry[key].aliases.includes(id))
}
export function sameCombo(left: Combo, right: Combo) {
    return left.layout === right.layout && left.editor === right.editor && left.variant === right.variant
}
export const catalog = widgetIds.map((id) => ({
    ...registry[id],
    id,
    valueContractId: id + '.value',
    propsContractId: id + '.props',
    descriptionKey: 'widgets.names.' + id,
    fixtureIds: [id + '.default'],
}))
export function defaultConfig(widget: WidgetId) {
    const definition = registry[widget]
    const value = widget === 'file-picker' ? undefined : definition.defaults()
    const intent: CommitIntent = definition.kind !== 'field' && definition.kind !== 'custom' ? 'none' : definition.defaultCombo.editor === 'inline' && widget === 'switch' ? 'immediate' : 'on-confirm'
    return { widget, id: widget, label: widget, props: definition.defaultsProps(), combo: definition.defaultCombo, value, intent }
}
