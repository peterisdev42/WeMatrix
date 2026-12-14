import { ref, type Ref } from 'vue'
import { createFormFixture, isWidgetKind, sampleOptions, widgetRegistry } from '@/cdp'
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

type RemoteScenario = 'ready' | 'empty' | 'initial-error' | 'pagination-error' | 'skeleton' | 'refresh'
function remote<K extends WidgetKind>(id: string, kind: K, scenario: RemoteScenario, paginate: boolean, refreshVersion: () => number): RemoteBlock<K> {
    let failed = false
    const template = widgetRegistry[kind].skeleton
    const layout: SkeletonLayout = { template, avatar: template === 'S3', description: template === 'S2' || template === 'S3', lines: template === 'S5' ? 2 : undefined }
    const block = {
        id,
        kind: 'remote' as const,
        rowKind: kind,
        pagination: paginate ? ('cursor' as const) : ('none' as const),
        group: { title: id },
        refreshVersion,
        skeleton: { count: 2, layout },
        source: {
            async load({ cursor, signal }: { cursor: string | null; signal: AbortSignal }) {
                await delay(scenario === 'skeleton' ? 2000 : 400, signal)
                if (!failed && ((scenario === 'initial-error' && !cursor) || (scenario === 'pagination-error' && cursor))) {
                    failed = true
                    throw new Error('Example request failed')
                }
                const items =
                    scenario === 'empty'
                        ? []
                        : ['a', 'b'].map((letter) => {
                              const fixture = widgetRegistry[kind].fixture(`${id}-${cursor ?? 'first'}-${letter}`)
                              const label = kind === 'segmented' ? `Mode ${letter}` : `${id} ${cursor ?? 'first'} ${letter}`
                              return { ...fixture, labelKey: undefined, label, description: layout.description ? 'Example description' : undefined }
                          })
                return { items, nextCursor: paginate && !cursor ? 'second' : null }
            },
        },
    }
    // Every row uses the factory registered under the same kind as the block.
    return block as RemoteBlock<K>
}

const navbarModes = ['Default', 'Text action', 'Icon action', 'Disabled', 'Pending', 'Overflow title'] as const
const listModes = ['Static', 'Grouped', 'Remote', 'Paginated', 'Mixed', 'Multiple data sources', 'Skeleton', 'Loading', 'Empty', 'Initial error', 'Pagination error', 'Retry', 'Refresh'] as const
const formModes = ['Dialog', 'Page', 'Swipe page', 'Standalone form block', 'All FormFields', 'Validation', 'Cross-field', 'Server error', 'Dirty back', 'Submit pending'] as const
const runtimeModes = ['Binding', 'Commit', 'Cancel', 'Error', 'Disabled', 'Readonly', 'Locale', 'Long text', 'Swipe gesture', 'Keyboard', 'Skeleton layout'] as const
const widgetGroups = [
    { id: 'information', title: 'Information' },
    { id: 'input-selection', title: 'Input & Selection' },
    { id: 'file-action-form', title: 'File, Navigation, Action, Swipe & Form' },
]

function cases(section: string, labels: readonly string[]) {
    return labels.map((label) => {
        const id = label.toLowerCase().replaceAll(' ', '-')
        return navigation(id, label, section, id)
    })
}

function formCase(scenario: string): FormConfig {
    const config = createFormFixture('playground-editor')
    if (scenario === 'cross-field')
        return {
            ...config,
            rules: {
                ...config.rules,
                number: [{ validator: (value: unknown, context) => typeof value === 'number' && value >= String(context?.formData.text ?? '').length, message: 'Budget must be at least the length of the name' }],
            },
        }
    return config
}

export function playgroundPage(section: string, scenario: string, reset: () => void, activity: Ref<string>, refresh: Ref<number>, language: Ref<'en' | 'zh'>, theme: WidgetBinding<Scalar>): PageConfig {
    const result = { ok: true } as const
    const actions: Record<string, PageAction> = {
        reset: {
            execute: () => {
                reset()
                return result
            },
        },
        refresh: {
            execute: () => {
                refresh.value++
                return result
            },
        },
        'fixture-action': {
            execute: async ({ signal }) => {
                if (scenario === 'pending') await delay(800, signal)
                if (scenario === 'error') return { ok: false, error: 'Example action failed' }
                activity.value = 'Action ran'
                return result
            },
        },
        'fixture-error': { execute: () => ({ ok: false, error: 'Example action failed' }) },
        'fixture-pending': {
            execute: async ({ signal }) => {
                await delay(1200, signal)
                activity.value = 'Action completed'
                return result
            },
        },
        'fixture-submit': {
            kind: 'form',
            execute: async (_draft, { signal }) => {
                if (scenario === 'submit-pending') await delay(1200, signal)
                if (scenario === 'server-error') return { ok: false, error: 'Example server rejected the form', fields: { text: 'This example name is unavailable' } }
                activity.value = 'Form saved'
                return result
            },
        },
        'fixture-form-error': { kind: 'form', execute: () => ({ ok: false, error: 'Example server rejected the form', fields: { text: 'This example name is unavailable' } }) },
        'fixture-form-pending': {
            kind: 'form',
            async execute(_draft, { signal }) {
                await delay(1200, signal)
                activity.value = 'Form saved'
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
            title: 'CDP Playground',
            back: { fallback: section ? playgroundLocation() : { name: 'setting', params: { category: 'debug' } } },
            right: { kind: 'text', label: 'Reset', actionId: 'reset' },
        },
        blocks: [],
        actions,
    }
    const blocks: ListBlock[] = []
    const themePreview: WidgetConfig<'action-sheet'> = {
        kind: 'action-sheet',
        id: 'preview-theme',
        label: 'Preview theme',
        binding: theme,
        options: [
            { id: 'light', label: 'Light', value: 'light' },
            { id: 'dark', label: 'Dark', value: 'dark' },
        ],
    }
    switch (section) {
        case 'navbar':
            config.navbar.title = scenario === 'overflow-title' ? 'Configuration-driven pages with a long English title and 中文长标题示例' : 'Navbar'
            config.navbar.titleMaxLength = scenario === 'overflow-title' ? 24 : undefined
            if (scenario === 'default') config.navbar.right = undefined
            else if (scenario === 'icon-action') config.navbar.right = { kind: 'icon', icon: 'edit', ariaLabel: 'Example icon action', actionId: 'fixture-action' }
            else if (scenario) config.navbar.right = { kind: 'text', label: 'Run', actionId: 'fixture-action', disabled: scenario === 'disabled', pending: scenario === 'pending' }
            blocks.push(group('navbar-cases', 'Navbar examples', cases('navbar', navbarModes)))
            break
        case 'list': {
            const sourceScenario = (['empty', 'initial-error', 'pagination-error', 'skeleton', 'refresh'].includes(scenario) ? scenario : scenario === 'retry' ? 'initial-error' : 'ready') as RemoteScenario
            if (!scenario) blocks.push(group('list-cases', 'List examples', cases('list', listModes)))
            if (scenario === 'static' || scenario === 'mixed') blocks.push({ id: 'static', kind: 'static', widgets: [info('static-row', 'Static row', () => 'Available while loading')] })
            if (scenario === 'grouped' || scenario === 'mixed') blocks.push(group('grouped', 'Grouped rows', [info('grouped-row', 'Grouped row', () => 'Available')]))
            if (scenario && scenario !== 'static' && scenario !== 'grouped') {
                const mixed = scenario === 'mixed' || scenario === 'multiple-data-sources'
                const paginated = mixed || ['paginated', 'pagination-error', 'loading', 'refresh'].includes(scenario)
                blocks.push(remote('Remote A', 'readonly', sourceScenario, paginated, () => refresh.value))
                if (mixed) blocks.push(remote('Remote B', 'avatar', 'ready', true, () => refresh.value))
                config.navbar.right = { kind: 'text', label: 'Refresh', actionId: 'refresh' }
            }
            break
        }
        case 'widgets':
            blocks.push(
                group(
                    'widget-groups',
                    'Widget catalog',
                    widgetGroups.map(({ id, title }) => navigation(id, title, id)),
                ),
            )
            break
        case 'information':
        case 'input-selection':
        case 'file-action-form':
            blocks.push(
                group(
                    'catalog',
                    'Widget catalog',
                    Object.entries(widgetRegistry)
                        .filter(([, entry]) => entry.group === section)
                        .map(([kind, entry]) => navigation('catalog-' + entry.testId, kind, 'widget', kind)),
                ),
            )
            break
        case 'widget': {
            if (!isWidgetKind(scenario)) break
            const entry = widgetRegistry[scenario]
            const isSlider = scenario === 'slider' || scenario === 'range-slider'
            const dragWrites = ref(0)
            const fixtures: WidgetConfig[] = entry.states
                .filter((state) => state !== 'light' && state !== 'dark' && state !== 'skeleton')
                .map((state) => {
                    const id = state === 'default' ? entry.testId : `${entry.testId}-${state}`
                    const fixture = entry.fixture(id, {
                        disabled: state === 'disabled',
                        readonly: state === 'readonly',
                        empty: state === 'empty',
                        write: async (signal) => {
                            if (state === 'saving') await delay(900, signal)
                            if (state === 'error') return { ok: false, error: 'Example write failed' }
                            if (state === 'default' && isSlider) dragWrites.value++
                            return result
                        },
                    })
                    const widget = state === 'default' || state === 'description' || state === 'long-text' ? fixture : { ...fixture, labelKey: undefined, label: `${typeof fixture.label === 'string' ? fixture.label : scenario} · ${state}` }
                    if (state === 'icon') return { ...widget, icon: 'edit' }
                    if (state === 'description') return { ...widget, description: 'Description for this row' }
                    if (state === 'long-text') return { ...widget, labelKey: undefined, label: 'A long Widget title for testing wrapping 适用于测试换行的长中文控件标题' }
                    if (state === 'disabled') return { ...widget, disabled: true, disabledReason: 'Example disabled setting' }
                    if (widget.kind === 'readonly-collapse' && state === 'expanded') return { ...widget, defaultExpanded: true, binding: { read: () => ({ items: [{ label: 'Item', value: 'Detail' }] }) } }
                    if (state === 'invalid') {
                        if (widget.kind === 'text' || widget.kind === 'textarea' || widget.kind === 'password') return { ...widget, editor: { validate: (value: string) => (value.length < 2 ? 'Enter at least two characters' : undefined) } }
                        if (widget.kind === 'number') return { ...widget, min: 0, max: 10 }
                        if (widget.kind === 'file-upload' || widget.kind === 'image-upload' || widget.kind === 'avatar-upload') return { ...widget, maxSizeBytes: 32 }
                    }
                    if (widget.kind === 'form-dialog' && (state === 'error' || state === 'saving' || state === 'pending')) {
                        return { ...widget, form: { ...widget.form, submitActionId: state === 'error' ? 'fixture-form-error' : 'fixture-form-pending' } }
                    }
                    if (widget.kind === 'copy-text' && (state === 'error' || state === 'pending')) return { ...widget, binding: { read: () => (state === 'error' ? 'Copy failure example' : 'Slow copy example') } }
                    if (widget.kind === 'external-link' && (state === 'error' || state === 'pending')) return { ...widget, url: 'https://example.com/' + state }
                    if (widget.kind === 'navigation' && !widget.accountAvatar && (state === 'error' || state === 'pending')) return { ...widget, target: playgroundLocation('navigation-' + state) }
                    if ('equivalent' in widget) {
                        const actions = widget.actions.map((action) => ({
                            ...action,
                            ...(state === 'error' || state === 'pending' ? { actionId: state === 'error' ? 'fixture-error' : 'fixture-pending' } : {}),
                            ...(state === 'cancel' ? { confirmation: { title: 'Confirm this example operation?', message: 'This marks only this Playground operation as done.' } } : {}),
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
                    ...widgetRegistry.text.fixture('cdp-text-with-editor-description'),
                    labelKey: undefined,
                    label: 'Text with description',
                    editor: { description: 'Editor description' },
                })
            if (scenario === 'picker') {
                const selected = ref<Scalar[]>(['automatic', 'manual'])
                fixtures.push({
                    kind: 'picker',
                    id: 'cdp-picker-multicolumn',
                    label: 'Two columns',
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
            if (isSlider) fixtures.push(info('slider-write-count', 'Committed writes', () => String(dragWrites.value)))
            blocks.push(group('fixtures', scenario, [themePreview, ...fixtures]))
            blocks.push(remote('skeleton-' + scenario, scenario, 'skeleton', false, () => refresh.value))
            break
        }
        case 'form':
            if (!scenario) blocks.push(group('form-cases', 'Form examples', cases('form', formModes)))
            else if (scenario === 'dialog') blocks.push(group('form-dialog', 'Edit in a dialog', [widgetRegistry['form-dialog'].fixture('form-dialog-example')]))
            else if (scenario === 'swipe-page') {
                const widget = widgetRegistry['swipe-form-page'].fixture('swipe-form-example')
                if (widget.kind === 'swipe-form-page') blocks.push(group('form-swipe', 'Swipe and edit', [{ ...widget, target: playgroundLocation('form', 'page'), equivalent: playgroundLocation('actions') }]))
            } else {
                config.navbar = { ...config.navbar, title: 'Edit example', right: { kind: 'text', label: 'Save', actionId: 'fixture-submit' } }
                blocks.push({ id: 'form', kind: 'form', form: formCase(scenario) })
            }
            break
        case 'runtime':
            if (!scenario) blocks.push(group('runtime-cases', 'Runtime examples', cases('runtime', runtimeModes)))
            else if (scenario === 'skeleton-layout') {
                blocks.push(
                    remote('S1', 'readonly', 'skeleton', false, () => refresh.value),
                    remote('S2', 'textarea', 'skeleton', false, () => refresh.value),
                    remote('S3', 'avatar', 'skeleton', false, () => refresh.value),
                    remote('S4', 'switch', 'skeleton', false, () => refresh.value),
                    remote('S5', 'readonly-multiline', 'skeleton', false, () => refresh.value),
                    remote('S6', 'navigation', 'skeleton', false, () => refresh.value),
                )
                config.navbar.right = { kind: 'text', label: 'Refresh', actionId: 'refresh' }
            } else if (scenario === 'locale') {
                config.navbar.right = { kind: 'text', label: 'Switch locale', actionId: 'language' }
                blocks.push(
                    group('locale', () => (language.value === 'en' ? 'Locale' : '语言'), [
                        info(
                            'runtime-locale',
                            () => (language.value === 'en' ? 'Language' : '当前语言'),
                            () => language.value,
                        ),
                    ]),
                )
            } else if (scenario === 'swipe-gesture' || scenario === 'keyboard') {
                const widgets: WidgetConfig[] = [widgetRegistry['swipe-navigation'], widgetRegistry['swipe-avatar'], widgetRegistry['swipe-status'], widgetRegistry['swipe-action'], widgetRegistry['swipe-form-page']].map((entry) => entry.fixture(entry.testId)).map((widget) => ('equivalent' in widget ? { ...widget, equivalent: playgroundLocation('actions') } : widget))
                widgets.unshift({ id: 'cell-alignment', kind: 'navigation', label: 'Swipe navigation', target: playgroundLocation('actions') })
                blocks.push(group('swipe-runtime', 'Swipe examples', [...widgets, navigation('actions', 'Actions without swiping', 'actions')]))
            } else {
                const text = widgetRegistry.text.fixture('runtime-text', { disabled: scenario === 'disabled', readonly: scenario === 'readonly', write: async () => (scenario === 'error' ? { ok: false, error: 'Example write failed' } : result) })
                blocks.push(group('runtime-binds', 'Binding example', scenario === 'long-text' ? [themePreview, { ...text, labelKey: undefined, label: 'Long English title and 中文标题用于验证小屏幕上的换行行为' }] : [text]))
            }
            break
        case 'actions':
            blocks.push(group('actions', 'Actions', [widgetRegistry['action-menu'].fixture('equivalent-actions')]))
            break
        case 'navigation-pending':
            blocks.push(group('navigation-result', 'Navigation', [info('navigation-complete', 'Result', () => 'Navigation completed')]))
            break
        default:
            blocks.push(group('categories', 'Examples', [navigation('navbar', 'Navbar', 'navbar'), navigation('list', 'List', 'list'), navigation('widgets', 'Widget Catalog', 'widgets'), navigation('form', 'Form', 'form'), navigation('runtime', 'Runtime', 'runtime')]))
    }
    if (section === 'navbar' || section === 'actions') blocks.push({ id: 'activity', kind: 'static', widgets: [info('activity-row', 'Last action', () => activity.value)] })
    return { ...config, blocks }
}
