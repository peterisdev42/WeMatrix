import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { CellGroup, Form, Slider, type FormInstanceFunctions } from 'tdesign-mobile-vue'
import { i18n } from '@/i18n'
import { CdpAccessibleDialog, CdpNavbarView, CdpPage, CdpSegmentedBar, CdpSliderRow, CdpSwitchRow, CdpTextField, activate, fieldRules, trapTab, type PageAdapters } from '../index'

const mounted: { unmount: () => void }[] = []
const global = { plugins: [i18n] }
afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount())
    vi.restoreAllMocks()
})

describe('shared CDP Vue controls', () => {
    it('keeps Switch activation on the native input and exposes a read-only value', async () => {
        const row = mount(CdpSwitchRow, { props: { title: 'Alerts', description: 'Messages', value: false } })
        mounted.push(row)
        await row.get('.t-cell__title').trigger('click')
        expect(row.emitted('change')).toBeUndefined()
        const toggle = row.get('[role="switch"]')
        await toggle.trigger('keydown', { key: ' ' })
        expect(row.emitted('change')).toEqual([[true]])
        await row.setProps({ disabled: true })
        await toggle.trigger('click')
        expect(row.emitted('change')).toHaveLength(1)
        await row.setProps({ disabled: false, busy: true, value: true })
        expect(toggle.attributes('aria-checked')).toBe('true')
        expect(toggle.attributes('aria-disabled')).toBe('true')
        await toggle.trigger('click')
        expect(row.emitted('change')).toHaveLength(1)
        await row.setProps({ readonlyText: 'On' })
        expect(row.find('[role="switch"]').exists()).toBe(false)
        expect(row.get('.t-cell__note').text()).toBe('On')
    })

    it('keeps one Navbar action with its accessible label while native Loading is active', async () => {
        const back = vi.fn()
        const navbar = mount(CdpNavbarView, { props: { title: 'Create workspace', shortTitle: 'Workspace', action: 'Save', back }, global })
        mounted.push(navbar)
        const button = navbar.get('.t-navbar__right button')
        expect(button.text()).toBe('Save')
        expect(navbar.get('.reference-nav-short').text()).toBe('Workspace')
        await button.trigger('click')
        expect(navbar.emitted('action')).toEqual([[]])
        await navbar.setProps({ busy: true })
        expect(button.attributes('aria-label')).toBe('Save')
        expect(button.attributes('aria-busy')).toBe('true')
        expect(button.findAll('.t-loading')).toHaveLength(1)
        await button.trigger('click')
        expect(navbar.emitted('action')).toHaveLength(1)
        await navbar.get('.t-navbar__left button').trigger('click')
        expect(back).toHaveBeenCalledTimes(1)
        await navbar.setProps({ action: undefined, root: true, shortTitle: undefined })
        expect(navbar.find('.t-navbar__right button').exists()).toBe(false)
    })

    it('updates the ordered Segmented selection through native clicks and keyboard navigation', async () => {
        const tabs = mount(CdpSegmentedBar, {
            props: {
                label: 'Status',
                modelValue: 'available',
                options: [
                    { value: 'available', label: 'Available' },
                    { value: 'hidden', label: 'Hidden', disabled: true },
                    { value: 'away', label: 'Away' },
                ],
            },
            attachTo: document.body,
        })
        mounted.push(tabs)
        await nextTick()
        const buttons = tabs.findAll('[role="tab"]')
        expect(buttons).toHaveLength(3)
        expect(buttons[0]!.attributes('aria-selected')).toBe('true')
        await buttons[0]!.trigger('keydown', { key: 'ArrowRight' })
        expect(tabs.emitted('update:modelValue')).toEqual([['away']])
        await tabs.setProps({ modelValue: 'away' })
        expect(buttons[2]!.attributes('aria-selected')).toBe('true')
        expect(document.activeElement).toBe(buttons[2]!.element)
        await buttons[1]!.trigger('click')
        await buttons[2]!.trigger('keydown', { key: 'Home' })
        await buttons[2]!.trigger('keydown', { key: 'End' })
        await buttons[2]!.trigger('keydown', { key: 'ArrowLeft' })
        await buttons[2]!.trigger('keydown', { key: 'Escape' })
        await buttons[0]!.trigger('click')
        expect(tabs.emitted('update:modelValue')).toEqual([['away'], ['available'], ['away'], ['available']])
    })

    it('guards IME confirmation and keeps field errors associated with a real FormItem error', async () => {
        const value = ref('Existing')
        const error = ref<string>()
        const field = ref<InstanceType<typeof CdpTextField> | null>(null)
        const form = ref<FormInstanceFunctions | null>(null)
        const confirm = vi.fn()
        const frame = mount(defineComponent({
            setup() {
                return () => h(Form, { ref: (instance) => { form.value = instance as FormInstanceFunctions | null }, data: { name: value.value }, showErrorMessage: true }, {
                    default: () => h(CellGroup, { theme: 'card' }, {
                        default: () => h(CdpTextField, {
                            ref: field,
                            modelValue: value.value,
                            'onUpdate:modelValue': (next) => { value.value = next },
                            name: 'name',
                            label: 'Name',
                            placeholder: 'Enter a name',
                            error: error.value,
                            required: true,
                            onConfirm: confirm,
                        }),
                    }),
                })
            },
        }), { global, attachTo: document.body })
        mounted.push(frame)
        const editor = frame.get('input')
        expect(editor.attributes('aria-label')).toBe('Name')
        expect(editor.attributes('aria-required')).toBe('true')
        await editor.trigger('compositionstart')
        expect(field.value?.composing()).toBe(true)
        await editor.trigger('keydown', { key: 'Enter', isComposing: true })
        expect(confirm).not.toHaveBeenCalled()
        await editor.trigger('compositionend')
        await editor.trigger('keydown', { key: 'Enter' })
        expect(confirm).toHaveBeenCalledTimes(1)
        await frame.get('.reference-clear').trigger('mousedown')
        await frame.get('.reference-clear').trigger('click')
        expect(value.value).toBe('')
        expect(document.activeElement).toBe(editor.element)
        await editor.trigger('blur')
        error.value = 'Name is required'
        await nextTick()
        form.value?.setValidateMessage({ name: [{ type: 'error', message: error.value }] })
        await flushPromises()
        expect(editor.attributes('aria-invalid')).toBe('true')
        expect(document.getElementById(editor.attributes('aria-describedby')!)?.textContent).toContain(error.value)
        error.value = undefined
        await editor.setValue('Updated')
        expect(editor.attributes('aria-invalid')).toBeUndefined()
    })

    it('keeps ordered range endpoints and commits the preview only on release', async () => {
        const row = mount(CdpSliderRow, {
            props: { title: 'Limits', value: [40, 40], min: 0, max: 80, step: 2, description: 'Tolerance', formatValue: (value) => String(value) },
            global,
        })
        mounted.push(row)
        const slider = row.getComponent(Slider)
        const thumbs = row.findAll('[role="slider"]')
        const touch = (type: string, x: number, y: number) => Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
            changedTouches: [{ clientX: x, clientY: y }],
        })
        slider.vm.$emit('dragstart', { e: { target: thumbs[1]!.element, changedTouches: [{ clientX: 12, clientY: 8 }] } })
        thumbs[1]!.element.dispatchEvent(touch('touchmove', 3, 8))
        slider.vm.$emit('change', [20, 40])
        expect(row.emitted('preview')?.at(-1)).toEqual([[20, 40]])
        expect(row.emitted('commit')).toBeUndefined()
        slider.vm.$emit('dragend', [20, 40], { e: { type: 'touchend' } })
        expect(row.emitted('commit')).toEqual([[[20, 40]]])
        await row.setProps({ busy: true })
        expect(row.find('.reference-slider-loading').exists()).toBe(true)
        await thumbs[0]!.trigger('keydown', { key: 'Home' })
        expect(row.emitted('commit')).toHaveLength(1)
        await row.setProps({ busy: false })
        expect(thumbs[0]!.attributes('aria-valuenow')).toBe('40')
        await thumbs[0]!.trigger('keydown', { key: 'ArrowLeft' })
        expect(row.emitted('commit')?.at(-1)).toEqual([[38, 40]])
        await row.setProps({ value: [10, 40] })
        slider.vm.$emit('dragstart', { e: { target: thumbs[0]!.element, changedTouches: [{ clientX: 12, clientY: 8 }] } })
        thumbs[0]!.element.dispatchEvent(touch('touchmove', 9, 30))
        slider.vm.$emit('dragend', [8, 40], { e: { type: 'touchcancel' } })
        expect(row.emitted('commit')).toHaveLength(2)
        expect(row.get('.t-cell__note').text()).toBe('10,40')
    })

    it('keeps an untitled numeric draft editable and delegates required validation to native Form', async () => {
        const value = ref('')
        const message = ref('Enter a number')
        const form = ref<FormInstanceFunctions | null>(null)
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(Form, {
                    ref: (instance) => { form.value = instance as FormInstanceFunctions | null },
                    data: { count: value.value },
                    rules: { count: fieldRules(() => message.value) },
                }, {
                    default: () => h(CdpTextField, {
                        modelValue: value.value,
                        'onUpdate:modelValue': (next) => { value.value = next },
                        name: 'count',
                        label: 'Count',
                        error: message.value || undefined,
                        kind: 'number',
                        placeholder: 'Enter count',
                        untitled: true,
                        last: true,
                    }),
                })
            },
        }), { global })
        mounted.push(wrapper)
        const input = wrapper.get<HTMLInputElement>('input')
        expect(wrapper.find('.t-cell__title').exists()).toBe(false)
        expect(input.attributes('aria-label')).toBe('Count')
        await input.setValue('-')
        expect(value.value).toBe('-')
        expect(await form.value?.validate()).not.toBe(true)
        message.value = ''
        await input.setValue('0')
        expect(await form.value?.validate()).toBe(true)
        expect(value.value).toBe('0')
    })

    it('uses the native single Slider for limits, same-value writes and disabled input', async () => {
        const row = mount(CdpSliderRow, { props: { title: 'Volume', value: 4, min: 2, max: 6 }, global })
        mounted.push(row)
        expect(row.get('.t-cell__note').text()).toBe('4')
        const thumb = row.get('[role="slider"]')
        const slider = row.getComponent(Slider)
        expect(thumb.attributes('aria-label')).toBe('Volume')
        expect(thumb.attributes('aria-disabled')).toBe('false')
        await row.get('.reference-track').trigger('keydown', { key: 'Home' })
        await thumb.trigger('keydown', { key: 'Escape' })
        slider.vm.$emit('change', 4)
        expect(row.emitted('commit')).toBeUndefined()
        await thumb.trigger('keydown', { key: 'End' })
        await row.setProps({ value: 6 })
        await thumb.trigger('keydown', { key: 'Home' })
        await row.setProps({ value: 2, disabled: true })
        expect(thumb.attributes('aria-disabled')).toBe('true')
        await thumb.trigger('keydown', { key: 'ArrowUp' })
        slider.vm.$emit('change', 3)
        slider.vm.$emit('dragstart', { e: { changedTouches: [] } })
        slider.vm.$emit('dragend', 3, { e: { type: 'touchend' } })
        expect(row.emitted('commit')).toEqual([[6], [2]])
    })

    it('keeps independent search state and an adapter-specific empty message in a composed page', async () => {
        const query = ref('initial')
        const read = vi.fn(async () => ({ items: [], nextCursor: null }))
        const adapters: PageAdapters = {
            navigation: { navigate: vi.fn(), back: vi.fn() },
            translate: (key) => key,
            browser: { copy: async () => {}, open: () => {}, canShare: () => false },
            cardSpacing: 'native',
            remoteEmptyMessage: (term) => 'No device matches ' + term,
        }
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(CdpPage, {
                    config: {
                        id: 'devices',
                        navbar: { title: 'Devices' },
                        search: { label: 'Search devices' },
                        blocks: [{
                            kind: 'remote',
                            id: 'devices-remote',
                            rowKind: 'readonly',
                            source: { load: read },
                            pagination: 'none',
                            skeleton: { count: 1, layout: { template: 'S1' } },
                        }],
                    },
                    adapters,
                    searchQuery: query.value,
                    'onUpdate:searchQuery': (next) => { query.value = next ?? '' },
                }, { leading: () => h('div', 'By status') })
            },
        }))
        mounted.push(wrapper)
        await flushPromises()
        expect(wrapper.text()).toContain('No device matches initial')
        expect(wrapper.text()).toContain('By status')
        await wrapper.get('input').setValue('adapter')
        await flushPromises()
        expect(query.value).toBe('adapter')
        expect(read).toHaveBeenLastCalledWith(expect.objectContaining({ query: 'adapter' }))
        expect(wrapper.text()).toContain('No device matches adapter')
    })

    it('keeps the native dialog labelled and blocks confirmation and Escape while busy', async () => {
        const dialog = mount(CdpAccessibleDialog, {
            props: { visible: false, title: 'Confirm removal', content: 'Removes one record', cancelBtn: 'Cancel', confirmBtn: 'Remove' },
            attachTo: document.body,
        })
        mounted.push(dialog)
        await dialog.setProps({ visible: true })
        await flushPromises()
        const panel = document.querySelector<HTMLElement>('.t-dialog')!
        expect(panel.getAttribute('role')).toBe('dialog')
        expect(document.getElementById(panel.getAttribute('aria-labelledby')!)?.textContent).toBe('Confirm removal')
        const confirm = [...panel.querySelectorAll('button')].find((node) => node.textContent === 'Remove')!
        await dialog.setProps({ busy: true })
        confirm.click()
        panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
        expect(dialog.emitted('confirm')).toBeUndefined()
        expect(dialog.emitted('cancel')).toBeUndefined()
        await dialog.setProps({ busy: false })
        confirm.click()
        panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
        expect(dialog.emitted('confirm')).toEqual([[]])
        expect(dialog.emitted('cancel')).toEqual([[]])
    })

    it('traps Tab in the current surface and ignores bubbled and repeated activation', () => {
        const surface = document.createElement('section')
        const first = document.createElement('button')
        const last = document.createElement('button')
        surface.append(first, last)
        document.body.append(surface)
        for (const target of [first, last]) vi.spyOn(target, 'getClientRects').mockReturnValue({ length: 1 } as DOMRectList)
        const click = vi.fn()
        surface.addEventListener('click', click)
        surface.addEventListener('keydown', activate)
        first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        surface.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true }))
        expect(click).not.toHaveBeenCalled()
        surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
        expect(click).toHaveBeenCalledTimes(1)
        last.focus()
        trapTab(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }), surface)
        expect(document.activeElement).toBe(first)
        trapTab(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true }), surface)
        expect(document.activeElement).toBe(last)
        surface.remove()
    })
})
