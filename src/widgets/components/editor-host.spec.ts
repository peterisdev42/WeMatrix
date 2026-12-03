import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import EditorHost from './EditorHost.vue'

const Popup = defineComponent({
    emits: ['visible-change'],
    setup(_, { slots, emit }) {
        return () => h('div', [h('button', { class: 'test-backdrop', onClick: () => emit('visible-change', false) }), slots.default?.()])
    },
})
const Button = defineComponent({
    props: { disabled: Boolean },
    setup(props, { slots }) {
        return () => h('button', { disabled: props.disabled }, slots.default?.())
    },
})
const key = (target: HTMLElement, pressed: string, shiftKey = false) => target.dispatchEvent(new KeyboardEvent('keydown', { key: pressed, shiftKey, bubbles: true, cancelable: true }))

describe('G05 Editor Host focus, cancellation, confirmation', () => {
    let launch: HTMLButtonElement
    beforeEach(() => {
        launch = document.createElement('button')
        document.body.append(launch)
        launch.focus()
    })
    afterEach(() => launch.remove())
    function open(config: { pending?: boolean; invalid?: boolean; menu?: boolean; editor?: 'sheet' | 'page' | 'dialog' } = {}) {
        return mount(EditorHost, {
            attachTo: document.body,
            props: { requestId: 'id-12', label: 'Edit value', editor: 'dialog', pending: false, invalid: false, ...config },
            slots: { default: '<input name="draft" aria-label="Draft">' },
            global: { stubs: { TPopup: Popup, TButton: Button }, mocks: { $t: (key: string) => key } },
        })
    }
    it('labels the dialog, focuses the panel and restores the launcher', async () => {
        const wrapper = open()
        await nextTick()
        const dialog = wrapper.get<HTMLElement>('[role=dialog]').element
        expect(dialog.getAttribute('aria-labelledby')).toBe('id-12-title')
        expect(document.activeElement).toBe(dialog)
        key(dialog, 'Enter')
        expect(wrapper.emitted('confirm')).toBeUndefined()
        key(dialog, 'Escape')
        expect(wrapper.emitted('cancel')).toHaveLength(1)
        wrapper.unmount()
        await nextTick()
        expect(document.activeElement).toBe(launch)
    })
    it('retains focus with forward and reverse tab navigation', async () => {
        const wrapper = open({ editor: 'page' })
        await nextTick()
        const dialog = wrapper.get<HTMLElement>('[role=dialog]').element
        const buttons = [...dialog.querySelectorAll('button')]
        const input = wrapper.get('input').element
        const last = buttons[buttons.length - 1]!
        for (const element of [input, ...buttons]) Object.defineProperty(element, 'getClientRects', { value: () => [{ width: 10 }] })
        key(dialog, 'Tab', true)
        expect(document.activeElement).toBe(last)
        key(last, 'Tab')
        expect(document.activeElement).toBe(input)
        key(input, 'Tab', true)
        expect(document.activeElement).toBe(last)
        wrapper.unmount()
    })
    it('cancels the sheet by overlay and distinguishes blocked confirmation', async () => {
        const wrapper = open({ editor: 'sheet', invalid: true })
        const buttons = wrapper.findAll('[role=dialog] button')
        expect(buttons[1]?.attributes('disabled')).toBeDefined()
        await wrapper.get('.test-backdrop').trigger('click')
        expect(wrapper.emitted('cancel')).toHaveLength(1)
        await wrapper.setProps({ pending: true })
        await wrapper.get('.test-backdrop').trigger('click')
        key(wrapper.get<HTMLElement>('[role=dialog]').element, 'Escape')
        expect(wrapper.emitted('cancel')).toHaveLength(1)
        await wrapper.setProps({ pending: false, invalid: false })
        await buttons[1]?.trigger('click')
        expect(wrapper.emitted('confirm')).toHaveLength(1)
        await wrapper.setProps({ menu: true })
        expect(wrapper.findAll('[role=dialog] button')).toHaveLength(1)
        wrapper.unmount()
    })
})
