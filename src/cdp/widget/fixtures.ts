import { shallowRef } from 'vue'
import { createFormFixture, sampleOptions, sampleTree } from '../form/fixtures'
import type { DateRange, Range, Scalar, WidgetBinding } from '../core/values'
import type { AvatarValue, CollapseValue, StatusValue, TagValue, WidgetConfig, WidgetKind } from './types'

const date = '2026-12-11'
const december = { minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31) }
const target = { name: 'widget-gallery' }
const confirmation = { title: 'Confirm example action', message: 'This changes only the example.' }
const menu = [{ actionId: 'fixture-action', label: 'Run example action' }]
const swipe = { actions: menu, equivalent: target }

function readonly<T>(value: T) {
    return { read: () => value }
}

const config = <K extends WidgetKind>(id: string, kind: K, label: string) => ({ id, kind, label })

export interface FixtureBehavior {
    write?: (signal: AbortSignal) => Promise<{ ok: true } | { ok: false; error: string }>
    disabled?: boolean
    readonly?: boolean
    empty?: boolean
}

export function widgetFixtures(behavior: FixtureBehavior = {}) {
    function editable<T>(initial: T, empty?: T): WidgetBinding<T> {
        const value = shallowRef<T>(behavior.empty && empty !== undefined ? empty : initial)
        return {
            read: () => value.value,
            available: !behavior.disabled,
            readonly: behavior.readonly,
            write: async (next, signal) => {
                const status = await behavior.write?.(signal)
                if (status && !status.ok) return status
                if (signal.aborted) return { ok: false, error: 'Canceled' }
                value.value = next
                return { ok: true }
            },
        }
    }

    return {
        readonly: (id) => ({ ...config(id, 'readonly', 'Read only'), binding: readonly('Visible value') }),
        'readonly-multiline': (id) => ({ ...config(id, 'readonly-multiline', 'Multiline'), binding: readonly('First line\nSecond line') }),
        'readonly-collapse': (id) => ({ ...config(id, 'readonly-collapse', 'Expand detail'), binding: readonly<CollapseValue>({ text: 'A read-only detail' }) }),
        'copy-text': (id) => ({ ...config(id, 'copy-text', 'Copy example'), binding: readonly('Example text') }),
        secret: (id) => ({ ...config(id, 'secret', 'Example secret'), binding: readonly('demo-only') }),
        status: (id) => ({ ...config(id, 'status', 'Status'), binding: readonly<StatusValue>({ label: 'Available', tone: 'success' }) }),
        tag: (id) => ({ ...config(id, 'tag', 'Tag'), binding: readonly<TagValue>({ label: 'Example', theme: 'primary' }) }),
        avatar: (id) => ({ ...config(id, 'avatar', 'Avatar'), binding: readonly<AvatarValue>({ fallback: 'A' }) }),
        text: (id) => ({ ...config(id, 'text', 'Text'), binding: editable('Example', '') }),
        textarea: (id) => ({ ...config(id, 'textarea', 'Textarea'), binding: editable('First line\nSecond line', '') }),
        password: (id) => ({ ...config(id, 'password', 'Password'), binding: editable('') }),
        number: (id) => ({ ...config(id, 'number', 'Number'), binding: editable<number | null>(5, null), min: 0 }),
        stepper: (id) => ({ ...config(id, 'stepper', 'Stepper'), binding: editable(2), min: 0, max: 10 }),
        switch: (id) => ({ ...config(id, 'switch', 'Switch'), binding: editable(true) }),
        checkbox: (id) => ({ ...config(id, 'checkbox', 'Checkbox'), binding: editable(false) }),
        'radio-group': (id) => ({ ...config(id, 'radio-group', 'Radio group'), options: sampleOptions, binding: editable<Scalar>('automatic') }),
        'checkbox-group': (id) => ({ ...config(id, 'checkbox-group', 'Checkbox group'), options: sampleOptions, binding: editable<Scalar[]>(['manual'], []) }),
        'action-sheet': (id) => ({ ...config(id, 'action-sheet', 'Action sheet'), options: sampleOptions, binding: editable<Scalar>('automatic') }),
        picker: (id) => ({ ...config(id, 'picker', 'Picker'), columns: [sampleOptions], binding: editable<Scalar[]>(['automatic'], []) }),
        cascader: (id) => ({ ...config(id, 'cascader', 'Cascader'), options: sampleTree, binding: editable<Scalar[]>(['team', 'design'], []) }),
        'tree-select': (id) => ({ ...config(id, 'tree-select', 'Tree select'), options: sampleTree, binding: editable<Scalar[]>(['team', 'design'], []) }),
        segmented: (id) => ({ ...config(id, 'segmented', 'Segmented'), options: sampleOptions, binding: editable<Scalar>('manual') }),
        slider: (id) => ({ ...config(id, 'slider', 'Slider'), binding: editable(40) }),
        'range-slider': (id) => ({ ...config(id, 'range-slider', 'Range slider'), binding: editable<Range>([20, 60]) }),
        rate: (id) => ({ ...config(id, 'rate', 'Rating'), binding: editable(3) }),
        'color-picker': (id) => ({ ...config(id, 'color-picker', 'Color'), binding: editable('#0052d9') }),
        calendar: (id) => ({ ...config(id, 'calendar', 'Calendar'), ...december, binding: editable(date) }),
        'date-range': (id) => ({ ...config(id, 'date-range', 'Date range'), ...december, binding: editable<DateRange>({ start: date, end: '2026-12-16' }) }),
        'date-picker': (id) => ({ ...config(id, 'date-picker', 'Date picker'), binding: editable(date) }),
        'time-picker': (id) => ({ ...config(id, 'time-picker', 'Time picker'), binding: editable('10:30') }),
        'datetime-picker': (id) => ({ ...config(id, 'datetime-picker', 'Date and time'), binding: editable(date + ' 10:30') }),
        duration: (id) => ({
            ...config(id, 'duration', 'Duration'),
            amounts: [1, 5, 10],
            units: [
                { id: 'seconds', label: 'Seconds', milliseconds: 1000 },
                { id: 'minutes', label: 'Minutes', milliseconds: 60000 },
            ],
            binding: editable<number | null>(5000, null),
        }),
        'file-picker': (id) => ({ ...config(id, 'file-picker', 'Choose a local file'), binding: editable<File | null>(null) }),
        'file-upload': (id) => ({ ...config(id, 'file-upload', 'File upload'), binding: editable<File[]>([]) }),
        'image-upload': (id) => ({ ...config(id, 'image-upload', 'Image upload'), binding: editable<File[]>([]), accept: 'image/*' }),
        'avatar-upload': (id) => ({ ...config(id, 'avatar-upload', 'Avatar upload'), avatar: { fallback: 'A' }, binding: editable<File | null>(null) }),
        navigation: (id) => ({ ...config(id, 'navigation', 'Navigation'), target }),
        'external-link': (id) => ({ ...config(id, 'external-link', 'External link'), url: 'https://example.com/' }),
        action: (id) => ({ ...config(id, 'action', 'Action'), actionId: 'fixture-action' }),
        'action-menu': (id) => ({ ...config(id, 'action-menu', 'Action menu'), actions: menu }),
        'confirm-action': (id) => ({ ...config(id, 'confirm-action', 'Confirm action'), actionId: 'fixture-action', confirmation }),
        'danger-action': (id) => ({ ...config(id, 'danger-action', 'Danger action'), actionId: 'fixture-action', confirmation }),
        download: (id) => ({ ...config(id, 'download', 'Download'), actionId: 'fixture-action' }),
        share: (id) => ({ ...config(id, 'share', 'Share'), actionId: 'fixture-action', unavailableReason: 'Sharing is unavailable' }),
        'swipe-navigation': (id) => ({ ...config(id, 'swipe-navigation', 'Swipe navigation'), target, ...swipe }),
        'swipe-avatar': (id) => ({ ...config(id, 'swipe-avatar', 'Swipe avatar'), avatar: { fallback: 'A' }, target, ...swipe }),
        'swipe-status': (id) => ({ ...config(id, 'swipe-status', 'Swipe status'), binding: readonly<StatusValue>({ label: 'Available', tone: 'success' }), ...swipe }),
        'swipe-action': (id) => ({ ...config(id, 'swipe-action', 'Swipe action'), actionId: 'fixture-action', ...swipe }),
        'form-dialog': (id) => ({ ...config(id, 'form-dialog', 'Form dialog'), form: createFormFixture(id + '-form', true) }),
        'form-page': (id) => ({ ...config(id, 'form-page', 'Form page'), target, form: createFormFixture(id + '-form') }),
        'swipe-form-page': (id) => ({ ...config(id, 'swipe-form-page', 'Swipe form page'), target, form: createFormFixture(id + '-form'), ...swipe }),
    } satisfies { [K in WidgetKind]: (id: string) => WidgetConfig<K> }
}
