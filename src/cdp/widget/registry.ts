import type { SkeletonTemplate } from '../list/types'
import type { WidgetConfig, WidgetKind } from './types'
import { widgetFixtures, type FixtureBehavior } from './fixtures'

export type CompositionPattern = 'display' | 'form-input' | 'inline-control' | 'popup-input' | 'file-media' | 'navigation-action' | 'swipe-cell' | 'form-entry'

type Container = 'cell' | 'swipe'
type Renderer = 'information' | 'control' | 'editor' | 'action' | 'form'
type Commit = 'none' | 'toggle-view' | 'change' | 'confirm' | 'select' | 'drag-end' | 'choose-file' | 'action' | 'form-submit'
type ConfigState = 'default' | 'icon' | 'description' | 'long-text' | 'light' | 'dark' | 'skeleton'
type State = ConfigState | 'value' | 'empty' | 'disabled' | 'readonly' | 'saving' | 'error' | 'cancel' | 'invalid' | 'pending' | 'success' | 'expanded' | 'collapsed' | 'hidden' | 'shown' | 'unmounted' | 'swipe-closed' | 'swipe-open' | 'swipe-switch' | 'swipe-cancel' | 'keyboard'

const display = ['default', 'icon', 'description', 'long-text', 'light', 'dark', 'skeleton'] as const
const information = ['value'] as const
const write = ['value', 'disabled', 'readonly', 'saving', 'error'] as const
const edit = [...write, 'cancel'] as const
const optionalEdit = [...edit, 'empty'] as const
const validated = [...edit, 'invalid'] as const
const optionalValidated = [...validated, 'empty'] as const
const action = ['disabled', 'pending', 'error', 'success'] as const
const confirm = [...action, 'cancel'] as const
const swipe = ['swipe-closed', 'swipe-open', 'swipe-switch', 'swipe-cancel', 'keyboard'] as const
const swipeAction = [...action, ...swipe, 'cancel'] as const
const form = [...confirm, 'invalid', 'saving'] as const
const nested = { swipe: 'swipe', cell: 'cell' } as const

export interface WidgetEntry<K extends WidgetKind = WidgetKind> {
    group: 'information' | 'input-selection' | 'file-action-form'
    container: Container
    renderer: Renderer
    pattern: CompositionPattern
    composition: string
    value: string
    commit: Commit
    skeleton: SkeletonTemplate
    states: readonly State[]
    required: readonly string[]
    optional: readonly string[]
    testId: string
    fixture: (id: string, behavior?: FixtureBehavior) => WidgetConfig<K>
}

type SourceEntry = readonly [pattern: CompositionPattern, renderer: Renderer, composition: string, value: string, commit: Commit, skeleton: SkeletonTemplate, states: readonly State[], required?: readonly string[], optional?: readonly string[], container?: Container]

const bound = ['binding'] as const
const choices = [...bound, 'options'] as const
const prompt = ['title'] as const
const editor = ['editor'] as const
const limits = ['min', 'max', 'step'] as const
const dates = ['minDate', 'maxDate', 'title'] as const
const time = ['start', 'end', 'title'] as const
const file = ['accept', 'maxSizeBytes', 'title'] as const
const byAction = ['actionId'] as const
const target = ['target'] as const
const byForm = ['form'] as const
const swipeFields = ['actions', 'equivalent'] as const

const informationEntries = {
    readonly: ['display', 'information', 'Cell + note', 'string', 'none', 'S1', information, bound],
    'readonly-multiline': ['display', 'information', 'Cell + description', 'string', 'none', 'S5', information, bound],
    'readonly-collapse': ['display', 'information', 'Collapse + CollapsePanel + native header Cell', 'CollapseValue', 'none', 'S2', [...information, 'collapsed', 'expanded'], bound, ['defaultExpanded']],
    'copy-text': ['display', 'information', 'Cell + note + copy Icon', 'string', 'action', 'S1', [...information, ...action], bound],
    secret: ['display', 'information', 'Cell + masked note + visibility Icon', 'string', 'toggle-view', 'S1', [...information, 'disabled', 'empty', 'hidden', 'shown', 'unmounted'], bound],
    status: ['display', 'information', 'Cell + Badge + status text', 'StatusValue', 'none', 'S1', information, bound, ['badgePlacement']],
    tag: ['display', 'information', 'Cell + Tag (note or label)', 'TagValue | readonly TagValue[]', 'none', 'S1', information, bound, ['tagPosition', 'placement']],
    avatar: ['display', 'information', 'Cell + Avatar (left or right)', 'AvatarValue', 'none', 'S3', information, bound, ['avatarPosition', 'badge']],
} as const satisfies Partial<Record<WidgetKind, SourceEntry>>

const selectionEntries = {
    text: ['form-input', 'editor', 'Cell → Dialog + Form + FormItem + Cell + Input', 'string', 'confirm', 'S1', optionalValidated, bound, editor],
    textarea: ['form-input', 'editor', 'Cell → Sheet + Form + FormItem + Textarea', 'string', 'confirm', 'S2', optionalValidated, bound, editor],
    password: ['form-input', 'editor', 'Cell → Dialog + Form + FormItem + Cell + password input', 'string', 'confirm', 'S1', optionalValidated, bound, editor],
    number: ['form-input', 'editor', 'Cell → Dialog + Form + FormItem + Cell + Input(type=number)', 'number | null', 'confirm', 'S1', optionalValidated, bound, [...editor, ...limits]],
    stepper: ['inline-control', 'control', 'Cell + Stepper', 'number', 'change', 'S4', write, bound, limits],
    switch: ['inline-control', 'control', 'Cell + Switch', 'boolean', 'change', 'S4', write, bound],
    checkbox: ['inline-control', 'control', 'Cell + Checkbox', 'boolean', 'change', 'S4', write, bound],
    'radio-group': ['inline-control', 'editor', 'Cell description + circular RadioGroup + draft actions', 'scalar', 'confirm', 'S1', edit, choices, prompt],
    'checkbox-group': ['inline-control', 'editor', 'Cell description + square CheckboxGroup + draft actions', 'scalar[]', 'confirm', 'S1', optionalEdit, choices, prompt],
    'action-sheet': ['popup-input', 'editor', 'Cell → ActionSheet', 'scalar', 'select', 'S1', edit, choices, prompt],
    picker: ['popup-input', 'editor', 'Cell → Popup(bottom) + Picker', 'scalar[]', 'confirm', 'S1', optionalEdit, [...bound, 'columns'], prompt],
    cascader: ['popup-input', 'editor', 'Cell → Cascader', 'scalar[]', 'confirm', 'S1', optionalEdit, choices, prompt],
    'tree-select': ['popup-input', 'editor', 'Cell → Popup + TreeSelect + Buttons', 'scalar[]', 'confirm', 'S1', optionalEdit, choices, prompt],
    segmented: ['inline-control', 'control', 'Cell + Segmented below content', 'scalar', 'change', 'S4', write, choices],
    slider: ['inline-control', 'control', 'Cell description + Slider; live note', 'number', 'drag-end', 'S4', write, bound, limits],
    'range-slider': ['inline-control', 'control', 'Cell description + Slider(range); live note', '[number, number]', 'drag-end', 'S4', write, bound, limits],
    rate: ['inline-control', 'control', 'Cell + Rate', 'number', 'change', 'S4', write, bound, ['count', 'allowHalf']],
    'color-picker': ['popup-input', 'editor', 'Cell → Popup + ColorPicker + Buttons', 'color string', 'confirm', 'S1', edit, bound, [...prompt, 'swatchColors']],
    calendar: ['popup-input', 'editor', 'Cell → Calendar(single)', 'YYYY-MM-DD', 'confirm', 'S1', edit, bound, dates],
    'date-range': ['popup-input', 'editor', 'Cell → Calendar(range)', 'DateRange', 'confirm', 'S1', edit, bound, dates],
    'date-picker': ['popup-input', 'editor', 'Cell → Popup(bottom) + DateTimePicker(date)', 'YYYY-MM-DD', 'confirm', 'S1', edit, bound, time],
    'time-picker': ['popup-input', 'editor', 'Cell → Popup(bottom) + DateTimePicker(time)', 'HH:mm', 'confirm', 'S1', edit, bound, time],
    'datetime-picker': ['popup-input', 'editor', 'Cell → Popup(bottom) + DateTimePicker(datetime)', 'YYYY-MM-DD HH:mm', 'confirm', 'S1', edit, bound, time],
} as const satisfies Partial<Record<WidgetKind, SourceEntry>>

const actionEntries = {
    duration: ['popup-input', 'editor', 'Cell → Popup(bottom) + Picker(amount and unit)', 'milliseconds | null', 'confirm', 'S1', optionalEdit, [...bound, 'amounts', 'units'], prompt],
    'file-picker': ['file-media', 'editor', 'Cell → HTML file input', 'File | null', 'choose-file', 'S1', optionalEdit, bound, ['accept']],
    'file-upload': ['file-media', 'editor', 'Cell → Popup + Upload + Buttons', 'File[0..1]', 'confirm', 'S1', optionalValidated, bound, file],
    'image-upload': ['file-media', 'editor', 'Cell → Popup + Upload + ImageViewer + Buttons', 'File[]', 'confirm', 'S1', optionalValidated, bound, [...file, 'maxFiles']],
    'avatar-upload': ['file-media', 'editor', 'Cell + Avatar → Popup + Upload + Buttons', 'File | null', 'confirm', 'S3', optionalValidated, [...bound, 'avatar'], [...file, 'avatarPosition']],
    navigation: ['navigation-action', 'action', 'Cell(arrow) + Router adapter; Home account retains native Avatar', 'target', 'action', 'S6', action, target, ['accountAvatar']],
    'external-link': ['navigation-action', 'action', 'Cell + external-link Icon', 'HTTP(S) URL', 'action', 'S6', action, ['url']],
    action: ['navigation-action', 'action', 'Cell + action label', 'action ID', 'action', 'S1', action, byAction, ['actionLabel']],
    'action-menu': ['popup-input', 'action', 'Cell → ActionSheet', 'actions', 'select', 'S6', confirm, ['actions']],
    'confirm-action': ['navigation-action', 'action', 'Cell → Dialog', 'action ID', 'confirm', 'S1', confirm, [...byAction, 'confirmation']],
    'danger-action': ['navigation-action', 'action', 'Cell(danger) → Dialog(danger confirm)', 'action ID', 'confirm', 'S1', confirm, [...byAction, 'confirmation']],
    download: ['navigation-action', 'action', 'Cell + download Icon', 'action ID', 'action', 'S1', action, byAction],
    share: ['navigation-action', 'action', 'Cell + share Icon', 'action ID', 'action', 'S1', action, [...byAction, 'unavailableReason']],
    'swipe-navigation': ['swipe-cell', 'action', 'SwipeCell + navigation Cell + right Buttons', 'target + actions', 'action', 'S6', swipeAction, [...target, ...swipeFields], [], nested.swipe],
    'swipe-avatar': ['swipe-cell', 'action', 'SwipeCell + Cell(arrow) + Avatar + right Buttons', 'avatar + target + actions', 'action', 'S3', swipeAction, [...target, ...swipeFields, 'avatar'], ['avatarPosition'], nested.swipe],
    'swipe-status': ['swipe-cell', 'information', 'SwipeCell + status Cell + right Buttons', 'StatusValue + actions', 'action', 'S1', [...information, ...swipeAction], [...bound, ...swipeFields], [], nested.swipe],
    'swipe-action': ['swipe-cell', 'action', 'SwipeCell + action Cell + right Buttons', 'action ID + actions', 'action', 'S1', swipeAction, [...byAction, ...swipeFields], ['actionLabel'], nested.swipe],
    'form-dialog': ['form-entry', 'form', 'Cell → Dialog + Form + FormItem', 'FormConfig', 'form-submit', 'S6', form, byForm],
    'form-page': ['form-entry', 'form', 'Cell → CDP page + Form + FormItem', 'FormConfig + target', 'form-submit', 'S6', form, [...byForm, ...target]],
    'swipe-form-page': ['swipe-cell', 'form', 'SwipeCell + form-page Cell + right Buttons', 'FormConfig + actions', 'form-submit', 'S6', [...form, ...swipe], [...byForm, ...target, ...swipeFields], [], nested.swipe],
} as const satisfies Partial<Record<WidgetKind, SourceEntry>>

type Registry = Readonly<{ [K in WidgetKind]: WidgetEntry<K> }>

function register<K extends WidgetKind>(group: WidgetEntry['group'], definitions: Readonly<Record<K, SourceEntry>>): Readonly<{ [Kind in K]: WidgetEntry<Kind> }>
function register(group: WidgetEntry['group'], definitions: Readonly<Record<string, SourceEntry>>) {
    return Object.fromEntries(
        Object.entries(definitions).map(([kind, definition]) => {
            if (!Object.hasOwn(definitions, kind)) throw new Error('Missing widget definition for ' + kind)
            const [pattern, renderer, composition, value, commit, skeleton, states, required = [], optional = [], container = nested.cell] = definition
            return [
                kind,
                Object.freeze({
                    group,
                    container,
                    pattern,
                    renderer,
                    composition,
                    value,
                    commit,
                    skeleton,
                    states: Object.freeze([...new Set([...display, ...states])]),
                    required: Object.freeze([...required]),
                    optional: Object.freeze([...optional]),
                    testId: 'cdp-' + kind,
                    fixture: (id: string, behavior?: FixtureBehavior) => widgetFixtures(behavior)[kind as WidgetKind](id),
                }),
            ]
        }),
    )
}

export const widgetRegistry: Registry = Object.freeze({
    ...register('information', informationEntries),
    ...register('input-selection', selectionEntries),
    ...register('file-action-form', actionEntries),
})

export function isWidgetKind(kind: unknown): kind is WidgetKind {
    return typeof kind === 'string' && Object.hasOwn(widgetRegistry, kind)
}
