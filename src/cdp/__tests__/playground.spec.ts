import { ref } from 'vue'
import { expect, it } from 'vitest'
import { assertPageConfig, isWidgetKind, widgetRegistry } from '../index'
import type { ListBlock, WidgetBinding, Scalar } from '../index'
import { playgroundPage } from '../pages/playground/fixtures'
import { specWidgets } from './spec-oracle'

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
    expect(fixtures.find(({ id }) => id === entry.testId + '-description')).toHaveProperty('description', 'Description for this row')
    expect(fixtures.find(({ id }) => id === entry.testId + '-long-text')).toHaveProperty('label', expect.stringContaining('长中文'))
})
