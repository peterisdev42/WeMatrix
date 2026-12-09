import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { i18n } from '@/i18n'
import CellWidget from './CellWidget.vue'
import { choiceOptions, choiceToken, choiceValue, parseNumber, widgetNote } from './format'
import type { Widget } from './types'

const options = [
    { value: 0, label: 'Numeric zero' },
    { value: '0', label: 'Text zero' },
    { value: false, label: 'Boolean false' },
    { value: 'false', label: 'Text false', disabled: true },
]

describe('WV-01 arbitrary identity and typed options', () => {
    it('keeps option tokens reversible and rejects unknown, disabled and ambiguous tokens', () => {
        expect(choiceOptions(options)).toHaveLength(4)
        expect(choiceValue(options, choiceToken(0))).toBe(0)
        expect(choiceValue(options, choiceToken('0'))).toBe('0')
        expect(choiceValue(options, choiceToken(false))).toBe(false)
        expect(choiceValue(options, choiceToken('false'))).toBeUndefined()
        expect(choiceValue(options, choiceToken('unknown'))).toBeUndefined()
        expect(choiceValue([...options, options[0]!], choiceToken(0))).toBeUndefined()
        expect(widgetNote({ id: 'kind/a', kind: 'picker', label: 'Example', options, value: false })).toBe('Boolean false')
        expect(widgetNote({ id: 'kind/a', kind: 'picker', label: 'Example', options, value: 'unrecognized' })).toBe('unrecognized')
    })

    it('uses business identities, labels and disabled semantics in the DOM', async () => {
        const widget: Widget<'radio'> = { id: 'test/peer', kind: 'radio', label: 'Pick peer', commit: 'inline', options, value: undefined }
        const wrapper = mount(CellWidget, { props: { widget }, global: { plugins: [i18n] } })
        try {
            expect(wrapper.get('[data-widget-id="test/peer"]').findAll('input[type=radio]')).toHaveLength(4)
            const inputs = wrapper.findAll('input')
            expect(inputs[3]!.attributes('disabled')).toBeDefined()
            await inputs[0]!.trigger('click')
            await inputs[2]!.trigger('click')
            expect(wrapper.emitted('update:value')).toEqual([[0], [false]])
            await wrapper.setProps({ widget: { ...widget, id: 'test/contact', disabled: true } })
            expect(wrapper.get('[data-widget-id="test/contact"]').findAll('input:disabled')).toHaveLength(4)
        } finally {
            wrapper.unmount()
        }
    })
})

it('WV-03 numeric constraints admit signed integers and reject unsafe and invalid drafts', () => {
    for (const [raw, expected] of [
        ['-1', -1],
        ['0', 0],
        ['1.25', undefined],
        ['9007199254740992', undefined],
        ['Infinity', undefined],
        ['NaN', undefined],
        ['', undefined],
    ] as const) {
        expect(parseNumber(raw, { integer: true, optional: true })).toBe(expected)
    }
})
