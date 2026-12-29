import { widgetFixture, widgetFixtureId } from '../../pages/playground/widget-fixtures'
import { ref, shallowRef } from 'vue'
import { createFormFixture, fixtureOptions } from '@/cdp'
import type { DateRange, LocalText, NavigationTarget, Option, PageAction, Range, Scalar, StatusValue, TagValue, TreeOption, WidgetBinding, WidgetConfig, WidgetKind } from '@/cdp'
import type { FamilyId } from '../../pages/playground/catalog'

export interface DemoContext {
    message: (text: string) => () => string
    translate: (text: string) => string
    shareCapability: WidgetBinding<boolean>
    lifetime: AbortSignal
    actions: Record<string, PageAction>
    externalLink: { href: (failure?: boolean) => string; read: () => string }
}

export interface DemoScenario {
    id: string
    purpose: LocalText
    phase?: 'availability' | 'boundaries'
    appliesTo?: readonly WidgetKind[]
    trigger: 'static' | 'operation'
    expected: LocalText
    widgets: readonly WidgetConfig[]
}

export const success = { ok: true } as const

export function editable<T>(initial: () => T, translate: DemoContext['translate'], onWrite?: (value: T) => void): WidgetBinding<T> {
    const committed = shallowRef<{ value: T }>()
    return {
        read: () => (committed.value ? committed.value.value : initial()),
        write(value, signal) {
            if (signal.aborted) return { ok: false, error: translate('Canceled') }
            committed.value = { value }
            onWrite?.(value)
            return success
        },
    }
}

export function readonlyRow(id: string, label: LocalText, read: () => string): WidgetConfig<'readonly'> {
    return { id, kind: 'readonly', label, binding: { read } }
}

function scenario(context: DemoContext, id: string, purpose: string, trigger: DemoScenario['trigger'], expected: string, widgets: readonly WidgetConfig[]): DemoScenario {
    return { id, purpose: context.message(purpose), trigger, expected: context.message(expected), widgets }
}

function sliderDemos(context: DemoContext): DemoScenario[] {
    const { message, translate } = context
    const single = ref(0)
    const range = ref(0)
    const stepped = ref(0)
    const disabled = ref(0)
    const bounds = { min: 0, max: 100 }
    const singleSlider = (id: string, caption: string, step: number, onWrite: () => void): WidgetConfig<'slider'> => ({
        id,
        kind: 'slider',
        label: message(caption),
        ...bounds,
        step,
        binding: editable(() => 40, translate, onWrite),
    })
    const writes = (id: string, count: typeof single) => readonlyRow(id + '-drag-writes', message('Drag writes'), () => String(count.value))
    return [
        scenario(context, 'single-slider', 'Slider', 'operation', 'Drag and release to commit once.', [{ ...singleSlider('cdp-slider', 'Slider', 1, () => single.value++), description: message('Drag and release to commit once.') }, writes('slider', single)]),
        scenario(context, 'range-slider', 'Range slider', 'operation', 'Drag either endpoint and release to commit once.', [
            {
                id: 'cdp-range-slider',
                kind: 'range-slider',
                label: message('Range slider'),
                ...bounds,
                step: 1,
                binding: editable<Range>(
                    () => [20, 60],
                    translate,
                    () => range.value++,
                ),
            },
            writes('range-slider', range),
        ]),
        { ...scenario(context, 'step-slider', 'Stepped slider', 'operation', 'Each step changes the value by ten.', [singleSlider('cdp-slider-step', 'Stepped slider', 10, () => stepped.value++), writes('slider-step', stepped)]), phase: 'boundaries' },
        { ...scenario(context, 'disabled-slider', 'Disabled slider', 'operation', 'Dragging leaves the value and write count unchanged.', [{ ...singleSlider('cdp-slider-disabled', 'Disabled slider', 1, () => disabled.value++), disabled: true }, writes('slider-disabled', disabled)]), phase: 'availability' },
    ]
}

const route = (section: string, scenario?: string): NavigationTarget => ({ name: 'widget-gallery', query: { section, ...(scenario ? { scenario } : {}) } })

export const mockAvatar = '/mock/sticker.png'
const birthMonth = { minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) }
const dateBounds = { start: '2026/12/08', end: '2026/12/20' }
const datetimeBounds = { start: '2026/12/08 09:15', end: '2026/12/20 11:45' }

export function getFamilyDemos(id: FamilyId, context: DemoContext): DemoScenario[] {
    const { message, translate, actions, lifetime } = context
    const fixture = <K extends WidgetKind>(kind: K, suffix = '', behavior = {}) => {
        const widget = widgetFixture(kind, widgetFixtureId(kind) + suffix, { translate, ...behavior })
        return { ...widget, label: widget.label ?? message(kind), labelKey: undefined }
    }
    const bind = <T>(value: T): WidgetBinding<T> => editable(() => value, translate)
    const from = <T>(read: () => T) => ({ read })
    const present = (id: string, title: string, expected: string, ...widgets: WidgetConfig[]) => scenario(context, id, title, 'static', expected, widgets)
    const operate = (id: string, title: string, expected: string, ...widgets: WidgetConfig[]) => scenario(context, id, title, 'operation', expected, widgets)
    const resultRow = (id: string, counter: ReturnType<typeof ref<number>>) => readonlyRow(id, message('Completed operations'), () => String(counter.value))
    const counter = (id: string) => {
        const count = ref(0)
        actions[id] = {
            execute({ signal }) {
                if (signal.aborted) return { ok: false, error: translate('Canceled') }
                count.value++
                return success
            },
        }
        return count
    }
    const options = fixtureOptions(translate)
    const option = (id: string, title: string): Option => ({ id, value: id, label: message(title) })
    const tree: readonly TreeOption[] = [
        { ...option('team', 'Team'), children: [option('design', 'Design'), option('research', 'Research')] },
        { ...option('operations', 'Operations'), children: [option('support', 'Support'), { ...option('planning', 'Planning'), disabled: true }] },
    ]
    const tones = [
        ['neutral', 'Unknown'],
        ['success', 'Available'],
        ['warning', 'Needs review'],
        ['error', 'Unavailable'],
    ] as const
    const status = (tone: StatusValue['tone'], title: string) => from<StatusValue>(() => ({ tone, label: translate(title) }))
    const tag = (label: string, theme: TagValue['theme']): TagValue => ({ label: translate(label), theme })
    const form = (id: string) => createFormFixture(id, true, translate)
    const meaningfulText = (value: string) => (value.trim().length < 2 ? translate('Enter at least two characters') : undefined)
    const anchor = (id: string, label: string, section: string, scenario: string): WidgetConfig<'navigation'> => ({
        id,
        kind: 'navigation',
        label: message(label),
        target: route(section, scenario),
    })

    switch (id) {
        case 'slider':
            return sliderDemos(context)
        case 'read-only':
            return [
                present('text-layout', 'Read-only text', 'Compare notes and multiline descriptions.', fixture('readonly'), fixture('readonly-multiline')),
                operate('collapse-content', 'Expandable details', 'Expand and collapse plain and structured content.', fixture('readonly-collapse'), {
                    ...fixture('readonly-collapse', '-structured'),
                    label: message('Structured details'),
                    binding: from(() => ({
                        items: [
                            { label: translate('Name'), value: translate('Example') },
                            { label: translate('Status'), value: translate('Available') },
                        ],
                    })),
                }),
            ]
        case 'copy-text':
            return [operate('copy-value', 'Copy text', 'Copy the sample text to the mock clipboard.', fixture('copy-text'), { ...fixture('copy-text', '-empty'), label: message('Empty text'), binding: from(() => '') })]
        case 'secret':
            return [operate('secret-visibility', 'Secret visibility', 'Reveal or hide the sample. An empty value cannot be revealed.', fixture('secret'), { ...fixture('secret', '-empty', { empty: true }), label: message('Empty secret') })]
        case 'status':
            return [
                present(
                    'status-tones',
                    'Status',
                    'The four values have distinct status tones.',
                    ...tones.map(([tone, title]): WidgetConfig<'status'> => ({
                        ...fixture('status', tone === 'success' ? '' : '-' + tone),
                        label: message(title),
                        binding: status(tone, title),
                        badgePlacement: tone === 'warning' ? 'inline' : 'trailing',
                    })),
                ),
            ]
        case 'tag':
            return [present('tag-placement', 'Tag placement', 'Compare a single note tag with multiple tags beside the label.', { ...fixture('tag'), binding: from(() => tag('Example', 'primary')) }, { ...fixture('tag', '-label'), label: message('Tag beside the label'), placement: 'inline', binding: from(() => [tag('Draft', 'default'), tag('Needs review', 'warning'), tag('Unavailable', 'danger'), tag('Available', 'success')]) })]
        case 'avatar':
            return [present('avatar-placement', 'Avatar placement', 'Compare a fallback on the left with a local image on the right.', fixture('avatar'), { ...fixture('avatar', '-right'), label: message('Avatar on the right'), avatarPosition: 'right', badge: { placement: 'avatar', count: 125, maxCount: 99 }, binding: from(() => ({ src: mockAvatar, fallback: 'A' })) }, { ...fixture('avatar', '-broken'), label: message('Broken local avatar image'), binding: from(() => ({ src: 'data:image/png;base64,AAAA', fallback: 'B' })) })]
        case 'input':
            return [operate('text-input', 'Text input', 'Open each Dialog, edit, then confirm or cancel.', { ...fixture('text'), editor: { validate: meaningfulText } }, { ...fixture('text', '-with-editor-description'), label: message('Text with description'), editor: { description: message('Editor description') } }, { ...fixture('password'), binding: bind('demo-password'), editor: { allowReveal: true, validate: meaningfulText } }, { ...fixture('password', '-empty'), label: message('Empty password'), editor: { allowReveal: false } }, { ...fixture('text', '-empty', { empty: true }), label: message('Empty text') }), operate('number-input', 'Number input', 'An empty value stays empty. The bounded example rejects out-of-range numbers.', { ...fixture('number', '-empty'), label: message('Empty number'), binding: bind<number | null>(null) }, { ...fixture('number'), min: 6, max: 10, binding: bind<number | null>(8), editor: { description: message('Enter a number from 6 to 10.') } })]
        case 'textarea':
            return [operate('textarea-sheet', 'Textarea', 'The sheet opens at three quarters height and can be dragged to full height.', { ...fixture('textarea'), editor: { maxLength: 80, validate: meaningfulText } }, { ...fixture('textarea', '-empty', { empty: true }), label: message('Empty textarea'), editor: { maxLength: 24 } })]
        case 'stepper':
            return [operate('stepper-bounds', 'Stepper', 'Step by two from zero through ten.', { ...fixture('stepper'), step: 2 }, { ...fixture('stepper', '-disabled'), label: message('Disabled stepper'), disabled: true })]
        case 'switch':
            return [operate('switch-values', 'Switch', 'Toggle either enabled example. The disabled switch keeps its original value.', { ...fixture('switch'), label: message('Switch on') }, { ...fixture('switch', '-off'), label: message('Switch off'), binding: bind(false) }, { ...fixture('switch', '-disabled'), label: message('Disabled switch'), disabled: true })]
        case 'checkbox':
            return [operate('single-checkbox', 'Checkbox', 'Toggle the checked and unchecked examples.', { ...fixture('checkbox'), label: message('Unchecked') }, { ...fixture('checkbox', '-checked'), label: message('Checked'), binding: bind(true) }, { ...fixture('checkbox', '-disabled'), label: message('Disabled checkbox'), disabled: true }), operate('checkbox-group', 'Checkbox group', 'Confirm multiple choices or cancel to keep the original selection.', { ...fixture('checkbox-group'), binding: bind<Scalar[]>([]) }, { ...fixture('checkbox-group', '-multiple'), label: message('Multiple choices'), binding: bind<Scalar[]>(['automatic', 'manual']) })]
        case 'radio':
            return [operate('radio-options', 'Radio group', 'Change the selected option, then confirm or cancel.', fixture('radio-group'), { ...fixture('radio-group', '-unselected'), label: message('No radio option selected'), binding: bind<Scalar>('') })]
        case 'segmented':
            return [operate('segments', 'Segmented control', 'Select a segment. Disabled options and controls retain their selection.', fixture('segmented'), { ...fixture('segmented', '-disabled'), label: message('Disabled segmented control'), disabled: true })]
        case 'rate':
            return [operate('rating-modes', 'Rating', 'Compare whole stars and half stars.', fixture('rate'), { ...fixture('rate', '-half'), label: message('Half-star rating'), allowHalf: true, binding: bind(2.5) }, { ...fixture('rate', '-disabled'), label: message('Disabled rating'), disabled: true }, { ...fixture('rate', '-empty'), label: message('No stars'), binding: bind(0) }, { ...fixture('rate', '-full'), label: message('Full rating'), binding: bind(5) })]
        case 'action-sheet': {
            const commands = counter('demo-sheet-command')
            counter('demo-sheet-command-disabled')
            return [
                operate('sheet-selection', 'Action sheet', 'Selecting an option writes the selection.', fixture('action-sheet')),
                operate(
                    'sheet-command',
                    'Action menu',
                    'Selecting an option runs a command. Cancel keeps the count unchanged.',
                    {
                        ...fixture('action-menu'),
                        actions: [
                            { actionId: 'demo-sheet-command', label: message('Run example action') },
                            { actionId: 'demo-sheet-command-disabled', label: message('Disabled command'), disabled: true },
                            { actionId: 'fixture-danger', label: message('Delete example'), confirmation: { title: message('Confirm this example operation?'), message: message('This marks only this Playground operation as done.') } },
                        ],
                    },
                    resultRow('action-menu-count', commands),
                ),
            ]
        }
        case 'picker':
            return [operate('picker-columns', 'Wheel picker', 'Confirm a single choice or independent choices from two columns.', fixture('picker'), { ...fixture('picker', '-empty', { empty: true }), label: message('No picker option selected') }, { ...fixture('picker', '-multiple'), label: message('Two columns'), columns: [options, [option('low', 'Low'), option('high', 'High')]], binding: bind<Scalar[]>(['automatic', 'high']) }), operate('duration-units', 'Duration', 'One minute commits 60000 milliseconds.', fixture('duration'), { ...fixture('duration', '-empty', { empty: true }), label: message('No duration selected') })]
        case 'cascader':
            return [operate('cascader-path', 'Cascader', 'Changing the parent changes the visible child options.', { ...fixture('cascader'), options: tree }, { ...fixture('cascader', '-empty', { empty: true }), label: message('Empty cascader'), options: tree }, { ...fixture('cascader', '-no-options', { empty: true }), label: message('No choices available'), options: [] })]
        case 'tree-select':
            return [operate('tree-path', 'Tree select', 'Select a node and confirm or cancel the path.', { ...fixture('tree-select'), options: tree }, { ...fixture('tree-select', '-empty', { empty: true }), label: message('No tree node selected'), options: tree }, { ...fixture('tree-select', '-no-options', { empty: true }), label: message('No choices available'), options: [] })]
        case 'calendar':
            return [operate('calendar-modes', 'Calendar', 'Select a day or range within the permitted dates.', { ...fixture('calendar'), ...birthMonth }, { ...fixture('date-range'), ...birthMonth, binding: bind<DateRange>({ start: '2026-12-11', end: '2026-12-16' }) }, { ...fixture('calendar', '-empty'), ...birthMonth, label: message('No date selected'), binding: bind('') }, { ...fixture('date-range', '-empty'), ...birthMonth, label: message('No date range selected'), binding: bind<DateRange>({ start: '', end: '' }) })]
        case 'datetime-picker':
            return [operate('datetime-modes', 'Date and time picker', 'Compare date, time, and date with time. Confirm each mode at its boundaries.', { ...fixture('date-picker'), ...dateBounds }, fixture('time-picker'), { ...fixture('datetime-picker'), ...datetimeBounds })]
        case 'color-picker':
            return [operate('color-modes', 'Color picker', 'Choose freely or select from a configured palette.', { ...fixture('color-picker'), swatchColors: null }, { ...fixture('color-picker', '-swatches'), label: message('Color presets'), swatchColors: ['#0052d9', '#00a870', '#e34d59'] })]
        case 'file-picker':
            return [operate('local-file', 'Local file picker', 'Choose a local text file or cancel without changing the selection.', { ...fixture('file-picker'), accept: '.txt,text/plain' })]
        case 'upload': {
            function avatarUpload(suffix: string, position: 'left' | 'right'): WidgetConfig<'avatar-upload'> {
                const preview = ref<string>()
                const clear = () => {
                    if (preview.value) URL.revokeObjectURL(preview.value)
                }
                lifetime.addEventListener('abort', clear, { once: true })
                return {
                    ...fixture('avatar-upload', suffix),
                    avatarPosition: position,
                    maxSizeBytes: 100_000,
                    label: message(position === 'right' ? 'Avatar on the right' : 'Avatar upload'),
                    avatar: () => ({ src: preview.value, fallback: 'A' }),
                    binding: editable<File | null>(
                        () => null,
                        translate,
                        (file) => {
                            clear()
                            preview.value = file ? URL.createObjectURL(file) : undefined
                        },
                    ),
                }
            }
            return [operate('file-upload', 'File upload', 'Stage files locally and confirm or cancel.', { ...fixture('file-upload'), maxFiles: 2, maxSizeBytes: 1024, accept: '.txt,text/plain' }), operate('image-upload', 'Image upload', 'Choose and preview up to two local images.', { ...fixture('image-upload'), maxFiles: 2, maxSizeBytes: 100_000 }), operate('avatar-upload', 'Avatar upload', 'Choose a small local image to replace the avatar.', avatarUpload('', 'left'), avatarUpload('-right', 'right'))]
        }
        case 'navigation':
            return [operate('local-navigation', 'Navigation', 'Open a local destination and return.', { ...fixture('navigation'), accountAvatar: undefined, target: route('navigation-result') })]
        case 'external-link':
            return [operate('mock-link', 'External link', 'Capture the mock HTTP link or observe a mock failure.', { ...fixture('external-link'), url: () => context.externalLink.href() }, { ...fixture('external-link', '-error'), label: message('Rejected external link'), url: () => context.externalLink.href(true) }, readonlyRow('captured-link', message('Captured mock link'), context.externalLink.read))]
        case 'action': {
            const count = counter('demo-action')
            return [operate('run-action', 'Action', 'Each activation calls the mock operation once.', { ...fixture('action'), actionId: 'demo-action' }, { ...fixture('action', '-labeled'), label: message('Labeled action'), actionLabel: message('Run'), actionId: 'demo-action' }, resultRow('action-count', count))]
        }
        case 'confirm-action': {
            const count = counter('demo-confirm')
            return [operate('confirm-operations', 'Confirmation', 'Cancel executes nothing. Confirm executes once.', { ...fixture('confirm-action'), actionId: 'demo-confirm' }, { ...fixture('danger-action'), actionId: 'demo-confirm' }, resultRow('confirmation-count', count))]
        }
        case 'download': {
            const count = counter('demo-download')
            return [operate('mock-download', 'Download', 'Record a local mock request.', { ...fixture('download'), actionId: 'demo-download' }, resultRow('download-count', count))]
        }
        case 'share': {
            const count = counter('demo-share')
            return [operate('share-mode', 'Share', 'Toggle the mock capability to see the unavailable reason.', { id: 'share-capability', kind: 'switch', label: message('Sharing supported'), binding: context.shareCapability }, { ...fixture('share'), actionId: 'demo-share' }, resultRow('share-count', count))]
        }
        case 'swipe-cell': {
            const destination = route('actions')
            const disableLastAction = ref(false)
            counter('demo-swipe-disabled')
            const menu = [
                { actionId: 'fixture-action', label: message('Run example action') },
                {
                    actionId: 'fixture-danger',
                    label: message('Delete example'),
                    disabled: () => disableLastAction.value,
                    confirmation: {
                        title: message('Confirm this example operation?'),
                        message: message('This marks only this Playground operation as done.'),
                    },
                },
            ]
            return [
                operate(
                    'swipe-combinations',
                    'Swipe examples',
                    'Swipe to reveal actions, or open the keyboard equivalent.',
                    { ...fixture('navigation', '-comparison'), id: 'cell-alignment', label: message('Swipe navigation'), accountAvatar: undefined, target: destination },
                    { ...fixture('swipe-navigation'), equivalent: destination, target: destination, actions: menu },
                    { ...fixture('swipe-avatar'), equivalent: destination, target: destination, actions: menu, avatar: { src: mockAvatar, fallback: 'A' } },
                    { ...fixture('swipe-avatar', '-right'), label: message('Avatar on the right'), equivalent: destination, target: destination, actions: menu, avatarPosition: 'right' },
                    ...tones.map(([tone, title]): WidgetConfig<'swipe-status'> => ({
                        ...fixture('swipe-status', tone === 'success' ? '' : '-' + tone),
                        equivalent: destination,
                        actions: [
                            { actionId: 'fixture-action', label: message('Run example action') },
                            { actionId: 'demo-swipe-disabled', label: message('Disabled'), disabled: true },
                        ],
                        binding: status(tone, title),
                    })),
                    { ...fixture('swipe-action'), equivalent: destination, actions: menu },
                    { ...fixture('swipe-form-page'), equivalent: destination, actions: menu, form: form('playground-swipe-form'), target: route('form', 'swipe-edit') },
                    anchor('actions', 'Actions without swiping', 'actions', ''),
                ),
                {
                    ...operate('swipe-option-availability', 'Swipe action availability', 'Disable the secondary action before swiping.', {
                        id: 'state-disable-swipe-action',
                        kind: 'switch',
                        label: message('Disable secondary swipe action'),
                        binding: {
                            read: () => disableLastAction.value,
                            write(value) {
                                disableLastAction.value = value
                                return success
                            },
                        },
                    }),
                    phase: 'availability',
                    appliesTo: ['swipe-navigation', 'swipe-avatar', 'swipe-action', 'swipe-form-page'],
                },
            ]
        }
        case 'form-entry':
            return [operate('form-entries', 'Form entry', 'Compare modal confirmation with a separate editing page.', { ...fixture('form-dialog'), form: form('playground-dialog') }, { ...fixture('form-page'), form: form('playground-page-form'), target: route('form', 'edit') }, anchor('swipe-form-link', 'Swipe page', 'family', 'swipe-cell'), anchor('standalone-form-link', 'Standalone form block', 'form', 'composition'), anchor('field-catalog-link', 'Field Catalog', 'form', 'field-catalog'))]
    }
}
