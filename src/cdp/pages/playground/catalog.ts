import { isFormFieldKind, isWidgetKind, widgetRegistry, type FormFieldKind, type WidgetKind } from '@/cdp'
import { findWorkflow } from './workflow-catalog'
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

export const commandKinds = ['navigation', 'external-link', 'action', 'action-menu', 'confirm-action', 'danger-action', 'download', 'share'] as const
export const mediaKinds = ['file-picker', 'file-upload', 'image-upload', 'avatar-upload'] as const
const commandKind = (kind: string) => commandKinds.some((value) => value === kind)
const mediaKind = (kind: string) => mediaKinds.some((value) => value === kind)
const canonicalControl = (kind: string) => commandKind(kind) ? 'navigation' : mediaKind(kind) ? 'image-upload' : kind

const directoryGroups = [
    ['information', 'Information'],
    ['text-editors', 'Text editors'],
    ['direct-controls', 'Direct controls'],
    ['selectors', 'Selectors'],
    ['date-time', 'Date and time'],
    ['file-media', 'File & Media'],
    ['navigation-actions', 'Navigation & Actions'],
    ['swipe', 'SwipeCell'],
    ['forms', 'Forms'],
] as const

function directoryGroup(kind: WidgetKind) {
    if (kind === 'action-menu') return 'navigation-actions'
    if (kind === 'duration' || kind === 'calendar' || kind.startsWith('date-') || kind.endsWith('time-picker')) return 'date-time'
    switch (widgetRegistry[kind].pattern) {
        case 'display':
            return 'information'
        case 'form-input':
            return 'text-editors'
        case 'inline-control':
            return 'direct-controls'
        case 'popup-input':
            return 'selectors'
        case 'file-media':
            return 'file-media'
        case 'navigation-action':
            return 'navigation-actions'
        case 'swipe-cell':
            return 'swipe'
        case 'form-entry':
            return 'forms'
    }
}

export const directoryCategories = directoryGroups.map(([id, title]) => ({
    id,
    title,
    kinds: Object.keys(widgetShowcases)
        .filter(isWidgetKind)
        .filter((kind) => directoryGroup(kind) === id),
}))
export const directoryFields = directoryCategories.flatMap<FormFieldKind>(({ id, kinds }) => {
    if (id === 'information') return ['readonly']
    if (id === 'file-media') return ['upload']
    return kinds.filter((kind): kind is Exclude<FormFieldKind, 'upload' | 'readonly'> => kind !== 'readonly' && isFormFieldKind(kind))
})

export function legacyDirectoryGroup(section: string, id: string) {
    if (section === 'fields' || (section === 'form' && (id === 'field-catalog' || canonicalPlaygroundRoute(section, id).section === ''))) return 'forms'
    if (section === 'shared' && !id) return 'shared'
    if (section === 'information') return 'information'
    if (section === 'input-selection') return 'text-editors'
    if (section === 'file-action-form') return 'file-media'
    if (section === 'category') {
        if (id === 'input-controls') return 'text-editors'
        return directoryCategories.find((group) => group.id === id)?.id
    }
}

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

export function canonicalPlaygroundRoute(section: string, id: string, child?: { choose?: string; edit?: string }): PlaygroundRoute {
    switch (section) {
        case 'workflow':
            if (id === 'registration-details' || id === 'create-room') return route('control-form', 'form-page')
            if (id === 'volume-preset') return route('control', 'slider')
            if (id === 'notification-settings') return route('control', 'switch')
            if (id === 'alert-preferences') return route('control', 'picker')
            if (id === 'choose-recipients') {
                if (child?.edit === 'devices') return route('control-form', 'form-page')
                return route('workflow', child?.choose === 'single' ? 'single-selection' : 'multiple-selection')
            }
            if (id === 'edit-nickname') return route('control', 'text')
            if (id === 'edit-description') return route('control', 'textarea')
            return findWorkflow(id) ? route(section, id) : route()
        case 'widget':
        case 'control':
            if (id === 'segmented') return route('control', 'segmented')
            if (id === 'form-page' || id === 'form-dialog') return route('control-form', id === 'form-dialog' ? 'form-sheet' : 'form-page')
            return isWidgetKind(id) ? route('control', canonicalControl(id)) : route()
        case 'family': {
            if (id === 'segmented') return route('control', 'segmented')
            const match = findFamily(id)
            const kind = isWidgetKind(id) && match?.family.kinds.some((candidate) => candidate === id) ? id : match?.family.kinds[0]
            return kind ? canonicalPlaygroundRoute('control', kind) : route()
        }
        case 'category':
        case 'information':
        case 'input-selection':
        case 'file-action-form':
        case 'widgets':
            return route()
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
                    return route()
            }
        case 'field':
            if (id === 'segmented') return route('control', 'segmented')
            return isFormFieldKind(id) ? route('control-form', 'form-page') : route()
        case 'fields':
            return route()
        case 'form':
            switch (id) {
                case 'password-permission':
                    return route('control-form', 'form-page')
                case 'dialog':
                    return route('control-form', 'form-sheet')
                case 'field-catalog':
                case 'fields-input':
                case 'fields-direct':
                case 'fields-selectors':
                case 'fields-file':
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
                    return route('control-form', 'form-page')
                case 'cross-field':
                case 'dirty-back':
                case 'composition':
                case 'standalone-form-block':
                    return route('control-form', 'form-page')
                default:
                    return route()
            }
        case 'shared':
            return sharedPages.some(({ id: shared }) => shared === id) ? route(section, id) : route()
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
            return isWidgetKind(id) && widgetRegistry[id].container === 'swipe' ? route(section, id) : route()
        case 'control-form':
            return id === 'form-page' || id === 'form-sheet' || id === 'swipe-form-page' ? route(section, id) : route()
        case 'control-result':
            return id === 'navigation' || id === 'swipe-navigation' || id === 'swipe-avatar' || id === 'swipe-action' ? route(section, id) : route()
        default:
            return route()
    }
}

export function parentPlaygroundRoute(section: string, id: string): PlaygroundRoute {
    switch (section) {
        case 'control-actions':
        case 'control-result':
            return route('control', id)
        case 'control-form':
            return id === 'swipe-form-page' ? route('control', id) : route()
        case 'shared':
            return route()
        case 'navbar':
        case 'list':
            return id ? route(section) : route()
        default:
            return route()
    }
}

export const widgetTitle = (kind: WidgetKind) => widgetShowcases[kind].title
