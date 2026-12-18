import { isFormFieldKind, isWidgetKind, widgetRegistry, type WidgetKind } from '@/cdp'
import { controlLocation, widgetShowcases } from './control-showcases'

interface DemoCategory {
    id: string
    title: string
    families: readonly { id: string; title: string; kinds: readonly WidgetKind[] }[]
}

export const demoCatalog = [
    {
        id: 'information',
        title: 'Information',
        families: [
            { id: 'read-only', title: 'Read-only text', kinds: ['readonly', 'readonly-multiline', 'readonly-collapse'] },
            { id: 'copy-text', title: 'Copy text', kinds: ['copy-text'] },
            { id: 'secret', title: 'Secret text', kinds: ['secret'] },
            { id: 'status', title: 'Status', kinds: ['status'] },
            { id: 'tag', title: 'Tags', kinds: ['tag'] },
            { id: 'avatar', title: 'Avatar', kinds: ['avatar'] },
        ],
    },
    {
        id: 'input-controls',
        title: 'Input & Direct Controls',
        families: [
            { id: 'input', title: 'Input', kinds: ['text', 'password', 'number'] },
            { id: 'textarea', title: 'Textarea', kinds: ['textarea'] },
            { id: 'stepper', title: 'Stepper', kinds: ['stepper'] },
            { id: 'switch', title: 'Switch', kinds: ['switch'] },
            { id: 'checkbox', title: 'Checkbox', kinds: ['checkbox', 'checkbox-group'] },
            { id: 'radio', title: 'Radio group', kinds: ['radio-group'] },
            { id: 'segmented', title: 'Segmented control', kinds: ['segmented'] },
            { id: 'slider', title: 'Slider', kinds: ['slider', 'range-slider'] },
            { id: 'rate', title: 'Rating', kinds: ['rate'] },
        ],
    },
    {
        id: 'selectors',
        title: 'Selectors',
        families: [
            { id: 'action-sheet', title: 'Action sheet', kinds: ['action-sheet', 'action-menu'] },
            { id: 'picker', title: 'Wheel picker', kinds: ['picker', 'duration'] },
            { id: 'cascader', title: 'Cascader', kinds: ['cascader'] },
            { id: 'tree-select', title: 'Tree select', kinds: ['tree-select'] },
            { id: 'calendar', title: 'Calendar', kinds: ['calendar', 'date-range'] },
            { id: 'datetime-picker', title: 'Date and time picker', kinds: ['date-picker', 'time-picker', 'datetime-picker'] },
            { id: 'color-picker', title: 'Color picker', kinds: ['color-picker'] },
        ],
    },
    {
        id: 'file-media',
        title: 'File & Media',
        families: [
            { id: 'file-picker', title: 'Local file picker', kinds: ['file-picker'] },
            { id: 'upload', title: 'Upload', kinds: ['file-upload', 'image-upload', 'avatar-upload'] },
        ],
    },
    {
        id: 'navigation-actions',
        title: 'Navigation & Actions',
        families: [
            { id: 'navigation', title: 'Navigation', kinds: ['navigation'] },
            { id: 'external-link', title: 'External link', kinds: ['external-link'] },
            { id: 'action', title: 'Action', kinds: ['action'] },
            { id: 'confirm-action', title: 'Confirmation', kinds: ['confirm-action', 'danger-action'] },
            { id: 'download', title: 'Download', kinds: ['download'] },
            { id: 'share', title: 'Share', kinds: ['share'] },
        ],
    },
    { id: 'swipe', title: 'SwipeCell', families: [{ id: 'swipe-cell', title: 'SwipeCell', kinds: ['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page'] }] },
    { id: 'forms', title: 'Forms', families: [{ id: 'form-entry', title: 'Form entry', kinds: ['form-dialog', 'form-page'] }] },
] as const satisfies readonly DemoCategory[]

export type FamilyId = (typeof demoCatalog)[number]['families'][number]['id']

export const sharedPages = [
    { id: 'cell-layout', title: 'Cell Layout' },
    { id: 'accessibility', title: 'Focus & Keyboard' },
    { id: 'theme-locale', title: 'Theme & Locale' },
    { id: 'skeleton-layout', title: 'Skeleton Layout' },
    { id: 'editing-binding', title: 'Editing & Binding' },
    { id: 'operation-feedback', title: 'Operation Feedback' },
] as const

export const navbarModes = ['Default', 'Text action', 'Icon action', 'Disabled', 'Pending', 'Pending failure', 'Overflow title'] as const
export const listModes = ['Search', 'Static', 'Grouped', 'Remote', 'Paginated', 'Manual pagination', 'Mixed', 'Multiple data sources', 'Skeleton', 'Empty', 'Initial error', 'Pagination error', 'Retry', 'Refresh'] as const

export const scenarioId = (title: string) => title.toLowerCase().replaceAll(' ', '-')

export function findFamily(id: string) {
    for (const category of demoCatalog) {
        for (const family of category.families) {
            if (family.id === id) return { category, family }
        }
    }
}

export const familyByKind = new Map<WidgetKind, FamilyId>()
for (const category of demoCatalog) {
    for (const family of category.families) {
        for (const kind of family.kinds) {
            if (!isWidgetKind(kind) || familyByKind.has(kind)) throw new Error('Invalid Playground family mapping for ' + kind)
            familyByKind.set(kind, family.id)
        }
    }
}
if (familyByKind.size !== Object.keys(widgetRegistry).length) throw new Error('Incomplete Playground family mapping')

export function categoryForKind(kind: WidgetKind) {
    return demoCatalog.find(({ families }) => families.some(({ kinds }) => kinds.some((candidate) => candidate === kind)))
}

interface PlaygroundRoute {
    section: string
    scenario: string
}

const route = (section = '', scenario = ''): PlaygroundRoute => ({ section, scenario })
const detail = new Set(['control', 'field', 'control-form', 'control-actions', 'control-result'])

export function playgroundLocation(section = '', id = '') {
    if (detail.has(section)) return controlLocation(section, id)
    return { name: 'widget-gallery', query: { ...(section ? { section } : {}), ...(id ? { scenario: id } : {}) } }
}

export function canonicalPlaygroundRoute(section: string, id: string): PlaygroundRoute {
    switch (section) {
        case 'widget':
        case 'control':
            return isWidgetKind(id) ? route('control', id) : route('widgets')
        case 'family': {
            const match = findFamily(id)
            const kind = isWidgetKind(id) && match?.family.kinds.some((candidate) => candidate === id) ? id : match?.family.kinds[0]
            return kind ? route('control', kind) : route('widgets')
        }
        case 'category':
            return demoCatalog.some(({ id: category }) => category === id) ? route(section, id) : route('widgets')
        case 'information':
            return route('category', 'information')
        case 'input-selection':
        case 'file-action-form':
        case 'widgets':
            return route('widgets')
        case 'runtime':
            switch (id) {
                case 'locale':
                    return route('shared', 'theme-locale')
                case 'long-text':
                    return route('shared', 'cell-layout')
                case 'swipe-gesture':
                case 'keyboard':
                    return route('shared', 'accessibility')
                case 'skeleton-layout':
                    return route('shared', id)
                case 'error':
                    return route('shared', 'operation-feedback')
                case 'binding':
                case 'commit':
                case 'cancel':
                case 'disabled':
                case 'readonly':
                    return route('shared', 'editing-binding')
                default:
                    return route('shared')
            }
        case 'field':
            return isFormFieldKind(id) ? route(section, id) : route('fields')
        case 'fields':
            return route(section)
        case 'form':
            switch (id) {
                case 'password-permission':
                    return route('field', 'password')
                case 'dialog':
                    return route('control', 'form-dialog')
                case 'page':
                case 'edit':
                    return route('control-form', 'form-page')
                case 'swipe-page':
                    return route('control', 'swipe-form-page')
                case 'swipe-edit':
                    return route('control-form', 'swipe-form-page')
                case 'validation':
                case 'server-error':
                case 'submit-pending':
                case 'validation-submit':
                    return route('field', 'text')
                case 'cross-field':
                case 'dirty-back':
                case 'composition':
                case 'standalone-form-block':
                    return route('control-form', 'form-page')
                default:
                    return route('fields')
            }
        case 'shared':
            return route(section, sharedPages.some(({ id: shared }) => shared === id) ? id : '')
        case 'navbar':
            return route(section, navbarModes.some((title) => scenarioId(title) === id) ? id : '')
        case 'list':
            return route(section, id === 'loading' ? 'skeleton' : listModes.some((title) => scenarioId(title) === id) ? id : '')
        case 'actions':
            return route('control-actions', 'swipe-navigation')
        case 'navigation-result':
        case 'navigation-pending':
            return route('control-result', 'navigation')
        case 'control-actions':
            return isWidgetKind(id) && widgetRegistry[id].container === 'swipe' ? route(section, id) : route('widgets')
        case 'control-form':
            return id === 'form-page' || id === 'swipe-form-page' ? route(section, id) : route('widgets')
        case 'control-result':
            return id === 'navigation' || id === 'swipe-navigation' || id === 'swipe-avatar' ? route(section, id) : route('widgets')
        default:
            return route()
    }
}

export function parentPlaygroundRoute(section: string, id: string): PlaygroundRoute {
    switch (section) {
        case 'control': {
            const category = isWidgetKind(id) ? categoryForKind(id)?.id : undefined
            return category ? route('category', category) : route('widgets')
        }
        case 'field':
            return route('fields')
        case 'category':
            return route('widgets')
        case 'control-actions':
        case 'control-result':
        case 'control-form':
            return route('control', id)
        case 'shared':
            return id ? route('shared') : route()
        case 'navbar':
        case 'list':
            return id ? route(section) : route('shared')
        default:
            return route()
    }
}

export const widgetTitle = (kind: WidgetKind) => widgetShowcases[kind].title
