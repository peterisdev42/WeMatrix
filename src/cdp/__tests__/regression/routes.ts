import { isFormFieldKind, isWidgetKind } from '@/cdp'
import { categoryForKind, demoCatalog, familyByKind, findFamily, listModes, navbarModes, scenarioId, sharedPages } from '../../pages/playground/catalog'
type CategoryId = (typeof demoCatalog)[number]['id']

interface PlaygroundRoute {
    section: string
    scenario: string
}

const route = (section = '', scenario = ''): PlaygroundRoute => ({ section, scenario })

export function canonicalPlaygroundRoute(section: string, scenario: string): PlaygroundRoute {
    switch (section) {
        case 'widget': {
            const family = isWidgetKind(scenario) ? familyByKind.get(scenario) : undefined
            return family ? route('family', family) : route('widgets')
        }
        case 'field':
            return isFormFieldKind(scenario) ? route(section, scenario) : route('widgets')
        case 'workflow':
            return ['registration-details', 'create-room'].includes(scenario) ? route(section, scenario) : route()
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
