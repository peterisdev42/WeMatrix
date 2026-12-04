import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { i18n } from '@/i18n'
import CellWidgetEditor from './CellWidgetEditor.vue'

describe('Widget multiline editor', () => {
    it('counts the characters and enforces a configured limit', async () => {
        const editor = mount(CellWidgetEditor, {
            attachTo: document.body,
            global: { plugins: [i18n], stubs: { Teleport: true } },
            props: {
                widget: {
                    id: 'textarea',
                    kind: 'textarea',
                    labelKey: 'settings.textarea',
                    icon: 'edit',
                    value: '',
                    maxLength: 200,
                },
            },
        })

        try {
            await flushPromises()
            const textarea = editor.get('textarea')
            await textarea.setValue('字'.repeat(125))
            expect(editor.text()).toContain('125/200')

            const limit = '字'.repeat(200)
            await textarea.setValue(limit + '超出')
            expect(textarea.element.value).toBe(limit)
            expect(editor.text()).toContain('200/200')
        } finally {
            editor.unmount()
        }
    })
})
