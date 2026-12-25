import { shallowRef } from 'vue'
import { createFormFixture, fixtureOptions, fixtureTree } from '@/cdp'
import type { AvatarValue, CollapseValue, DateRange, FixtureTranslate, Range, Scalar, StatusValue, TagValue, WidgetBinding, WidgetConfig, WidgetKind } from '@/cdp'

const date = '2026-12-11'
const december = { minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31) }
const target = { name: 'widget-gallery' }
const confirmationText = { title: 'Confirm example action', message: 'This changes only the example.' }
const menuOption = { actionId: 'fixture-action', label: 'Run example action' }

function readonly<T>(value: T) {
    return { read: () => value }
}

const config = <K extends WidgetKind>(id: string, kind: K, label: string | (() => string)) => ({ id, kind, label })

export interface FixtureBehavior {
    write?: (signal: AbortSignal, value: unknown) => Promise<{ ok: true } | { ok: false; error: string }>
    disabled?: boolean
    readonly?: boolean
    empty?: boolean
    translate?: FixtureTranslate
}

export function widgetFixtures(behavior: FixtureBehavior = {}) {
    const translate = behavior.translate ?? ((text: string) => text)
    const label = (text: string) => (behavior.translate ? () => translate(text) : text)
    const options = fixtureOptions(translate)
    const tree = fixtureTree(translate)
    const confirmation = { title: label(confirmationText.title), message: label(confirmationText.message) }
    const menu = [{ ...menuOption, label: label(menuOption.label) }]
    const swipe = { actions: menu, equivalent: target }
    function editable<T>(initial: T | (() => T), empty?: T): WidgetBinding<T> {
        const value = shallowRef<T>()
        const readInitial = () => (typeof initial === 'function' ? (initial as () => T)() : initial)
        return {
            read: () => (value.value !== undefined ? value.value : behavior.empty && empty !== undefined ? empty : readInitial()),
            available: !behavior.disabled,
            readonly: behavior.readonly,
            write: async (next, signal) => {
                const status = await behavior.write?.(signal, next)
                if (status && !status.ok) return status
                if (signal.aborted) return { ok: false, error: translate('Canceled') }
                value.value = next
                return { ok: true }
            },
        }
    }

    return {
        readonly: (id) => ({ ...config(id, 'readonly', label('Read only')), binding: { read: () => translate('Visible value') } }),
        'readonly-multiline': (id) => ({ ...config(id, 'readonly-multiline', label('Multiline')), binding: { read: () => translate('First line') + '\n' + translate('Second line') } }),
        'readonly-collapse': (id) => ({ ...config(id, 'readonly-collapse', label('Expand detail')), binding: { read: (): CollapseValue => ({ text: translate('A read-only detail') }) } }),
        'copy-text': (id) => ({ ...config(id, 'copy-text', label('Copy example')), binding: { read: () => translate('Example text') } }),
        secret: (id) => ({ ...config(id, 'secret', label('Example secret')), binding: readonly(behavior.empty ? '' : 'demo-only') }),
        status: (id) => ({ ...config(id, 'status', label('Status')), binding: { read: (): StatusValue => ({ label: translate('Available'), tone: 'success' }) } }),
        tag: (id) => ({ ...config(id, 'tag', label('Tag')), binding: { read: (): TagValue => ({ label: translate('Example'), theme: 'primary' }) } }),
        avatar: (id) => ({ ...config(id, 'avatar', label('Avatar')), binding: readonly<AvatarValue>({ fallback: 'A' }) }),
        text: (id) => ({ ...config(id, 'text', label('Text')), binding: editable(() => translate('Example'), '') }),
        textarea: (id) => ({ ...config(id, 'textarea', label('Textarea')), binding: editable(() => translate('First line') + '\n' + translate('Second line'), '') }),
        password: (id) => ({ ...config(id, 'password', label('Password')), binding: editable('') }),
        number: (id) => ({ ...config(id, 'number', label('Number')), binding: editable<number | null>(5, null), min: 0 }),
        stepper: (id) => ({ ...config(id, 'stepper', label('Stepper')), binding: editable(2), min: 0, max: 10 }),
        switch: (id) => ({ ...config(id, 'switch', label('Switch')), binding: editable(true) }),
        checkbox: (id) => ({ ...config(id, 'checkbox', label('Checkbox')), binding: editable(false) }),
        'radio-group': (id) => ({ ...config(id, 'radio-group', label('Radio group')), options, binding: editable<Scalar>('automatic') }),
        'checkbox-group': (id) => ({ ...config(id, 'checkbox-group', label('Checkbox group')), options, binding: editable<Scalar[]>(['manual'], []) }),
        'action-sheet': (id) => ({ ...config(id, 'action-sheet', label('Action sheet')), options, binding: editable<Scalar>('automatic') }),
        picker: (id) => ({ ...config(id, 'picker', label('Picker')), columns: [options], binding: editable<Scalar[]>(['automatic'], []) }),
        cascader: (id) => ({ ...config(id, 'cascader', label('Cascader')), options: tree, binding: editable<Scalar[]>(['team', 'design'], []) }),
        'tree-select': (id) => ({ ...config(id, 'tree-select', label('Tree select')), options: tree, binding: editable<Scalar[]>(['team', 'design'], []) }),
        segmented: (id) => ({ ...config(id, 'segmented', label('Segmented')), options, binding: editable<Scalar>('manual') }),
        slider: (id) => ({ ...config(id, 'slider', label('Slider')), binding: editable(40) }),
        'range-slider': (id) => ({ ...config(id, 'range-slider', label('Range slider')), binding: editable<Range>([20, 60]) }),
        rate: (id) => ({ ...config(id, 'rate', label('Rating')), binding: editable(3) }),
        'color-picker': (id) => ({ ...config(id, 'color-picker', label('Color')), binding: editable('#0052d9') }),
        calendar: (id) => ({ ...config(id, 'calendar', label('Calendar')), ...december, binding: editable(date) }),
        'date-range': (id) => ({ ...config(id, 'date-range', label('Date range')), ...december, binding: editable<DateRange>({ start: date, end: '2026-12-16' }) }),
        'date-picker': (id) => ({ ...config(id, 'date-picker', label('Date picker')), binding: editable(date) }),
        'time-picker': (id) => ({ ...config(id, 'time-picker', label('Time picker')), binding: editable('10:30') }),
        'datetime-picker': (id) => ({ ...config(id, 'datetime-picker', label('Date and time')), binding: editable(date + ' 10:30') }),
        duration: (id) => ({
            ...config(id, 'duration', label('Duration')),
            amounts: [1, 5, 10],
            units: [
                { id: 'seconds', label: label('Seconds'), milliseconds: 1000 },
                { id: 'minutes', label: label('Minutes'), milliseconds: 60000 },
            ],
            binding: editable<number | null>(5000, null),
        }),
        'file-picker': (id) => ({ ...config(id, 'file-picker', label('Choose a local file')), binding: editable<File | null>(null) }),
        'file-upload': (id) => ({ ...config(id, 'file-upload', label('File upload')), binding: editable<File[]>([]) }),
        'image-upload': (id) => ({ ...config(id, 'image-upload', label('Image upload')), binding: editable<File[]>([]), accept: 'image/*' }),
        'avatar-upload': (id) => ({ ...config(id, 'avatar-upload', label('Avatar upload')), avatar: { fallback: 'A' }, binding: editable<File | null>(null) }),
        navigation: (id) => ({ ...config(id, 'navigation', label('Navigation')), target }),
        'external-link': (id) => ({ ...config(id, 'external-link', label('External link')), url: 'https://example.com/' }),
        action: (id) => ({ ...config(id, 'action', label('Action')), actionId: 'fixture-action' }),
        'action-menu': (id) => ({ ...config(id, 'action-menu', label('Action menu')), actions: menu }),
        'confirm-action': (id) => ({ ...config(id, 'confirm-action', label('Confirm action')), actionId: 'fixture-action', confirmation }),
        'danger-action': (id) => ({ ...config(id, 'danger-action', label('Danger action')), actionId: 'fixture-action', confirmation }),
        download: (id) => ({ ...config(id, 'download', label('Download')), actionId: 'fixture-action' }),
        share: (id) => ({ ...config(id, 'share', label('Share')), actionId: 'fixture-action', unavailableReason: label('Sharing is unavailable') }),
        'swipe-navigation': (id) => ({ ...config(id, 'swipe-navigation', label('Swipe navigation')), target, ...swipe }),
        'swipe-avatar': (id) => ({ ...config(id, 'swipe-avatar', label('Swipe avatar')), avatar: { fallback: 'A' }, target, ...swipe }),
        'swipe-status': (id) => ({ ...config(id, 'swipe-status', label('Swipe status')), binding: { read: (): StatusValue => ({ label: translate('Available'), tone: 'success' }) }, ...swipe }),
        'swipe-action': (id) => ({ ...config(id, 'swipe-action', label('Swipe action')), actionId: 'fixture-action', ...swipe }),
        'form-dialog': (id) => ({ ...config(id, 'form-dialog', label('Form dialog')), form: createFormFixture(id + '-form', true, behavior.translate) }),
        'form-page': (id) => ({ ...config(id, 'form-page', label('Form page')), target, form: createFormFixture(id + '-form', false, behavior.translate) }),
        'swipe-form-page': (id) => ({ ...config(id, 'swipe-form-page', label('Swipe form page')), target, form: createFormFixture(id + '-form', false, behavior.translate), ...swipe }),
    } satisfies { [K in WidgetKind]: (id: string) => WidgetConfig<K> }
}

export const widgetFixtureId = (kind: WidgetKind) => 'cdp-' + kind

export function widgetFixture<K extends WidgetKind>(kind: K, id = widgetFixtureId(kind), behavior?: FixtureBehavior): WidgetConfig<K> {
    const fixtures: { [Key in WidgetKind]: (id: string) => WidgetConfig<Key> } = widgetFixtures(behavior)
    return fixtures[kind](id)
}
