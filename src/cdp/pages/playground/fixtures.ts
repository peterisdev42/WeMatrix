import { widgetFixture } from './widget-fixtures'
import { familyStateController, operationController } from './state-controller'
import { createStateSession, type StateSession } from './state-session'
import { ref, shallowRef, type Ref } from 'vue'
import { widgetRegistry } from '@/cdp'
import { demoCatalog, familyByKind, findFamily, listModes, navbarModes, parentPlaygroundRoute, sharedPages, widgetTitle } from './catalog'
import { editable, getFamilyDemos, success, type DemoContext } from './family-demos'
import { formBlocks, formFieldGroups } from './forms'
import type { ListBlock, LocalText, NavigationTarget, PageAction, PageConfig, RemoteBlock, Scalar, SkeletonLayout, WidgetBinding, WidgetConfig, WidgetKind } from '@/cdp'

export const playgroundLocation = (section?: string, scenario?: string): NavigationTarget => ({
    name: 'widget-gallery',
    query: { ...(section ? { section } : {}), ...(scenario ? { scenario } : {}) },
})

function navigation(id: string, label: LocalText, section?: string, scenario?: string): WidgetConfig<'navigation'> {
    return { id, kind: 'navigation', label, target: playgroundLocation(section, scenario) }
}
const group = (id: string, title: LocalText, widgets: readonly WidgetConfig[]): ListBlock => ({ id, kind: 'group', title, widgets })
const info = (id: string, label: LocalText, read: () => string): WidgetConfig<'readonly'> => ({ id, kind: 'readonly', label, binding: { read } })

export async function delay(ms: number, signal?: AbortSignal) {
    await new Promise<void>((resolve, reject) => {
        signal?.throwIfAborted()
        const timer = window.setTimeout(() => {
            signal?.removeEventListener('abort', abort)
            resolve()
        }, ms)
        function abort() {
            window.clearTimeout(timer)
            reject(signal?.reason)
        }
        signal?.addEventListener('abort', abort, { once: true })
    })
}

type RemoteScenario = 'ready' | 'empty' | 'initial-error' | 'pagination-error' | 'retry' | 'skeleton' | 'refresh'
function remote<K extends WidgetKind>(id: string, kind: K, scenario: RemoteScenario, pagination: 'none' | 'scroll' | 'manual', refreshVersion: () => number, translate: (text: string) => string, rowCount = 2, icon = false): RemoteBlock<K> {
    let failures = scenario === 'retry' ? 2 : 1
    let firstPages = 0
    const template = widgetRegistry[kind].skeleton
    const layout: SkeletonLayout = { template, icon, avatar: template === 'S3', description: template === 'S2' || template === 'S3', lines: template === 'S5' ? 2 : undefined }
    const block = {
        id,
        kind: 'remote' as const,
        rowKind: kind,
        ...(pagination === 'none' ? { pagination: 'none' as const } : { pagination: 'cursor' as const, paginationTrigger: pagination }),
        group: { title: () => (id.startsWith('skeleton-') ? translate('Skeleton') : /^[A-Z][1-6]$/u.test(id) ? id : translate(id)) },
        refreshVersion,
        skeleton: { count: rowCount, layout },
        source: {
            async load({ cursor, signal }: { cursor: string | null; signal: AbortSignal }) {
                if (!cursor) firstPages++
                const updated = scenario === 'refresh' && firstPages > 1
                await delay(scenario === 'skeleton' ? 5000 : updated && !cursor ? 900 : 400, signal)
                if (failures && (((scenario === 'initial-error' || scenario === 'retry') && !cursor) || (scenario === 'pagination-error' && cursor))) {
                    failures--
                    throw new Error(translate('Example request failed'))
                }
                const items =
                    scenario === 'empty'
                        ? []
                        : Array.from({ length: rowCount }, (_, index) => {
                              const letter = String.fromCharCode(97 + index)
                              const fixture = widgetFixture(kind, `${id}-${cursor ?? 'first'}-${letter}`, { translate })
                              const label = () => (kind === 'segmented' ? `${translate('Mode')} ${letter}` : `${/^[A-Z][1-6]$/u.test(id) ? id : translate(id.startsWith('skeleton-') ? 'Loaded row' : id)} ${translate(cursor ?? (updated ? 'refreshed' : 'first'))} ${letter}`)
                              return { ...fixture, labelKey: undefined, label, icon: layout.icon ? ('user' as const) : undefined, description: layout.description ? () => translate('Example description') : undefined }
                          })
                return { items, nextCursor: pagination !== 'none' && !cursor ? 'second' : null }
            },
        },
    }
    // Every row uses the factory registered under the same kind as the block.
    return block as RemoteBlock<K>
}

function cases(section: string, labels: readonly string[], translate: (text: string) => string) {
    return labels.map((label) => {
        const id = label.toLowerCase().replaceAll(' ', '-')
        return navigation(id, () => translate(label), section, id)
    })
}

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
    const themePreview: WidgetConfig<'action-sheet'> = {
        kind: 'action-sheet',
        id: 'preview-theme',
        label: message('Preview theme'),
        binding: theme,
        options: [
            { id: 'light', label: message('Light'), value: 'light' },
            { id: 'dark', label: message('Dark'), value: 'dark' },
        ],
    }
    switch (section) {
        case 'navbar':
            config.navbar.title = message(scenario === 'overflow-title' ? 'Configuration-driven pages with a long English title and 中文长标题示例' : 'Navbar')
            config.navbar.titleMaxLength = scenario === 'overflow-title' ? 24 : undefined
            if (scenario === 'default') config.navbar.right = undefined
            else if (scenario === 'icon-action') config.navbar.right = { kind: 'icon', icon: 'edit', ariaLabel: message('Example icon action'), actionId: 'navbar-example' }
            else if (scenario) config.navbar.right = { kind: 'text', label: message('Run'), actionId: 'navbar-example', disabled: scenario === 'disabled' }
            blocks.push(group('navbar-cases', message('Navbar examples'), cases('navbar', navbarModes, translate)))
            break
        case 'list': {
            const sourceScenario = (['empty', 'initial-error', 'pagination-error', 'skeleton', 'refresh', 'retry'].includes(scenario) ? scenario : scenario === 'loading' ? 'skeleton' : 'ready') as RemoteScenario
            const rows = (id: string, caption: string, note: string, count: number) => Array.from({ length: count }, (_, index) => info(`${id}-${index + 1}`, () => `${translate(caption)} ${index + 1}`, message(note)))
            if (!scenario) blocks.push(group('list-cases', message('List examples'), cases('list', listModes, translate)))
            if (scenario === 'search') {
                config.navbar.title = message('Search')
                config.search = { label: message('Search results') }
                actions.reset = {
                    execute: () => {
                        reset()
                        return result
                    },
                }
                config.navbar.right = { kind: 'text', label: message('Reset example'), actionId: 'reset' }
                blocks.push(operationController(context, session), {
                    kind: 'remote',
                    id: 'search-results',
                    rowKind: 'readonly',
                    pagination: 'cursor',
                    paginationTrigger: 'manual',
                    skeleton: { count: 3, layout: { template: 'S1' } },
                    source: {
                        async load({ query, cursor, signal }) {
                            const outcome = await session.wait(signal)
                            signal.throwIfAborted()
                            if (!outcome.ok) throw new Error(outcome.error)
                            const terms = ['Design', 'Research', 'Support', 'Planning'].filter((item) => translate(item).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
                            const start = cursor ? Number(cursor) : 0
                            const items = terms.slice(start, start + 2).map((item) => info('search-' + item.toLowerCase(), message(item), message('Available')))
                            return { items, nextCursor: terms.length > start + 2 ? String(start + 2) : null }
                        },
                    },
                })
                break
            }
            if (scenario === 'static' || scenario === 'mixed') blocks.push({ id: 'static', kind: 'static', widgets: rows('static-row', 'Static row', 'Available while loading', scenario === 'static' ? 24 : 4) })
            if (scenario === 'grouped' || scenario === 'mixed') {
                for (const index of [1, 2, 3]) {
                    blocks.push(group(`grouped-${index}`, () => `${translate('Grouped rows')} ${index}`, rows(`group-${index}-row`, 'Grouped row', 'Available', scenario === 'grouped' ? 8 : 4)))
                }
            }
            if (sourceScenario === 'skeleton') {
                blocks.push(
                    remote('Text rows', 'readonly', 'skeleton', 'none', () => refresh.value, translate, 2),
                    remote('Rows with icons', 'readonly', 'skeleton', 'none', () => refresh.value, translate, 2, true),
                    remote('Rows with avatars', 'avatar', 'skeleton', 'none', () => refresh.value, translate, 2),
                    remote('Rows with icons and avatars', 'avatar', 'skeleton', 'none', () => refresh.value, translate, 2, true),
                )
                break
            }
            if (scenario && scenario !== 'static' && scenario !== 'grouped') {
                const mixed = scenario === 'mixed' || scenario === 'multiple-data-sources'
                const paginated = mixed || ['paginated', 'pagination-error', 'refresh'].includes(scenario)
                const pagination = paginated ? 'scroll' : scenario === 'manual-pagination' ? 'manual' : 'none'
                blocks.push(remote('Remote A', 'readonly', sourceScenario, pagination, () => refresh.value, translate, 20))
                if (mixed) blocks.push(remote('Remote B', 'avatar', 'ready', 'scroll', () => refresh.value, translate, 20))
                if (scenario === 'refresh') {
                    config.pullToRefresh = true
                    blocks.push(remote('Remote B', 'avatar', 'refresh', 'none', () => refresh.value, translate, 12))
                }
            }
            break
        }
        case 'widgets':
            config.navbar.title = message('Widget Catalog')
            blocks.push(
                group(
                    'widget-categories',
                    message('Widget Catalog'),
                    demoCatalog.map(({ id, title }) => navigation(id, message(title), 'category', id)),
                ),
            )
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
        case 'control': {
            const kind = scenario as WidgetKind
            const family = familyByKind.get(kind)
            if (!family || !Object.hasOwn(widgetRegistry, kind)) break
            config.navbar.title = message(widgetTitle(kind))
            const demos = getFamilyDemos(family, context)
            const titleFor = (id: string, fallback: LocalText, phase?: 'availability' | 'boundaries'): LocalText => {
                if (phase === 'availability') return message('Disabled')
                if (phase === 'boundaries') return message('Boundary values')
                const titles: Record<string, string> = {
                    'text-input': 'Default',
                    'number-input': 'Bounds',
                    'textarea-sheet': 'Default',
                    'stepper-bounds': 'Default',
                    'single-checkbox': 'Default',
                    'checkbox-group': 'Multiple selection',
                    'radio-options': 'Default',
                    'segments': 'Default',
                    'single-slider': 'Default',
                    'range-slider': 'Default',
                    'step-slider': 'Step',
                    'disabled-slider': 'Disabled',
                    'rating-modes': 'Values',
                    'switch-values': 'Default',
                    'sheet-selection': 'Default',
                    'sheet-command': 'Actions',
                    'picker-columns': 'Default',
                    'duration-units': 'Units',
                    'cascader-path': 'Default',
                    'tree-path': 'Default',
                    'calendar-modes': 'Default',
                    'datetime-modes': 'Default',
                    'color-modes': 'Presets',
                    'local-file': 'Default',
                    'file-upload': 'Default',
                    'image-upload': 'Preview',
                    'avatar-upload': 'Default',
                    'copy-value': 'Copy',
                    'secret-visibility': 'Visibility',
                    'status-tones': 'Status tones',
                    'tag-placement': 'Placement',
                    'avatar-placement': 'Image and fallback',
                    'collapse-content': 'Expanded content',
                    'swipe-combinations': 'Swipe actions',
                    'swipe-option-availability': 'Action availability',
                }
                return titles[id] ? message(titles[id]) : fallback
            }
            const supportingRow = (widget: WidgetConfig) => widget.kind === 'readonly' && /count|writes|completed|result|started/i.test(widget.id)
            for (const demo of demos) {
                const rows = demo.widgets.filter((widget) => widget.kind === kind || supportingRow(widget))
                if (!rows.length) continue
                if (kind === 'switch' && demo.id === 'switch-values') {
                    const enabled = rows.filter((widget) => widget.kind === kind && !('disabled' in widget && widget.disabled))
                    const disabled = rows.filter((widget) => widget.kind === kind && 'disabled' in widget && widget.disabled)
                    if (enabled.length) blocks.push(group('switch-default', message('Default'), enabled))
                    if (disabled.length) blocks.push(group('switch-disabled', message('Disabled'), disabled))
                    continue
                }
                blocks.push(group(demo.id, titleFor(demo.id, demo.purpose, demo.phase), rows))
            }
            const hasMutableExamples = demos.some((demo) => demo.trigger === 'operation')
            if (hasMutableExamples) {
                actions.reset = { execute: () => { reset(); return result } }
                config.navbar.right = { kind: 'text', label: message('Reset examples'), actionId: 'reset' }
            }
            break
        }
        case 'form':
            blocks.push(...formBlocks(scenario, config, context))
            if (['edit', 'swipe-edit', 'composition', 'server-error', 'submit-pending'].includes(scenario) || formFieldGroups.some(({ id }) => id === scenario)) {
                blocks.push(operationController(context, session))
            }
            break
        case 'shared': {
            const shared = sharedPages.find(({ id }) => id === scenario)
            config.navbar.title = message(shared?.title ?? 'Shared & Runtime')
            if (!shared) {
                blocks.push(
                    group(
                        'shared-pages',
                        message('Shared & Runtime'),
                        sharedPages.map(({ id, title }) => navigation(id, message(title), 'shared', id)),
                    ),
                )
                break
            }
            const fixture = <K extends WidgetKind>(kind: K, id: string) => {
                const widget = widgetFixture(kind, id, { translate })
                return { ...widget, label: widget.label ?? message(kind), labelKey: undefined }
            }
            switch (shared.id) {
                case 'cell-layout':
                    blocks.push(group('cell-layout', message('Cell Layout'), [fixture('readonly', 'layout-base'), { ...fixture('readonly', 'layout-icon'), label: message('Cell with icon'), icon: 'edit' }, { ...fixture('readonly', 'layout-description'), label: message('Cell with description'), description: message('Description for this row') }, { ...fixture('readonly', 'layout-long'), label: message('A long Widget title for testing wrapping 适用于测试换行的长中文控件标题') }, navigation('editor-description-link', message('Text with description'), 'family', 'input')]))
                    break
                case 'theme-locale':
                    blocks.push(
                        group('presentation', message('Theme & Locale'), [
                            themePreview,
                            {
                                id: 'preview-language',
                                kind: 'action-sheet',
                                label: message('Language'),
                                binding: {
                                    read: () => language.value,
                                    write(value, signal) {
                                        if (signal.aborted || (value !== 'en' && value !== 'zh')) return { ok: false, error: translate('Canceled') }
                                        language.value = value
                                        return result
                                    },
                                },
                                options: [
                                    { id: 'en', value: 'en', label: 'English' },
                                    { id: 'zh', value: 'zh', label: '简体中文' },
                                ],
                            },
                        ]),
                    )
                    blocks.push(group('theme-examples', message('Examples'), [fixture('readonly', 'theme-note'), fixture('switch', 'theme-switch'), fixture('text', 'theme-text')]))
                    break
                case 'skeleton-layout':
                    config.navbar.right = { kind: 'text', label: message('Refresh'), actionId: 'refresh' }
                    blocks.push(group('content-during-loading', message('Cell Layout'), [info('static-skeleton-note', message('Static row'), message('Available while loading'))]))
                    blocks.push(
                        remote('S1', 'readonly', 'skeleton', 'none', () => refresh.value, translate),
                        remote('S2', 'textarea', 'skeleton', 'none', () => refresh.value, translate),
                        remote('S3', 'avatar', 'skeleton', 'none', () => refresh.value, translate),
                        remote('S4', 'switch', 'skeleton', 'none', () => refresh.value, translate),
                        remote('S5', 'readonly-multiline', 'skeleton', 'none', () => refresh.value, translate),
                        remote('S6', 'navigation', 'skeleton', 'none', () => refresh.value, translate),
                    )
                    break
                case 'editing-binding': {
                    const writes = ref(0)
                    const fail = ref(false)
                    const label = message('Reject next write')
                    const text = widgetFixture('text', 'runtime-text', {
                        translate,
                        async write() {
                            if (fail.value) {
                                fail.value = false
                                return { ok: false, error: translate('Example write failed') }
                            }
                            writes.value++
                            return result
                        },
                    })
                    blocks.push(
                        group('binding', message('Editing & Binding'), [
                            {
                                ...fixture('switch', 'runtime-switch'),
                                binding: editable(
                                    () => true,
                                    translate,
                                    () => writes.value++,
                                ),
                            },
                            text,
                            { ...fixture('text', 'runtime-readonly'), label: message('Read-only text'), binding: { ...widgetFixture('text', 'readonly-binding', { translate }).binding, readonly: true } },
                            { ...fixture('text', 'runtime-disabled'), label: message('Disabled input'), disabled: true, disabledReason: message('Example disabled setting') },
                            {
                                id: 'reject-next-write',
                                kind: 'switch',
                                label,
                                binding: {
                                    read: () => fail.value,
                                    write: (value) => {
                                        fail.value = value
                                        return result
                                    },
                                },
                            },
                            info('binding-write-count', message('Completed writes'), () => String(writes.value)),
                        ]),
                    )
                    break
                }
                case 'operation-feedback': {
                    let finish: ((ok: boolean) => void) | undefined
                    const running = ref(false)
                    const started = ref(0)
                    const completed = ref(0)

                    async function wait(signal: AbortSignal, error: string) {
                        signal.throwIfAborted()
                        running.value = true
                        started.value++
                        try {
                            const ok = await new Promise<boolean>((resolve, reject) => {
                                const abort = () => reject(signal.reason)
                                signal.addEventListener('abort', abort, { once: true })
                                finish = (result) => {
                                    signal.removeEventListener('abort', abort)
                                    resolve(result)
                                }
                            })
                            if (!ok) return { ok: false, error: translate(error) } as const
                            completed.value++
                            return success
                        } finally {
                            finish = undefined
                            running.value = false
                        }
                    }
                    actions['feedback-operation'] = { execute: ({ signal }) => wait(signal, 'Example action failed') }
                    actions['feedback-pass'] = {
                        available: () => running.value,
                        execute: () => {
                            finish?.(true)
                            return result
                        },
                    }
                    actions['feedback-fail'] = {
                        available: () => running.value,
                        execute: () => {
                            finish?.(false)
                            return result
                        },
                    }
                    actions['feedback-next-failure'] = {
                        execute: () => {
                            nextFailure.value = true
                            return result
                        },
                    }
                    const nextFailure = shallowRef(false)
                    blocks.push(group('feedback', message('Operation Feedback'), [{ ...fixture('action', 'feedback-action'), label: message('Start mock operation'), actionId: 'feedback-operation' }, { ...fixture('action', 'feedback-success'), label: message('Resolve operation'), actionId: 'feedback-pass' }, { ...fixture('action', 'feedback-error'), label: message('Reject operation'), actionId: 'feedback-fail' }, info('operations-started', message('Started operations'), () => String(started.value)), info('operations-completed', message('Completed operations'), () => String(completed.value))]))
                    blocks.push(
                        group('async-update', message('Async update'), [
                            { ...fixture('action', 'feedback-fail-update'), label: message('Reject next write'), actionId: 'feedback-next-failure' },
                            {
                                ...fixture('text', 'feedback-text'),
                                binding: widgetFixture('text', 'feedback-text', {
                                    translate,
                                    async write(signal) {
                                        await delay(900, signal)
                                        if (!nextFailure.value) return result
                                        nextFailure.value = false
                                        return { ok: false, error: translate('Example write failed') }
                                    },
                                }).binding,
                            },
                        ]),
                    )
                    break
                }
            }
            break
        }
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
