import { ref } from 'vue'
import { expect, it } from 'vitest'
import { assertPageConfig, isWidgetKind, widgetRegistry } from '../index'
import type { ListBlock, WidgetBinding, Scalar } from '../index'
import { playgroundPage } from '../pages/playground/fixtures'
import { resolveValue } from '../core/values'
import { specWidgets } from './spec-oracle'
import { createFormFixture } from '../form/fixtures'

const theme: WidgetBinding<Scalar> = { read: () => 'light', write: () => ({ ok: true }) }

function widgets(blocks: readonly ListBlock[]) {
    return blocks.flatMap((block) => (block.kind === 'static' || block.kind === 'group' ? [...block.widgets] : []))
}

it.each(specWidgets)('routes $kind and all its declared states through closed Playground configurations', ({ kind, skeleton }) => {
    if (!isWidgetKind(kind)) throw new Error('Unregistered SPEC kind: ' + kind)
    const entry = widgetRegistry[kind]
    const config = playgroundPage('widget', kind, () => undefined, ref(''), ref(0), ref('en'), theme)
    assertPageConfig(config)
    const fixtures = widgets(config.blocks)
    expect(fixtures.find((widget) => widget.id === entry.testId)?.kind).toBe(kind)
    const directStates = entry.states.filter((state) => state !== 'light' && state !== 'dark' && state !== 'skeleton')
    expect(fixtures.map(({ id }) => id)).toEqual(expect.arrayContaining(directStates.map((state) => (state === 'default' ? entry.testId : entry.testId + '-' + state))))
    const themeRow = fixtures.find(({ id }) => id === 'preview-theme')
    expect(themeRow).toMatchObject({
        kind: 'action-sheet',
        options: [
            { id: 'light', value: 'light' },
            { id: 'dark', value: 'dark' },
        ],
    })
    expect(config.blocks.find((block) => block.kind === 'remote')).toMatchObject({
        kind: 'remote',
        rowKind: kind,
        skeleton: { count: 2, layout: { template: skeleton } },
    })
    expect(fixtures.find(({ id }) => id === entry.testId + '-icon')).toHaveProperty('icon', 'edit')
    expect(resolveValue(fixtures.find(({ id }) => id === entry.testId + '-description')?.description)).toBe('Description for this row')
    expect(resolveValue(fixtures.find(({ id }) => id === entry.testId + '-long-text')?.label)).toContain('长中文')
})

it('localizes editable sample values until an edit commits and preserves option identities', async () => {
    const language = ref('zh')
    const translate = (text: string) => language.value + ' ' + text
    const draft = widgetRegistry.text.fixture('localized-text', { translate })
    const empty = widgetRegistry.text.fixture('localized-empty', { translate, empty: true })
    const picker = widgetRegistry.picker.fixture('localized-picker', { translate })
    expect(resolveValue(draft.label)).toBe('zh Text')
    expect(draft.binding.read()).toBe('zh Example')
    expect(empty.binding.read()).toBe('')
    const firstOption = resolveValue(picker.columns)[0]?.[0]
    expect(firstOption?.value).toBe('automatic')
    expect(resolveValue(firstOption?.label)).toBe('zh Automatic')
    language.value = 'en'
    expect(draft.binding.read()).toBe('en Example')
    await draft.binding.write?.('Entered text', new AbortController().signal)
    language.value = 'zh'
    expect(draft.binding.read()).toBe('Entered text')
})

it('localizes FormField captions, choice trees and validation while retaining field identities', () => {
    const language = ref('zh')
    const form = createFormFixture('localized-form', false, (text) => language.value + ' ' + text)
    const tree = form.fields.find((field) => field.kind === 'tree-select')
    const options = tree ? resolveValue(tree.options) : []
    const first = options[0]
    expect(first?.value).toBe('team')
    expect(resolveValue(first?.children?.[0]?.label)).toBe('zh Design')
    expect(resolveValue(options[1]?.label)).toBe('zh Operations')
    expect(resolveValue(form.title)).toBe('zh Edit example')
    expect(form.read?.()).toMatchObject({ text: 'zh Example', textarea: 'zh Visible notes', number: 5, picker: ['automatic'] })
    language.value = 'en'
    expect(resolveValue(tree?.label)).toBe('en Tree select')
    expect(form.read?.()).toMatchObject({ text: 'en Example' })
    expect(form.rules?.text?.[0]?.message).toBe('en Enter a name')
})
