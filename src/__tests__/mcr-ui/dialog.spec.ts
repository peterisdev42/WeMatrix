import { afterEach, expect, test, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import SettingsDialog from '@/components/SettingsDialog.vue'
import { i18n } from '@/i18n'

const Popup = defineComponent({
    props: { visible: Boolean },
    emits: ['close'],
    template: '<div v-if="visible"><slot /><div data-overlay @click="$emit(\'close\', { e: $event })" /></div>',
})

let release: (() => void) | undefined
afterEach(() => {
    release?.()
    release = undefined
})

test('UX-08 dialog focuses the input, wraps forward and backward Tab, and responds to Escape', async () => {
    const wrapper = mount(SettingsDialog, {
        props: { visible: false, title: 'Edit room', confirmLabel: 'Save' },
        global: { plugins: [i18n], stubs: { TPopup: Popup } },
        slots: { default: '<label>Room<input /></label>' },
        attachTo: document.body,
    })
    release = () => wrapper.unmount()
    await wrapper.setProps({ visible: true })
    await nextTick()
    const entry = wrapper.get('input')
    const buttons = wrapper.get('[role="dialog"]').findAll('button:not([data-overlay])')
    expect(document.activeElement).toBe(entry.element)
    await entry.trigger('keydown', { key: 'A' })
    await entry.trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(entry.element)
    await entry.trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(buttons[1]!.element)
    await buttons[1]!.trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(entry.element)
    await entry.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(2)
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    await wrapper.setProps({ pending: true })
    await entry.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('cancel')).toHaveLength(2)
    entry.element.focus()
    const blurred = vi.fn<() => void>()
    entry.element.addEventListener('focusout', blurred)
    await wrapper.setProps({ visible: false })
    expect(blurred).toHaveBeenCalledOnce()
})

test('UX-08 dialog with no editable fields focuses Cancel and routes overlay dismissal', async () => {
    const wrapper = mount(SettingsDialog, {
        props: { visible: false, title: 'Confirm leave', confirmLabel: 'Leave', closeOnOverlay: true },
        global: { plugins: [i18n], stubs: { TPopup: Popup } },
        attachTo: document.body,
    })
    release = () => wrapper.unmount()
    await wrapper.setProps({ visible: true })
    await nextTick()
    expect(document.activeElement).toBe(wrapper.get('[role="dialog"] button').element)
    await wrapper.get('[data-overlay]').trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
})
