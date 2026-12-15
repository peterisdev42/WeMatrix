import { ref, type Ref } from 'vue'
import { createFormFixture, fixtureOptions, isWidgetKind, widgetRegistry } from '@/cdp'
import type { FormConfig, ListBlock, LocalText, NavigationTarget, PageAction, PageConfig, RemoteBlock, Scalar, SkeletonLayout, WidgetBinding, WidgetConfig, WidgetKind } from '@/cdp'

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
                              const fixture = widgetRegistry[kind].fixture(`${id}-${cursor ?? 'first'}-${letter}`, { translate })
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

const navbarModes = ['Default', 'Text action', 'Icon action', 'Disabled', 'Pending', 'Pending failure', 'Overflow title'] as const
const listModes = ['Static', 'Grouped', 'Remote', 'Paginated', 'Manual pagination', 'Mixed', 'Multiple data sources', 'Skeleton', 'Empty', 'Initial error', 'Pagination error', 'Retry', 'Refresh'] as const
const formModes = ['Dialog', 'Page', 'Swipe page', 'Standalone form block', 'All FormFields', 'Validation', 'Cross-field', 'Server error', 'Dirty back', 'Submit pending'] as const
const runtimeModes = ['Binding', 'Commit', 'Cancel', 'Error', 'Disabled', 'Readonly', 'Locale', 'Long text', 'Swipe gesture', 'Keyboard', 'Skeleton layout'] as const
const widgetGroups = [
    { id: 'information', title: 'Information' },
    { id: 'input-selection', title: 'Input & Selection' },
    { id: 'file-action-form', title: 'File, Navigation, Action, Swipe & Form' },
]

function cases(section: string, labels: readonly string[], translate: (text: string) => string) {
    return labels.map((label) => {
        const id = label.toLowerCase().replaceAll(' ', '-')
        return navigation(id, () => translate(label), section, id)
    })
}

function formCase(scenario: string, translate: (text: string) => string): FormConfig {
    const config = createFormFixture('playground-editor', false, translate)
    if (scenario === 'cross-field')
        return {
            ...config,
            get rules() {
                return { ...config.rules, number: [{ validator: (value: unknown, context?: { formData: Record<string, unknown> }) => typeof value === 'number' && value >= String(context?.formData.text ?? '').length, message: translate('Budget must be at least the length of the name') }] }
            },
        }
    return config
}

export function playgroundPage(section: string, scenario: string, reset: () => void, refresh: Ref<number>, language: Ref<'en' | 'zh'>, theme: WidgetBinding<Scalar>, translate: (text: string) => string = (text) => text): PageConfig {
    const message = (text: string) => () => translate(text)
    const sampleOptions = fixtureOptions(translate)
    const result = { ok: true } as const
    const actions: Record<string, PageAction> = {
        refresh: {
            execute: () => {
                refresh.value++
                return result
            },
        },
        'fixture-action': {
            execute: () => result,
        },
        'navbar-example': {
            async execute({ signal }) {
                if (scenario === 'pending' || scenario === 'pending-failure') await delay(900, signal)
                if (scenario === 'pending-failure') return { ok: false, error: translate('Example action failed') }
                return result
            },
        },
        'fixture-error': { execute: () => ({ ok: false, error: translate('Example action failed') }) },
        'fixture-pending': {
            execute: async ({ signal }) => {
                await delay(1200, signal)
                return result
            },
        },
        'fixture-submit': {
            kind: 'form',
            execute: async (_draft, { signal }) => {
                if (scenario === 'submit-pending') await delay(1200, signal)
                if (scenario === 'server-error') return { ok: false, error: translate('Example server rejected the form'), fields: { text: translate('This example name is unavailable') } }
                return result
            },
        },
        'fixture-form-error': { kind: 'form', execute: () => ({ ok: false, error: translate('Example server rejected the form'), fields: { text: translate('This example name is unavailable') } }) },
        'fixture-form-pending': {
            kind: 'form',
            async execute(_draft, { signal }) {
                await delay(1200, signal)
                return result
            },
        },
        language: {
            execute: () => {
                language.value = language.value === 'en' ? 'zh' : 'en'
                return result
            },
        },
    }
    const config: PageConfig = {
        id: 'cdp-playground',
        navbar: {
            title: message('CDP Playground'),
            back: { fallback: section ? playgroundLocation() : { name: 'setting', params: { category: 'debug' } } },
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
            blocks.push(
                group(
                    'widget-groups',
                    message('Widget catalog'),
                    widgetGroups.map(({ id, title }) => navigation(id, message(title), id)),
                ),
            )
            break
        case 'information':
        case 'input-selection':
        case 'file-action-form':
            blocks.push(
                group(
                    'catalog',
                    message('Widget catalog'),
                    Object.entries(widgetRegistry)
                        .filter(([, entry]) => entry.group === section)
                        .map(([kind, entry]) => navigation('catalog-' + entry.testId, message(kind), 'widget', kind)),
                ),
            )
            break
        case 'widget': {
            if (!isWidgetKind(scenario)) break
            actions.reset = {
                execute: () => {
                    reset()
                    return result
                },
            }
            config.navbar.right = { kind: 'text', label: message('Reset example'), actionId: 'reset' }
            const entry = widgetRegistry[scenario]
            const isSlider = scenario === 'slider' || scenario === 'range-slider'
            const dragWrites = ref(0)
            const fixtures: WidgetConfig[] = entry.states
                .filter((state) => state !== 'light' && state !== 'dark' && state !== 'skeleton')
                .map((state) => {
                    const id = state === 'default' ? entry.testId : `${entry.testId}-${state}`
                    const fixture = entry.fixture(id, {
                        translate,
                        disabled: state === 'disabled',
                        readonly: state === 'readonly',
                        empty: state === 'empty' || (state === 'invalid' && (scenario === 'text' || scenario === 'textarea')),
                        write: async (signal) => {
                            if (state === 'saving') await delay(900, signal)
                            if (state === 'error') return { ok: false, error: translate('Example write failed') }
                            if (state === 'default' && isSlider) dragWrites.value++
                            return result
                        },
                    })
                    const widget = state === 'default' || state === 'description' || state === 'long-text' ? fixture : { ...fixture, labelKey: undefined, label: () => `${typeof fixture.label === 'function' ? fixture.label() : (fixture.label ?? translate(scenario))} · ${translate(state)}` }
                    if (state === 'icon') return { ...widget, icon: 'edit' }
                    if (state === 'description') return { ...widget, description: message('Description for this row') }
                    if (state === 'long-text') return { ...widget, labelKey: undefined, label: message('A long Widget title for testing wrapping 适用于测试换行的长中文控件标题') }
                    if (state === 'disabled') return { ...widget, disabled: true, disabledReason: message('Example disabled setting') }
                    if (widget.kind === 'text' || widget.kind === 'textarea' || widget.kind === 'password') {
                        if (state === 'cancel') return { ...widget, editor: { description: message('Change the text, then cancel to keep the original value.') } }
                        if (state === 'invalid') {
                            const minimum = message('Enter at least two characters')
                            return { ...widget, editor: { description: minimum, validate: (value: string) => (value.trim().length < 2 ? minimum() : undefined) } }
                        }
                        if (state === 'error') return { ...widget, editor: { description: message('Confirm to simulate a write failure. The draft stays open.') } }
                    }
                    if (widget.kind === 'readonly-collapse' && state === 'expanded') return { ...widget, defaultExpanded: true, binding: { read: () => ({ items: [{ label: translate('Item'), value: translate('Detail') }] }) } }
                    if (state === 'invalid') {
                        if (widget.kind === 'number') return { ...widget, min: 6, max: 10, editor: { description: message('Enter a number from 6 to 10.') } }
                        if (widget.kind === 'file-upload' || widget.kind === 'image-upload' || widget.kind === 'avatar-upload') return { ...widget, maxSizeBytes: 32 }
                    }
                    if (widget.kind === 'form-dialog' && (state === 'error' || state === 'saving' || state === 'pending')) {
                        return { ...widget, form: { ...widget.form, submitActionId: state === 'error' ? 'fixture-form-error' : 'fixture-form-pending' } }
                    }
                    if (widget.kind === 'copy-text' && (state === 'error' || state === 'pending')) return { ...widget, binding: { read: () => translate(state === 'error' ? 'Copy failure example' : 'Slow copy example') } }
                    if (widget.kind === 'external-link' && (state === 'error' || state === 'pending')) return { ...widget, url: 'https://example.com/' + state }
                    if (widget.kind === 'navigation' && !widget.accountAvatar && (state === 'error' || state === 'pending')) return { ...widget, target: playgroundLocation('navigation-' + state) }
                    if ('equivalent' in widget) {
                        const actions = widget.actions.map((action) => ({
                            ...action,
                            ...(state === 'error' || state === 'pending' ? { actionId: state === 'error' ? 'fixture-error' : 'fixture-pending' } : {}),
                            ...(state === 'cancel' ? { confirmation: { title: message('Confirm this example operation?'), message: message('This marks only this Playground operation as done.') } } : {}),
                        }))
                        if (widget.kind === 'swipe-form-page') return { ...widget, actions, equivalent: playgroundLocation('actions'), target: playgroundLocation('form', state === 'error' ? 'server-error' : state === 'saving' || state === 'pending' ? 'submit-pending' : state === 'invalid' ? 'validation' : 'page') }
                        return { ...widget, actions, equivalent: playgroundLocation('actions') }
                    }
                    if ((state === 'error' || state === 'pending') && 'actionId' in widget) {
                        return { ...widget, actionId: state === 'error' ? 'fixture-error' : 'fixture-pending' }
                    }
                    if ((state === 'error' || state === 'pending') && 'actions' in widget) {
                        return { ...widget, actions: widget.actions.map((action) => ({ ...action, actionId: state === 'error' ? 'fixture-error' : 'fixture-pending' })) }
                    }
                    if (widget.kind === 'form-page') return { ...widget, target: playgroundLocation('form', state === 'error' ? 'server-error' : state === 'saving' || state === 'pending' ? 'submit-pending' : state === 'invalid' ? 'validation' : 'page') }
                    return widget
                })
            if (scenario === 'text')
                fixtures.push({
                    ...widgetRegistry.text.fixture('cdp-text-with-editor-description', { translate }),
                    labelKey: undefined,
                    label: message('Text with description'),
                    editor: { description: message('Editor description') },
                })
            if (scenario === 'textarea') {
                fixtures.push({
                    ...widgetRegistry.textarea.fixture('cdp-textarea-limited', { translate }),
                    label: message('Textarea with character limit'),
                    labelKey: undefined,
                    editor: { maxLength: 150 },
                })
            }
            if (scenario === 'color-picker') {
                fixtures.push({
                    ...widgetRegistry['color-picker'].fixture('cdp-color-picker-swatches', { translate }),
                    label: message('Color picker with swatches'),
                    labelKey: undefined,
                    swatchColors: ['#0052d9', '#2ba471', '#ed7b2f', '#d54941'],
                })
            }
            if (scenario === 'picker') {
                const selected = ref<Scalar[]>(['automatic', 'manual'])
                fixtures.push({
                    kind: 'picker',
                    id: 'cdp-picker-multicolumn',
                    label: message('Two columns'),
                    columns: [sampleOptions, sampleOptions],
                    binding: {
                        read: () => selected.value,
                        write: (next) => {
                            selected.value = next
                            return result
                        },
                    },
                })
            }
            if (scenario === 'avatar') fixtures.push({ ...widgetRegistry.avatar.fixture('cdp-avatar-right', { translate }), label: message('Avatar on the right'), labelKey: undefined, avatarPosition: 'right' })
            if (scenario === 'tag') fixtures.push({ ...widgetRegistry.tag.fixture('cdp-tag-label', { translate }), label: message('Tag beside the label'), labelKey: undefined, tagPosition: 'label' })
            if (scenario === 'tag') {
                const binding: WidgetConfig<'tag'>['binding'] = {
                    read: () =>
                        (
                            [
                                ['Available', 'success'],
                                ['Example description', 'primary'],
                                ['Require confirmation before sharing', 'warning'],
                                ['Visible but not editable', 'default'],
                            ] as const
                        ).map(([label, theme]) => ({ label: translate(label), theme })),
                }
                fixtures.push({ id: 'cdp-tags-right', kind: 'tag', label: message('Multiple tags on the right'), binding }, { id: 'cdp-tags-label', kind: 'tag', label: message('Multiple tags beside the label'), tagPosition: 'label', binding })
            }
            if (scenario === 'swipe-avatar' || scenario === 'avatar-upload') {
                const avatar = scenario === 'swipe-avatar' ? widgetRegistry['swipe-avatar'].fixture('cdp-swipe-avatar-right', { translate }) : widgetRegistry['avatar-upload'].fixture('cdp-avatar-upload-right', { translate })
                fixtures.push({ ...avatar, labelKey: undefined, label: message('Avatar on the right'), avatarPosition: 'right', ...(avatar.kind === 'swipe-avatar' ? { equivalent: playgroundLocation('actions') } : {}) })
            }
            if (isSlider) fixtures.push(info('slider-write-count', message('Committed writes'), () => String(dragWrites.value)))
            blocks.push(group('preview', message(scenario), [themePreview, ...fixtures.slice(0, 1)]))
            blocks.push(remote('skeleton-' + scenario, scenario, 'skeleton', 'none', () => refresh.value, translate))
            blocks.push({ id: 'fixtures', kind: 'static', widgets: fixtures.slice(1) })
            break
        }
        case 'form':
            if (!scenario) blocks.push(group('form-cases', message('Form examples'), cases('form', formModes, translate)))
            else if (scenario === 'dialog') blocks.push(group('form-dialog', message('Edit in a dialog'), [widgetRegistry['form-dialog'].fixture('form-dialog-example', { translate })]))
            else if (scenario === 'swipe-page') {
                const widget = widgetRegistry['swipe-form-page'].fixture('swipe-form-example', { translate })
                if (widget.kind === 'swipe-form-page') blocks.push(group('form-swipe', message('Swipe and edit'), [{ ...widget, target: playgroundLocation('form', 'page'), equivalent: playgroundLocation('actions') }]))
            } else {
                config.navbar = { ...config.navbar, title: message('Edit example'), right: { kind: 'text', label: message('Save'), actionId: 'fixture-submit' } }
                blocks.push({ id: 'form', kind: 'form', form: formCase(scenario, translate) })
            }
            break
        case 'runtime':
            if (!scenario) blocks.push(group('runtime-cases', message('Runtime examples'), cases('runtime', runtimeModes, translate)))
            else if (scenario === 'skeleton-layout') {
                blocks.push(
                    remote('S1', 'readonly', 'skeleton', 'none', () => refresh.value, translate),
                    remote('S2', 'textarea', 'skeleton', 'none', () => refresh.value, translate),
                    remote('S3', 'avatar', 'skeleton', 'none', () => refresh.value, translate),
                    remote('S4', 'switch', 'skeleton', 'none', () => refresh.value, translate),
                    remote('S5', 'readonly-multiline', 'skeleton', 'none', () => refresh.value, translate),
                    remote('S6', 'navigation', 'skeleton', 'none', () => refresh.value, translate),
                )
                config.navbar.right = { kind: 'text', label: message('Refresh'), actionId: 'refresh' }
            } else if (scenario === 'locale') {
                config.navbar.right = { kind: 'text', label: message('Switch locale'), actionId: 'language' }
                blocks.push(group('locale', message('Locale'), [info('runtime-locale', message('Language'), () => (language.value === 'en' ? 'English' : '简体中文'))]))
            } else if (scenario === 'swipe-gesture' || scenario === 'keyboard') {
                const widgets: WidgetConfig[] = [widgetRegistry['swipe-navigation'], widgetRegistry['swipe-avatar'], widgetRegistry['swipe-status'], widgetRegistry['swipe-action'], widgetRegistry['swipe-form-page']].map((entry) => entry.fixture(entry.testId, { translate })).map((widget) => ('equivalent' in widget ? { ...widget, equivalent: playgroundLocation('actions') } : widget))
                widgets.unshift({ id: 'cell-alignment', kind: 'navigation', label: message('Swipe navigation'), target: playgroundLocation('actions') })
                blocks.push(group('swipe-runtime', message('Swipe examples'), [...widgets, navigation('actions', message('Actions without swiping'), 'actions')]))
            } else {
                const text = widgetRegistry.text.fixture('runtime-text', { translate, disabled: scenario === 'disabled', readonly: scenario === 'readonly', write: async () => (scenario === 'error' ? { ok: false, error: translate('Example write failed') } : result) })
                blocks.push(group('runtime-binds', message('Binding example'), scenario === 'long-text' ? [themePreview, { ...text, labelKey: undefined, label: message('Long English title and 中文标题用于验证小屏幕上的换行行为') }] : [text]))
            }
            break
        case 'actions':
            blocks.push(group('actions', message('Actions'), [widgetRegistry['action-menu'].fixture('equivalent-actions', { translate })]))
            break
        case 'navigation-pending':
            blocks.push(group('navigation-result', message('Navigation'), [info('navigation-complete', message('Result'), message('Navigation completed'))]))
            break
        default:
            blocks.push(group('categories', message('Examples'), [navigation('navbar', message('Navbar'), 'navbar'), navigation('list', message('List'), 'list'), navigation('widgets', message('Widget Catalog'), 'widgets'), navigation('form', message('Form'), 'form'), navigation('runtime', message('Runtime'), 'runtime')]))
    }
    return { ...config, blocks }
}
