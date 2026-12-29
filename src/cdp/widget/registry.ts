import type { SkeletonTemplate } from '../list/types'
import type { WidgetKind } from './types'

export type CompositionPattern = 'display' | 'form-input' | 'inline-control' | 'popup-input' | 'file-media' | 'navigation-action' | 'swipe-cell' | 'form-entry'

type Container = 'cell' | 'swipe'
type Renderer = 'information' | 'control' | 'editor' | 'action' | 'form'
type Commit = 'none' | 'toggle-view' | 'change' | 'confirm' | 'select' | 'drag-end' | 'choose-file' | 'action' | 'form-submit'
const nested = { swipe: 'swipe', cell: 'cell' } as const

export interface WidgetEntry {
    group: 'information' | 'input-selection' | 'file-action-form'
    container: Container
    renderer: Renderer
    pattern: CompositionPattern
    composition: string
    value: string
    commit: Commit
    skeleton: SkeletonTemplate
    required: readonly string[]
    optional: readonly string[]
}

type SourceEntry = readonly [pattern: CompositionPattern, renderer: Renderer, composition: string, value: string, commit: Commit, skeleton: SkeletonTemplate, required?: readonly string[], optional?: readonly string[], container?: Container]

const bound = ['binding'] as const
const choices = [...bound, 'options'] as const
const prompt = ['title'] as const
const editor = ['editor'] as const
const limits = ['min', 'max', 'step'] as const
const dates = ['minDate', 'maxDate', 'switchMode', 'title'] as const
const time = ['start', 'end', 'title'] as const
const file = ['accept', 'maxSizeBytes', 'title'] as const
const byAction = ['actionId'] as const
const target = ['target'] as const
const byForm = ['form'] as const
const swipeFields = ['actions', 'equivalent'] as const

const informationEntries = {
    readonly: ['display', 'information', 'Cell + note', 'string', 'none', 'S1', bound],
    'readonly-multiline': ['display', 'information', 'Cell + description', 'string', 'none', 'S5', bound],
    'readonly-collapse': ['display', 'information', 'Collapse + CollapsePanel + native header Cell', 'CollapseValue', 'none', 'S2', bound, ['defaultExpanded']],
    'copy-text': ['display', 'information', 'Cell + note + copy Icon', 'string', 'action', 'S1', bound],
    secret: ['display', 'information', 'Cell + masked note + visibility Icon', 'string', 'toggle-view', 'S1', bound],
    status: ['display', 'information', 'Cell + Badge + status text', 'StatusValue', 'none', 'S1', bound, ['badgePlacement']],
    tag: ['display', 'information', 'Cell + Tag (note or label)', 'TagValue | readonly TagValue[]', 'none', 'S1', bound, ['tagPosition', 'placement']],
    avatar: ['display', 'information', 'Cell + Avatar (left or right)', 'AvatarValue', 'none', 'S3', bound, ['avatarPosition', 'badge', 'allowPreview']],
} as const satisfies Partial<Record<WidgetKind, SourceEntry>>

const selectionEntries = {
    text: ['form-input', 'editor', 'Cell → Dialog + Form + Card CellGroup + FormItem + Cell + Input', 'string', 'confirm', 'S1', bound, editor],
    textarea: ['form-input', 'editor', 'Cell → Sheet + Form + FormItem + Textarea', 'string', 'confirm', 'S2', bound, editor],
    password: ['form-input', 'editor', 'Cell → Dialog + Form + Card CellGroup + FormItem + Cell + password input', 'string', 'confirm', 'S1', bound, editor],
    number: ['form-input', 'editor', 'Cell → Dialog + Form + Card CellGroup + FormItem + Cell + Input(type=number)', 'number | null', 'confirm', 'S1', bound, [...editor, ...limits]],
    stepper: ['inline-control', 'control', 'Cell note + Stepper', 'number', 'change', 'S4', bound, limits],
    switch: ['inline-control', 'control', 'Cell rightIcon + Switch', 'boolean', 'change', 'S4', bound],
    checkbox: ['inline-control', 'control', 'Cell rightIcon + square Checkbox', 'boolean', 'change', 'S4', bound],
    'radio-group': ['popup-input', 'editor', 'Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons', 'scalar', 'confirm', 'S1', choices, prompt],
    'checkbox-group': ['popup-input', 'editor', 'Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons', 'scalar[]', 'confirm', 'S1', choices, prompt],
    'action-sheet': ['popup-input', 'editor', 'Cell → ActionSheet (immediate, no selection marker)', 'scalar', 'select', 'S1', choices, prompt],
    picker: ['popup-input', 'editor', 'Cell → Popup(bottom) + Picker', 'scalar[]', 'confirm', 'S1', [...bound, 'columns'], prompt],
    cascader: ['popup-input', 'editor', 'Cell → Cascader', 'scalar[]', 'confirm', 'S1', choices, prompt],
    'tree-select': ['popup-input', 'editor', 'Cell → Popup + TreeSelect + Buttons', 'scalar[]', 'confirm', 'S1', choices, prompt],
    segmented: ['inline-control', 'control', 'Cell description + Segmented (legacy only)', 'scalar', 'change', 'S4', choices],
    slider: ['inline-control', 'control', 'Cell description + Slider; live note', 'number', 'drag-end', 'S4', bound, limits],
    'range-slider': ['inline-control', 'control', 'Cell description + Slider(range); live note', '[number, number]', 'drag-end', 'S4', bound, limits],
    rate: ['inline-control', 'control', 'Cell note + Rate', 'number', 'change', 'S4', bound, ['count', 'allowHalf']],
    'color-picker': ['popup-input', 'editor', 'Cell → Popup + palette/RGBA/HEX + Buttons', 'color string', 'confirm', 'S1', bound, [...prompt, 'swatchColors', 'enableAlpha', 'format']],
    calendar: ['popup-input', 'editor', 'Cell → Calendar(single)', 'YYYY-MM-DD', 'confirm', 'S1', bound, dates],
    'date-range': ['popup-input', 'editor', 'Cell → Calendar(range)', 'DateRange', 'confirm', 'S1', bound, dates],
    'date-picker': ['popup-input', 'editor', 'Cell → Popup(bottom) + DateTimePicker(date)', 'YYYY-MM-DD', 'confirm', 'S1', bound, time],
    'time-picker': ['popup-input', 'editor', 'Cell → Popup(bottom) + DateTimePicker(time)', 'HH:mm', 'confirm', 'S1', bound, time],
    'datetime-picker': ['popup-input', 'editor', 'Cell → Popup(bottom) + DateTimePicker(datetime)', 'YYYY-MM-DD HH:mm', 'confirm', 'S1', bound, time],
} as const satisfies Partial<Record<WidgetKind, SourceEntry>>

const actionEntries = {
    duration: ['popup-input', 'editor', 'Cell → Popup(bottom) + Picker(amount and unit)', 'milliseconds | null', 'confirm', 'S1', [...bound, 'amounts', 'units'], prompt],
    'file-picker': ['file-media', 'editor', 'Cell → HTML file input', 'File | null', 'choose-file', 'S1', bound, ['accept']],
    'file-upload': ['file-media', 'editor', 'Cell → chooser or Popup + Upload', 'File[]', 'confirm', 'S1', bound, [...file, 'maxFiles']],
    'image-upload': ['file-media', 'editor', 'Cell → chooser or Popup + Upload + ImageViewer', 'File[]', 'confirm', 'S1', bound, [...file, 'maxFiles']],
    'avatar-upload': ['file-media', 'editor', 'Cell + Avatar → chooser', 'File | null', 'choose-file', 'S3', [...bound, 'avatar'], [...file, 'avatarPosition', 'allowPreview']],
    navigation: ['navigation-action', 'action', 'Cell + optional account Avatar and SPA arrow', 'target', 'action', 'S6', [], ['target', 'accountAvatar']],
    'external-link': ['navigation-action', 'action', 'Cell + external-link Icon', 'HTTP(S) URL', 'action', 'S6', ['url']],
    action: ['navigation-action', 'action', 'Cell + action label', 'action ID', 'action', 'S1', byAction, ['actionLabel']],
    'action-menu': ['popup-input', 'action', 'Cell → ActionSheet', 'actions', 'select', 'S6', ['actions']],
    'confirm-action': ['navigation-action', 'action', 'Cell → Dialog', 'action ID', 'confirm', 'S1', [...byAction, 'confirmation']],
    'danger-action': ['navigation-action', 'action', 'Cell(danger) → Dialog(danger confirm)', 'action ID', 'confirm', 'S1', [...byAction, 'confirmation']],
    download: ['navigation-action', 'action', 'Cell + download Icon', 'action ID', 'action', 'S1', byAction],
    share: ['navigation-action', 'action', 'Cell + share Icon', 'action ID', 'action', 'S1', [...byAction, 'unavailableReason']],
    'swipe-navigation': ['swipe-cell', 'action', 'SwipeCell + navigation Cell + right Buttons', 'target + actions', 'action', 'S6', [...target, ...swipeFields], [], nested.swipe],
    'swipe-avatar': ['swipe-cell', 'action', 'SwipeCell + Cell(arrow) + Avatar + right Buttons', 'avatar + target + actions', 'action', 'S3', [...target, ...swipeFields, 'avatar'], ['avatarPosition'], nested.swipe],
    'swipe-status': ['swipe-cell', 'information', 'SwipeCell + status Cell + right Buttons', 'StatusValue + actions', 'action', 'S1', [...bound, ...swipeFields], [], nested.swipe],
    'swipe-action': ['swipe-cell', 'action', 'SwipeCell + action Cell + right Buttons', 'action ID + actions', 'action', 'S1', [...byAction, ...swipeFields], ['actionLabel'], nested.swipe],
    'form-dialog': ['form-entry', 'form', 'Cell → Sheet + Form + FormItem', 'FormConfig', 'form-submit', 'S6', byForm],
    'form-page': ['form-entry', 'form', 'Cell → CDP page + Form + FormItem', 'FormConfig + target', 'form-submit', 'S6', [...byForm, ...target]],
    'swipe-form-page': ['swipe-cell', 'form', 'SwipeCell + form-page Cell + right Buttons', 'FormConfig + actions', 'form-submit', 'S6', [...byForm, ...target, ...swipeFields], [], nested.swipe],
} as const satisfies Partial<Record<WidgetKind, SourceEntry>>

type Registry = Readonly<{ [K in WidgetKind]: WidgetEntry }>

function register<K extends WidgetKind>(group: WidgetEntry['group'], definitions: Readonly<Record<K, SourceEntry>>): Readonly<{ [Kind in K]: WidgetEntry }>
function register(group: WidgetEntry['group'], definitions: Readonly<Record<string, SourceEntry>>) {
    return Object.fromEntries(
        Object.entries(definitions).map(([kind, definition]) => {
            if (!Object.hasOwn(definitions, kind)) throw new Error('Missing widget definition for ' + kind)
            const [pattern, renderer, composition, value, commit, skeleton, required = [], optional = [], container = nested.cell] = definition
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
                    required: Object.freeze([...required]),
                    optional: Object.freeze([...optional]),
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
