import { isWidgetKind, widgetRegistry, type WidgetKind } from '@/cdp'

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
type CategoryId = (typeof demoCatalog)[number]['id']

export const sharedPages = [
    { id: 'cell-layout', title: 'Cell Layout' },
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
    return demoCatalog.find(({ families }) => families.some(({ kinds }) => kinds.includes(kind)))
}

export function widgetTitle(kind: WidgetKind) {
    const special: Partial<Record<WidgetKind, string>> = {
        'readonly-multiline': 'Multiline text',
        'readonly-collapse': 'Collapsible content',
        'copy-text': 'Copyable text',
        'radio-group': 'Radio group',
        'checkbox-group': 'Checkbox group',
        'range-slider': 'Range slider',
        'action-sheet': 'Action sheet',
        'action-menu': 'Action menu',
        'tree-select': 'Tree select',
        'date-range': 'Date range',
        'date-picker': 'Date picker',
        'time-picker': 'Time picker',
        'datetime-picker': 'Date and time picker',
        'color-picker': 'Color picker',
        'file-picker': 'File picker',
        'file-upload': 'File upload',
        'image-upload': 'Image upload',
        'avatar-upload': 'Avatar upload',
        'external-link': 'External link',
        'confirm-action': 'Confirmation action',
        'danger-action': 'Destructive action',
        'swipe-navigation': 'Swipe navigation',
        'swipe-avatar': 'Swipe avatar',
        'swipe-status': 'Swipe status',
        'swipe-action': 'Swipe action',
        'swipe-form-page': 'Swipe form page',
        'form-dialog': 'Form dialog',
        'form-page': 'Form page',
    }
    return special[kind] ?? kind.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

interface PlaygroundRoute {
    section: string
    scenario: string
}

const route = (section = '', scenario = ''): PlaygroundRoute => ({ section, scenario })

export function canonicalPlaygroundRoute(section: string, scenario: string): PlaygroundRoute {
    switch (section) {
        case 'widget': {
            const family = isWidgetKind(scenario) ? familyByKind.get(scenario) : undefined
            return family ? route('control', scenario) : route('widgets')
        }
        case 'control':
            return isWidgetKind(scenario) ? route(section, scenario) : route('widgets')
        case 'family':
            return findFamily(scenario) ? route(section, scenario) : route('widgets')
        case 'category':
            return demoCatalog.some(({ id }) => id === scenario) ? route(section, scenario) : route('widgets')
        case 'information':
            return route('category', 'information')
        case 'input-selection':
        case 'file-action-form':
        case 'widgets':
            return route('widgets')
        case 'runtime':
            switch (scenario) {
                case 'locale':
                    return route('shared', 'theme-locale')
                case 'long-text':
                    return route('shared', 'cell-layout')
                case 'swipe-gesture':
                case 'keyboard':
                    return route('family', 'swipe-cell')
                case 'skeleton-layout':
                    return route('shared', scenario)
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
        case 'shared':
            return route(section, sharedPages.some(({ id }) => id === scenario) ? scenario : '')
        case 'form':
            switch (scenario) {
                case 'dialog':
                    return route('family', 'form-entry')
                case 'swipe-page':
                    return route('family', 'swipe-cell')
                case 'all-formfields':
                    return route(section, 'field-catalog')
                case 'standalone-form-block':
                    return route(section, 'composition')
                case 'page':
                    return route(section, 'edit')
                case 'composition':
                case 'password-permission':
                case 'field-catalog':
                case 'fields-input':
                case 'fields-direct':
                case 'fields-selectors':
                case 'fields-file':
                case 'validation-submit':
                case 'edit':
                case 'swipe-edit':
                case 'validation':
                case 'cross-field':
                case 'server-error':
                case 'dirty-back':
                case 'submit-pending':
                    return route(section, scenario)
                default:
                    return route(section)
            }
        case 'navbar':
            return route(section, navbarModes.some((title) => scenarioId(title) === scenario) ? scenario : '')
        case 'list':
            return route(section, scenario === 'loading' ? 'skeleton' : listModes.some((title) => scenarioId(title) === scenario) ? scenario : '')
        case 'actions':
        case 'navigation-result':
            return route(section)
        case 'navigation-pending':
            return route('navigation-result')
        default:
            return route()
    }
}

export function parentPlaygroundRoute(section: string, scenario: string): PlaygroundRoute {
    switch (section) {
        case 'control': {
            const category = isWidgetKind(scenario) ? categoryForKind(scenario)?.id : undefined
            return category ? route('category', category) : route('widgets')
        }
        case 'family': {
            const category: CategoryId | undefined = findFamily(scenario)?.category.id
            return category ? route('category', category) : route('widgets')
        }
        case 'category':
            return route('widgets')
        case 'form':
            if (scenario === 'field-catalog') return route()
            if (['fields-input', 'fields-direct', 'fields-selectors', 'fields-file', 'password-permission'].includes(scenario)) return route('form', 'field-catalog')
            if (scenario === 'edit') return route('family', 'form-entry')
            if (scenario === 'swipe-edit') return route('family', 'swipe-cell')
            if (['validation', 'cross-field', 'server-error', 'dirty-back', 'submit-pending'].includes(scenario)) return route('form', 'validation-submit')
            return scenario ? route('form') : route()
        case 'shared':
            return scenario ? route('shared') : route()
        case 'actions':
            return route('family', 'swipe-cell')
        case 'navigation-result':
            return route('family', 'navigation')
        default:
            return route()
    }
}
