import { widgetFixture } from '../pages/playground/widget-fixtures'
import { ref } from 'vue'
import { expect, it } from 'vitest'
import { assertPageConfig } from '../index'
import type { ListBlock } from '../index'
import { playgroundPage } from './regression/fixtures'
import { resolveValue } from '../core/values'
import { specFields } from './spec-oracle'
import { specPlaygroundFamilies, specPlaygroundFieldGroups, specPlaygroundSharedPages } from './playground-oracle'
import { canonicalPlaygroundRoute, parentPlaygroundRoute } from './regression/routes'
import { demoCatalog, canonicalPlaygroundRoute as productionRoute } from '../pages/playground/catalog'
import { playgroundPage as productionPage } from '../pages/playground/fixtures'
import { formFieldGroups } from './regression/forms'
import { createFormFixture } from '../form/fixtures'

function widgets(blocks: readonly ListBlock[]) {
    return blocks.flatMap((block) => (block.kind === 'static' || block.kind === 'group' ? [...block.widgets] : []))
}

const page = (section: string, scenario = '') => playgroundPage(section, scenario, () => undefined, ref(0))

it('uses the approved order and unique primary home for every Widget kind', () => {
    const topology = Object.fromEntries(demoCatalog.map(({ id, families }) => [id, Object.fromEntries(families.map((family) => [family.id, family.kinds]))]))
    expect(Object.keys(topology)).toEqual(Object.keys(specPlaygroundFamilies))
    expect(topology).toEqual(specPlaygroundFamilies)
    for (const [category, families] of Object.entries(specPlaygroundFamilies)) {
        expect(Object.keys(topology[category] ?? {})).toEqual(Object.keys(families))
        const menu = page('category', category)
        assertPageConfig(menu)
        expect(menu.navbar.right).toBeUndefined()
        expect(widgets(menu.blocks).map(({ id }) => id)).toEqual(Object.values(families).flat())
    }
})

const families = Object.entries(specPlaygroundFamilies).flatMap(([category, families]) => Object.entries(families).map(([id, kinds]) => ({ category, id, kinds })))

it.each(families)('renders valid native configurations and available primary kinds in $id', ({ category, id, kinds }) => {
    const config = page('family', id)
    assertPageConfig(config)
    const rows = widgets(config.blocks)
    expect(rows.map(({ kind }) => kind)).toEqual(expect.arrayContaining([...kinds]))
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length)
    expect(rows.map((row) => row.id)).not.toContain('preview-theme')
    expect(rows.filter((row) => /-(icon|description|long-text|light|dark|skeleton|saving|success)$/u.test(row.id) && row.id !== 'cdp-text-with-editor-description')).toEqual([])
    expect(config.blocks.every((block) => block.kind === 'group')).toBe(true)
    for (const kind of kinds) {
        expect(canonicalPlaygroundRoute('widget', kind)).toEqual({ section: 'family', scenario: id })
    }
    expect(parentPlaygroundRoute('family', id)).toEqual({ section: 'category', scenario: category })
})

it('keeps only the independent foundations and reaches every approved FormField', () => {
    const directory = productionPage()
    expect(widgets(directory.blocks.filter(({ id }) => id === 'shared')).map(({ id }) => id)).toEqual(specPlaygroundSharedPages)
    expect(productionRoute('shared', 'cell-layout')).toEqual({ section: 'control', scenario: 'readonly' })
    expect(productionRoute('runtime', 'error')).toEqual({ section: 'control', scenario: 'navigation' })
    expect(productionRoute('shared', 'editing-binding')).toEqual({ section: 'control', scenario: 'text' })
    expect(productionRoute('shared', 'accessibility')).toEqual({ section: 'control', scenario: 'swipe-navigation' })
    expect(productionRoute('shared', 'theme-locale')).toEqual({ section: '', scenario: '' })
    expect(productionRoute('list', 'skeleton')).toEqual({ section: 'list', scenario: 'remote' })
    expect(productionRoute('navbar', 'pending')).toEqual({ section: 'navbar', scenario: '' })
    expect(formFieldGroups.map(({ kinds }) => kinds)).toEqual(specPlaygroundFieldGroups)
    const actual = new Set<string>()
    for (const { id } of formFieldGroups) {
        const config = page('form', id)
        assertPageConfig(config)
        for (const block of config.blocks) {
            if (block.kind === 'form') for (const field of block.form.fields) actual.add(field.kind)
        }
    }
    expect([...actual].sort()).toEqual(specFields.map(({ kind }) => kind).sort())
    for (const id of specPlaygroundSharedPages) assertPageConfig(productionPage(id))
    for (const id of ['', 'composition', 'validation-submit', 'edit', 'swipe-edit', 'validation', 'cross-field', 'server-error', 'dirty-back', 'submit-pending']) assertPageConfig(page('form', id))
    for (const id of ['', 'widgets', 'actions', 'navigation-result', 'list', 'navbar']) assertPageConfig(page(id))
})

it('replaces earlier category, runtime and field URLs and rejects unknown keys', () => {
    expect(canonicalPlaygroundRoute('information', '')).toEqual({ section: 'category', scenario: 'information' })
    for (const alias of ['input-selection', 'file-action-form']) {
        expect(canonicalPlaygroundRoute(alias, '')).toEqual({ section: 'widgets', scenario: '' })
    }
    expect(canonicalPlaygroundRoute('runtime', 'keyboard')).toEqual({ section: 'family', scenario: 'swipe-cell' })
    expect(productionRoute('runtime', 'locale')).toEqual({ section: '', scenario: '' })
    expect(canonicalPlaygroundRoute('form', 'all-formfields')).toEqual({ section: 'form', scenario: 'field-catalog' })
    expect(canonicalPlaygroundRoute('widget', 'missing')).toEqual({ section: 'widgets', scenario: '' })
    expect(canonicalPlaygroundRoute('family', 'missing')).toEqual({ section: 'widgets', scenario: '' })
    expect(canonicalPlaygroundRoute('category', 'toString')).toEqual({ section: 'widgets', scenario: '' })
})

it('keeps slider modes, bounds, step and independent write counts in one family', async () => {
    const rows = widgets(page('family', 'slider').blocks)
    const single = rows.find((row) => row.id === 'cdp-slider')
    const range = rows.find((row) => row.id === 'cdp-range-slider')
    expect(single).toMatchObject({ kind: 'slider', min: 0, max: 100, step: 1 })
    expect(range).toMatchObject({ kind: 'range-slider', min: 0, max: 100, step: 1 })
    expect(rows.find((row) => row.id === 'cdp-slider-step')).toMatchObject({ step: 10 })
    expect(rows.find((row) => row.id === 'cdp-slider-disabled')).toMatchObject({ disabled: true })
    if (single?.kind !== 'slider' || range?.kind !== 'range-slider') throw new Error('Missing slider variants')
    const signal = new AbortController().signal
    expect(single.binding.read()).toBe(40)
    expect(range.binding.read()).toEqual([20, 60])
    await single.binding.write?.(75, signal)
    expect(single.binding.read()).toBe(75)
    expect(range.binding.read()).toEqual([20, 60])
})

it('shows the four actual status tones and distinct calendar and native time contracts', () => {
    const status = widgets(page('family', 'status').blocks).flatMap((widget) => (widget.kind === 'status' ? [widget.binding.read().tone] : []))
    expect(status).toEqual(['neutral', 'success', 'warning', 'error'])
    const dateTime = widgets(page('family', 'datetime-picker').blocks).filter(({ kind }) => kind !== 'action-sheet')
    expect(dateTime.map(({ kind }) => kind)).toEqual(['date-picker', 'time-picker', 'datetime-picker'])
    expect(dateTime[0]).toMatchObject({ start: '2026/12/08', end: '2026/12/20' })
    expect(dateTime[1]).not.toHaveProperty('start')
    expect(dateTime[2]).toMatchObject({ start: '2026/12/08 09:15', end: '2026/12/20 11:45' })
})

it('localizes editable sample values until an edit commits and preserves option identities', async () => {
    const language = ref('zh')
    const translate = (text: string) => language.value + ' ' + text
    const draft = widgetFixture('text', 'localized-text', { translate })
    const empty = widgetFixture('text', 'localized-empty', { translate, empty: true })
    const picker = widgetFixture('picker', 'localized-picker', { translate })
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
