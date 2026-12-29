import { ref, shallowRef } from 'vue'
import { createFormFieldFixture, createFormFixture, fixtureOptions, type DateRange, type FormConfig, type FormFieldConfig, type FormFieldKind, type FormFieldValues, type ListBlock, type NavigationTarget, type Option, type PageAction, type Range, type Scalar, type TagValue, type TreeOption, type WidgetBinding, type WidgetConfig, type WidgetKind } from '@/cdp'
import { widgetFixture, type FixtureBehavior } from './widget-fixtures'
import { requestOutcome } from './workflows/adapter'
import { initialBio } from './workflows/text'

interface ShowcaseContext {
    message: (text: string) => () => string
    translate: (text: string) => string
    actions: Record<string, PageAction>
    lifetime: AbortSignal
    origin: string
    navigate?: (target: NavigationTarget) => void | Promise<void>
}

interface Showcase<K extends string> {
    kind: K
    title: string
    description: string
    mutable: boolean
    blocks: (context: ShowcaseContext) => ListBlock[]
}

type ShowcaseWidget<K extends WidgetKind> = WidgetConfig & { kind: K }
type RowOptions<K extends WidgetKind> = Partial<Omit<WidgetConfig<K>, 'kind' | 'id'>>
type WidgetExamples<K extends WidgetKind> = {
    row: (suffix?: string, overrides?: RowOptions<K>, behavior?: FixtureBehavior) => ShowcaseWidget<K>
    group: (id: string, title: string, rows: readonly ShowcaseWidget<K>[]) => ListBlock
} & ShowcaseContext

function widget<K extends WidgetKind>(kind: K, title: string, description: string, mutable: boolean, examples: (demo: WidgetExamples<K>) => ListBlock[]): Showcase<K> {
    return {
        kind,
        title,
        description,
        mutable,
        blocks: (context) =>
            examples({
                ...context,
                row: (suffix = '', overrides, behavior) =>
                    ({
                        ...widgetFixture(kind, 'cdp-' + kind + (suffix ? '-' + suffix : ''), { translate: context.translate, ...behavior }),
                        ...overrides,
                    }) as ShowcaseWidget<K>,
                group: (id, title, widgets) => ({ kind: 'group', id: kind + '-' + id, title: context.message(title), widgets }),
            }),
    }
}

function bind<T>(initial: T, traits?: Pick<WidgetBinding<T>, 'readonly' | 'available'>): WidgetBinding<T> {
    const value = shallowRef(initial)
    return {
        ...traits,
        read: () => value.value,
        write(next, signal) {
            signal.throwIfAborted()
            value.value = next
            return { ok: true }
        },
    }
}

function requestBinding<T extends Scalar | readonly Scalar[]>(initial: T, context: ShowcaseContext, action: string, failFirst = false): WidgetBinding<T> {
    const binding = bind(initial)
    let attempts = 0
    return {
        read: binding.read,
        async write(value, signal) {
            const outcome = await requestOutcome(action, value, AbortSignal.any([signal, context.lifetime]), failFirst && attempts++ === 0 ? 'network' : 'ok', 500)
            return outcome === 'ok' ? binding.write!(value, signal) : { ok: false, error: context.translate('Example write failed') }
        },
    }
}

const read = <T>(value: T) => ({ read: () => value })
export const rejectedClipboardSample = 'cdp-clipboard-denied'
const bounds = { min: 0, max: 100 }
const calendarBounds = { minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 20) }
const dateBounds = { start: '2026/12/08', end: '2026/12/20' }
const datetimeBounds = { start: '2026/12/08 09:15', end: '2026/12/20 11:45' }
const colorChoices = (message: ShowcaseContext['message']): Option[] => [
    { id: 'blue', label: message('Blue'), value: '#0052d9', colorSwatch: '#0052d9' },
    { id: 'green', label: message('Green'), value: '#00a870', colorSwatch: '#00a870' },
    { id: 'red', label: message('Red'), value: '#e34d59', colorSwatch: '#e34d59' },
]
const hexColor = /^#[a-f0-9]{6}$/iu
const textFiles = { accept: '.txt,text/plain', maxSizeBytes: 1024 }
const imageFiles = { accept: 'image/*', maxSizeBytes: 100_000 }
const avatar = { src: '/mock/sticker.png', fallback: 'A' }
const sampleText = () => new File(['WeMatrix'], 'example.txt', { type: 'text/plain' })
const sampleImage = () => new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='), (byte) => byte.charCodeAt(0))], 'pixel.png', { type: 'image/png' })
const tree = (message: ShowcaseContext['message']): readonly TreeOption[] => [
    {
        id: 'team',
        label: message('Team'),
        value: 'team',
        children: [
            { id: 'design', label: message('Design'), value: 'design' },
            { id: 'research', label: message('Research'), value: 'research' },
        ],
    },
    {
        id: 'operations',
        label: message('Operations'),
        value: 'operations',
        children: [
            { id: 'support', label: message('Support'), value: 'support' },
            { id: 'planning', label: message('Planning'), value: 'planning', disabled: true },
        ],
    },
]

export const controlLocation = (section: string, control?: string) =>
    ({
        name: 'widget-gallery',
        query: { section, ...(control ? { control } : {}) },
    }) satisfies NavigationTarget

function onceRejected(context: ShowcaseContext, id: string) {
    let attempts = 0
    return async (signal: AbortSignal) => {
        // Each request is local and abortable. The first attempt fails, and a retry can succeed.
        const request = AbortSignal.any([signal, context.lifetime])
        await new Promise<void>((resolve, reject) => {
            request.throwIfAborted()
            const timer = setTimeout(() => {
                request.removeEventListener('abort', abort)
                resolve()
            }, 900)
            function abort() {
                clearTimeout(timer)
                reject(request.reason)
            }
            request.addEventListener('abort', abort, { once: true })
        })
        request.throwIfAborted()
        return attempts++ === 0 ? { ok: false as const, error: context.translate(id) } : { ok: true as const }
    }
}

function editorRetry(context: ShowcaseContext, action: string) {
    let failed = false
    return async (signal: AbortSignal, value: unknown) => {
        const request = AbortSignal.any([signal, context.lifetime])
        const outcome = await requestOutcome(action, String(value), request, failed ? 'ok' : 'network', 900)
        request.throwIfAborted()
        failed = true
        return outcome === 'ok' ? { ok: true as const } : { ok: false as const, error: context.translate('Example write failed') }
    }
}

function mockAction(context: ShowcaseContext, id: string, available = true) {
    context.actions[id] = { available, execute: () => ({ ok: true }) }
    return id
}

function swipeOptions(context: ShowcaseContext, kind: WidgetKind, suffix: string, disabled = false) {
    const prefix = kind + '-' + suffix
    return {
        equivalent: {
            name: 'widget-gallery',
            query: { section: 'control-actions', control: kind, ...(disabled ? { disabledCommand: 'yes' } : {}) },
        },
        actions: [
            { label: context.message('Run example action'), actionId: mockAction(context, prefix + '-run') },
            {
                label: context.message('Delete example'),
                actionId: mockAction(context, prefix + '-delete'),
                disabled,
                confirmation: {
                    title: context.message('Confirm this example operation?'),
                    message: context.message('This changes only the example.'),
                },
            },
        ],
    }
}

function formExample(kind: 'form-dialog' | 'form-page' | 'swipe-form-page', context: ShowcaseContext, failure = false): FormConfig {
    const form = createFormFixture(kind + (failure ? '-retry-form' : '-form'), true, context.translate)
    const action = form.id + '-submit'
    const submit = failure ? onceRejected(context, 'Example server rejected the form') : undefined
    context.actions[action] = {
        kind: 'form',
        execute: (_draft, { signal }) => submit?.(signal) ?? { ok: true },
    }
    return { ...form, submitActionId: action }
}

export const widgetShowcases = {
    readonly: widget('readonly', 'Read-only text', 'Displays a value in the Cell note.', false, ({ group, row, message }) => [group('default', 'Default', [row()]), group('empty', 'Empty', [row('empty', { binding: read('') }), row('zero', { binding: read('0') })]), group('long', 'Long text', [row('long', { binding: read('@' + 'a'.repeat(64) + ':example.test') })])]),
    'readonly-multiline': widget('readonly-multiline', 'Multiline text', 'Displays multiple lines in the Cell description.', false, ({ group, row, message }) => [group('default', 'Default', [row()]), group('empty', 'Empty', [row('empty', { binding: read('') })]), group('long', 'Long text', [row('long', { binding: { read: message('A long Widget title for testing wrapping 适用于测试换行的长中文控件标题') } })])]),
    'readonly-collapse': widget('readonly-collapse', 'Collapsible content', 'Expands read-only details below the header Cell.', true, ({ group, row, translate }) => [
        group('collapsed', 'Collapsed', [row()]),
        group('expanded', 'Expanded', [
            row('structured', {
                defaultExpanded: true,
                binding: {
                    read: () => ({
                        items: [
                            { label: translate('Name'), value: translate('Example') },
                            { label: translate('Status'), value: translate('Available') },
                        ],
                    }),
                },
            }),
        ]),
        group('disabled', 'Disabled', [row('disabled', { disabled: true })]),
    ]),
    'copy-text': widget('copy-text', 'Copyable text', 'Copies the value through a local clipboard adapter and shows feedback.', false, ({ group, row, message }) => [group('available', 'Available', [row(), row('long', { binding: read('$' + 'event-id_'.repeat(20)) })]), group('empty', 'Empty', [row('empty', { label: message('Empty text'), binding: read('') })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })]), group('failure', 'Failure', [row('rejected', { label: message('Copy failure example'), binding: read(rejectedClipboardSample) })])]),
    secret: widget('secret', 'Secret text', 'Masks the value until you choose to reveal it.', true, ({ group, row, message }) => [group('concealed', 'Concealed', [row()]), group('empty', 'Empty', [row('empty', { label: message('Empty secret') }, { empty: true })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    status: widget('status', 'Status', 'Pairs a semantic Badge with readable status text.', false, ({ group, row, message, translate }) => [
        group(
            'trailing',
            'Trailing badge',
            (
                [
                    ['neutral', 'Unknown', 'Mobile session'],
                    ['success', 'Available', 'Desktop session'],
                    ['error', 'Unavailable', 'Web session'],
                ] as const
            ).map(([tone, label, subject]) => row(tone, { label: message(subject), binding: { read: () => ({ label: translate(label), tone }) } })),
        ),
        group('inline', 'Inline badge', [row('warning', { label: message('New device'), badgePlacement: 'inline', binding: { read: () => ({ label: translate('Needs review'), tone: 'warning' }) } })]),
    ]),
    tag: widget('tag', 'Tag', 'Shows one or more semantic Tags in the Cell note or beside the label.', false, ({ group, row, message, translate }) => [
        group('trailing', 'Trailing', [row()]),
        group('inline', 'Inline', [
            row('label', {
                label: message('Tag beside the label'),
                placement: 'inline',
                binding: {
                    read: (): TagValue[] => [
                        { label: translate('Draft'), theme: 'default' },
                        { label: translate('Needs review'), theme: 'warning' },
                        { label: translate('Unavailable'), theme: 'danger' },
                        { label: translate('Available'), theme: 'success' },
                    ],
                },
            }),
        ]),
    ]),
    avatar: widget('avatar', 'Avatar', 'Compares leading and trailing images and fallback initials.', false, ({ group, row, message }) => [group('image', 'Image', [row('image', { binding: read(avatar) }), row('right', { label: message('Avatar on the right'), avatarPosition: 'right', binding: read(avatar), allowPreview: true }), row('icon', { label: message('Avatar with a leading icon'), icon: 'user', binding: read(avatar) })]), group('fallback', 'Fallback', [row(), row('broken', { label: message('Broken local avatar image'), binding: read({ src: 'data:image/png;base64,AAAA', fallback: 'B' }) })]), group('badge', 'Avatar badge', [row('overflow', { label: message('Overflow count'), binding: read(avatar), badge: { placement: 'avatar', count: 100, maxCount: 99 } }), row('one', { label: message('One notification'), binding: read(avatar), badge: { placement: 'avatar', count: 1 } }), row('max', { label: message('Maximum count'), binding: read(avatar), badge: { placement: 'avatar', count: 99 } }), row('zero', { label: message('Zero count'), badge: { placement: 'avatar', count: 0, showZero: true } })])]),
    text: widget('text', 'Text input', 'Edits text in a native Dialog. Confirm applies the draft and Cancel discards it.', true, (demo) => {
        const { group, row, message, translate } = demo
        const label = message('Nickname')
        const validate = (value: string) => !value.trim() ? translate('Enter a nickname') : Array.from(value.trim()).length > 32 ? translate('Use at most 32 characters for the nickname.') : undefined
        return [
            group('default', 'Default', [row('', { label })]),
            group('editor-description', 'With editor description', [row('with-editor-description', { label, editor: { description: message('Room members will see this nickname.'), validate } })]),
            group('empty', 'Empty', [row('empty', { label }, { empty: true })]),
            group('validation', 'Validation', [row('validation', { label, editor: { validate } })]),
            group('color-value', 'Hex color input', [row('color-value', {
                label: message('Hex color'),
                binding: bind('#0052d9'),
                editor: {
                    placeholder: '#0052d9',
                    description: message('Enter a six-digit hex color.'),
                    validate: (value) => hexColor.test(value) ? undefined : translate('Enter a six-digit hex color.'),
                },
            })]),
            group('disabled', 'Disabled', [row('disabled', { disabled: true })]),
            group('readonly', 'Read-only', [row('readonly', {}, { readonly: true })]),
            group('retry', 'Failure and retry', [row('retry', {
                label,
                description: message('The local save fails once. Confirm again to retry the same draft.'),
                editor: { description: message('Room members will see this nickname.'), validate },
            }, { write: editorRetry(demo, 'nickname') })]),
        ]
    }),
    textarea: widget('textarea', 'Textarea', 'Edits multiline text in a bottom sheet and shows its first nonempty line in the Cell.', true, (demo) => {
        const { group, row, message, translate } = demo
        const label = message('Room description')
        return [
            group('default', 'Unlimited length', [row('', { label, binding: bind(initialBio()) })]),
            group('empty', 'Empty', [row('empty', { label }, { empty: true })]),
            group('limit', 'Character limit', [row('limit', { label, editor: { maxLength: 200 } })]),
            group('retry', 'Failure and retry', [row('retry', {
                label,
                editor: { validate: (value) => value.trim() ? undefined : translate('Enter a room description') },
                description: message('The local save fails once. Confirm again to retry the same draft.'),
            }, { write: editorRetry(demo, 'bio') })]),
            group('disabled', 'Disabled', [row('disabled', { disabled: true })]),
            group('readonly', 'Read-only', [row('readonly', {}, { readonly: true })]),
        ]
    }),
    password: widget('password', 'Password', 'Starts masked and lets users reveal the draft when permitted.', true, ({ group, row, translate }) => [group('reveal', 'Reveal permitted', [row('', { binding: bind('demo-password'), editor: { allowReveal: true } })]), group('concealed', 'Reveal prohibited', [row('concealed', { binding: bind('demo-password'), editor: { allowReveal: false } })]), group('validation', 'Validation', [row('validation', { editor: { validate: (value) => (value.length < 6 ? translate('Enter at least six characters') : undefined) } })]), group('disabled', 'Disabled', [row('disabled', { binding: bind('demo-password'), editor: { allowReveal: true }, disabled: true })]), group('readonly', 'Read-only', [row('readonly', { binding: bind('demo-password', { readonly: true }), editor: { allowReveal: true } })])]),
    number: widget('number', 'Number input', 'Validates numbers before committing the Dialog draft.', true, ({ group, row, message }) => [group('default', 'Default', [row()]), group('empty', 'Empty', [row('empty', { label: message('Empty number') }, { empty: true })]), group('validation', 'Bounds', [row('bounded', { min: 6, max: 10, binding: bind<number | null>(8), editor: { description: message('Enter a number from 6 to 10.') } })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })]), group('readonly', 'Read-only', [row('readonly', {}, { readonly: true })])]),
    stepper: widget('stepper', 'Stepper', 'Changes a number with increment and decrement controls.', true, ({ group, row, message }) => [group('default', 'Default', [row()]), group('bounds', 'Boundary values', [row('minimum', { label: message('Minimum'), binding: bind(0) }), row('maximum', { label: message('Maximum'), binding: bind(10) })]), group('step', 'Step', [row('step', { step: 2, description: message('Each step changes the value by two.') })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    switch: widget('switch', 'Switch', 'Toggles a boolean value directly in the Cell.', true, ({ group, row, message, translate, lifetime }) => {
        const reminder = message('Message reminders')
        const preview = message('Notification previews')
        const pending = (value: boolean): WidgetBinding<boolean> => ({
            read: () => value,
            write(_next, signal) {
                const request = AbortSignal.any([signal, lifetime])
                return new Promise((_resolve, reject) => {
                    request.throwIfAborted()
                    request.addEventListener('abort', () => reject(request.reason), { once: true })
                })
            },
        })
        let attempts = 0
        const retry = bind(false)
        return [
            group('default', 'Basic switches', [row('', { label: reminder, binding: bind(true) }), row('off', { label: preview, binding: bind(false) })]),
            group('description', 'Switch with a description', [row('described', { label: message('Do not disturb at night'), description: message('Mute only during scheduled hours'), binding: bind(false) })]),
            group('pending', 'Loading switches', [row('pending', { label: reminder, binding: pending(true) }), row('pending-off', { label: preview, binding: pending(false) })]),
            group('disabled', 'Disabled', [row('disabled', { label: reminder, binding: bind(true), disabled: true, disabledReason: message('Managed by your administrator') }), row('disabled-off', { label: preview, binding: bind(false), disabled: true, disabledReason: message('Managed by your administrator') })]),
            group('readonly', 'Read-only', [row('readonly', { label: reminder, binding: bind(true, { readonly: true }) }), row('readonly-off', { label: preview, binding: bind(false, { readonly: true }) })]),
            group('retry', 'Save failure and retry', [
                row('retry', {
                    label: reminder,
                    description: message('The first save fails. Toggle again to retry.'),
                    binding: {
                        read: retry.read,
                        write(next, signal) {
                            if (attempts++ === 0) return { ok: false, error: translate('Example write failed') }
                            return retry.write!(next, signal)
                        },
                    },
                }),
            ]),
        ]
    }),
    checkbox: widget('checkbox', 'Checkbox', 'Toggles a boolean with a square Checkbox.', true, ({ group, row, message }) => [group('default', 'Default', [row('checked', { label: message('Notify other devices'), binding: bind(true) }), row('', { label: message('Include desktop sessions') })]), group('description', 'With description', [row('described', { label: message('Include mobile sessions'), description: message('Example description') })]), group('disabled', 'Disabled', [row('disabled', { binding: bind(true), disabled: true })]), group('readonly', 'Read-only', [row('readonly', {}, { readonly: true })])]),
    'radio-group': widget('radio-group', 'Radio group', 'Chooses one circular option. Confirm saves the choice and Cancel restores it.', true, ({ group, row, message }) => [group('default', 'Default', [row()]), group('empty', 'Unselected', [row('unselected', { label: message('No radio option selected'), binding: bind<Scalar>('') })]), group('colors', 'Limited colors', [row('colors', { label: message('Color presets'), options: colorChoices(message), binding: bind<Scalar>('#0052d9') })]), group('disabled', 'Disabled group', [row('disabled', { disabled: true })])]),
    'checkbox-group': widget('checkbox-group', 'Checkbox group', 'Stages multiple square Checkbox choices before confirmation.', true, ({ group, row, message }) => [group('default', 'Partial selection', [row()]), group('empty', 'Empty', [row('empty', {}, { empty: true })]), group('multiple', 'Multiple selection', [row('multiple', { label: message('Multiple choices'), binding: bind<Scalar[]>(['automatic', 'manual']) })]), group('disabled', 'Disabled group', [row('disabled', { disabled: true })])]),
    'action-sheet': widget('action-sheet', 'Action sheet', 'Selecting a sheet option commits its value immediately.', true, (demo) => [demo.group('default', 'Selection', [demo.row()]), demo.group('retry', 'Failure and retry', [demo.row('retry', { binding: requestBinding<Scalar>('automatic', demo, 'level', true) })]), demo.group('disabled', 'Disabled', [demo.row('disabled', { disabled: true })])]),
    picker: widget('picker', 'Wheel picker', 'Confirms a selection from one or more native wheel columns.', true, (demo) => {
        const { group, row, message, translate } = demo
        return [
        group('default', 'Single column', [row()]),
        group('empty', 'Empty', [row('empty', { label: message('No picker option selected') }, { empty: true })]),
        group('multiple', 'Multiple columns', [
            row('multiple', {
                label: message('Two columns'),
                columns: [
                    fixtureOptions(translate),
                    [
                        { id: 'low', value: 'low', label: message('Low') },
                        { id: 'high', value: 'high', label: message('High') },
                    ],
                ],
                binding: bind<Scalar[]>(['automatic', 'high']),
            }),
        ]),
        group('retry', 'Failure and retry', [row('retry', { binding: requestBinding<Scalar[]>(['automatic'], demo, 'interval', true) })]),
        group('disabled', 'Disabled', [row('disabled', { disabled: true })]),
        ]
    }),
    cascader: widget('cascader', 'Cascader', 'Chooses a path by browsing successive levels of options.', true, ({ group, row, message }) => [group('default', 'Selected path', [row('', { options: tree(message) })]), group('empty', 'Unselected', [row('empty', { options: tree(message) }, { empty: true })]), group('no-options', 'No choices available', [row('no-options', { options: [] }, { empty: true })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'tree-select': widget('tree-select', 'Tree select', 'Selects and confirms a node in a tree.', true, ({ group, row, message }) => [group('default', 'Selected path', [row('', { options: tree(message) })]), group('empty', 'Unselected', [row('empty', { options: tree(message) }, { empty: true })]), group('no-options', 'No choices available', [row('no-options', { options: [] }, { empty: true })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    segmented: widget('segmented', 'Segmented control', 'Selects one value directly within the row.', true, ({ group, row }) => [group('default', 'Default', [row()]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    slider: widget('slider', 'Slider', 'Shows the live value while dragging and commits on release.', true, (demo) => [
        demo.group('default', 'Default', [demo.row()]),
        demo.group('bounds', 'Boundary values', [demo.row('minimum', { ...bounds, label: demo.message('Minimum'), binding: bind(0) }), demo.row('maximum', { ...bounds, label: demo.message('Maximum'), binding: bind(100) })]),
        demo.group('step', 'Step', [demo.row('step', { ...bounds, step: 10 })]),
        demo.group('retry', 'Failure and retry', [demo.row('retry', { binding: requestBinding<number>(20, demo, 'volume', true) })]),
        demo.group('disabled', 'Disabled', [demo.row('disabled', { disabled: true })]),
    ]),
    'range-slider': widget('range-slider', 'Range slider', 'Moves either endpoint and shows their ordered values while dragging.', true, (demo) => [
        demo.group('default', 'Default', [demo.row()]),
        demo.group('bounds', 'Boundary values', [demo.row('bounds', { ...bounds, binding: bind<Range>([0, 100]) })]),
        demo.group('step', 'Step', [demo.row('step', { ...bounds, step: 10 })]),
        demo.group('retry', 'Failure and retry', [demo.row('retry', { binding: requestBinding<Range>([10, 90], demo, 'range', true) })]),
        demo.group('disabled', 'Disabled', [demo.row('disabled', { disabled: true })]),
    ]),
    rate: widget('rate', 'Rating', 'Displays the selected rating as stars in the Cell note area.', true, ({ group, row, message }) => [group('default', 'Default', [row()]), group('empty', 'Empty', [row('empty', { label: message('No stars'), binding: bind(0) })]), group('half', 'Half steps', [row('half', { label: message('Half-star rating'), allowHalf: true, binding: bind(2.5) })]), group('maximum', 'Maximum', [row('full', { label: message('Full rating'), binding: bind(5) })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'color-picker': widget('color-picker', 'Color picker', 'Chooses a custom color or a preset, then confirms the swatch.', true, ({ group, row }) => [group('custom', 'Custom color', [row('', { swatchColors: null, enableAlpha: true, format: 'HEX8' })]), group('presets', 'With system presets', [row('swatches')]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    calendar: widget('calendar', 'Calendar', 'Selects one day in the native Calendar.', true, ({ group, row, message }) => [group('default', 'Selected date', [row()]), group('across-years', 'Across years', [row('across-years', { switchMode: 'year-month', minDate: new Date(2025, 0, 1), maxDate: new Date(2027, 11, 31) })]), group('empty', 'Empty', [row('empty', { label: message('No date selected'), binding: bind('') })]), group('bounds', 'Date bounds', [row('bounds', calendarBounds)]), group('readonly', 'Read-only', [row('readonly', {}, { readonly: true })])]),
    'date-range': widget('date-range', 'Date range', 'Selects the start and end in one native Calendar.', true, ({ group, row, message }) => [group('default', 'Selected range', [row()]), group('empty', 'Empty', [row('empty', { label: message('No date range selected'), binding: bind<DateRange>({ start: '', end: '' }) })]), group('bounds', 'Date bounds', [row('bounds', calendarBounds)]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'date-picker': widget('date-picker', 'Date picker', 'Selects a date with a wheel picker.', true, ({ group, row }) => [group('default', 'Default', [row()]), group('bounds', 'Date bounds', [row('bounds', dateBounds)]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'time-picker': widget('time-picker', 'Time picker', 'Selects an hour and minute with a wheel picker.', true, ({ group, row }) => [group('default', 'Default', [row()]), group('bounds', 'Time bounds', [row('bounds', { start: '09:15', end: '11:45' })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'datetime-picker': widget('datetime-picker', 'Date and time picker', 'Confirms a date and time together.', true, ({ group, row }) => [group('default', 'Default', [row()]), group('bounds', 'Date and time bounds', [row('bounds', datetimeBounds)]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    duration: widget('duration', 'Duration', 'Chooses an amount and unit in a two-column wheel picker.', true, ({ group, row, message }) => [group('default', 'Units', [row()]), group('empty', 'Empty', [row('empty', { label: message('No duration selected') }, { empty: true })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'file-picker': widget('file-picker', 'File picker', 'Selects a local text file without uploading it.', true, ({ group, row }) => [group('default', 'Local selection', [row('', { accept: textFiles.accept })]), group('selected', 'Selected file', [row('selected', { accept: textFiles.accept, binding: bind<File | null>(sampleText()) })]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'file-upload': widget('file-upload', 'File upload', 'Chooses one file directly or stages several before confirmation.', true, (demo) => [demo.group('default', 'Empty', [demo.row()]), demo.group('selected', 'Selected file', [demo.row('selected', { ...textFiles, binding: bind([sampleText()]) }), demo.row('multiple', { ...textFiles, maxFiles: 3, label: demo.message('Multiple files') })]), demo.group('validation', 'Type and size', [demo.row('limits', { ...textFiles, description: demo.message('Choose a text file up to 1 KB.') })]), demo.group('retry', 'Failure and retry', [demo.row('retry', { ...textFiles, description: demo.message('The local save fails once. Choose the file again to retry.') }, { write: onceRejected(demo, 'Example upload failed') })])]),
    'image-upload': widget('image-upload', 'Image upload', 'Stages and previews local images with the native Upload control.', true, (demo) => [demo.group('default', 'Single image', [demo.row('', { ...imageFiles, maxFiles: 1 })]), demo.group('preview', 'Selected image', [demo.row('preview', { ...imageFiles, maxFiles: 1, binding: bind([sampleImage()]) })]), demo.group('multiple', 'Multiple images', [demo.row('multiple', { ...imageFiles, maxFiles: 2, description: demo.message('Choose up to two images, then preview or remove either one.') })]), demo.group('retry', 'Failure and retry', [demo.row('retry', { ...imageFiles, maxFiles: 2 }, { write: onceRejected(demo, 'Example upload failed') })])]),
    'avatar-upload': widget('avatar-upload', 'Avatar upload', 'Replaces an avatar from the system image chooser.', true, (demo) => {
        const { row, group, lifetime, message } = demo
        const example = (suffix: string, avatarPosition: 'left' | 'right', retry = false) => {
            const preview = ref<string>()
            const write = retry ? onceRejected(demo, 'Example upload failed') : undefined
            const clear = () => {
                if (preview.value) URL.revokeObjectURL(preview.value)
            }
            lifetime.addEventListener('abort', clear, { once: true })
            const binding: WidgetBinding<File | null> = {
                read: () => (preview.value ? selected : null),
                async write(file, signal) {
                    const result = await write?.(signal)
                    if (result && !result.ok) return result
                    signal.throwIfAborted()
                    lifetime.throwIfAborted()
                    clear()
                    selected = file
                    preview.value = file ? URL.createObjectURL(file) : undefined
                    return { ok: true }
                },
            }
            let selected: File | null = null
            return row(suffix, { ...imageFiles, avatarPosition, allowPreview: suffix === 'right', label: message(avatarPosition === 'right' ? 'Avatar on the right' : 'Avatar upload'), avatar: () => ({ src: preview.value, fallback: 'A' }), binding })
        }
        return [
            group('default', 'Default', [example('', 'left'), example('right', 'right')]),
            group('preview', 'Preview only', [row('preview-only', {
                label: message('Avatar preview'),
                avatar, allowPreview: true,
                binding: bind<File | null>(null, { readonly: true }),
            })]),
            group('retry', 'Failure and retry', [example('retry', 'left', true)]),
        ]
    }),
    navigation: widget('navigation', 'Navigation', 'Opens a local destination and returns using Back.', false, ({ row, group }) => [group('default', 'Destination', [row('', { target: controlLocation('control-result', 'navigation') })]), group('disabled', 'Disabled', [row('disabled', { disabled: true, target: controlLocation('control-result', 'navigation') })])]),
    'external-link': widget('external-link', 'External link', 'Sends an HTTP link to a local browser adapter.', false, ({ row, group, message, origin }) => {
        const destination = new URL('/setting/debug/widgets', origin).href
        return [group('default', 'Available', [row('', { url: destination + '#mock-captured' })]), group('disabled', 'Disabled', [row('disabled', { disabled: true, url: destination })]), group('failure', 'Adapter failure', [row('error', { label: message('Rejected external link'), url: destination + '#mock-rejected' })])]
    }),
    action: widget('action', 'Action', 'Runs a local command and shows operation feedback.', true, (demo) => {
        const run = onceRejected(demo, 'Example action failed')
        demo.actions['retry-action'] = { execute: ({ signal }) => run(signal) }
        return [demo.group('default', 'Available', [demo.row(), demo.row('labeled', { label: demo.message('Labeled action'), actionLabel: demo.message('Run') })]), demo.group('disabled', 'Disabled', [demo.row('disabled', { disabled: true })]), demo.group('retry', 'Failure and retry', [demo.row('retry', { actionId: 'retry-action' })])]
    }),
    'action-menu': widget('action-menu', 'Action menu', 'Runs commands from a native ActionSheet.', true, (demo) => [demo.group('default', 'Commands', [demo.row('', { actions: swipeOptions(demo, 'action-menu', 'default').actions })]), demo.group('disabled', 'Disabled command', [demo.row('disabled-option', { actions: swipeOptions(demo, 'action-menu', 'disabled', true).actions })])]),
    'confirm-action': widget('confirm-action', 'Confirmation action', 'Asks for confirmation before running the local command.', true, ({ group, row }) => [group('default', 'Confirmation', [row()]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    'danger-action': widget('danger-action', 'Destructive action', 'Uses a destructive-styled Dialog for confirmation.', true, ({ group, row }) => [group('default', 'Destructive confirmation', [row()]), group('disabled', 'Disabled', [row('disabled', { disabled: true })])]),
    download: widget('download', 'Download', 'Demonstrates an abortable local download adapter.', true, (demo) => {
        const run = onceRejected(demo, 'Example download failed')
        demo.actions['retry-download'] = { execute: ({ signal }) => run(signal) }
        return [demo.group('default', 'Available', [demo.row()]), demo.group('unavailable', 'Unavailable', [demo.row('unavailable', { actionId: mockAction(demo, 'unavailable-download', false) })]), demo.group('retry', 'Failure and retry', [demo.row('retry', { actionId: 'retry-download' })])]
    }),
    share: widget('share', 'Share', 'Invokes a local share adapter when sharing is available.', false, (demo) => [demo.group('default', 'Available', [demo.row()]), demo.group('unavailable', 'Unavailable', [demo.row('unavailable', { actionId: mockAction(demo, 'unavailable-share', false) })])]),
    'swipe-navigation': widget('swipe-navigation', 'Swipe navigation', 'Opens a link or reveals row commands on swipe.', true, (demo) => [demo.group('default', 'Swipe actions', [demo.row('', { ...swipeOptions(demo, 'swipe-navigation', 'default'), target: controlLocation('control-result', 'swipe-navigation') })]), demo.group('disabled', 'Disabled command', [demo.row('disabled-option', { ...swipeOptions(demo, 'swipe-navigation', 'disabled', true), target: controlLocation('control-result', 'swipe-navigation') })])]),
    'swipe-avatar': widget('swipe-avatar', 'Swipe avatar', 'Combines an avatar link and swipe commands.', true, (demo) => [demo.group('default', 'Leading avatar', [demo.row('', { ...swipeOptions(demo, 'swipe-avatar', 'default'), avatar, target: controlLocation('control-result', 'swipe-avatar') })]), demo.group('trailing', 'Trailing avatar', [demo.row('right', { ...swipeOptions(demo, 'swipe-avatar', 'right', true), avatarPosition: 'right', target: controlLocation('control-result', 'swipe-avatar') })])]),
    'swipe-status': widget('swipe-status', 'Swipe status', 'Pairs a semantic status with swipe commands.', true, (demo) => [
        demo.group(
            'default',
            'Status tones',
            (
                [
                    ['neutral', 'Unknown', 'Mobile invitation'],
                    ['success', 'Available', 'Desktop invitation'],
                    ['warning', 'Needs review', 'Team invitation'],
                    ['error', 'Unavailable', 'Guest invitation'],
                ] as const
            ).map(([tone, label, subject]) =>
                demo.row(tone === 'success' ? '' : tone, {
                    ...swipeOptions(demo, 'swipe-status', tone),
                    label: demo.message(subject),
                    binding: { read: () => ({ label: demo.translate(label), tone }) },
                }),
            ),
        ),
        demo.group('disabled', 'Disabled command', [demo.row('disabled-option', { ...swipeOptions(demo, 'swipe-status', 'disabled', true), binding: { read: () => ({ label: demo.translate('Needs review'), tone: 'warning' }) } })]),
    ]),
    'swipe-action': widget('swipe-action', 'Swipe action', 'Opens a read-only record and reveals auxiliary commands on swipe.', true, (demo) => {
        const actionId = 'browse-sync-record'
        demo.actions[actionId] = {
            async execute({ signal }) {
                signal.throwIfAborted()
                await demo.navigate?.(controlLocation('control-result', 'swipe-action'))
                return { ok: true }
            },
        }
        const record = { label: demo.message('Sync record'), description: demo.message('Read-only device activity'), actionId }
        return [
            demo.group('default', 'Swipe actions', [demo.row('', { ...record, ...swipeOptions(demo, 'swipe-action', 'default') })]),
            demo.group('disabled', 'Disabled command', [demo.row('disabled-option', { ...record, ...swipeOptions(demo, 'swipe-action', 'disabled', true) })]),
        ]
    }),
    'form-dialog': widget('form-dialog', 'Form dialog', 'Opens a compact Form and validates its draft on confirmation.', true, (demo) => [demo.group('default', 'Validation and submit', [demo.row('', { form: formExample('form-dialog', demo) })]), demo.group('disabled', 'Disabled', [demo.row('disabled', { form: formExample('form-dialog', demo), disabled: true })]), demo.group('retry', 'Failure and retry', [demo.row('retry', { form: formExample('form-dialog', demo, true) })])]),
    'form-page': widget('form-page', 'Form page', 'Opens a separate Form with its own draft and save action.', false, (demo) => [demo.group('default', 'Edit and submit', [demo.row('', { form: formExample('form-page', demo), target: controlLocation('control-form', 'form-page') })]), demo.group('disabled', 'Disabled', [demo.row('disabled', { form: formExample('form-page', demo), target: controlLocation('control-form', 'form-page'), disabled: true })])]),
    'swipe-form-page': widget('swipe-form-page', 'Swipe form page', 'Opens the management page for a browsable member record.', true, (demo) => [demo.group('default', 'Member record', [demo.row('', { label: demo.message('Member details'), ...swipeOptions(demo, 'swipe-form-page', 'default'), form: formExample('swipe-form-page', demo), target: controlLocation('control-form', 'swipe-form-page') })]), demo.group('disabled', 'Disabled command', [demo.row('disabled-option', { ...swipeOptions(demo, 'swipe-form-page', 'disabled', true), form: formExample('swipe-form-page', demo), target: controlLocation('control-form', 'swipe-form-page') })])]),
} satisfies { [K in WidgetKind]: Showcase<K> }

type FieldExample<K extends FormFieldKind> = {
    id: string
    title: string
    value?: FormFieldValues[K]
    field?: Partial<Omit<FormFieldConfig<K>, 'kind' | 'name'>>
    submit?: PageAction
}

function field<K extends FormFieldKind>(kind: K, title: string, description: string, examples: (context: ShowcaseContext) => readonly FieldExample<K>[]): Showcase<K> {
    return {
        kind,
        title,
        description,
        mutable: kind !== 'readonly',
        blocks: (context) =>
            examples(context).map((example) => {
                const id = 'field-' + kind + '-' + example.id
                const initial = createFormFieldFixture(kind, context.translate)
                const submitActionId = id + '-submit'
                context.actions[submitActionId] = example.submit ?? { kind: 'form', execute: () => ({ ok: true }) }
                const config = Object.assign({}, initial.field, example.field)
                const form: FormConfig = {
                    id: id + '-form',
                    title: context.message(example.title),
                    fields: [config],
                    initial: { [config.name]: example.value === undefined ? initial.value : example.value },
                    submitActionId,
                }
                return {
                    kind: 'form',
                    id,
                    title: context.message(example.title),
                    form,
                    submitLabel: example.submit ? context.message('Save') : false,
                }
            }),
    }
}

const ordinary = { id: 'default', title: 'Default' }
const disabled = { id: 'disabled', title: 'Disabled', field: { disabled: true } }
const readonly = { id: 'readonly', title: 'Read-only', field: { readonly: true } }
const required = (message: string) => [{ required: true, message }]

export const fieldShowcases = {
    text: field('text', 'Text input', 'Edits a Form draft and validates it on save.', ({ message, translate }) => [
        ordinary,
        { id: 'validation', title: 'Required value', value: '', field: { rules: required(translate('Enter a name')), maxLength: 16 } },
        { id: 'color-value', title: 'Hex color input', value: '#0052d9', field: {
            label: message('Hex color'),
            placeholder: '#0052d9',
            rules: [{ pattern: hexColor, message: translate('Enter a six-digit hex color.') }],
        } },
        disabled, readonly,
    ]),
    textarea: field('textarea', 'Textarea', 'Applies the bottom sheet draft to the Form before saving.', (demo) => {
        const submit = editorRetry(demo, 'room-profile')
        return [
            ordinary,
            { id: 'empty', title: 'Empty', value: '' },
            { id: 'length', title: 'Character limit', field: { maxLength: 200, rules: required(demo.translate('Enter some notes')) } },
            {
                id: 'retry', title: 'Failure and retry', value: initialBio(), field: { label: demo.message('Room description') },
                submit: { kind: 'form', execute: (draft, { signal }) => submit(signal, Object.values(draft)[0]) },
            },
            disabled,
            readonly,
        ]
    }),
    password: field('password', 'Password', 'Edits a masked Form draft with optional permission to reveal it.', ({ translate }) => [
        { id: 'reveal', title: 'Reveal permitted', value: 'demo-password', field: { allowReveal: true } },
        { id: 'concealed', title: 'Reveal prohibited', value: 'demo-password', field: { allowReveal: false } },
        { id: 'validation', title: 'Required value', value: '', field: { rules: required(translate('Enter a password')) } },
        { ...disabled, value: 'demo-password', field: { disabled: true, allowReveal: true } },
        { ...readonly, value: 'demo-password', field: { readonly: true, allowReveal: true } },
    ]),
    number: field('number', 'Number input', 'Validates the numeric Form value before saving.', () => [ordinary, { id: 'empty', title: 'Empty', value: null }, { id: 'bounds', title: 'Bounds', value: 8, field: { min: 6, max: 10 } }, disabled, readonly]),
    stepper: field('stepper', 'Stepper', 'Changes the numeric Form draft in fixed increments.', () => [ordinary, { id: 'bounds', title: 'Boundary values', value: 0, field: { min: 0, max: 10, step: 2 } }, disabled]),
    switch: field('switch', 'Switch', 'Toggles a boolean in the local Form draft.', () => [ordinary, { id: 'off', title: 'Off', value: false }, disabled, readonly]),
    checkbox: field('checkbox', 'Checkbox', 'Adds or removes a boolean choice from the Form draft.', () => [ordinary, { id: 'checked', title: 'Notify other devices', value: true }, disabled, readonly]),
    'radio-group': field('radio-group', 'Radio group', 'Selects one option in the Form draft.', ({ message }) => [ordinary, { id: 'empty', title: 'Unselected', value: '' }, { id: 'colors', title: 'Limited colors', value: '#0052d9', field: { options: colorChoices(message) } }, disabled]),
    'checkbox-group': field('checkbox-group', 'Checkbox group', 'Selects multiple options in the Form draft.', () => [ordinary, { id: 'empty', title: 'Empty', value: [] }, { id: 'multiple', title: 'Multiple selection', value: ['automatic', 'manual'] }, disabled]),
    picker: field('picker', 'Wheel picker', 'Confirms wheel selections into the Form draft.', ({ translate, message }) => [
        ordinary,
        { id: 'empty', title: 'Empty', value: [] },
        {
            id: 'columns',
            title: 'Multiple columns',
            value: ['automatic', 'high'],
            field: {
                columns: [
                    fixtureOptions(translate),
                    [
                        { id: 'low', label: message('Low'), value: 'low' },
                        { id: 'high', label: message('High'), value: 'high' },
                    ],
                ],
            },
        },
        disabled,
    ]),
    cascader: field('cascader', 'Cascader', 'Confirms a hierarchical selection into the Form draft.', ({ message }) => [{ ...ordinary, field: { options: tree(message) } }, { id: 'empty', title: 'Empty', value: [], field: { options: tree(message) } }, { id: 'no-options', title: 'No choices available', value: [], field: { options: [] } }, disabled]),
    'tree-select': field('tree-select', 'Tree select', 'Confirms a selected tree node into the Form draft.', ({ message }) => [{ ...ordinary, field: { options: tree(message) } }, { id: 'empty', title: 'Empty', value: [], field: { options: tree(message) } }, { id: 'no-options', title: 'No choices available', value: [], field: { options: [] } }, disabled]),
    calendar: field('calendar', 'Calendar', 'Confirms a single date into the Form draft.', () => [ordinary, { id: 'empty', title: 'Empty', value: '' }, { id: 'bounds', title: 'Date bounds', field: calendarBounds }, disabled]),
    'date-range': field('date-range', 'Date range', 'Confirms both range endpoints into the Form draft.', () => [ordinary, { id: 'empty', title: 'Empty', value: { start: '', end: '' } }, { id: 'bounds', title: 'Date bounds', field: calendarBounds }, disabled]),
    'date-picker': field('date-picker', 'Date picker', 'Stages a wheel-selected date before Form submission.', () => [ordinary, { id: 'bounds', title: 'Date bounds', field: dateBounds }, disabled]),
    'time-picker': field('time-picker', 'Time picker', 'Stages a wheel-selected time before Form submission.', () => [ordinary, { id: 'bounds', title: 'Time bounds', field: { start: '09:15', end: '11:45' } }, disabled]),
    'datetime-picker': field('datetime-picker', 'Date and time picker', 'Stages a date and time together before Form submission.', () => [ordinary, { id: 'bounds', title: 'Date and time bounds', field: datetimeBounds }, disabled]),
    'color-picker': field('color-picker', 'Color picker', 'Confirms a color into the Form draft.', () => [{ id: 'custom', title: 'Custom color', field: { swatchColors: null } }, { id: 'presets', title: 'With system presets' }, disabled]),
    slider: field('slider', 'Slider', 'Shows a live preview and updates the Form draft on release.', () => [ordinary, { id: 'min', title: 'Minimum', value: 0, field: bounds }, { id: 'max', title: 'Maximum', value: 100, field: bounds }, { id: 'step', title: 'Step', field: { ...bounds, step: 10 } }, disabled]),
    'range-slider': field('range-slider', 'Range slider', 'Keeps ordered endpoints in the Form draft.', () => [ordinary, { id: 'bounds', title: 'Boundary values', value: [0, 100], field: bounds }, { id: 'step', title: 'Step', field: { ...bounds, step: 10 } }, disabled]),
    rate: field('rate', 'Rating', 'Stages a star rating in the Form draft.', () => [ordinary, { id: 'empty', title: 'Empty', value: 0 }, { id: 'half', title: 'Half steps', value: 2.5, field: { allowHalf: true } }, { id: 'max', title: 'Maximum', value: 5 }, disabled]),
    segmented: field('segmented', 'Segmented control', 'Selects one segment in the Form draft.', () => [ordinary, disabled]),
    upload: field('upload', 'Upload', 'Stages local files in the Form draft and validates selection limits.', () => [{ id: 'default', title: 'Empty', field: { maxFiles: 1 } }, { id: 'selected', title: 'Selected file', value: [sampleText()], field: { ...textFiles, maxFiles: 1 } }, { id: 'limits', title: 'Type, size and count', field: { ...textFiles, maxFiles: 2 } }, disabled]),
    readonly: field('readonly', 'Read-only text', 'Displays a Form value without an editing control.', () => [ordinary, { id: 'empty', title: 'Empty', value: '' }]),
} satisfies { [K in FormFieldKind]: Showcase<K> }

export function controlDestination(section: string, kind: WidgetKind, context: ShowcaseContext, disabledCommand: boolean) {
    if (section === 'control-form' && (kind === 'form-page' || kind === 'swipe-form-page')) {
        const form = formExample(kind, context)
        return { title: form.title, action: { kind: 'text' as const, label: context.message('Save'), actionId: form.submitActionId }, blocks: [{ kind: 'form', id: 'form', form }] satisfies ListBlock[] }
    }
    if (section === 'control-actions') {
        const { actions } = swipeOptions(context, kind, 'keyboard', disabledCommand)
        const widgets: WidgetConfig<'action' | 'danger-action'>[] = actions.map(({ label, actionId, confirmation, disabled }) => (confirmation ? { id: actionId, kind: 'danger-action', label, actionId, confirmation, disabled } : { id: actionId, kind: 'action', label, actionId, disabled }))
        return { title: context.message('Actions without swiping'), blocks: [{ id: 'actions', kind: 'group', title: context.message('Actions'), widgets }] satisfies ListBlock[] }
    }
    if (kind === 'swipe-action') {
        return {
            title: context.message('Sync record'),
            blocks: [{
                kind: 'group',
                id: 'sync-record',
                title: context.message('Device activity'),
                widgets: [{ id: 'sync-device', kind: 'readonly', label: context.message('Last sync'), binding: { read: () => '09:30' } }],
            }] satisfies ListBlock[],
        }
    }
    return {
        title: context.message('Destination'),
        blocks: [{ kind: 'group', id: 'navigation-result', title: context.message('Result'), widgets: [{ id: 'navigation-complete', kind: 'readonly', label: context.message('Result'), binding: { read: context.message('Navigation completed') } }] }] satisfies ListBlock[],
    }
}
