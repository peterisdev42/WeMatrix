import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { createI18n } from 'vue-i18n'
import { Upload } from 'tdesign-mobile-vue'
import WidgetRenderer from './WidgetRenderer.vue'
import MediaWidget from '../implementations/MediaWidget.vue'
import { defaultConfig } from '../core/registry'
import { initialState, type WidgetState } from '../core/contracts'
import { isWidgetConfig } from '../core/validation'
import { widgetAdapters } from './adapters'

function mountToggle(state: WidgetState = initialState) {
    const config = defaultConfig('switch')
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: { widgets: { off: 'Off', on: 'On', readonly: 'Read only', failed: 'Failed', retry: 'Retry', loading: 'Loading' } } } })
    const Cell = defineComponent({
        setup(_, { slots }) {
            return () => h('div', slots.note?.())
        },
    })
    return mount(WidgetRenderer, { props: { config, state }, global: { plugins: [i18n], stubs: { TCell: Cell } } })
}
describe('Renderer host lifecycle', () => {
    it('emits one confirmed value and blocks interaction while a write is pending', async () => {
        const wrapper = mountToggle()
        const commits = () => wrapper.emitted('intent')?.filter(([event]) => event && typeof event === 'object' && 'type' in event && event.type === 'commit') ?? []
        await wrapper.get('[role=switch]').trigger('keydown', { key: 'Enter' })
        expect(commits()).toHaveLength(1)
        expect(commits()[0]).toEqual([expect.objectContaining({ value: true, intent: 'immediate' })])
        await wrapper.setProps({ state: { ...initialState, writeStatus: 'pending' } })
        await wrapper.get('[role=switch]').trigger('keydown', { key: 'Enter' })
        expect(commits()).toHaveLength(1)
        await wrapper.setProps({ state: { ...initialState, access: 'readonly' } })
        expect(wrapper.find('[role=switch]').exists()).toBe(false)
        expect(wrapper.text()).toContain('Read only')
        wrapper.unmount()
    })
    it('keeps invalid configurations inert', async () => {
        const wrapper = mountToggle()
        await wrapper.setProps({ config: { ...defaultConfig('switch'), value: 'false' } })
        expect(wrapper.find('[data-widget-invalid]').exists()).toBe(true)
        expect(wrapper.find('[role=switch]').exists()).toBe(false)
        expect(wrapper.emitted('intent')).toBeUndefined()
        wrapper.unmount()
    })
    it('aborts the upload adapter on unmount and ignores a late answer', async () => {
        const config = defaultConfig('file-upload')
        if (!isWidgetConfig(config)) throw Error('Invalid upload fixture')
        const upload = vi.fn<(file: File, options: { signal: AbortSignal }) => Promise<string>>(
            (_file: File, { signal }: { signal: AbortSignal }) =>
                new Promise<string>((resolve) => {
                    signal.addEventListener('abort', () => resolve('late'))
                }),
        )
        const onChange = vi.fn<(value: unknown) => void>()
        const wrapper = mount(MediaWidget, {
            props: { config, combo: config.combo, value: [], disabled: false, label: 'Upload', onChange },
            global: { provide: { [widgetAdapters]: { upload } }, mocks: { $t: (key: string) => key } },
        })
        const file = new File(['ok'], 'example.txt', { type: 'text/plain' })
        wrapper.findComponent(Upload).vm.$emit('select-change', [file], { currentSelectedFiles: [] })
        await nextTick()
        expect(upload).toHaveBeenCalledTimes(1)
        const options = upload.mock.calls[0]?.[1]
        const emitted = onChange.mock.calls.length
        wrapper.unmount()
        await nextTick()
        expect(options?.signal.aborted).toBe(true)
        expect(onChange).toHaveBeenCalledTimes(emitted)
    })
})
