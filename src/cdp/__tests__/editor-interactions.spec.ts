import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { CdpPage, widgetRegistry } from '../index'
import type { Option, PageAdapters, PageConfig, WidgetConfig } from '../index'

const active = new Set<{ unmount: () => void }>()
const adapters: PageAdapters = {
    navigation: { navigate: vi.fn<PageAdapters['navigation']['navigate']>(), back: vi.fn<PageAdapters['navigation']['back']>() },
    translate: (key) => key.replace('cdp.', ''),
    browser: { copy: async () => undefined, open: () => undefined, canShare: () => true },
}

function show(widget: WidgetConfig, overrides: Partial<PageConfig> = {}) {
    const wrapper = mount(CdpPage, {
        attachTo: document.body,
        props: {
            config: { id: 'editor-tests', navbar: { title: 'Editors' }, blocks: [{ kind: 'static', id: 'main', widgets: [widget] }], ...overrides },
            adapters,
        },
    })
    active.add(wrapper)
    return wrapper
}

async function open<W extends WidgetConfig>(widget: W) {
    const wrapper = show(widget)
    await wrapper.get('.t-cell').trigger('click')
    await flushPromises()
    return { wrapper, widget }
}

function element(selector: string, text?: string) {
    const selected = [...document.body.querySelectorAll<HTMLElement>(selector)].find((element) => !text || element.textContent?.trim() === text)
    if (!selected) throw new Error(`Missing editor element: ${selector} ${text ?? ''}`)
    return selected
}

async function click(selector: string, text?: string) {
    element(selector, text).click()
    await flushPromises()
}

async function key(selector: string, key: string, text?: string) {
    const target = element(selector, text)
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await flushPromises()
}

afterEach(() => {
    for (const wrapper of active) wrapper.unmount()
    active.clear()
    document.body.textContent = ''
})

describe('direct native controls', () => {
    it('writes native Stepper and Checkbox changes as numbers and booleans', async () => {
        const stepper = widgetRegistry.stepper.fixture('steps')
        const checkbox = widgetRegistry.checkbox.fixture('check')
        const config: PageConfig = {
            id: 'direct-controls',
            navbar: { title: 'Controls' },
            blocks: [{ kind: 'static', id: 'main', widgets: [stepper, checkbox] }],
        }
        const wrapper = show(stepper, config)
        await wrapper.get('.t-stepper__plus').trigger('click')
        await wrapper.get('[role=checkbox]').trigger('keydown', { key: 'Enter' })
        await flushPromises()
        expect(stepper.binding.read()).toBe(3)
        expect(checkbox.binding.read()).toBe(true)
    })

    it('skips disabled Segmented choices and only saves available choices from keyboard or click', async () => {
        const fixture = widgetRegistry.segmented.fixture('segment')
        const widget: WidgetConfig<'segmented'> = {
            ...fixture,
            options: [
                { id: 'manual', label: 'Manual', value: 'manual' },
                { id: 'unavailable', label: 'Unavailable', value: 'unavailable', disabled: true },
                { id: 'automatic', label: 'Automatic', value: 'automatic' },
            ],
        }
        const wrapper = show(widget)
        await wrapper.get('.t-segmented').trigger('keydown', { key: 'ArrowRight' })
        await flushPromises()
        expect(widget.binding.read()).toBe('automatic')
        await wrapper.get('.t-segmented').trigger('keydown', { key: 'ArrowLeft' })
        await flushPromises()
        expect(widget.binding.read()).toBe('manual')
        await click('.t-segmented__item', 'Unavailable')
        expect(widget.binding.read()).toBe('manual')
        await click('.t-segmented__item', 'Automatic')
        expect(widget.binding.read()).toBe('automatic')
    })

    it('clamps both RangeSlider thumbs and respects Rate half steps', async () => {
        const range = widgetRegistry['range-slider'].fixture('range')
        const rate = { ...widgetRegistry.rate.fixture('rating'), allowHalf: true }
        const wrapper = show(range, {
            blocks: [{ kind: 'static', id: 'main', widgets: [range, rate] }],
        })
        const [lower, upper] = wrapper.findAll('.t-slider__dot')
        if (!lower || !upper) throw new Error('The range must have two thumbs')
        await lower.trigger('keydown', { key: 'End' })
        await flushPromises()
        expect(range.binding.read()).toEqual([60, 60])
        expect(upper.attributes('aria-valuemin')).toBe('60')
        await upper.trigger('keydown', { key: 'ArrowRight' })
        await flushPromises()
        expect(range.binding.read()).toEqual([60, 61])
        await lower.trigger('keydown', { key: 'Home' })
        await flushPromises()
        expect(range.binding.read()).toEqual([0, 61])
        await wrapper.get('.t-rate').trigger('keydown', { key: 'ArrowDown' })
        await flushPromises()
        expect(rate.binding.read()).toBe(2.5)
        await wrapper.get('.t-rate').trigger('keydown', { key: 'Home' })
        await flushPromises()
        expect(rate.binding.read()).toBe(0)
    })
})

describe('selector lifecycle and value round trips', () => {
    it('retains an unknown value after dynamic options change until the user picks a replacement', async () => {
        const options = ref<readonly Option[]>([{ id: 'automatic', label: 'Automatic', value: 'automatic' }])
        const fixture = widgetRegistry['action-sheet'].fixture('dynamic')
        const widget: WidgetConfig<'action-sheet'> = { ...fixture, options: () => options.value }
        const wrapper = show(widget)
        expect(wrapper.get('.t-cell').text()).toContain('Automatic')
        options.value = [
            { id: 'manual', label: 'Manual', value: 'manual' },
            { id: 'disabled', label: 'Unavailable', value: 'unavailable', disabled: true },
        ]
        await flushPromises()
        expect(wrapper.get('.t-cell').text()).toContain('unknownValue')
        expect(widget.binding.read()).toBe('automatic')
        await wrapper.get('.t-cell').trigger('click')
        await flushPromises()
        await click('.t-action-sheet button, .t-action-sheet__item', 'Unavailable')
        expect(widget.binding.read()).toBe('automatic')
        await click('.t-action-sheet button, .t-action-sheet__item', 'Manual')
        expect(widget.binding.read()).toBe('manual')
    })

    it('commits the selected Cascader leaf as its full path', async () => {
        const widget = widgetRegistry.cascader.fixture('cascader')
        await open(widget)
        await click('.t-cascader__step', 'Team')
        await key('.t-cascader .t-radio__original[aria-label=Operations]', 'Enter')
        expect(widget.binding.read()).toEqual(['operations'])
    })

    it('selects a Calendar day and confirms it in the configured date format', async () => {
        const widget = { ...widgetRegistry.calendar.fixture('calendar'), minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31) }
        await open(widget)
        await key('.t-calendar__dates-item', 'Enter', '12')
        expect(widget.binding.read()).toBe('2026-12-11')
        await click('.t-calendar button', 'confirm')
        expect(widget.binding.read()).toBe('2026-12-12')
    })

    it('confirms both Calendar range endpoints only after selecting the second day', async () => {
        const widget = { ...widgetRegistry['date-range'].fixture('calendar'), minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31) }
        await open(widget)
        await key('.t-calendar__dates-item', 'Enter', '12')
        await key('.t-calendar__dates-item', 'Enter', '14')
        expect(widget.binding.read()).toEqual({ start: '2026-12-11', end: '2026-12-16' })
        await click('.t-calendar button', 'confirm')
        expect(widget.binding.read()).toEqual({ start: '2026-12-12', end: '2026-12-14' })
    })

    it('writes a native ActionSheet selection immediately', async () => {
        const { wrapper, widget } = await open(widgetRegistry['action-sheet'].fixture('editor'))
        expect(widget.binding.read()).toBe('automatic')
        await click('.t-action-sheet button, .t-action-sheet__item', 'Manual')
        expect(widget.binding.read()).toBe('manual')
        expect(wrapper.get('.t-cell').text()).toContain('Manual')
    })

    it.each([
        ['picker', 'Automatic'],
        ['duration', 'Seconds'],
    ] as const)('confirms the displayed %s value from the native picker', async (kind, displayed) => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const fixture = widgetRegistry[kind].fixture('editor', { write })
        const initial = fixture.binding.read()
        await open(fixture)
        expect(element('.t-picker').textContent).toContain(displayed)
        await key('.t-picker__confirm', 'Enter')
        expect(write).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal))
        expect(fixture.binding.read()).toEqual(initial)
    })

    it.each([
        ['date-picker', '2026-12-11'],
        ['time-picker', '10:30'],
        ['datetime-picker', '2026-12-11 10:30'],
    ] as const)('round-trips a %s input through its native confirm event', async (kind, initial) => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetRegistry[kind].fixture('editor', { write })
        await open(widget)
        expect(widget.binding.read()).toBe(initial)
        await key('.t-picker__confirm', 'Enter')
        expect(write).toHaveBeenCalledTimes(1)
        expect(widget.binding.read()).toBe(initial)
    })

    it('saves a palette swatch only after confirming the Popup', async () => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetRegistry['color-picker'].fixture('editor', { write })
        await open(widget)
        const swatch = element('.t-color-picker__swatches-inner')
        const color = swatch.style.backgroundColor
        swatch.click()
        await flushPromises()
        expect(write).not.toHaveBeenCalled()
        await click('.cdp-selector button', 'confirm')
        expect(write).toHaveBeenCalledTimes(1)
        expect(widget.binding.read()).toBe(color)
    })

    it('discards a native time-picker cancellation and keeps the original time', async () => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetRegistry['time-picker'].fixture('time', { write })
        const { wrapper } = await open(widget)
        await key('.t-picker__cancel', 'Enter')
        expect(write).not.toHaveBeenCalled()
        expect(widget.binding.read()).toBe('10:30')
        expect(wrapper.get('.t-cell').text()).toContain('10:30')
    })

    it('discards an inline Checkbox draft with Escape before touching its binding', async () => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetRegistry['checkbox-group'].fixture('editor', { write })
        const { wrapper } = await open(widget)
        await key('.t-checkbox[aria-label=Automatic]', ' ', 'Automatic')
        await key('.t-checkbox[aria-label=Automatic]', 'Escape')
        expect(write).not.toHaveBeenCalled()
        expect(wrapper.get('.t-cell').text()).toContain('Manual')
        expect(widget.binding.read()).toEqual(['manual'])
    })

    it('cycles focus inside a native selection Popup and restores the opening Cell', async () => {
        const widget = widgetRegistry['tree-select'].fixture('focus-radio')
        const wrapper = show(widget)
        const opener = wrapper.get<HTMLElement>('.t-cell')
        opener.element.focus()
        await opener.trigger('keydown', { key: 'Enter' })
        await flushPromises()
        const panel = element('.cdp-selector')
        const focusable = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]')]
        const first = focusable[0]
        const last = focusable.at(-1)
        if (!first || !last) throw new Error('Popup has no keyboard targets')
        first.focus()
        first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
        expect(document.activeElement).toBe(last)
        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
        expect(document.activeElement).toBe(first)
        await click('.t-side-bar-item', 'Operations')
        await click('.cdp-selector button', 'confirm')
        expect(widget.binding.read()).toEqual(['operations'])
        expect(document.activeElement).toBe(opener.element)
    })

    it('confirms an intermediate TreeSelect path without changing it on cancel', async () => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetRegistry['tree-select'].fixture('editor', { write })
        const { wrapper } = await open(widget)
        expect(element('.t-side-bar-item', 'Operations').getAttribute('role')).toBe('button')
        await key('.t-side-bar-item', 'Enter', 'Operations')
        expect(write).not.toHaveBeenCalled()
        await click('.cdp-selector button', 'cancel')
        expect(widget.binding.read()).toEqual(['team', 'design'])
        await wrapper.get('.t-cell').trigger('click')
        await flushPromises()
        await click('.t-side-bar-item', 'Operations')
        await click('.cdp-selector button', 'confirm')
        expect(write).toHaveBeenCalledTimes(1)
        expect(widget.binding.read()).toEqual(['operations'])
    })

    it('preserves a simple text draft across validation errors until explicit cancel', async () => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        await open({
            ...widgetRegistry.text.fixture('editor', { write }),
            editor: { validate: (value: string) => (value.length < 2 ? 'Too short' : undefined) },
        })
        const input = element('.t-dialog input') as HTMLInputElement
        input.value = 'X'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        await click('.t-dialog button', 'confirm')
        expect(write).not.toHaveBeenCalled()
        expect(element('.t-dialog [role=alert]').textContent).toBe('Too short')
        expect(input.value).toBe('X')
        await click('.t-dialog button', 'cancel')
        expect(write).not.toHaveBeenCalled()
    })
})

describe('local files and editor confirmation', () => {
    async function choose(selector: string, ...files: File[]) {
        const input = element(selector)
        Object.defineProperty(input, 'files', { value: files, configurable: true })
        input.dispatchEvent(new Event('change', { bubbles: true }))
        await flushPromises()
    }

    it('commits a single native file selection without opening an editor', async () => {
        const widget = widgetRegistry['file-picker'].fixture('file-picker')
        const { wrapper } = await open(widget)
        const local = new File(['content'], 'report.txt', { type: 'text/plain' })
        expect(widget.binding.read()).toBeNull()
        await choose('input[type=file]', local)
        expect(widget.binding.read()).toBe(local)
        expect(wrapper.text()).toContain('report.txt')
    })

    it('keeps a file staged until the Upload Popup confirms and discards replacement on cancel', async () => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = { ...widgetRegistry['file-upload'].fixture('upload', { write }), maxSizeBytes: 32 }
        const { wrapper } = await open(widget)
        const local = new File(['first'], 'report.txt', { type: 'text/plain' })
        await choose('.t-upload input[type=file]', new File(['x'.repeat(33)], 'oversized.txt', { type: 'text/plain' }))
        expect(element('.cdp-upload-editor [role=alert]').textContent).toBe('fileTooLarge')
        expect(write).not.toHaveBeenCalled()
        await choose('.t-upload input[type=file]', local)
        expect(write).not.toHaveBeenCalled()
        expect(element('.t-upload').textContent).toContain('report.txt')
        await click('.cdp-upload-editor button', 'confirm')
        expect(write).toHaveBeenCalledTimes(1)
        expect(widget.binding.read()).toEqual([local])
        await wrapper.get('.t-cell').trigger('click')
        await flushPromises()
        await key('.cdp-upload-editor', 'Escape')
        expect(widget.binding.read()).toEqual([local])
        expect(write).toHaveBeenCalledTimes(1)
    })

    it('rejects an out-of-bounds Number before writing and accepts clearing the draft', async () => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = { ...widgetRegistry.number.fixture('bounded', { write }), min: 0, max: 10 }
        await open(widget)
        const input = element('.t-dialog input') as HTMLInputElement
        input.value = '-1'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        await click('.t-dialog button', 'confirm')
        expect(write).not.toHaveBeenCalled()
        expect(element('.t-dialog [role=alert]').textContent).toBe('invalidNumber')
        input.value = ''
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        await click('.t-dialog button', 'confirm')
        expect(write).toHaveBeenCalledTimes(1)
        expect(widget.binding.read()).toBeNull()
    })

    it('rejects a non-image file from the Avatar Upload without writing its binding', async () => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetRegistry['avatar-upload'].fixture('avatar', { write })
        await open(widget)
        await choose('.t-upload input[type=file]', new File(['plain text'], 'not-a-photo.txt', { type: 'text/plain' }))
        expect(element('.cdp-upload-editor [role=alert]').textContent).toBe('imageRequired')
        expect(widget.binding.read()).toBeNull()
        expect(write).not.toHaveBeenCalled()
        await click('.cdp-upload-editor button', 'cancel')
        expect(widget.binding.read()).toBeNull()
    })

    it('reports the native Upload file-count rule on a FormItem and preserves the local draft', async () => {
        const submit = vi.fn<() => { ok: true }>(() => ({ ok: true }))
        const config: PageConfig = {
            id: 'file-limit',
            navbar: { title: 'Files' },
            blocks: [
                {
                    kind: 'form',
                    id: 'files',
                    form: {
                        id: 'upload-form',
                        title: 'Upload',
                        initial: { files: [] },
                        submitActionId: 'save',
                        fields: [{ kind: 'upload', name: 'files', label: 'Files', maxFiles: 2 }],
                    },
                },
            ],
            actions: { save: { kind: 'form', execute: submit } },
        }
        const wrapper = show(widgetRegistry.readonly.fixture('initial'), config)
        const files = ['a', 'b', 'c'].map((name) => new File([name], name + '.txt', { type: 'text/plain' }))
        await choose('.t-upload input[type=file]', ...files)
        expect(wrapper.get('[role=alert]').text()).toBe('tooManyFiles')
        expect(submit).not.toHaveBeenCalled()
    })
})

const discardEditors = [
    ['text', '.t-dialog', '.t-dialog button'],
    ['password', '.t-dialog', '.t-dialog button'],
    ['number', '.t-dialog', '.t-dialog button'],
    ['textarea', '.cdp-textarea-sheet', '.cdp-textarea-sheet button'],
    ['picker', '.t-picker', '.t-picker__cancel'],
    ['tree-select', '.cdp-selector', '.cdp-selector button'],
    ['color-picker', '.cdp-selector', '.cdp-selector button'],
    ['date-picker', '.t-picker', '.t-picker__cancel'],
    ['time-picker', '.t-picker', '.t-picker__cancel'],
    ['datetime-picker', '.t-picker', '.t-picker__cancel'],
    ['duration', '.t-picker', '.t-picker__cancel'],
    ['file-upload', '.cdp-upload-editor', '.cdp-upload-editor button'],
    ['image-upload', '.cdp-upload-editor', '.cdp-upload-editor button'],
    ['avatar-upload', '.cdp-upload-editor', '.cdp-upload-editor button'],
] as const
it.each(discardEditors)('cancels %s from the native editor before calling its writer', async (kind, panel, button) => {
    const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
    const fixture = widgetRegistry[kind].fixture('discard-fixture', { write })
    const initial = fixture.binding.read()
    await open(fixture)
    expect(document.body.querySelector(panel)).toBeTruthy()
    await click(button, 'cancel')
    expect(write).not.toHaveBeenCalled()
    expect(fixture.binding.read()).toEqual(initial)
})

it.each([
    ['radio-group', 'input[aria-label=Manual]', 'manual'],
    ['checkbox-group', '.t-checkbox[aria-label=Automatic]', ['manual', 'automatic']],
] as const)('keeps %s inline and only calls its binding on confirmation', async (kind, choice, committed) => {
    const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
    const widget = widgetRegistry[kind].fixture('inline-choices', { write })
    const wrapper = show(widget)
    const group = wrapper.get('.t-cell__description .cdp-choice-group')
    expect(wrapper.find('.t-cell[role=button]').exists()).toBe(false)
    expect(document.querySelector('.t-popup .cdp-choice-group')).toBeNull()
    await group.get(choice).trigger('keydown', { key: ' ' })
    expect(write).not.toHaveBeenCalled()
    await click('.cdp-choice-group button', 'cancel')
    expect(write).not.toHaveBeenCalled()
    await group.get(choice).trigger('keydown', { key: ' ' })
    await click('.cdp-choice-group button', 'confirm')
    expect(write).toHaveBeenCalledTimes(1)
    expect(widget.binding.read()).toEqual(committed)
})
