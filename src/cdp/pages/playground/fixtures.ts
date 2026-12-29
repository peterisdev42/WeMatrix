import { record } from './workflows/adapter'
import { fullFormDemo, submitFormDemo } from './form-demo'
import { workflows } from './workflow-catalog'
import { widgetFixture } from './widget-fixtures'
import { operationController } from './operation-controls'
import { createStateSession, type StateSession } from './state-session'
import { t } from '@/i18n'
import { ref, type Ref } from 'vue'
import { isFormFieldKind, isWidgetKind, widgetRegistry } from '@/cdp'
import { commandKinds, directoryCategories, mediaKinds, listModes, navbarModes, parentPlaygroundRoute, playgroundLocation, sharedPages, widgetTitle } from './catalog'
import { controlDestination, fieldShowcases, widgetShowcases } from './control-showcases'
import type { ListBlock, LocalText, NavigationTarget, PageAction, PageConfig, RemoteBlock, Scalar, SkeletonLayout, WidgetBinding, WidgetConfig, WidgetKind } from '@/cdp'

const success = { ok: true } as const

interface FoundationEnvironment {
    lifetime: AbortSignal
    session?: StateSession
    disabledCommand?: boolean
    origin?: string
    navigate?: (target: NavigationTarget) => void | Promise<void>
}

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
                              const label = () => `${/^[A-Z][1-6]$/u.test(id) ? id : translate(id.startsWith('skeleton-') ? 'Loaded row' : id)} ${translate(cursor ?? (updated ? 'refreshed' : 'first'))} ${letter}`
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

export function playgroundPage(section: string, scenario: string, reset: () => void, refresh: Ref<number>, language: Ref<'en' | 'zh'>, theme: WidgetBinding<Scalar>, translate: (text: string) => string = (text) => text, environment: FoundationEnvironment = { lifetime: new AbortController().signal }): PageConfig {
    const message = (text: string) => () => translate(text)
    const result = success
    const session = environment.session ?? createStateSession(environment.lifetime, translate)
    const actions: Record<string, PageAction> = {
        refresh: {
            execute: () => {
                refresh.value++
                return result
            },
        },
        'fixture-action': { execute: () => result },
        'fixture-danger': { execute: () => result },
        'fixture-submit': { kind: 'form', execute: () => result },
        'navbar-example': {
            async execute({ signal }) {
                if (scenario === 'pending' || scenario === 'pending-failure') await delay(900, signal)
                if (scenario === 'pending-failure') return { ok: false, error: translate('Example action failed') }
                return result
            },
        },
    }
    const context = { message, translate, actions, lifetime: environment.lifetime, origin: environment.origin ?? 'http://localhost', navigate: environment.navigate }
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
                    empty: 'show',
                    emptyMessage: () => t('cdp.noMatchingResults'),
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
        case 'control':
        case 'field': {
            const showcase = section === 'control' && isWidgetKind(scenario) ? widgetShowcases[scenario] : section === 'field' && isFormFieldKind(scenario) ? fieldShowcases[scenario] : undefined
            if (!showcase) break
            config.navbar.title = message(showcase.title)
            config.description = message(showcase.description)
            if (showcase.mutable) {
                actions.reset = {
                    execute: () => {
                        reset()
                        return result
                    },
                }
                config.navbar.right = { kind: 'icon', icon: 'rollback', ariaLabel: message('Reset examples'), actionId: 'reset' }
            }
            if (section === 'control' && scenario === 'navigation') {
                config.navbar.title = message('Navigation & Action Cells')
                config.description = undefined
                actions['example-download'] = { execute: () => {
                    const link = document.createElement('a')
                    link.href = 'data:text/plain;charset=utf-8,WeMatrix%20CDP%20example'
                    link.download = 'wematrix-example.txt'
                    link.click()
                    record('download.example')
                    return success
                } }
                actions['example-share'] = { execute: () => {
                    record('share.example', 'WeMatrix CDP')
                    return success
                } }
                for (const kind of commandKinds) {
                    const showcase = widgetShowcases[kind]
                    const examples = showcase.blocks(context).flatMap((block) => 'widgets' in block ? block.widgets : [])
                    const enabled = examples[0]
                    if (!enabled) continue
                    const command = kind === 'action' ? examples.find(({ id }) => id === 'cdp-action-retry') ?? enabled : enabled
                    const row = kind === 'download' || kind === 'share'
                        ? { ...enabled, actionId: 'example-' + kind } as WidgetConfig
                        : { ...command, id: enabled.id }
                    blocks.push(group(kind + '-commands', message(showcase.title), [
                        row,
                        { ...enabled, id: enabled.id + '-disabled', labelKey: undefined, label: message('Disabled'), disabled: true },
                    ]))
                }
            } else if (section === 'control' && scenario === 'image-upload') {
                config.navbar.title = message('Files & Images')
                config.description = undefined
                const samples = mediaKinds.flatMap((kind) => widgetShowcases[kind].blocks(context).flatMap((block) => 'widgets' in block ? block.widgets : []))
                const multiple = (widget: WidgetConfig) => (widget.kind === 'image-upload' || widget.kind === 'file-upload') && (widget.maxFiles ?? 1) > 1
                blocks.push(
                    group('single-file-selection', message('Single file or image'), samples.filter((widget) => !multiple(widget))),
                    group('multiple-file-selection', message('Multiple files or images'), samples.filter(multiple)),
                )
            } else blocks.push(...showcase.blocks(context))
            break
        }
        case 'control-form':
            if (scenario === 'form-page' || scenario === 'form-sheet') {
                const form = fullFormDemo(translate)
                const sheet = scenario === 'form-sheet'
                config.navbar.title = message(sheet ? 'Form (Sheet)' : 'Form (page)')
                if (!sheet) config.navbar.right = { kind: 'text', label: message('Save'), actionId: form.submitActionId }
                actions[form.submitActionId] = { kind: 'form', execute: (draft, { signal }) => submitFormDemo(draft, signal, translate) }
                blocks.push({ id: 'form-demo', kind: 'form', form, presentation: sheet ? 'sheet' : 'page' })
                break
            }
            // The retained swipe variation uses the existing management form fixture.
        case 'control-actions':
        case 'control-result': {
            if (!isWidgetKind(scenario)) break
            const destination = controlDestination(section, scenario, context, environment.disabledCommand ?? false)
            config.navbar.title = destination.title
            config.navbar.right = destination.action
            blocks.push(...destination.blocks)
            break
        }
        case 'shared': {
            const shared = sharedPages.find(({ id }) => id === scenario)
            config.navbar.title = message(shared?.title ?? 'Shared Foundations')
            if (!shared) break
            const fixture = <K extends WidgetKind>(kind: K, id: string) => {
                const widget = widgetFixture(kind, id, { translate })
                return { ...widget, label: widget.label ?? message(kind), labelKey: undefined }
            }
            switch (shared.id) {
                case 'cell-layout':
                    blocks.push(group('cell-layout', message('Cell Layout'), [fixture('readonly', 'layout-base'), { ...fixture('readonly', 'layout-icon'), label: message('Cell with icon'), icon: 'edit' }, { ...fixture('readonly', 'layout-description'), label: message('Cell with description'), description: message('Description for this row') }, { ...fixture('readonly', 'layout-long'), label: message('A long Widget title for testing wrapping 适用于测试换行的长中文控件标题') }, navigation('editor-description-link', message('Text with description'), 'control', 'text')]))
                    blocks.push(group('swipe-layout', message('SwipeCell'), [navigation('cell-alignment', message('Swipe navigation'), 'control-result', 'swipe-navigation'), { ...fixture('swipe-navigation', 'layout-swipe'), target: playgroundLocation('control-result', 'swipe-navigation'), equivalent: playgroundLocation('control-actions', 'swipe-navigation') }]))
                    break
                case 'accessibility':
                    blocks.push(group('keyboard', message('Focus & Keyboard'), [navigation('keyboard-swipe', message('Actions without swiping'), 'control-actions', 'swipe-navigation'), { ...fixture('copy-text', 'keyboard-copy'), description: message('Focus the copy action and press Enter.') }, { ...fixture('text', 'keyboard-dialog'), description: message('Cancel the Dialog to return focus to this row.') }]))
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
                    const switchValue = ref(true)
                    const fail = ref(true)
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
                                binding: {
                                    read: () => switchValue.value,
                                    write(value: boolean, signal: AbortSignal) {
                                        signal.throwIfAborted()
                                        switchValue.value = value
                                        writes.value++
                                        return result
                                    },
                                },
                            },
                            text,
                            { ...fixture('text', 'runtime-readonly'), label: message('Read-only text'), binding: { ...widgetFixture('text', 'readonly-binding', { translate }).binding, readonly: true } },
                            { ...fixture('text', 'runtime-disabled'), label: message('Disabled input'), disabled: true, disabledReason: message('Example disabled setting') },
                            info('binding-write-count', message('Completed writes'), () => String(writes.value)),
                        ]),
                    )
                    break
                }
                case 'operation-feedback': {
                    let refreshFailed = false
                    let updateFailed = false
                    actions['feedback-operation'] = {
                        async execute({ signal }) {
                            await delay(900, signal)
                            if (refreshFailed) return result
                            refreshFailed = true
                            return { ok: false, error: translate('Example action failed') }
                        },
                    }
                    blocks.push(group('feedback', message('Operation Feedback'), [
                        { ...fixture('action', 'feedback-action'), label: message('Refresh devices'), actionId: 'feedback-operation' },
                    ]))
                    blocks.push(group('async-update', message('Async update'), [
                        {
                            ...fixture('text', 'feedback-text'),
                            binding: widgetFixture('text', 'feedback-text', {
                                translate,
                                async write(signal) {
                                    await delay(900, signal)
                                    if (updateFailed) return result
                                    updateFailed = true
                                    return { ok: false, error: translate('Example write failed') }
                                },
                            }).binding,
                        },
                    ]))
                    break
                }
            }
            break
        }
        default:
            for (const { id, title, kinds } of directoryCategories) {
                blocks.push(
                    group(
                        id,
                        message(title),
                        [...kinds.filter((kind) => !commandKinds.some((command) => command === kind) && !mediaKinds.some((media) => media === kind) && kind !== 'form-dialog' && kind !== 'form-page').map((kind) => navigation(kind, message(widgetTitle(kind)), 'control', kind)),
                        ...(id === 'direct-controls' ? [navigation('segmented', message('Segmented control'), 'control', 'segmented')] : []),
                        ...(id === 'navigation-actions' ? [navigation('navigation', message('Navigation & Action Cells'), 'control', 'navigation')] : []),
                        ...(id === 'file-media' ? [navigation('image-upload', message('Files & Images'), 'control', 'image-upload')] : []),
                        ...(id === 'forms' ? [navigation('form-page', message('Form (page)'), 'control-form', 'form-page'), navigation('form-sheet', message('Form (Sheet)'), 'control-form', 'form-sheet')] : []), ...Object.entries(workflows).filter(([, workflow]) => workflow.group === id).map(([slug, workflow]) => navigation('workflow-' + slug, message(workflow.title), 'workflow', slug))],
                    ),
                )
            }
            blocks.push(
                group('shared', message('Shared Foundations'), [navigation('navbar', message('Navbar'), 'navbar'), navigation('list', message('List'), 'list'), ...sharedPages.map(({ id, title }) => navigation(id, message(title), 'shared', id))]),
            )
    }
    return { ...config, blocks }
}
