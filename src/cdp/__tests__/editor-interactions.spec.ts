import { widgetFixture } from '../pages/playground/widget-fixtures'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { Rate, Slider } from 'tdesign-mobile-vue'
import { CdpPage } from '../index'
import type { Option, PageAdapters, PageConfig, Range, WidgetConfig } from '../index'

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
    it('keeps the switch in the native right icon slot and never writes from its caption', async () => {
        const write = vi.fn<NonNullable<WidgetConfig<'switch'>['binding']['write']>>(() => ({ ok: true }))
        const wrapper = show({ kind: 'switch', id: 'notify', label: 'Notifications', description: 'Details', binding: { read: () => true, write } })
        await wrapper.get('.t-cell__title').trigger('click')
        expect(write).not.toHaveBeenCalled()
        await wrapper.get('.t-cell__right-icon [role=switch]').trigger('keydown', { key: ' ' })
        expect(write).toHaveBeenCalledTimes(1)
    })

    it('places the teleported editor Cell inside a native card and preserves its caption and help', async () => {
        await open({ ...widgetFixture('text', 'caption'), label: 'Profile', labelKey: undefined, editor: { description: 'Public name' } })
        const card = element('.t-dialog .t-cell-group--card')
        expect(element('.t-dialog__header').textContent).toBe('Profile')
        expect(card.querySelector('.t-form__item .t-cell__title-text')).toBeNull()
        expect(element('.t-dialog .cdp-text-dialog__description').textContent).toBe('Public name')
        expect(card.querySelector('.t-cell__note input')?.getAttribute('aria-label')).toBe('Profile')
    })

    it('aborts a pending text write when the binding loses permission', async () => {
        const allowed = ref(true)
        let request: AbortSignal | undefined
        const write = vi.fn((_value: string, signal: AbortSignal) => {
            request = signal
            return new Promise<{ ok: false; error: string }>((resolve) => {
                signal.addEventListener('abort', () => resolve({ ok: false, error: 'Revoked' }), { once: true })
            })
        })
        const { wrapper } = await open({
            ...widgetFixture('text', 'permission'),
            binding: { read: () => 'Committed', write, available: () => allowed.value },
        })
        const input = element('.t-dialog input') as HTMLInputElement
        input.value = 'Uncommitted'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        await click('.t-dialog button', 'confirm')
        expect(write).toHaveBeenCalledTimes(1)
        allowed.value = false
        await flushPromises()
        expect(request?.aborted).toBe(true)
        expect(document.querySelector('.t-dialog')).toBeNull()
        expect(wrapper.find('.t-cell[tabindex="0"]').exists()).toBe(false)
        expect(wrapper.text()).toContain('Committed')
        expect(wrapper.text()).not.toContain('Uncommitted')
    })

    it('writes native Stepper and Checkbox changes as numbers and booleans', async () => {
        const stepper = widgetFixture('stepper', 'steps')
        const checkbox = widgetFixture('checkbox', 'check')
        const config: PageConfig = {
            id: 'direct-controls',
            navbar: { title: 'Controls' },
            blocks: [{ kind: 'static', id: 'main', widgets: [stepper, checkbox] }],
        }
        const wrapper = show(stepper, config)
        await wrapper.get('.t-stepper__plus').trigger('click')
        await wrapper.get('[role=checkbox]').trigger('keydown', { key: 'Enter' })
        await flushPromises()
        await expect.poll(() => stepper.binding.read()).toBe(3)
        expect(checkbox.binding.read()).toBe(true)
    })

    function touch(type: string, clientX?: number, clientY?: number) {
        const event = new Event(type, { bubbles: true })
        const touches = clientX === undefined ? [] : [{ clientX, clientY }]
        Object.defineProperties(event, { touches: { value: touches }, changedTouches: { value: touches } })
        return event
    }

    it('locks a coincident range endpoint, preserves vertical scroll and rolls back on touch cancel', async () => {
        const value = ref<Range>([90, 90])
        const write = vi.fn((next: Range) => {
            value.value = next
            return { ok: true as const }
        })
        const wrapper = show({ ...widgetFixture('range-slider', 'range'), step: 1, binding: { read: () => value.value, write } })
        const slider = wrapper.getComponent(Slider)
        const thumb = slider.get('[data-thumb="1"]')
        function start() {
            const event = touch('touchstart', 90, 30)
            thumb.element.dispatchEvent(event)
            slider.vm.$emit('dragstart', { e: event })
        }
        async function change(x: number, y: number, next: Range) {
            const event = touch('touchmove', x, y)
            wrapper.get('.cdp-slider-track').element.dispatchEvent(event)
            slider.vm.$emit('change', next)
            await flushPromises()
            return event
        }
        async function end(type: 'touchend' | 'touchcancel') {
            slider.vm.$emit('dragend', value.value, { e: touch(type) })
            await flushPromises()
        }
        const summary = wrapper.get('.t-cell__note')
        start()
        await change(90, 65, [50, 90])
        expect(summary.text()).toBe('90 – 90')
        await end('touchend')
        expect(write).not.toHaveBeenCalled()

        start()
        await change(70, 30, [70, 90])
        expect(summary.text()).toBe('70 – 90')
        await change(100, 30, [70, 100])
        expect(summary.text()).toBe('90 – 90')
        await end('touchend')
        expect(write).not.toHaveBeenCalled()

        start()
        await change(110, 30, [90, 100])
        expect(summary.text()).toBe('90 – 100')
        await end('touchcancel')
        expect(summary.text()).toBe('90 – 90')
        expect(write).not.toHaveBeenCalled()

        start()
        const nativeRange: Range = [70, 90]
        await change(70, 30, nativeRange)
        await end('touchend')
        expect(write).toHaveBeenCalledExactlyOnceWith([70, 90], expect.any(AbortSignal))
        expect(write.mock.lastCall?.[0]).not.toBe(nativeRange)
    })

    it('keeps Rate touch changes local until release and discards a canceled preview', async () => {
        const value = ref(3)
        const write = vi.fn((next: number) => {
            value.value = next
            return { ok: true as const }
        })
        const wrapper = show({ ...widgetFixture('rate', 'rating'), allowHalf: true, binding: { read: () => value.value, write } })
        const rate = wrapper.getComponent(Rate)
        const gesture = (type: string, x?: number, y?: number) => rate.element.dispatchEvent(touch(type, x, y))
        const nativeChange = (next: number) => rate.vm.$emit('change', next)
        gesture('touchstart', 10, 30)
        gesture('touchmove', 50, 30)
        nativeChange(2.5)
        await flushPromises()
        expect(rate.attributes('aria-valuenow')).toBe('2.5')
        expect(write).not.toHaveBeenCalled()
        gesture('touchcancel')
        await flushPromises()
        expect(rate.attributes('aria-valuenow')).toBe('3')
        expect(write).not.toHaveBeenCalled()

        gesture('touchstart', 10, 30)
        gesture('touchmove', 25, 31)
        nativeChange(3.5)
        nativeChange(4)
        gesture('touchend')
        await flushPromises()
        expect(write).toHaveBeenCalledExactlyOnceWith(4, expect.any(AbortSignal))
        expect(rate.attributes('aria-valuenow')).toBe('4')
    })

    it('rejects unsupported files and accepts extensions, exact MIME types and MIME groups from the native picker', async () => {
        const write = vi.fn<NonNullable<WidgetConfig<'file-picker'>['binding']['write']>>(() => ({ ok: true }))
        const base = { ...widgetFixture('file-picker', 'accept'), binding: { read: () => null, write } }
        const wrapper = show({ ...base, accept: ' .TXT , application/pdf, image/* ' })
        const input = wrapper.get<HTMLInputElement>('input[type=file]')
        const icon = wrapper.get('.t-cell')
        const choose = async (file?: File) => {
            Object.defineProperty(input.element, 'files', { value: file ? [file] : [], configurable: true })
            await input.trigger('change')
            await flushPromises()
        }
        await icon.trigger('click')
        await choose()
        await choose(new File(['example'], 'script.js', { type: 'text/javascript' }))
        expect(write).not.toHaveBeenCalled()
        expect(document.querySelector('.t-toast [role=alert]')?.textContent).toBe('invalidFile')
        for (const file of [new File(['example'], 'notes.TXT'), new File(['example'], 'manual', { type: 'application/pdf' }), new File(['example'], 'image', { type: 'image/png' })]) {
            await choose(file)
            expect(write).toHaveBeenLastCalledWith(file, expect.any(AbortSignal))
        }
        expect(write).toHaveBeenCalledTimes(3)
    })

    it('skips disabled Segmented choices and only saves available choices from keyboard or click', async () => {
        const fixture = widgetFixture('segmented', 'segment')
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
        const range = widgetFixture('range-slider', 'range')
        const rate = { ...widgetFixture('rate', 'rating'), allowHalf: true }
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
        const fixture = widgetFixture('action-sheet', 'dynamic')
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
        const widget = widgetFixture('cascader', 'cascader')
        await open(widget)
        await click('.t-cascader__step', 'Team')
        await key('.t-cascader .t-radio__original[aria-label=Operations]', 'Enter')
        expect(widget.binding.read()).toEqual(['operations'])
    })

    it('selects a Calendar day and confirms it in the configured date format', async () => {
        const widget = { ...widgetFixture('calendar', 'calendar'), minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31) }
        await open(widget)
        await key('.t-calendar__dates-item', 'Enter', '12')
        expect(widget.binding.read()).toBe('2026-12-11')
        await click('.t-calendar button', 'confirm')
        expect(widget.binding.read()).toBe('2026-12-12')
    })

    it('confirms both Calendar range endpoints only after selecting the second day', async () => {
        const widget = { ...widgetFixture('date-range', 'calendar'), minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31) }
        await open(widget)
        await key('.t-calendar__dates-item', 'Enter', '12')
        await key('.t-calendar__dates-item', 'Enter', '14')
        expect(widget.binding.read()).toEqual({ start: '2026-12-11', end: '2026-12-16' })
        await click('.t-calendar button', 'confirm')
        expect(widget.binding.read()).toEqual({ start: '2026-12-12', end: '2026-12-14' })
    })

    it('writes a native ActionSheet selection immediately', async () => {
        const { wrapper, widget } = await open(widgetFixture('action-sheet', 'editor'))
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
        const fixture = widgetFixture(kind, 'editor', { write })
        const initial = fixture.binding.read()
        await open(fixture)
        expect(element('.t-picker').textContent).toContain(displayed)
        await key('.t-picker__confirm', 'Enter')
        expect(write).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal), initial)
        expect(fixture.binding.read()).toEqual(initial)
    })

    it.each([
        ['date-picker', '2026-12-11'],
        ['time-picker', '10:30'],
        ['datetime-picker', '2026-12-11 10:30'],
    ] as const)('round-trips a %s input through its native confirm event', async (kind, initial) => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetFixture(kind, 'editor', { write })
        await open(widget)
        expect(widget.binding.read()).toBe(initial)
        await key('.t-picker__confirm', 'Enter')
        expect(write).toHaveBeenCalledTimes(1)
        expect(widget.binding.read()).toBe(initial)
    })

    it('saves a palette swatch only after confirming the Popup', async () => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetFixture('color-picker', 'editor', { write })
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
        const widget = widgetFixture('time-picker', 'time', { write })
        const { wrapper } = await open(widget)
        await key('.t-picker__cancel', 'Enter')
        expect(write).not.toHaveBeenCalled()
        expect(widget.binding.read()).toBe('10:30')
        expect(wrapper.get('.t-cell').text()).toContain('10:30')
    })

    it('discards a Popup Checkbox draft with Escape before touching its binding', async () => {
        const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = widgetFixture('checkbox-group', 'editor', { write })
        const { wrapper } = await open(widget)
        await key('.t-checkbox[aria-label=Automatic]', ' ', 'Automatic')
        await key('.t-checkbox[aria-label=Automatic]', 'Escape')
        expect(write).not.toHaveBeenCalled()
        expect(wrapper.get('.t-cell').text()).toContain('Manual')
        expect(widget.binding.read()).toEqual(['manual'])
    })

    it('cycles focus inside a native selection Popup and restores the opening Cell', async () => {
        const widget = widgetFixture('tree-select', 'focus-radio')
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
        const widget = widgetFixture('tree-select', 'editor', { write })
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
            ...widgetFixture('text', 'editor', { write }),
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
        const widget = widgetFixture('file-picker', 'file-picker')
        const { wrapper } = await open(widget)
        const local = new File(['content'], 'report.txt', { type: 'text/plain' })
        expect(widget.binding.read()).toBeNull()
        await choose('input[type=file]', local)
        expect(widget.binding.read()).toBe(local)
        expect(wrapper.text()).toContain('report.txt')
    })

    it('keeps a file staged until the Upload Popup confirms and discards replacement on cancel', async () => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const widget = { ...widgetFixture('file-upload', 'upload', { write }), maxSizeBytes: 32 }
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
        const widget = { ...widgetFixture('number', 'bounded', { write }), min: 0, max: 10 }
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
        const widget = widgetFixture('avatar-upload', 'avatar', { write })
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
        const wrapper = show(widgetFixture('readonly', 'initial'), config)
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
    const fixture = widgetFixture(kind, 'discard-fixture', { write })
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
] as const)('opens %s in a Popup and only calls its binding on confirmation', async (kind, choice, committed) => {
    const write = vi.fn<() => Promise<{ ok: true }>>(async () => ({ ok: true }))
    const widget = widgetFixture(kind, 'popup-choices', { write })
    const wrapper = show(widget)
    const row = wrapper.get('.t-cell[role=button]')
    const group = '.t-popup .cdp-choice-group'
    expect(document.querySelector(group)).toBeNull()
    await row.trigger('click')
    await key(group + ' ' + choice, ' ')
    expect(write).not.toHaveBeenCalled()
    await click('.cdp-selector button', 'cancel')
    expect(document.querySelector(group)).toBeNull()
    expect(write).not.toHaveBeenCalled()
    await row.trigger('click')
    await key(group + ' ' + choice, ' ')
    await click('.cdp-selector button', 'confirm')
    expect(write).toHaveBeenCalledTimes(1)
    expect(widget.binding.read()).toEqual(committed)
    expect(document.querySelector(group)).toBeNull()
})
