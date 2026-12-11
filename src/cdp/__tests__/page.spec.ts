import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { CdpPage } from '../index'
import type { PageAdapters, PageConfig, WidgetConfig } from '../index'
import { createFormFixture } from '../form/fixtures'
import { widgetRegistry } from '../widget/registry'

function adapters(): PageAdapters {
    return {
        navigation: { navigate: vi.fn(), back: vi.fn() },
        browser: { copy: vi.fn(async () => undefined), open: vi.fn(), canShare: () => false },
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

function confirm() {
    const button = [...document.body.querySelectorAll<HTMLButtonElement>('.t-dialog button')].find((item) => item.textContent?.trim() === 'confirm')
    if (!button) throw new Error('Missing native Dialog confirm button')
    button.click()
}

afterEach(() => {
    for (const wrapper of wraps) wrapper.unmount()
    wraps.clear()
    document.body.textContent = ''
})

describe('CDP real native components', () => {
    it('mounts all 51 widgets through one List and a single Cell per entry', async () => {
        const wrapper = show(page(Object.values(widgetRegistry).map((entry) => entry.fixture(entry.testId))))
        await flushPromises()
        expect(wrapper.findAll('.t-navbar')).toHaveLength(1)
        expect(wrapper.findAll('.t-list')).toHaveLength(1)
        expect(wrapper.findAll('[data-cdp-widget]')).toHaveLength(51)
        expect(wrapper.findAll('.t-cell')).toHaveLength(51)
        expect(wrapper.findAll('.t-swipe-cell')).toHaveLength(5)
        expect(wrapper.findAll('.t-collapse-panel')).toHaveLength(1)
        expect(wrapper.find('[data-cdp-widget="cdp-secret"]').text()).not.toContain('demo-only')
    })

    it('goes back with the native Navbar and runs one accessible right action', async () => {
        const execute = vi.fn(() => ({ ok: true as const }))
        const dependencies = adapters()
        const config: PageConfig = {
            ...page([]),
            navbar: { title: 'Native', right: { kind: 'icon', icon: 'edit', ariaLabel: 'Edit example', actionId: 'edit' } },
            actions: { edit: { execute } },
        }
        const wrapper = show(config, dependencies)
        await wrapper.get('.t-navbar__left').trigger('keydown', { key: 'Enter' })
        await wrapper.get('.t-navbar__right button').trigger('click')
        await flushPromises()
        expect(dependencies.navigation.back).toHaveBeenCalledTimes(1)
        expect(execute).toHaveBeenCalledTimes(1)
        expect(wrapper.get('.t-navbar__right button').attributes('aria-label')).toBe('Edit example')
    })

    it('uses native Input and Dialog, preserves failed drafts, and only commits on confirm', async () => {
        const value = ref('Original')
        const write = vi.fn((next: string) => {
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
        confirm()
        await flushPromises()
        expect(write).toHaveBeenCalledTimes(1)
        expect(value.value).toBe('Original')
        expect(document.body.textContent).toContain('Rejected by server')
        expect(input.value).toBe('Rejected')
        input.value = 'Saved'
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
        confirm()
        await flushPromises()
        expect(write).toHaveBeenCalledTimes(2)
        expect(value.value).toBe('Saved')
        expect(wrapper.text()).toContain('Saved')
    })

    it('mounts all fields as native FormItems and submits via Navbar once', async () => {
        const submit = vi.fn(() => ({ ok: true as const }))
        const dependencies = adapters()
        const config: PageConfig = {
            ...page([]),
            navbar: { title: 'Form', right: { kind: 'text', label: 'Save', actionId: 'fixture-submit' } },
            blocks: [{ id: 'form', kind: 'form', form: createFormFixture('native-form') }],
            actions: { 'fixture-submit': { kind: 'form', execute: submit } },
        }
        const wrapper = show(config, dependencies)
        await nextTick()
        expect(wrapper.findAll('.t-form__item')).toHaveLength(24)
        expect(wrapper.findAll('.t-cell')).toHaveLength(0)
        await wrapper.get('.t-navbar__right button').trigger('click')
        await flushPromises()
        expect(submit).toHaveBeenCalledTimes(1)
        expect(dependencies.navigation.back).toHaveBeenCalledTimes(1)
    })
})

describe('native editor compositions', () => {
    const editors = [
        ['text', '.t-dialog .t-input'],
        ['textarea', '.t-dialog .t-textarea'],
        ['password', '.t-dialog input[type=password]'],
        ['number', '.t-dialog input[type=number]'],
        ['radio-group', '.t-popup .t-radio-group .t-radio'],
        ['checkbox-group', '.t-popup .t-checkbox-group .t-checkbox'],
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
        ['file-upload', '.t-popup .t-upload'],
        ['image-upload', '.t-popup .t-upload'],
        ['avatar-upload', '.t-popup .t-upload'],
        ['action-menu', '.t-action-sheet'],
        ['confirm-action', '.t-dialog'],
        ['danger-action', '.t-dialog'],
        ['form-dialog', '.t-dialog .t-form'],
    ] as const

    it.each(editors)('%s opens its registered TDesign control', async (kind, selector) => {
        const node = show(page([widgetRegistry[kind].fixture('open')]))
        await node.get('.t-cell').trigger('click')
        await flushPromises()
        expect(document.body.querySelector(selector), kind).not.toBeNull()
    })

    it('cancels an edited draft from the native Dialog without writing it', async () => {
        const write = vi.fn(() => ({ ok: true as const }))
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
        expect(wrapper.get('[role="alert"]').text()).toBe('Blocked by service')
    })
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
    expect(wrapper.text()).toContain('Initial error')
    await wrapper.get('[data-cdp-block="remote"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Row first')
    const loading = wrapper.get('[data-cdp-block="remote"] .t-list__loading--wrapper')
    expect(loading.attributes('role')).toBe('button')
    await loading.trigger('keydown', { key: ' ' })
    await flushPromises()
    expect(wrapper.text()).toContain('Paging error')
    expect(wrapper.text()).toContain('Row first')
    await wrapper.get('[data-cdp-block="remote"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Row next')
    expect(loading.attributes('role')).toBeUndefined()
})

it('runs active native action rows and routes via the browser and navigation adapters', async () => {
    const dependencies = adapters()
    const action = vi.fn(() => ({ ok: true as const }))
    const config = page(
        ['copy-text', 'navigation', 'external-link', 'action', 'danger-action', 'secret', 'download', 'share'].flatMap((kind) => {
            const entry = Object.entries(widgetRegistry).find(([id]) => id === kind)?.[1]
            return entry ? [entry.fixture(entry.testId)] : []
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
    confirm()
    await flushPromises()
    expect(action).toHaveBeenCalledTimes(2)
    await clickRow('download')
    await clickRow('share')
    expect(action).toHaveBeenCalledTimes(3)
    expect(wrapper.get('[data-testid="cdp-share"]').text()).toContain('Sharing is unavailable')
    await clickRow('secret')
    expect(wrapper.get('[data-testid="cdp-secret"]').text()).toContain('demo-only')
    await clickRow('secret')
    expect(wrapper.get('[data-testid="cdp-secret"]').text()).not.toContain('demo-only')
})

it('uses native Slider keyboard edits once per event and opens a structured readonly Collapse', async () => {
    const value = ref(40)
    const write = vi.fn((next: number) => {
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
