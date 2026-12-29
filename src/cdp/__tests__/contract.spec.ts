import { widgetFixture, widgetFixtureId } from '../pages/playground/widget-fixtures'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { assertPageConfig } from '../index'
import type { PageConfig, WidgetConfig } from '../index'
import { assertRemoteWidget } from '../core/validate'
import { formFieldCatalog, isFormFieldKind } from '../form/catalog'
import { createFormFixture } from '../form/fixtures'
import { isWidgetKind, widgetRegistry } from '../widget/registry'
import { specFields, specWidgets } from './spec-oracle'
import { specPlaygroundFamilies, specPlaygroundFieldGroups } from './playground-oracle'

const fixtureActions = {
    'fixture-action': { execute: () => ({ ok: true }) },
    'fixture-submit': { kind: 'form', execute: () => ({ ok: true }) },
} satisfies NonNullable<PageConfig['actions']>

function page(widgets: readonly unknown[] = [], blocks?: readonly unknown[]) {
    return {
        id: 'fixture',
        navbar: { title: 'CDP sample' },
        actions: fixtureActions,
        blocks: blocks ?? [{ kind: 'static', id: 'elements', widgets }],
    }
}

describe('CDP SPEC 1.1 registry', () => {
    it('registers every approved widget and only those widgets', () => {
        expect(Object.keys(widgetRegistry).sort()).toEqual(specWidgets.map(({ kind }) => kind).sort())
        expect(Object.isFrozen(widgetRegistry)).toBe(true)
        for (const { kind, ...expected } of specWidgets) {
            expect(isWidgetKind(kind)).toBe(true)
            if (!isWidgetKind(kind)) throw new Error(kind)
            const entry = widgetRegistry[kind]
            expect(entry).toMatchObject(expected)
            const example = widgetFixture(kind)
            expect(example).toMatchObject({ kind, id: widgetFixtureId(kind) })
            expect(() => assertPageConfig(page([example]))).not.toThrow()
            expect(Object.keys(entry).sort()).toEqual(['commit', 'composition', 'container', 'group', 'optional', 'pattern', 'renderer', 'required', 'skeleton', 'value'])
        }
    })

    it('matches the refinement SPEC partition to the independent production contracts', () => {
        const categories = Object.values(specPlaygroundFamilies)
        const families = categories.flatMap((category) => Object.entries(category))
        const widgetKinds = families.flatMap(([, kinds]) => [...kinds])
        const fieldKinds = specPlaygroundFieldGroups.flatMap((group) => [...group])
        expect(categories).toHaveLength(7)
        expect(new Set(families.map(([id]) => id)).size).toBe(families.length)
        expect(widgetKinds.sort()).toEqual(specWidgets.map(({ kind }) => kind).sort())
        expect(specPlaygroundFieldGroups).toHaveLength(4)
        expect(fieldKinds.sort()).toEqual(specFields.map(({ kind }) => kind).sort())
    })

    it('registers every FormField combination and builds a complete valid example', () => {
        expect(Object.keys(formFieldCatalog).sort()).toEqual(specFields.map(({ kind }) => kind).sort())
        const example = createFormFixture('example-form')
        expect(example.fields.map(({ kind }) => kind).sort()).toEqual(Object.keys(formFieldCatalog).sort())
        for (const { kind, control } of specFields) {
            expect(isFormFieldKind(kind)).toBe(true)
            if (!isFormFieldKind(kind)) throw new Error(kind)
            expect(formFieldCatalog[kind][0]).toBe(control)
        }
        expect(() => assertPageConfig(page([], [{ kind: 'form', id: 'editor', form: example }]))).not.toThrow()
    })
})

describe('CDP fail-closed configuration', () => {
    const readonly = () => widgetFixture('readonly', 'label')

    it.each(['segmented', 'choice', 'editor', 'custom', 'radio', 'multi', 'cascade', 'tree', 'datetime', 'toString', 'swipe-form-dialog'])('rejects unregistered Widget kind %s', (kind) => {
        expect(() => assertPageConfig(page([{ ...readonly(), kind }]))).toThrow(/unknown Widget kind/)
    })

    it.each([0, false, '0'] as const)('requires an explicit migration from a legacy segmented field with scalar %s', (value) => {
        const field = { kind: 'segmented', name: 'mode', label: 'Mode', options: [{ id: 'current', label: 'Current', value }] }
        const form = { id: 'legacy', title: 'Editor', submitActionId: 'fixture-submit', fields: [field], initial: { mode: value } }
        const config = [{ kind: 'form', id: 'form', form }]
        expect(() => assertPageConfig(page([], config))).toThrow(/unknown FormField kind segmented/)
        expect(form.initial.mode).toBe(value)
        const migrated = { ...form, fields: [{ ...field, kind: 'radio-group' }] }
        expect(() => assertPageConfig(page([], [{ ...config[0], form: migrated }]))).not.toThrow()
        expect(migrated.initial.mode).toBe(value)
    })

    it.each(['component', 'slot', 'slots', 'render', 'html', 'props', 'container', 'presentation', 'default'])('rejects presentation escape %s', (name) => {
        expect(() => assertPageConfig(page([{ ...readonly(), [name]: h('span') }]))).toThrow(/unknown property/)
    })

    it.each(['switch', 'checkbox', 'slider', 'range-slider', 'picker', 'text', 'swipe-navigation'] as const)('rejects wrapping %s in an arbitrary SwipeCell', (kind) => {
        const row = widgetFixture(kind, 'row')
        expect(() => assertPageConfig(page([{ ...row, container: 'swipe' }]))).toThrow(/unknown property container/)
    })

    it('rejects invalid IDs, missing bindings, empty names and undeclared actions', () => {
        expect(() => assertPageConfig(page([readonly(), readonly()]))).toThrow(/duplicate ID/)
        expect(() => assertPageConfig(page([{ id: 'x', kind: 'readonly', label: 'Read' }]))).toThrow(/missing binding/)
        expect(() => assertPageConfig(page([{ ...readonly(), label: '' }]))).toThrow(/label/)
        expect(() => assertPageConfig(page([{ ...readonly(), labelKey: 'name' }]))).toThrow(/exactly one/)
        expect(() => assertPageConfig(page([{ ...readonly(), binding: { read: 7 } }]))).toThrow(/binding.read/)
        expect(() => assertPageConfig(page([{ ...readonly(), binding: { read: () => '', write: () => ({ ok: true }) } }]))).toThrow(/unknown property write/)
        expect(() => assertPageConfig(page([{ id: 'action', kind: 'action', actionId: 'missing', label: 'Click' }]))).toThrow(/unregistered/)
        expect(() => assertPageConfig(page([{ id: 'action', kind: 'action', actionId: 'fixture-submit', label: 'Click' }]))).toThrow(/invalid action/)
        const block = { id: 'duplicate', kind: 'static', widgets: [] }
        expect(() => assertPageConfig(page([], [block, block]))).toThrow(/duplicate ID/)
    })

    it.each(['tabs', 'segmented', 'search', 'switch', 'picker', 'component'])('rejects navbar right control %s', (kind) => {
        expect(() => assertPageConfig({ ...page(), navbar: { title: 'Header', right: { kind } } })).toThrow(/unknown navbar/)
    })

    it('rejects unsafe URLs and a missing icon label', () => {
        expect(() => assertPageConfig(page([{ id: 'unsafe', kind: 'external-link', label: 'Unsafe', url: 'javascript:alert(1)' }]))).toThrow(/HTTP/)
        expect(() => assertPageConfig({ ...page(), navbar: { title: 'Header', right: { kind: 'icon', icon: 'edit', actionId: 'fixture-action' } } })).toThrow(/ariaLabel/)
    })

    it('rejects unknown form fields, escape props, invalid initial values and undeclared form actions', () => {
        const initial = createFormFixture('initial', true)
        const root = (form: unknown) => page([], [{ kind: 'form', id: 'editor', form }])
        expect(() => assertPageConfig(root({ ...initial, fields: [{ kind: 'custom', name: 'text', label: 'Unsafe' }] }))).toThrow(/unknown FormField kind/)
        expect(() => assertPageConfig(root({ ...initial, fields: [{ kind: 'text', name: 'text', label: 'Text', component: 'Cell' }] }))).toThrow(/unknown property component/)
        expect(() => assertPageConfig(root({ ...initial, initial: { ...initial.initial, text: 10 } }))).toThrow(/value does not match/)
        expect(() => assertPageConfig(root({ ...initial, submitActionId: 'fixture-action' }))).toThrow(/invalid action/)
        expect(() => assertPageConfig(page([{ ...widgetFixture('form-dialog', 'dialog'), form: createFormFixture('complex') }]))).not.toThrow()
        expect(() => assertPageConfig(root({ ...initial, rules: { text: [{ bypass: true }] } }))).toThrow(/unknown property bypass/)
    })

    it('uses a fixed remote kind and requires a matching positive skeleton', () => {
        const config = { kind: 'remote', id: 'data', rowKind: 'readonly', pagination: 'cursor', source: { load: async () => ({ items: [], nextCursor: null }) } }
        expect(() => assertPageConfig(page([], [config]))).toThrow(/missing skeleton/)
        expect(() => assertPageConfig(page([], [{ ...config, skeleton: { count: 0, layout: { template: 'S1' } } }]))).toThrow(/invalid value/)
        expect(() => assertPageConfig(page([], [{ ...config, skeleton: { count: 2, layout: { template: 'S5' } } }]))).toThrow(/differs/)
        const valid = page([], [{ ...config, skeleton: { count: 2, layout: { template: 'S1' } } }])
        assertPageConfig(valid)
        expect(() => assertRemoteWidget(widgetFixture('text', 'mixed'), 'readonly', valid)).toThrow(/expected readonly/)
    })
})

it('type contract keeps config closed and binds values to kind', () => {
    const text: WidgetConfig<'text'> = { id: 'draft', kind: 'text', label: 'Draft', binding: { read: () => 'abc' } }
    // @ts-expect-error text requires a string binding
    const wrongValue: WidgetConfig<'text'> = { ...text, binding: { read: () => 1 } }
    // @ts-expect-error presentation cannot be overridden
    const wrongCombination: WidgetConfig<'text'> = { ...text, presentation: 'page' }
    expect(() => assertPageConfig(page([wrongValue, wrongCombination]))).toThrow(/invalid value|duplicate ID|unknown property/)
})
