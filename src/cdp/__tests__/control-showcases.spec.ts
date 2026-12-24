import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { assertPageConfig, formFieldCatalog, isFormFieldKind, isWidgetKind, widgetRegistry, type ListBlock } from '@/cdp'
import { canonicalPlaygroundRoute, directoryCategories, legacyDirectoryGroup, parentPlaygroundRoute, playgroundLocation } from '../pages/playground/catalog'
import { fieldShowcases, widgetShowcases } from '../pages/playground/control-showcases'
import { workflows } from '../pages/playground/workflow-catalog'
import { playgroundPage } from '../pages/playground/fixtures'

const page = (section: string, example = '', lifetime = new AbortController().signal) => playgroundPage(section, example, () => {}, ref(0), ref('en'), { read: () => 'light' }, undefined, { lifetime })
const rows = (blocks: readonly ListBlock[]) => blocks.flatMap((block) => ('widgets' in block ? block.widgets : []))

describe('Control-centric Playground', () => {
    it('lists every registered kind once with a direct detail link', () => {
        const directory = page('')
        assertPageConfig(directory)
        expect(directory.blocks.map(({ id }) => id)).toEqual([...directoryCategories.map(({ id }) => id), 'fields', 'shared'])
        const catalogRows = rows(directory.blocks.filter(({ id }) => id !== 'fields' && id !== 'shared'))
        const widgets = catalogRows.filter(({ id }) => !id.startsWith('workflow-'))
        const flowRows = catalogRows.filter(({ id }) => id.startsWith('workflow-'))
        expect(flowRows.map(({ id }) => id.slice('workflow-'.length)).sort()).toEqual(Object.keys(workflows).sort())
        for (const item of flowRows) {
            if (item.kind !== 'navigation') throw new Error('Expected a workflow link for ' + item.id)
            expect(item.target).toEqual(playgroundLocation('workflow', item.id.slice('workflow-'.length)))
        }
        expect(widgets.map(({ id }) => id).sort()).toEqual(Object.keys(widgetRegistry).sort())
        for (const item of widgets) {
            if (item.kind !== 'navigation') throw new Error('Expected a navigation row for ' + item.id)
            expect(item.target).toEqual(playgroundLocation('control', item.id))
        }
        const fields = rows(directory.blocks.filter(({ id }) => id === 'fields'))
        expect(fields.map(({ id }) => id.slice('field-'.length)).sort()).toEqual(Object.keys(formFieldCatalog).filter((kind) => kind !== 'segmented').sort())
        expect(canonicalPlaygroundRoute('field', 'segmented')).toEqual({ section: 'control', scenario: 'segmented' })
        for (const item of fields) {
            if (item.kind !== 'navigation') throw new Error('Expected a navigation row for ' + item.id)
            expect(item.target).toEqual(playgroundLocation('field', item.id.slice('field-'.length)))
        }
    })

    it('builds valid, homogeneous production examples for every Widget and FormField', () => {
        expect(Object.keys(widgetShowcases).sort()).toEqual(Object.keys(widgetRegistry).sort())
        expect(Object.keys(fieldShowcases).sort()).toEqual(Object.keys(formFieldCatalog).sort())
        for (const kind of Object.keys(widgetRegistry).filter(isWidgetKind)) {
            const config = page('control', kind)
            expect(() => assertPageConfig(config)).not.toThrow()
            expect(config.description).toBeTruthy()
            expect(config.blocks.length).toBeGreaterThan(0)
            for (const block of config.blocks) {
                expect(block.kind).toBe('group')
                if (block.kind !== 'group') continue
                expect(typeof block.title === 'function' ? block.title() : block.title).toBeTruthy()
                expect(block.widgets.length).toBeGreaterThan(0)
                expect(block.widgets.map(({ kind: actual }) => actual)).toEqual(block.widgets.map(() => kind))
            }
        }
        for (const kind of Object.keys(formFieldCatalog).filter(isFormFieldKind)) {
            const config = page('field', kind)
            expect(() => assertPageConfig(config)).not.toThrow()
            expect(config.description).toBeTruthy()
            expect(config.blocks.length).toBeGreaterThan(0)
            for (const block of config.blocks) {
                expect(block.kind).toBe('form')
                if (block.kind !== 'form') continue
                expect(block.title).toBeTruthy()
                expect(block.form.fields.map(({ kind: actual }) => actual)).toEqual([kind])
            }
        }
    })

    it('redirects legacy Widget, Family and Form links to the appropriate control scope', () => {
        expect(canonicalPlaygroundRoute('widget', 'password')).toEqual({ section: 'control', scenario: 'password' })
        expect(canonicalPlaygroundRoute('family', 'input')).toEqual({ section: 'control', scenario: 'text' })
        expect(canonicalPlaygroundRoute('family', 'picker')).toEqual({ section: 'control', scenario: 'picker' })
        expect(canonicalPlaygroundRoute('form', 'password-permission')).toEqual({ section: 'field', scenario: 'password' })
        expect(canonicalPlaygroundRoute('form', 'field-catalog')).toEqual({ section: '', scenario: '' })
        expect(legacyDirectoryGroup('category', 'selectors')).toBe('selectors')
        expect(legacyDirectoryGroup('form', 'field-catalog')).toBe('fields')
        expect(parentPlaygroundRoute('field', 'password')).toEqual({ section: '', scenario: '' })
    })

    it('cancels both unresolved Switch writes when the showcase resets', async () => {
        const lifetime = new AbortController()
        const config = page('control', 'switch', lifetime.signal)
        const pending = rows(config.blocks.filter(({ id }) => id === 'switch-pending'))
        expect(pending).toHaveLength(2)
        const controllers = pending.map(() => new AbortController())
        const requests = pending.map((item, index) => {
            if (item.kind !== 'switch' || !item.binding.write) throw new Error('Missing pending Switch binding')
            return item.binding.write(!item.binding.read(), controllers[index]!.signal)
        })
        const outcome = Promise.allSettled(requests)
        lifetime.abort(new Error('Reset'))
        expect(await outcome).toEqual([
            { status: 'rejected', reason: lifetime.signal.reason },
            { status: 'rejected', reason: lifetime.signal.reason },
        ])
        expect(rows(config.blocks.filter(({ id }) => id === 'switch-default')).map((item) => item.kind === 'switch' && item.binding.read())).toEqual([true, false])
    })

    it('aborts a pending showcase write when its lifetime ends and leaves the sibling untouched', async () => {
        const lifetime = new AbortController()
        const examples = rows(page('control', 'text', lifetime.signal).blocks)
        const retry = examples.find((widget) => widget.kind === 'text' && widget.id === 'cdp-text-retry')
        const ordinary = examples.find((widget) => widget.kind === 'text' && widget.id === 'cdp-text')
        if (retry?.kind !== 'text' || ordinary?.kind !== 'text' || !retry.binding.write) throw new Error('Missing text examples')
        const pending = retry.binding.write('stale', new AbortController().signal)
        lifetime.abort(new Error('Showcase reset'))
        await expect(pending).rejects.toThrow('Showcase reset')
        expect(retry.binding.read()).toBe('Example')
        expect(ordinary.binding.read()).toBe('Example')
    })
})
