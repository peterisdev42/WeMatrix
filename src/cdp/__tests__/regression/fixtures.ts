import type { ListBlock, LocalText, NavigationTarget, PageAction, PageConfig, Scalar, WidgetBinding, WidgetConfig } from '@/cdp'
import type { Ref } from 'vue'
import { demoCatalog, findFamily, widgetTitle } from '../../pages/playground/catalog'
import { createStateSession, type StateSession } from '../../pages/playground/state-session'
import { delay, playgroundPage as foundationPage } from '../../pages/playground/fixtures'
import { widgetFixture } from '../../pages/playground/widget-fixtures'
import { operationController } from '../../pages/playground/operation-controls'
import { getFamilyDemos, success, type DemoContext } from './family-demos'
import { familyStateController } from './state-controller'
import { formBlocks, formFieldGroups } from './forms'
import { parentPlaygroundRoute } from './routes'

export const playgroundLocation = (section?: string, scenario?: string): NavigationTarget => ({
    name: 'widget-gallery',
    query: { ...(section ? { section } : {}), ...(scenario ? { scenario } : {}) },
})
function navigation(id: string, label: LocalText, section?: string, scenario?: string): WidgetConfig<'navigation'> {
    return { id, kind: 'navigation', label, target: playgroundLocation(section, scenario) }
}
const group = (id: string, title: LocalText, widgets: readonly WidgetConfig[]): ListBlock => ({ id, kind: 'group', title, widgets })
const info = (id: string, label: LocalText, read: () => string): WidgetConfig<'readonly'> => ({ id, kind: 'readonly', label, binding: { read } })

// Retains component and runtime assertions whose original fixtures displayed multiple controls.
export function playgroundPage(
    section: string,
    scenario: string,
    reset: () => void,
    refresh: Ref<number>,
    language: Ref<'en' | 'zh'>,
    theme: WidgetBinding<Scalar>,
    translate: (text: string) => string = (text) => text,
    environment: Pick<DemoContext, 'shareCapability' | 'lifetime' | 'externalLink'> & { session?: StateSession } = {
        shareCapability: { read: () => true },
        lifetime: new AbortController().signal,
        externalLink: { href: () => 'http://localhost/setting/debug/widgets', read: () => '' },
    },
): PageConfig {
    if (['list', 'navbar', 'shared', 'widgets', 'control', 'field', 'fields'].includes(section)) {
        const page = foundationPage(section, scenario, reset, refresh, language, theme, translate, environment)
        if (section === 'shared' && scenario === 'cell-layout') {
            return { ...page, blocks: [group('cell-layout', () => translate('Cell Layout'), [...page.blocks.flatMap((block) => (block.kind === 'group' ? block.widgets.filter(({ id }) => id !== 'editor-description-link') : [])), navigation('editor-description-link', () => translate('Text with description'), 'family', 'input')])] }
        }
        return page
    }
    const message = (text: string) => () => translate(text)
    const result = success
    const session = environment.session ?? createStateSession(environment.lifetime, translate)
    let rejected = false
    const actions: Record<string, PageAction> = {
        refresh: {
            execute: () => {
                refresh.value++
                return result
            },
        },
        'fixture-action': { execute: () => result },
        'fixture-danger': { execute: () => result },
        'navbar-example': {
            async execute({ signal }) {
                if (scenario === 'pending' || scenario === 'pending-failure') await delay(900, signal)
                if (scenario === 'pending-failure') return { ok: false, error: translate('Example action failed') }
                return result
            },
        },
        'fixture-submit': {
            kind: 'form',
            execute: async (_draft, { signal }) => {
                if (session.controlled.value) {
                    const outcome = await session.wait(signal, section === 'family')
                    if (!outcome.ok) return outcome
                    if (!signal.aborted) session.submitted.value++
                }
                if (scenario === 'submit-pending') await delay(1200, signal)
                if (scenario === 'server-error' && !rejected) {
                    rejected = true
                    return { ok: false, error: translate('Example server rejected the form'), fields: { text: translate('This example name is unavailable') } }
                }
                return result
            },
        },
    }
    const context: DemoContext = { message, translate, actions, ...environment }
    const parent = parentPlaygroundRoute(section, scenario)
    const config: PageConfig = {
        id: 'cdp-playground',
        navbar: {
            title: message('CDP Playground'),
            back: { fallback: section ? playgroundLocation(parent.section, parent.scenario) : { name: 'setting', params: { category: 'debug' } } },
        },
        blocks: [],
        actions,
    }
    const blocks: ListBlock[] = []
    switch (section) {
        case '':
            blocks.push(group('retired-workflows', message('Workflow fixtures'), [
                navigation('create-room-fixture', message('Create room'), 'workflow', 'create-room'),
            ]))
            break
        case 'category': {
            const category = demoCatalog.find(({ id }) => id === scenario)
            if (!category) break
            config.navbar.title = message(category.title)
            blocks.push(
                group(
                    'catalog',
                    message(category.title),
                    category.families.flatMap(({ kinds }) => kinds.map((kind) => navigation(kind, message(widgetTitle(kind)), 'control', kind))),
                ),
            )
            break
        }
        case 'family': {
            // Legacy deep-link compatibility only. New catalog navigation opens individual controls.
            const entry = findFamily(scenario)
            if (!entry) break
            const { family } = entry
            config.navbar.title = message(family.title)
            actions.reset = {
                execute: () => {
                    reset()
                    return result
                },
            }
            config.navbar.right = { kind: 'text', label: message('Reset example'), actionId: 'reset' }
            const demos = getFamilyDemos(family.id, context)
            const states = familyStateController(
                family.id,
                demos.flatMap((demo) => demo.widgets),
                context,
                session,
            )
            const scenarios = (phase?: (typeof demos)[number]['phase']) => demos.filter((demo) => demo.phase === phase).map((demo) => group(demo.id, demo.purpose, demo.widgets.map(states.apply)))
            blocks.push(...scenarios(), ...states.blocks.filter(({ id }) => id === 'state-content'), ...scenarios('boundaries'), ...scenarios('availability'), ...states.blocks.filter(({ id }) => id === 'state-availability' || id === 'state-operations'))
            break
        }
        case 'form':
            blocks.push(...formBlocks(scenario, config, context))
            if (['edit', 'swipe-edit', 'composition', 'server-error', 'submit-pending'].includes(scenario) || formFieldGroups.some(({ id }) => id === scenario)) {
                blocks.push(operationController(context, session))
            }
            break
        case 'actions':
            config.navbar.title = message('Actions without swiping')
            blocks.push(
                group('actions', message('Actions'), [
                    {
                        ...widgetFixture('action-menu', 'equivalent-actions', { translate }),
                        actions: [
                            { actionId: 'fixture-action', label: message('Run example action') },
                            {
                                actionId: 'fixture-danger',
                                label: message('Delete example'),
                                confirmation: {
                                    title: message('Confirm this example operation?'),
                                    message: message('This marks only this Playground operation as done.'),
                                },
                            },
                        ],
                    },
                ]),
            )
            break
        case 'navigation-result':
            blocks.push(group('navigation-result', message('Navigation'), [info('navigation-complete', message('Result'), message('Navigation completed'))]))
            break
        default:
            blocks.push(group('categories', message('Examples'), [navigation('navbar', message('Navbar'), 'navbar'), navigation('list', message('List'), 'list'), navigation('widgets', message('Widgets'), 'widgets'), navigation('form-fields', message('Form Fields'), 'form', 'field-catalog'), navigation('shared', message('Shared Foundations'), 'shared')]))
    }
    return { ...config, blocks }
}
