import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { assertPageConfig, formFieldCatalog, isWidgetKind, widgetRegistry, type ListBlock } from '@/cdp'
import { canonicalPlaygroundRoute, commandKinds, directoryCategories, mediaKinds, legacyDirectoryGroup, parentPlaygroundRoute, playgroundLocation } from '../pages/playground/catalog'
import { fieldShowcases, widgetShowcases } from '../pages/playground/control-showcases'
import { workflows } from '../pages/playground/workflow-catalog'
import { playgroundPage } from '../pages/playground/fixtures'

const page = (section: string, example = '', lifetime = new AbortController().signal) => playgroundPage(section, example, () => {}, ref(0), ref('en'), { read: () => 'light' }, undefined, { lifetime })
const rows = (blocks: readonly ListBlock[]) => blocks.flatMap((block) => ('widgets' in block ? block.widgets : []))

describe('Control-centric Playground', () => {
    it('lists one canonical destination for each command and media family and exactly two complete forms', () => {
        const directory = page('')
        assertPageConfig(directory)
        expect(directory.blocks.map(({ id }) => id)).toEqual([...directoryCategories.map(({ id }) => id), 'shared'])
        const destinations = rows(directory.blocks).map((row) => row.kind === 'navigation' ? row.target : undefined)
        expect(new Set(destinations.map((target) => JSON.stringify(target))).size).toBe(destinations.length)
        for (const kind of commandKinds) expect(canonicalPlaygroundRoute('control', kind)).toEqual({ section: 'control', scenario: 'navigation' })
        for (const kind of mediaKinds) expect(canonicalPlaygroundRoute('control', kind)).toEqual({ section: 'control', scenario: 'image-upload' })
        for (const presentation of ['page', 'sheet'] as const) {
            const config = page('control-form', 'form-' + presentation)
            expect(() => assertPageConfig(config)).not.toThrow()
            const form = config.blocks.find((block) => block.kind === 'form')
            if (form?.kind !== 'form') throw new Error('Missing Form demo')
            expect(form.presentation).toBe(presentation)
            expect(new Set(form.form.fields.map(({ kind }) => kind))).toEqual(new Set(Object.keys(formFieldCatalog)))
        }
        expect(rows(directory.blocks).filter(({ id }) => id.startsWith('workflow-')).map(({ id }) => id.slice(9)).sort()).toEqual(Object.keys(workflows).sort())
    })

    it('keeps every registered production kind reachable in its canonical destination', () => {
        expect(Object.keys(widgetShowcases).sort()).toEqual(Object.keys(widgetRegistry).sort())
        expect(Object.keys(fieldShowcases).sort()).toEqual(Object.keys(formFieldCatalog).sort())
        for (const kind of Object.keys(widgetRegistry).filter(isWidgetKind)) {
            const route = canonicalPlaygroundRoute('control', kind)
            const config = page(route.section, route.scenario)
            expect(() => assertPageConfig(config)).not.toThrow()
            expect(config.blocks.length).toBeGreaterThan(0)
            if (route.section === 'control-form') continue
            expect(rows(config.blocks).some((widget) => widget.kind === kind)).toBe(true)
            for (const block of config.blocks) {
                if (block.kind === 'group') expect(typeof block.title === 'function' ? block.title() : block.title).toBeTruthy()
            }
        }
    })

    it('redirects legacy Widget, Family and Form links to the appropriate control scope', () => {
        expect(canonicalPlaygroundRoute('widget', 'password')).toEqual({ section: 'control', scenario: 'password' })
        expect(canonicalPlaygroundRoute('family', 'input')).toEqual({ section: 'control', scenario: 'text' })
        expect(canonicalPlaygroundRoute('family', 'picker')).toEqual({ section: 'control', scenario: 'picker' })
        expect(canonicalPlaygroundRoute('form', 'password-permission')).toEqual({ section: 'control-form', scenario: 'form-page' })
        expect(canonicalPlaygroundRoute('form', 'field-catalog')).toEqual({ section: 'control-form', scenario: 'form-page' })
        expect(legacyDirectoryGroup('category', 'selectors')).toBe('selectors')
        expect(legacyDirectoryGroup('form', 'field-catalog')).toBe('forms')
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
