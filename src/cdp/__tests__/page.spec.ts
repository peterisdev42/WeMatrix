import { widgetFixture, widgetFixtureId } from '../pages/playground/widget-fixtures'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter, isNavigationFailure, NavigationFailureType, RouterView } from 'vue-router'
import { PullDownRefresh } from 'tdesign-mobile-vue'
import { assertPageConfig, catalogExpansion, CdpPage } from '../index'
import type { FormData, FormWriteResult, PageAdapters, PageConfig, WidgetConfig } from '../index'
import { createFormFixture } from '../form/fixtures'
import { isWidgetKind, widgetRegistry } from '../widget/registry'

function adapters(): PageAdapters {
    return {
        navigation: { navigate: vi.fn<PageAdapters['navigation']['navigate']>(), back: vi.fn<PageAdapters['navigation']['back']>() },
        browser: { copy: vi.fn<PageAdapters['browser']['copy']>(async () => undefined), open: vi.fn<PageAdapters['browser']['open']>(), canShare: () => false },
        translate: (key) => key.replace('cdp.', ''),
    }
}
const wraps = new Set<{ unmount: () => void }>()
const page = (widgets: WidgetConfig[]): PageConfig => ({
    id: 'test',
    navbar: { title: 'CDP' },
    blocks: [{ kind: 'static', id: 'rows', widgets }],
    actions: {
        'fixture-action': { execute: () => ({ ok: true }) },
        'fixture-submit': { kind: 'form', execute: () => ({ ok: true }) },
    },
})

function show(config: PageConfig, dependencies = adapters()) {
    const node = mount(CdpPage, { attachTo: document.body, props: { config, adapters: dependencies } })
    wraps.add(node)
    return node
}

function clickDialogButton(label: string) {
    const button = [...document.body.querySelectorAll<HTMLButtonElement>('.t-dialog button')].find((item) => item.textContent?.trim() === label)
    if (!button) throw new Error('Missing native Dialog button: ' + label)
    button.click()
}

afterEach(() => {
    for (const wrapper of wraps) wrapper.unmount()
    wraps.clear()
    document.body.textContent = ''
})

describe('CDP real native components', () => {
    it('mounts every registered Widget through one List and a single Cell per entry', async () => {
        const wrapper = show(
            page(
                Object.keys(widgetRegistry)
                    .filter(isWidgetKind)
                    .map((kind) => widgetFixture(kind)),
            ),
        )
        await flushPromises()
        expect(wrapper.findAll('.t-navbar')).toHaveLength(1)
        expect(wrapper.findAll('.t-list')).toHaveLength(1)
        expect(wrapper.findAll('[data-cdp-widget]')).toHaveLength(Object.keys(widgetRegistry).length)
        expect(wrapper.findAll('.t-cell')).toHaveLength(Object.keys(widgetRegistry).length)
        expect(wrapper.findAll('.t-swipe-cell')).toHaveLength(5)
        expect(wrapper.findAll('.t-collapse-panel')).toHaveLength(1)
        expect(wrapper.find('[data-cdp-widget="cdp-secret"]').text()).not.toContain('demo-only')
    })

    it('removes the native arrow and Collapse chevron for every disabled Widget and for read-only editors', async () => {
        const disabledRows = Object.keys(widgetRegistry)
            .filter(isWidgetKind)
            .map((kind) => ({ ...widgetFixture(kind, 'disabled-' + widgetFixtureId(kind)), disabled: true }))
        const readonlyRows = Object.keys(widgetRegistry)
            .filter(isWidgetKind)
            .map((kind) => widgetFixture(kind, 'readonly-' + widgetFixtureId(kind), { readonly: true }))
        const wrapper = show(page([...disabledRows, ...readonlyRows]))
        await flushPromises()
        expect(wrapper.findAll('[data-cdp-widget^="disabled-"] .t-cell__right .t-icon-chevron-right')).toHaveLength(0)
        expect(wrapper.findAll('[data-cdp-widget^="disabled-"] .t-collapse-panel__header-icon .t-icon')).toHaveLength(0)
        const readOnlyEditors = readonlyRows.filter((widget) => 'binding' in widget && widget.binding.readonly)
        expect(readOnlyEditors.length).toBeGreaterThan(10)
        expect(
            readOnlyEditors.filter((widget) =>
                wrapper
                    .get('[data-testid="' + widget.id + '"]')
                    .find('.t-cell__right .t-icon-chevron-right')
                    .exists(),
            ),
        ).toEqual([])
        const collapse = wrapper.get('[data-testid="disabled-cdp-readonly-collapse"] .t-cell')
        expect(collapse.attributes('tabindex')).toBe('-1')
        await collapse.trigger('keydown', { key: 'Enter' })
        expect(collapse.attributes('aria-expanded')).toBe('false')
        expect(wrapper.get('[data-testid="readonly-cdp-navigation"] .t-cell').find('.t-cell__right .t-icon-chevron-right').exists()).toBe(true)
    })

    it('uses native arrows on navigation and editor entries while commands retain their own affordances', () => {
        const wrapper = show(page([widgetFixture('navigation'), widgetFixture('text'), widgetFixture('action-menu'), widgetFixture('action'), widgetFixture('confirm-action'), widgetFixture('danger-action'), widgetFixture('external-link'), widgetFixture('download')]))
        const withArrow = wrapper.findAll('[data-cdp-widget]').filter((row) => row.find('.t-cell__right .t-icon-chevron-right').exists())
        expect(withArrow.map((row) => row.attributes('data-cdp-widget'))).toEqual(['cdp-navigation', 'cdp-text'])
    })

    it('projects configured Avatars into the native trailing note and Tags after the native title', () => {
        const wrapper = show(
            page([
                { ...widgetFixture('avatar', 'right-avatar'), avatarPosition: 'right', description: 'Profile preview' },
                { ...widgetFixture('tag', 'label-tag'), tagPosition: 'label' },
            ]),
        )
        const avatar = wrapper.get('[data-testid="right-avatar"]')
        expect(avatar.get('.t-cell__note .t-avatar').text()).toBe('A')
        expect(avatar.get('.t-cell__description').text()).toBe('Profile preview')
        const heading = wrapper.get('[data-testid="label-tag"] .cdp-cell__heading')
        expect(heading.element.firstElementChild?.textContent).toBe('Tag')
        expect(heading.get('.cdp-tags__visible .t-tag').text()).toBe('Example')
    })

    it('shows wrapped Tag collections and places an Avatar after the label when a leading icon is present', () => {
        const wrapper = show(
            page([
                { ...widgetFixture('avatar', 'icon-avatar'), icon: 'user' },
                {
                    kind: 'tag',
                    id: 'tags',
                    label: 'Tags',
                    binding: {
                        read: () => [
                            { label: 'Available', theme: 'success' },
                            { label: 'Example', theme: 'primary' },
                        ],
                    },
                },
                { kind: 'tag', id: 'no-tags', label: 'No tags', tagPosition: 'label', binding: { read: () => [] } },
            ]),
        )
        const avatar = wrapper.get('[data-testid="icon-avatar"]')
        expect(avatar.find('.t-cell__left-icon').exists()).toBe(true)
        expect(avatar.find('.t-cell__left-image').exists()).toBe(false)
        expect(avatar.get('.t-cell__note .t-avatar').text()).toBe('A')
        expect(avatar.get('.t-cell').classes()).toContain('cdp-cell--center-avatar')
        expect(
            wrapper
                .get('[data-testid="tags"]')
                .findAll('.t-cell__note .cdp-tags__visible .t-tag')
                .map((tag) => tag.text()),
        ).toEqual(['Available', 'Example'])
        expect(wrapper.get('[data-testid="no-tags"]').text()).toBe('No tags')
    })

    it('goes back with the native Navbar and runs one accessible right action', async () => {
        const execute = vi.fn<() => { ok: true }>(() => ({ ok: true }))
        const dependencies = adapters()
        const config: PageConfig = {
            ...page([]),
            navbar: { title: 'Native', right: { kind: 'icon', icon: 'edit', ariaLabel: 'Edit example', actionId: 'edit' } },
            actions: { edit: { execute } },
        }
        const wrapper = show(config, dependencies)
        await wrapper.get('.t-navbar__left button').trigger('click')
        await wrapper.get('.t-navbar__right button').trigger('click')
        await flushPromises()
        expect(dependencies.navigation.back).toHaveBeenCalledTimes(1)
        expect(execute).toHaveBeenCalledTimes(1)
        expect(wrapper.get('.t-navbar__right button').attributes('aria-label')).toBe('Edit example')
    })

    it('blocks a second Navbar invocation during a write, shows rejection, and rechecks availability', async () => {
        const available = ref(true)
        let fail: (result: { ok: false; error: string }) => void = () => undefined
        const execute = vi.fn<() => Promise<{ ok: false; error: string }>>(
            () =>
                new Promise((resolve) => {
                    fail = resolve
                }),
        )
        const wrapper = show({
            ...page([]),
            navbar: { title: 'Edit', right: { kind: 'text', label: 'Save', actionId: 'save' } },
            actions: { save: { available: () => available.value, execute } },
        })
        const button = wrapper.get<HTMLButtonElement>('.t-navbar__right button')
        await button.trigger('click')
        expect(button.attributes('aria-busy')).toBe('true')
        expect(button.attributes('aria-disabled')).toBe('true')
        expect(button.find('.t-loading').exists()).toBe(true)
        await button.trigger('click')
        expect(execute).toHaveBeenCalledTimes(1)
        fail({ ok: false, error: 'Save rejected' })
        await flushPromises()
        expect(document.querySelector('.t-toast [role=alert]')?.textContent).toBe('Save rejected')
        expect(button.element.disabled).toBe(false)
        available.value = false
        await nextTick()
        expect(button.element.disabled).toBe(true)
        await button.trigger('click')
        expect(execute).toHaveBeenCalledTimes(1)
    })

    it('uses native Input and Dialog, preserves failed drafts, and only commits on confirm', async () => {
        const value = ref('Original')
        const write = vi.fn<(next: string) => { ok: true } | { ok: false; error: string }>((next) => {
            if (next === 'Rejected') return { ok: false as const, error: 'Rejected by server' }
            value.value = next
            return { ok: true as const }
        })
        const config = page([{ kind: 'text', id: 'editable', label: 'Edit', binding: { read: () => value.value, write } }])
        const wrapper = show(config)
        await wrapper.get('.t-cell').trigger('click')
        await flushPromises()
        const input = document.body.querySelector<HTMLInputElement>('.t-dialog input')
        if (!input) throw new Error('Missing native Dialog input')
        input.value = 'Rejected'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        expect(write).not.toHaveBeenCalled()
        clickDialogButton('confirm')
        await flushPromises()
        expect(write).toHaveBeenCalledTimes(1)
        expect(value.value).toBe('Original')
        expect(document.querySelector('.t-toast [role=alert]')?.textContent).toBe('Rejected by server')
        expect(document.querySelector('.t-dialog [role=alert]')).toBeNull()
        expect(input.value).toBe('Rejected')
        input.value = 'Saved'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        clickDialogButton('confirm')
        await flushPromises()
        expect(write).toHaveBeenCalledTimes(2)
        expect(value.value).toBe('Saved')
        expect(wrapper.text()).toContain('Saved')
    })

    it('mounts all fields as native FormItems and submits via Navbar once', async () => {
        const submit = vi.fn<() => { ok: true }>(() => ({ ok: true }))
        const dependencies = adapters()
        const config: PageConfig = {
            ...page([]),
            navbar: { title: 'Form', right: { kind: 'text', label: 'Save', actionId: 'fixture-submit' } },
            blocks: [{ id: 'form', kind: 'form', form: createFormFixture('native-form') }],
            actions: { 'fixture-submit': { kind: 'form', execute: submit } },
        }
        const wrapper = show(config, dependencies)
        await nextTick()
        expect(wrapper.findAll('.t-form__item')).toHaveLength(config.blocks[0]?.kind === 'form' ? config.blocks[0].form.fields.length : 0)
        expect(wrapper.get('input[name=text]').element.closest('.t-cell')).not.toBeNull()
        expect(wrapper.get('.t-slider').element.closest('.t-cell__description')).not.toBeNull()
        await wrapper.get('.t-navbar__right button').trigger('click')
        await flushPromises()
        expect(submit).toHaveBeenCalledTimes(1)
        expect(dependencies.navigation.back).toHaveBeenCalledTimes(1)
    })

    it('keeps the Textarea sheet draft through resize and validation, and discards it on Escape', async () => {
        const write = vi.fn<() => { ok: true }>(() => ({ ok: true }))
        const wrapper = show(
            page([
                {
                    kind: 'textarea',
                    id: 'notes',
                    label: 'Notes',
                    binding: { read: () => 'Original', write },
                    editor: { title: 'Edit notes', description: 'Describe your changes', maxLength: 40, validate: () => 'Please revise' },
                },
            ]),
        )
        await wrapper.get('.t-cell').trigger('click')
        await flushPromises()
        const sheet = document.querySelector<HTMLElement>('.cdp-textarea-sheet')
        const handle = sheet?.querySelector<HTMLButtonElement>('.cdp-textarea-sheet__handle')
        const input = sheet?.querySelector<HTMLTextAreaElement>('textarea')
        const confirm = [...(sheet?.querySelectorAll('button') ?? [])].find((button) => button.textContent?.trim() === 'confirm')
        if (!sheet || !handle || !input || !confirm) throw new Error('Missing native Textarea controls')
        expect(sheet.getAttribute('aria-label')).toBe('Edit notes')
        expect(sheet.textContent).toContain('Describe your changes')
        expect(sheet.querySelector('.t-textarea__indicator')?.textContent).toContain('/40')
        expect(sheet.style.getPropertyValue('--cdp-sheet-height')).toBe('0.75')
        handle.focus()
        handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
        expect(document.activeElement).toBe(input)
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
        expect(document.activeElement).toBe(handle)
        handle.click()
        await nextTick()
        expect(sheet.style.getPropertyValue('--cdp-sheet-height')).toBe('1')
        expect(handle.getAttribute('aria-label')).toBe('collapseEditor')
        handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
        await nextTick()
        expect(sheet.style.getPropertyValue('--cdp-sheet-height')).toBe('0.75')
        input.value = 'Revised'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        confirm.click()
        await flushPromises()
        const error = sheet.querySelector('[role=alert]')
        expect(error?.textContent).toBe('Please revise')
        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(error?.id)
        expect(sheet.querySelector('.cdp-text-dialog__description')?.textContent).toBe('Describe your changes')
        expect(input.value).toBe('Revised')
        expect(document.activeElement).toBe(input)
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        await flushPromises()
        expect(document.querySelector('.cdp-textarea-sheet')).toBeNull()
        expect(wrapper.text()).toContain('Original')
        expect(write).not.toHaveBeenCalled()
    })
})

describe('native editor compositions', () => {
    const editors = [
        ['text', '.t-dialog .t-input'],
        ['textarea', '.cdp-textarea-sheet .t-textarea'],
        ['password', '.t-dialog input[type=password]'],
        ['number', '.t-dialog input[type=number]'],
        ['action-sheet', '.t-action-sheet'],
        ['picker', '.t-popup .t-picker'],
        ['cascader', '.t-cascader'],
        ['tree-select', '.t-popup .t-tree-select'],
        ['color-picker', '.t-popup .t-color-picker__panel'],
        ['calendar', '.t-calendar'],
        ['date-range', '.t-calendar'],
        ['date-picker', '.t-popup .t-date-time-picker'],
        ['time-picker', '.t-popup .t-date-time-picker'],
        ['datetime-picker', '.t-popup .t-date-time-picker'],
        ['duration', '.t-popup .t-picker'],
        ['file-upload', '.cdp-widget input[type=file]'],
        ['image-upload', '.t-popup .t-upload'],
        ['avatar-upload', '.cdp-widget input[type=file]'],
        ['action-menu', '.t-action-sheet'],
        ['confirm-action', '.t-dialog'],
        ['danger-action', '.t-dialog'],
        ['form-dialog', '.cdp-textarea-sheet .t-form'],
    ] as const

    it.each(editors)('%s opens its registered TDesign control', async (kind, selector) => {
        const node = show(page([widgetFixture(kind, 'open')]))
        await node.get('.t-cell').trigger('click')
        await flushPromises()
        expect(document.body.querySelector(selector)).not.toBeNull()
    })

    it('cancels an edited draft from the native Dialog without writing it', async () => {
        const write = vi.fn<() => { ok: true }>(() => ({ ok: true }))
        const wrapper = show(page([{ kind: 'text', id: 'draft', label: 'Draft', binding: { read: () => 'Initial', write } }]))
        await wrapper.get('.t-cell').trigger('click')
        await flushPromises()
        const input = document.body.querySelector<HTMLInputElement>('.t-dialog input')
        if (!input) throw new Error('Missing input')
        input.value = 'Abandoned'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        const cancel = [...document.body.querySelectorAll<HTMLButtonElement>('.t-dialog button')].find((item) => item.textContent?.trim() === 'cancel')
        if (!cancel) throw new Error('Missing cancel')
        cancel.click()
        await flushPromises()
        expect(wrapper.text()).toContain('Initial')
        expect(write).not.toHaveBeenCalled()
    })

    it('uses change exactly once for a keyboard Switch and rolls back when writing fails', async () => {
        const write = vi.fn<(value: boolean) => { ok: false; error: string }>(() => ({ ok: false, error: 'Blocked by service' }))
        const wrapper = show(page([{ kind: 'switch', id: 'switch', label: 'Switch', binding: { read: () => false, write } }]))
        const control = wrapper.get('[role="switch"]')
        await control.trigger('keydown', { key: ' ' })
        await flushPromises()
        expect(write).toHaveBeenCalledTimes(1)
        expect(write.mock.lastCall?.[0]).toBe(true)
        expect(control.attributes('aria-checked')).toBe('false')
        expect(wrapper.find('[role=alert]').exists()).toBe(false)
        expect(document.querySelector('.t-toast [role=alert]')?.textContent).toBe('Blocked by service')
    })
})

it('flushes a Stepper preview before leaving and retains the route when that write fails', async () => {
    const value = ref(3)
    const available = ref(true)
    const write = vi.fn((next: number) => {
        if (next === 5) return { ok: false as const, error: 'Write rejected' }
        value.value = next
        return { ok: true as const }
    })
    const fixture: WidgetConfig<'stepper'> = {
        id: 'pending-stepper',
        kind: 'stepper',
        label: 'Preview rows',
        binding: { read: () => value.value, write, available: () => available.value },
    }
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/', component: defineComponent(() => () => h(CdpPage, { config: page([fixture]), adapters: adapters() })) },
            { path: '/other', component: defineComponent(() => () => h('p', 'Destination')) },
        ],
    })
    await router.push('/')
    const root = mount(RouterView, { attachTo: document.body, global: { plugins: [router] } })
    wraps.add(root)
    expect(await router.push('/other')).toBeUndefined()
    expect(write).not.toHaveBeenCalled()
    await router.push('/')
    const plus = root.get('.t-stepper__plus')
    await plus.trigger('click')
    expect(await router.push('/other')).toBeUndefined()
    expect(write).toHaveBeenCalledExactlyOnceWith(4, expect.any(AbortSignal))
    expect(value.value).toBe(4)

    await router.push('/')
    await root.get('.t-stepper__plus').trigger('click')
    expect(isNavigationFailure(await router.push('/other'), NavigationFailureType.aborted)).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
    expect(root.get<HTMLInputElement>('.t-stepper input').element.value).toBe('4')
    expect(write).toHaveBeenLastCalledWith(5, expect.any(AbortSignal))

    await root.get('.t-stepper__minus').trigger('click')
    available.value = false
    await nextTick()
    expect(await router.push('/other')).toBeUndefined()
    expect(write).toHaveBeenCalledTimes(2)
})

it('keeps the dirty native Form on a canceled route change and discards it on approval', async () => {
    const dependencies = adapters()
    const config: PageConfig = {
        ...page([]),
        blocks: [{ id: 'draft', kind: 'form', form: createFormFixture('router-editor') }],
    }
    const editor = defineComponent(() => () => h(CdpPage, { config, adapters: dependencies }))
    const destination = defineComponent(() => () => h('main', 'Destination'))
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/edit/:id', component: editor },
            { path: '/destination', component: destination },
        ],
    })
    await router.push('/edit/1')
    const wrapper = mount(RouterView, { attachTo: document.body, global: { plugins: [router] } })
    wraps.add(wrapper)
    const input = wrapper.get<HTMLInputElement>('input[name=text]')
    await input.setValue('Unsaved draft')
    const update = router.push('/edit/2')
    await flushPromises()
    expect(document.querySelector('.t-dialog')?.textContent).toContain('discardDescription')
    clickDialogButton('keepEditing')
    expect(isNavigationFailure(await update, NavigationFailureType.aborted)).toBe(true)
    expect(router.currentRoute.value.path).toBe('/edit/1')
    expect(input.element.value).toBe('Unsaved draft')
    const leave = router.push('/destination')
    await flushPromises()
    clickDialogButton('discard')
    expect(await leave).toBeUndefined()
    expect(wrapper.get('main').text()).toBe('Destination')
})

it('collects native text, number, group, picker, and upload values in a single Form draft', async () => {
    const submit = vi.fn<(data: FormData) => { ok: true }>(() => ({ ok: true }))
    const fixtures = createFormFixture('interactive-form')
    const config: PageConfig = {
        ...page([]),
        navbar: { title: 'Edit', right: { kind: 'text', label: 'Save', actionId: 'fixture-submit' } },
        blocks: [{ id: 'form', kind: 'form', form: fixtures }],
        actions: { 'fixture-submit': { kind: 'form', execute: submit } },
    }
    const wrapper = show(config)
    await wrapper.get('input[name=text]').setValue('Saved draft')
    const notesEntry = wrapper.findAll('[role=button]').find((row) => row.attributes('aria-label')?.startsWith('Notes '))
    expect(notesEntry).toBeDefined()
    await notesEntry?.trigger('click')
    const notes = document.querySelector<HTMLTextAreaElement>('.cdp-textarea-sheet textarea')
    if (!notes) throw new Error('Missing native Sheet textarea')
    notes.value = 'Extra notes'
    notes.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    document.querySelectorAll<HTMLButtonElement>('.cdp-textarea-sheet button').forEach((button) => {
        if (button.textContent === 'confirm') button.click()
    })
    await nextTick()
    await wrapper.get('input[name=password]').setValue('local-demo-password')
    await wrapper.get('input[name=number]').setValue('')
    await wrapper.get('.t-stepper__plus').trigger('click')
    await wrapper.get('[aria-label=Enabled]').trigger('keydown', { key: ' ' })
    await wrapper.get('[aria-label="Opt in"]').trigger('keydown', { key: 'Enter' })
    for (const [label, choice, key] of [
        ['Radio', 'input[aria-label=Manual]', 'Enter'],
        ['Checkbox group', '[role=checkbox][aria-label=Automatic]', ' '],
    ] as const) {
        await wrapper.get(`[role=button][aria-label^="${label} "]`).trigger('click')
        await flushPromises()
        const panel = document.querySelector('.cdp-selector')
        const option = panel?.querySelector(choice)
        const confirm = Array.from(panel?.querySelectorAll('button') ?? []).find((button) => button.textContent === 'confirm')
        if (!option || !confirm) throw new Error('Missing native group choices or confirm')
        option.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
        await flushPromises()
        confirm.click()
        await flushPromises()
    }
    await wrapper.get('[role=button][aria-label^="Picker "]').trigger('click')
    await flushPromises()
    const picker = document.querySelector<HTMLElement>('.t-picker__confirm')
    if (!picker) throw new Error('Missing form picker confirm')
    picker.click()
    await flushPromises()
    const local = new File(['local'], 'draft.txt', { type: 'text/plain' })
    await wrapper.get('[role=button][aria-label^="Upload "]').trigger('click')
    await flushPromises()
    const fileInput = document.querySelector<HTMLInputElement>('.cdp-upload-editor input[type=file]')
    if (!fileInput) throw new Error('Missing staged file chooser')
    Object.defineProperty(fileInput, 'files', { value: [local] })
    fileInput.dispatchEvent(new Event('change', { bubbles: true }))
    await flushPromises()
    document.querySelector<HTMLButtonElement>('.cdp-upload-editor .cdp-panel-actions button:last-child')?.click()
    await flushPromises()
    expect(submit).not.toHaveBeenCalled()
    await wrapper.get('.t-navbar__right button').trigger('click')
    await flushPromises()
    expect(submit).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
            text: 'Saved draft',
            textarea: 'Extra notes',
            password: 'local-demo-password',
            number: null,
            stepper: 3,
            switch: false,
            checkbox: true,
            'radio-group': 'manual',
            'checkbox-group': ['manual', 'automatic'],
            picker: ['automatic'],
            upload: [local],
            readonly: 'Visible but not editable',
        }),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
})

it('restores and records scroll by CDP page ID and offers an empty List state', async () => {
    const read = vi.fn<(id: string) => number>(() => 120)
    const write = vi.fn<(id: string, offset: number) => void>()
    const wrapper = show(page([]), { ...adapters(), scroll: { read, write } })
    const scroll = wrapper.get<HTMLElement>('.cdp-content')
    expect(read).toHaveBeenCalledExactlyOnceWith('test')
    expect(scroll.element.scrollTop).toBe(120)
    scroll.element.scrollTop = 180
    await scroll.trigger('scroll')
    expect(write).toHaveBeenCalledExactlyOnceWith('test', 180)
    await wrapper.setProps({ config: { ...page([]), blocks: [] } })
    expect(wrapper.get('.t-empty').text()).toBe('empty')
})

it('validates a native Form and shows service field errors before letting the user retry', async () => {
    const submit = vi.fn<(data: FormData) => FormWriteResult>((data) => (data.text === 'Reserved name' ? { ok: false, error: 'Rename failed', fields: { text: 'Already in use' } } : { ok: true }))
    const config: PageConfig = {
        ...page([]),
        navbar: { title: 'Form', right: { kind: 'text', label: 'Save', actionId: 'fixture-submit' } },
        blocks: [
            {
                id: 'form',
                kind: 'form',
                form: {
                    id: 'validated',
                    title: 'Validated editor',
                    fields: [{ kind: 'text', name: 'text', label: 'Name' }],
                    initial: { text: '' },
                    rules: { text: [{ required: true, message: 'Name is required' }] },
                    submitActionId: 'fixture-submit',
                },
            },
        ],
        actions: { 'fixture-submit': { kind: 'form', execute: submit } },
    }
    const wrapper = show(config)
    const input = wrapper.get<HTMLInputElement>('input[name=text]')
    const save = wrapper.get('.t-navbar__right button')
    const scrollToError = vi.fn<(options: ScrollIntoViewOptions) => void>()
    Object.defineProperty(wrapper.get('.t-form__item').element, 'scrollIntoView', { value: scrollToError })
    await save.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Name is required')
    expect(scrollToError).toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
    await input.setValue('Reserved name')
    await save.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Already in use')
    expect(wrapper.find('[role=alert]').exists()).toBe(false)
    expect(input.element.value).toBe('Reserved name')
    await input.setValue('Available name')
    await save.trigger('click')
    await flushPromises()
    expect(submit.mock.calls.map(([value]) => value.text)).toEqual(['Reserved name', 'Available name'])
    expect(wrapper.text()).not.toContain('Already in use')
})

it('passes the current Form draft to field-level native validators', async () => {
    const submit = vi.fn<(data: FormData) => { ok: true }>(() => ({ ok: true }))
    const config: PageConfig = {
        ...page([]),
        navbar: { title: 'Form', right: { kind: 'text', label: 'Save', actionId: 'fixture-submit' } },
        blocks: [
            {
                id: 'form',
                kind: 'form',
                form: {
                    id: 'cross-field',
                    title: 'Cross-field',
                    initial: { text: 'Original', budget: 1 },
                    fields: [
                        { kind: 'text', name: 'text', label: 'Name' },
                        {
                            kind: 'number',
                            name: 'budget',
                            label: 'Budget',
                            rules: [
                                {
                                    validator: (value: unknown, context) => {
                                        const name: unknown = context?.formData.text
                                        return context?.name === 'budget' && typeof value === 'number' && typeof name === 'string' && value >= name.length
                                    },
                                    message: 'Increase the budget',
                                },
                            ],
                        },
                    ],
                    submitActionId: 'fixture-submit',
                },
            },
        ],
        actions: { 'fixture-submit': { kind: 'form', execute: submit } },
    }
    const wrapper = show(config)
    const save = wrapper.get('.t-navbar__right button')
    const budget = wrapper.get('input[name=budget]')
    Object.defineProperty(wrapper.get('.t-form__item:last-child').element, 'scrollIntoView', { value: () => undefined })
    await wrapper.get('input[name=text]').setValue('Short')
    await save.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Increase the budget')
    expect(submit).not.toHaveBeenCalled()
    await budget.setValue('5')
    await save.trigger('click')
    await flushPromises()
    expect(submit).toHaveBeenCalledExactlyOnceWith({ text: 'Short', budget: 5 }, expect.anything())
})

it('submits the legacy form-dialog config in a Sheet locally and closes only after confirmed success', async () => {
    const submit = vi.fn<(data: FormData) => { ok: true }>(() => ({ ok: true }))
    const widget = widgetFixture('form-dialog', 'compact')
    const dependencies = adapters()
    const config: PageConfig = { ...page([widget]), actions: { 'fixture-submit': { kind: 'form', execute: submit } } }
    const wrapper = show(config, dependencies)
    const cell = wrapper.get('.t-cell')
    await cell.trigger('click')
    await flushPromises()
    expect(document.querySelectorAll('.cdp-textarea-sheet .t-form__item')).toHaveLength(3)
    document.querySelector<HTMLButtonElement>('.cdp-textarea-sheet__header button:first-child')?.click()
    await flushPromises()
    expect(submit).not.toHaveBeenCalled()
    await cell.trigger('click')
    await flushPromises()
    document.querySelector<HTMLButtonElement>('.cdp-textarea-sheet__confirm')?.click()
    await flushPromises()
    expect(submit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: 'Example', number: 5, switch: true }), expect.anything())
    expect(document.querySelector('.cdp-textarea-sheet')).toBeNull()
    expect(dependencies.navigation.back).not.toHaveBeenCalled()
})

it('copies a read-only value and hides a revealed secret when its entry becomes invisible', async () => {
    const visible = ref(true)
    const dependencies = adapters()
    const wrapper = show(page([widgetFixture('copy-text', 'copy'), { ...widgetFixture('secret', 'secret'), visible: () => visible.value }]), dependencies)
    const copy = wrapper.get('[data-testid=copy] .t-cell')
    await copy.trigger('keydown', { key: 'Tab' })
    expect(dependencies.browser.copy).not.toHaveBeenCalled()
    for (const [index, action] of [
        () => copy.trigger('keydown', { key: 'Enter' }),
        () => copy.get('.t-cell__title').trigger('click'),
        () => copy.get('.t-cell__note').trigger('click'),
        () => copy.get('.t-cell__right-icon').trigger('click'),
    ].entries()) {
        await action()
        await flushPromises()
        expect(dependencies.browser.copy).toHaveBeenCalledTimes(index + 1)
        expect(dependencies.browser.copy).toHaveBeenLastCalledWith('Example text')
    }
    expect(wrapper.find('[data-testid=copy] [role=status]').exists()).toBe(false)
    expect(document.querySelector('.t-toast [role=status]')?.textContent).toBe('copied')
    const secret = () => wrapper.get('[data-testid=secret] .t-cell')
    expect(secret().text()).not.toContain('demo-only')
    await secret().get('button').trigger('click')
    expect(secret().text()).toContain('demo-only')
    visible.value = false
    await nextTick()
    expect(wrapper.find('[data-testid=secret]').exists()).toBe(false)
    visible.value = true
    await nextTick()
    expect(secret().text()).not.toContain('demo-only')
})

it('uses a Toast for copy failures and hides icons for unavailable actions', async () => {
    const dependencies = adapters()
    dependencies.browser.copy = vi.fn<PageAdapters['browser']['copy']>(async () => {
        throw new Error('Clipboard denied')
    })
    const enabled = ref(true)
    const wrapper = show(page([widgetFixture('copy-text', 'failing-copy'), { ...widgetFixture('copy-text', 'disabled-copy'), disabled: true }, { kind: 'copy-text', id: 'empty-copy', label: 'Empty copy', binding: { read: () => '' } }, { ...widgetFixture('secret', 'secret'), disabled: () => !enabled.value }, widgetFixture('secret', 'empty-secret', { empty: true })]), dependencies)
    const failedCopy = wrapper.get('[data-testid="failing-copy"]')
    await failedCopy.get('.t-cell').trigger('click')
    await flushPromises()
    expect(document.body.querySelector('.t-toast [role=alert]')?.textContent).toBe('copyFailed')
    expect(failedCopy.find('[role=alert]').exists()).toBe(false)
    for (const id of ['disabled-copy', 'empty-copy', 'empty-secret']) {
        const row = wrapper.get(`[data-testid="${id}"]`)
        expect(row.find('.t-cell__right-icon').exists()).toBe(false)
        await row.get('.t-cell').trigger('click')
    }
    expect(dependencies.browser.copy).toHaveBeenCalledTimes(1)
    const secret = wrapper.get('[data-testid="secret"]')
    await secret.get('button').trigger('click')
    expect(secret.text()).toContain('demo-only')
    enabled.value = false
    await nextTick()
    expect(secret.text()).not.toContain('demo-only')
    expect(secret.find('.t-cell__right-icon').exists()).toBe(false)
    enabled.value = true
    await nextTick()
    expect(secret.text()).not.toContain('demo-only')
})

it('cancels a read-only change when a setting is disabled during a pending write', async () => {
    const disabled = ref(false)
    const initial = widgetFixture('text', 'pending-text')
    let active: AbortSignal | undefined
    const write = vi.fn<NonNullable<typeof initial.binding.write>>((_value, signal) => {
        active = signal
        return new Promise((resolve) => signal.addEventListener('abort', () => resolve({ ok: false, error: 'Canceled' }), { once: true }))
    })
    const wrapper = show(page([{ ...initial, disabled: () => disabled.value, binding: { ...initial.binding, write } }]))
    await wrapper.get('.t-cell').trigger('click')
    await flushPromises()
    clickDialogButton('confirm')
    await flushPromises()
    expect(write).toHaveBeenCalledTimes(1)
    expect(active?.aborted).toBe(false)
    disabled.value = true
    await flushPromises()
    expect(active?.aborted).toBe(true)
    expect(document.querySelector('.t-dialog')).toBeNull()
    expect(wrapper.get('.t-cell').attributes('aria-disabled')).toBe('true')
})

it('switches native swipe panels, blocks tap-through and offers the same action from the keyboard', async () => {
    const dependencies = adapters()
    const execute = vi.fn<() => { ok: true }>(() => ({ ok: true }))
    const config = page([widgetFixture('swipe-navigation', 'left'), widgetFixture('swipe-action', 'right')])
    const wrapper = show({ ...config, actions: { ...config.actions, 'fixture-action': { execute } } }, dependencies)
    const left = wrapper.get('[data-testid=left]')
    const right = wrapper.get('[data-testid=right]')
    for (const row of [left, right]) {
        Object.defineProperty(row.get('.t-swipe-cell__right').element, 'clientWidth', { value: 100 })
    }
    async function drag(cell: Element, end: 'touchend' | 'touchcancel') {
        function gesture(type: string, clientX: number) {
            const event = new Event(type, { bubbles: true, cancelable: true })
            const points = [{ clientX, clientY: 15 }]
            Object.defineProperties(event, { touches: { value: points }, changedTouches: { value: points } })
            cell.dispatchEvent(event)
        }
        gesture('touchstart', 200)
        gesture('touchmove', 60)
        gesture(end, 60)
        await flushPromises()
    }
    const leftCell = left.get('.t-cell')
    const rightCell = right.get('.t-cell')
    const leftPanel = left.get('.cdp-swipe-actions')
    const rightPanel = right.get('.cdp-swipe-actions')
    await flushPromises()
    await drag(leftCell.element, 'touchend')
    expect(leftPanel.attributes('aria-hidden')).toBeUndefined()
    await drag(rightCell.element, 'touchend')
    expect(leftPanel.attributes('aria-hidden')).toBe('true')
    expect(rightPanel.attributes('aria-hidden')).toBeUndefined()
    await rightCell.trigger('click')
    expect(execute).not.toHaveBeenCalled()
    expect(rightPanel.attributes('aria-hidden')).toBe('true')
    await drag(rightCell.element, 'touchcancel')
    expect(rightPanel.attributes('aria-hidden')).toBe('true')
    await drag(rightCell.element, 'touchend')
    await rightPanel.get('button').trigger('click')
    await flushPromises()
    expect(execute).toHaveBeenCalledTimes(1)
    await drag(leftCell.element, 'touchend')
    await left.get('[role=group]').trigger('keydown', { key: 'Escape' })
    expect(leftPanel.attributes('aria-hidden')).toBe('true')
    await left.get('[role=group]').trigger('keydown', { key: 'ContextMenu' })
    expect(dependencies.navigation.navigate).toHaveBeenCalledExactlyOnceWith({ name: 'widget-gallery' })
})

it('revokes an open avatar preview without unlocking the read-only editor', async () => {
    const allowed = ref(true)
    const widget: WidgetConfig<'avatar-upload'> = {
        ...widgetFixture('avatar-upload', 'stored-avatar'),
        avatar: { fallback: 'A', src: '/mock/sticker.png' },
        allowPreview: () => allowed.value,
        binding: { read: () => null, readonly: true },
    }
    const wrapper = show(page([widget]))
    const avatar = wrapper.get('.cdp-avatar-preview__trigger')
    expect(wrapper.findAll('.cdp-widget button')).toHaveLength(1)
    await avatar.trigger('click')
    await flushPromises()
    expect(document.querySelector('.t-dialog img')?.getAttribute('src')).toBe('/mock/sticker.png')
    expect(document.querySelector('.cdp-upload-editor')).toBeNull()

    allowed.value = false
    await flushPromises()
    expect(wrapper.find('.cdp-avatar-preview__trigger').exists()).toBe(false)
    expect(document.querySelector('.t-dialog img')).toBeNull()
    expect(wrapper.get('.t-avatar img').attributes('src')).toBe('/mock/sticker.png')
})

it('uses the originating swipe commands and follows a live permission change without navigation', async () => {
    const allowed = ref(true)
    const execute = vi.fn(() => ({ ok: true as const }))
    const other = vi.fn(() => ({ ok: true as const }))
    const fixture: WidgetConfig<'swipe-navigation'> = {
        ...widgetFixture('swipe-navigation', 'swipe-inline'),
        actions: [{ actionId: 'first', label: 'First' }, { actionId: 'second', label: 'Second' }],
    }
    const dependencies: PageAdapters = { ...adapters(), swipeKeyboard: 'inline' }
    const wrapper = show({
        ...page([fixture]),
        actions: { first: { available: () => allowed.value, execute }, second: { execute: other } },
    }, dependencies)
    const origin = wrapper.get('[role=group]')
    ;(origin.element as HTMLElement).focus()
    const viewport = wrapper.get('.cdp-content').element
    viewport.scrollTop = 160
    await origin.trigger('keydown', { key: 'F10', shiftKey: true })
    await flushPromises()
    expect(document.activeElement?.textContent).toBe('First')

    allowed.value = false
    await flushPromises()
    expect(wrapper.findAll('.cdp-swipe-actions button').map((button) => button.text())).toEqual(['Second'])
    expect(document.activeElement?.textContent).toBe('Second')
    await wrapper.get('.cdp-swipe-actions button').trigger('click')
    await flushPromises()
    expect(execute).not.toHaveBeenCalled()
    expect(other).toHaveBeenCalledTimes(1)
    expect(dependencies.navigation.navigate).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(origin.element)
    expect(viewport.scrollTop).toBe(160)
})

it('restores the plain Card Cell when every swipe action becomes unavailable', async () => {
    const available = ref(true)
    const fixture = widgetFixture('swipe-navigation', 'swipe-permission')
    const dependencies = adapters()
    const config: PageConfig = {
        ...page([fixture]),
        blocks: [{ kind: 'group', id: 'records', title: 'Records', widgets: [fixture] }],
        actions: { 'fixture-action': { available: () => available.value, execute: () => ({ ok: true }) } },
    }
    const wrapper = show(config, dependencies)
    expect(wrapper.find('.t-swipe-cell .t-cell').exists()).toBe(true)
    expect(wrapper.find('[role=group]').exists()).toBe(true)
    available.value = false
    await flushPromises()
    expect(wrapper.find('.t-swipe-cell').exists()).toBe(false)
    expect(wrapper.get('.t-cell').element.closest('.t-cell-group--card')).toBeTruthy()
    expect(wrapper.find('[role=group]').exists()).toBe(false)
    expect(wrapper.find('.cdp-swipe-actions button').exists()).toBe(false)
    await wrapper.get('.t-cell').trigger('click')
    await flushPromises()
    expect(dependencies.navigation.navigate).toHaveBeenCalledExactlyOnceWith({ name: 'widget-gallery' })
})

it('keeps native Search outside Cards and resets the remote query from the clear button by keyboard', async () => {
    const requests: string[] = []
    const base = page([])
    const wrapper = show({
        ...base,
        search: { label: 'Search members', placeholder: 'Find a member' },
        blocks: [
            {
                id: 'matches',
                kind: 'remote',
                rowKind: 'readonly',
                pagination: 'none',
                skeleton: { count: 1, layout: { template: 'S1' } },
                source: {
                    async load({ query }) {
                        requests.push(query)
                        return { items: [widgetFixture('readonly', 'one-result')], nextCursor: null }
                    },
                },
            },
        ],
    })
    await flushPromises()
    const search = wrapper.get('.t-search')
    expect(search.element.closest('.t-cell, .t-form, .t-list')).toBeNull()
    expect(wrapper.get('.cdp-navbar').element.compareDocumentPosition(search.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(search.element.compareDocumentPosition(wrapper.get('.cdp-list').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const input = search.get('input')
    expect(input.attributes('aria-label')).toBe('Search members')
    expect(input.attributes('placeholder')).toBe('Find a member')
    await input.trigger('keydown', { key: 'Enter' })
    await input.setValue('Alex')
    await flushPromises()
    await vi.waitFor(() => expect(requests).toEqual(['', 'Alex']))
    const clear = search.get('[aria-label=clearSearch]')
    expect(clear.attributes('tabindex')).toBe('0')
    await clear.trigger('keydown', { key: 'Tab' })
    expect(input.element.value).toBe('Alex')
    await clear.trigger('keydown', { key: ' ' })
    await flushPromises()
    expect(input.element.value).toBe('')
    await vi.waitFor(() => expect(requests).toEqual(['', 'Alex', '']))
})

it('renders a disclosure directory inside the shared List and opens its control without adding a Card', async () => {
    const expanded = ref(false)
    const dependencies = adapters()
    const wrapper = mount(CdpPage, {
        attachTo: document.body,
        global: {
            provide: {
                [catalogExpansion as symbol]: {
                    enabled: () => true,
                    expanded: () => expanded.value,
                    change: (_id: string, value: boolean) => {
                        expanded.value = value
                    },
                },
            },
        },
        props: {
            config: { ...page([]), blocks: [{ kind: 'group', id: 'navigation', title: 'Navigation', widgets: [widgetFixture('navigation', 'directory-link')] }] },
            adapters: dependencies,
        },
    })
    wraps.add(wrapper)
    const header = wrapper.get('.t-collapse-panel__header')
    expect(header.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-cdp-widget=directory-link]').exists()).toBe(false)
    await header.trigger('keydown', { key: ' ' })
    expect(header.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.t-cell-group--card')).toHaveLength(1)
    await wrapper.get('.t-cell-group--card [data-cdp-widget=directory-link] .t-cell').trigger('click')
    expect(dependencies.navigation.navigate).toHaveBeenCalledExactlyOnceWith({ name: 'widget-gallery' })
})

it('coalesces adjacent static blocks without crossing explicit or hidden group boundaries', async () => {
    const visible = ref(false)
    const row = (id: string) => widgetFixture('readonly', id)
    const wrapper = show({
        ...page([]),
        blocks: [
            { kind: 'static', id: 'first-run', widgets: [row('a'), { ...row('optional'), visible: () => visible.value }] },
            { kind: 'static', id: 'continuation', widgets: [row('b')] },
            { kind: 'group', id: 'explicit', title: 'Explicit group', widgets: [{ ...row('nested'), visible: () => visible.value }] },
            { kind: 'static', id: 'second-run', widgets: [row('c')] },
            { kind: 'static', id: 'end', widgets: [] },
        ],
    })
    const groups = () => wrapper.findAll('.t-cell-group--card').map((group) => group.findAll('[data-cdp-widget]').map((item) => item.attributes('data-cdp-widget')))
    expect(groups()).toEqual([['a', 'b'], ['c']])
    expect(wrapper.find('.t-cell-group__title').exists()).toBe(false)
    const existing = wrapper.get('[data-cdp-widget=b]').element
    visible.value = true
    await nextTick()
    expect(groups()).toEqual([['a', 'optional', 'b'], ['nested'], ['c']])
    expect(wrapper.get('.t-cell-group__title').text()).toBe('Explicit group')
    expect(wrapper.get('[data-cdp-widget=b]').element).toBe(existing)
})

it('keeps a native Collapse inside its card through keyboard, disability and reopen', async () => {
    const disabled = ref(false)
    const wrapper = show(
        page([
            {
                ...widgetFixture('readonly-collapse', 'long-disclosure'),
                disabled: () => disabled.value,
                disabledReason: 'Unavailable now',
                icon: 'edit',
            },
        ]),
    )
    const button = wrapper.get('.t-cell-group--card .t-collapse-panel__header')
    expect(wrapper.findAll('.t-cell')).toHaveLength(1)
    expect(button.attributes('aria-controls')).toBeUndefined()
    await button.trigger('keydown', { key: 'Enter' })
    const content = button.attributes('aria-controls')
    expect(content).toBeTruthy()
    expect(document.getElementById(content ?? '')?.closest('.t-cell-group--card')).toBeTruthy()
    await button.trigger('keydown', { key: ' ' })
    expect(button.attributes('aria-expanded')).toBe('false')
    disabled.value = true
    await nextTick()
    expect(button.text()).toContain('Unavailable now')
    expect(button.attributes('tabindex')).toBe('-1')
    await button.trigger('keydown', { key: 'Enter' })
    expect(button.attributes('aria-expanded')).toBe('false')
    disabled.value = false
    await nextTick()
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
})

it('keeps grouped Skeletons local to each native List and retries initial and later failures', async () => {
    let initialFailure = true
    let laterFailure = true
    const config: PageConfig = {
        ...page([]),
        blocks: [
            { kind: 'static', id: 'static', widgets: [{ kind: 'readonly', id: 'static-row', label: 'Static content', binding: { read: () => 'Visible' } }] },
            {
                kind: 'remote',
                id: 'remote',
                rowKind: 'readonly',
                pagination: 'cursor',
                paginationTrigger: 'manual',
                group: { title: 'Remote content', description: 'Remote description' },
                skeleton: { count: 2, layout: { template: 'S1', description: true } },
                source: {
                    async load({ cursor }) {
                        if (!cursor && initialFailure) {
                            initialFailure = false
                            throw new Error('Initial error')
                        }
                        if (cursor && laterFailure) {
                            laterFailure = false
                            throw new Error('Paging error')
                        }
                        const id = cursor ?? 'first'
                        return { items: [{ id, kind: 'readonly', label: 'Row ' + id, binding: { read: () => id } }], nextCursor: cursor ? null : 'next' }
                    },
                },
            },
        ],
    }
    const wrapper = show(config)
    expect(wrapper.findAll('.t-list')).toHaveLength(2)
    expect(wrapper.get('[data-testid="static-row"]').text()).toContain('Static content')
    expect(wrapper.find('.cdp-skeleton').exists()).toBe(true)
    await flushPromises()
    expect(wrapper.text()).toContain('loadFailed')
    await wrapper.get('[data-cdp-block="remote"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Row first')
    const loading = wrapper.get('[data-cdp-block="remote"] .t-list__loading--wrapper')
    expect(loading.attributes('role')).toBe('button')
    await loading.trigger('keydown', { key: ' ' })
    await flushPromises()
    expect(loading.get('button').text()).toBe('retry')
    expect(loading.get('button').attributes('aria-label')).toBe('retryLoadMore')
    expect(wrapper.find('.t-empty').exists()).toBe(false)
    expect(wrapper.text()).toContain('Row first')
    await wrapper.get('[data-cdp-block="remote"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Row next')
    expect(loading.attributes('role')).toBeUndefined()
})

it('renders all registered native Skeleton layouts, including multiline and action placeholders', () => {
    const examples = [
        ['readonly', { template: 'S1' }],
        ['textarea', { template: 'S2', description: true }],
        ['avatar', { template: 'S3' }],
        ['avatar', { template: 'S3', avatarPosition: 'right' }],
        ['switch', { template: 'S4' }],
        ['readonly-multiline', { template: 'S5', lines: 4 }],
        ['navigation', { template: 'S6' }],
    ] as const
    const blocks = examples.map(([rowKind, layout]) => ({
        kind: 'remote',
        id: 'avatarPosition' in layout ? 'S3-right' : layout.template,
        rowKind,
        pagination: 'none',
        skeleton: { count: 1, layout },
        source: { load: () => new Promise<never>(() => undefined) },
    }))
    const config = { ...page([]), blocks }
    assertPageConfig(config)
    const wrapper = show(config)
    for (const [id, elements] of [
        ['S1', 2],
        ['S2', 4],
        ['S3', 3],
        ['S3-right', 3],
        ['S4', 2],
        ['S5', 5],
        ['S6', 2],
    ] as const) {
        const skeleton = wrapper.get('[data-cdp-block=' + id + '] .cdp-skeleton')
        expect(skeleton.attributes('aria-busy')).toBe('true')
        expect(skeleton.findAll('.t-skeleton__row')).toHaveLength(elements)
        expect(skeleton.findAll('[tabindex]')).toHaveLength(0)
    }
    const rightAvatar = wrapper.get('[data-cdp-block=S3-right] .cdp-skeleton')
    expect(rightAvatar.find('.t-cell__left-image').exists()).toBe(false)
    expect(rightAvatar.find('.t-cell__note .t-skeleton').exists()).toBe(true)
})

it('restarts every remote source at its first cursor for one pull-down refresh', async () => {
    const requests: Array<[string, string | null]> = []
    const block = (id: string) =>
        ({
            id,
            kind: 'remote',
            rowKind: 'readonly',
            pagination: 'cursor',
            skeleton: { count: 1, layout: { template: 'S1' } },
            source: {
                async load({ cursor }: { cursor: string | null }) {
                    requests.push([id, cursor])
                    return { items: [widgetFixture('readonly', id + '-row')], nextCursor: 'next' }
                },
            },
        }) as const
    const config: PageConfig = { ...page([]), pullToRefresh: true, blocks: [block('one'), block('two')] }
    const wrapper = show(config)
    await flushPromises()
    const pull = wrapper.getComponent(PullDownRefresh)
    const refresh = pull.props('onRefresh')
    refresh?.()
    refresh?.()
    await nextTick()
    expect(pull.props('value')).toBe(true)
    await flushPromises()
    expect(pull.props('value')).toBe(false)
    expect(requests).toEqual([
        ['one', null],
        ['two', null],
        ['one', null],
        ['two', null],
    ])
})

it('runs active native action rows and routes via the browser and navigation adapters', async () => {
    const dependencies = adapters()
    const action = vi.fn<() => { ok: true }>(() => ({ ok: true }))
    const config = page(
        ['copy-text', 'navigation', 'external-link', 'action', 'danger-action', 'secret', 'download', 'share'].flatMap((kind) => {
            const entry = Object.entries(widgetRegistry).find(([id]) => id === kind)?.[1]
            return entry && isWidgetKind(kind) ? [widgetFixture(kind)] : []
        }),
    )
    config.actions = { ...config.actions, 'fixture-action': { execute: action } }
    const wrapper = show(config, dependencies)
    async function clickRow(kind: string) {
        await wrapper.get(`[data-testid="cdp-${kind}"] .t-cell`).trigger('click')
        await flushPromises()
    }
    await clickRow('copy-text')
    expect(dependencies.browser.copy).toHaveBeenCalledWith('Example text')
    await clickRow('navigation')
    expect(dependencies.navigation.navigate).toHaveBeenCalledWith({ name: 'widget-gallery' })
    await clickRow('external-link')
    expect(dependencies.browser.open).toHaveBeenCalledWith(new URL('https://example.com/'))
    await clickRow('action')
    expect(action).toHaveBeenCalledTimes(1)
    await clickRow('danger-action')
    expect(action).toHaveBeenCalledTimes(1)
    clickDialogButton('confirm')
    await flushPromises()
    expect(action).toHaveBeenCalledTimes(2)
    await clickRow('download')
    await clickRow('share')
    expect(action).toHaveBeenCalledTimes(3)
    expect(wrapper.get('[data-testid="cdp-share"]').text()).toContain('Sharing is unavailable')
    await wrapper.get('[data-testid="cdp-secret"] .t-cell button').trigger('click')
    expect(wrapper.get('[data-testid="cdp-secret"]').text()).toContain('demo-only')
    await wrapper.get('[data-testid="cdp-secret"] .t-cell button').trigger('click')
    expect(wrapper.get('[data-testid="cdp-secret"]').text()).not.toContain('demo-only')
})

it('uses native Slider keyboard edits once per event and opens a structured readonly Collapse', async () => {
    const value = ref(40)
    const write = vi.fn<(next: number, signal: AbortSignal) => { ok: true }>((next) => {
        value.value = next
        return { ok: true as const }
    })
    const wrapper = show(
        page([
            { id: 'level', kind: 'slider', label: 'Level', binding: { read: () => value.value, write } },
            { id: 'collapsed', kind: 'readonly-collapse', label: 'Structured text', binding: { read: () => ({ items: [{ label: 'Section', value: 'Detail' }] }) } },
        ]),
    )
    await flushPromises()
    const handle = wrapper.get('.t-slider__dot')
    expect(handle.attributes('role')).toBe('slider')
    await handle.trigger('keydown', { key: 'End' })
    await flushPromises()
    expect(write).toHaveBeenCalledExactlyOnceWith(100, expect.any(AbortSignal))
    await wrapper.get('.t-collapse-panel__header').trigger('keydown', { key: ' ' })
    const title = wrapper.get('.t-collapse-panel__header')
    expect(title.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('dd').text()).toBe('Detail')
})

it('keeps copy disabled when the browser adapter has no capability', async () => {
    const available = ref(false)
    const dependencies = adapters()
    dependencies.browser.canCopy = () => available.value
    const wrapper = show(page([widgetFixture('copy-text', 'clipboard')]), dependencies)
    const row = wrapper.get('[data-testid=clipboard] .t-cell')
    expect(row.attributes('aria-disabled')).toBe('true')
    expect(row.find('.t-cell__right-icon').exists()).toBe(false)
    await row.trigger('click')
    expect(dependencies.browser.copy).not.toHaveBeenCalled()
    available.value = true
    await nextTick()
    expect(row.find('.t-cell__right-icon').exists()).toBe(true)
    await row.get('.t-cell__note').trigger('click')
    expect(dependencies.browser.copy).toHaveBeenCalledExactlyOnceWith('Example text')
})

it('renders explicit Badge placement and native count overflow without making a display Cell actionable', () => {
    const wrapper = show(
        page([
            { ...widgetFixture('status', 'inline-badge'), badgePlacement: 'inline' },
            { ...widgetFixture('status', 'right-badge'), badgePlacement: 'trailing' },
            { ...widgetFixture('avatar', 'avatar-badge'), badge: { placement: 'avatar', count: 125, maxCount: 99 } },
            { ...widgetFixture('avatar', 'hidden-zero-badge'), badge: { placement: 'avatar', count: 0 } },
            { ...widgetFixture('avatar', 'shown-zero-badge'), badge: { placement: 'avatar', count: 0, showZero: true } },
        ]),
    )
    expect(wrapper.find('[data-testid=inline-badge] .t-cell__title .t-badge').exists()).toBe(true)
    expect(wrapper.find('[data-testid=right-badge] .t-cell__note .t-badge').exists()).toBe(true)
    expect(wrapper.get('[data-testid=avatar-badge] .t-avatar__badge .t-badge__count').text()).toContain('99+')
    expect(wrapper.find('[data-testid=hidden-zero-badge] .t-avatar__badge .t-badge__count').exists()).toBe(false)
    expect(wrapper.find('[data-testid=shown-zero-badge] .t-avatar__badge .t-badge__count').exists()).toBe(false)
    expect(wrapper.findAll('.t-cell[role=button], .t-cell .t-icon-chevron-right')).toHaveLength(0)
})
