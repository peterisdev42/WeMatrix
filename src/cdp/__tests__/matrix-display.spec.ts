import { widgetFixture } from '../pages/playground/widget-fixtures'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { CdpPage, isWidgetKind, widgetRegistry } from '../index'
import type { PageAdapters, PageConfig, RemoteBlock } from '../index'
import { specWidgets } from './spec-oracle'

const adapters: PageAdapters = {
    translate: (key) => key,
    navigation: { navigate() {}, back() {} },
    browser: { async copy() {}, open() {}, canShare: () => false },
}

const actions = {
    'fixture-action': { execute: () => ({ ok: true as const }) },
    'fixture-submit': { kind: 'form' as const, execute: () => ({ ok: true as const }) },
}

afterEach(() => document.documentElement.removeAttribute('theme-mode'))

it.each(['light', 'dark'])('renders each production Widget with actual icon, description and long label in %s context', async (theme) => {
    document.documentElement.setAttribute('theme-mode', theme)
    const rows = specWidgets.map(({ kind }) => {
        if (!isWidgetKind(kind)) throw new Error('Unknown production Widget ' + kind)
        return {
            ...widgetFixture(kind, kind),
            icon: 'edit' as const,
            labelKey: undefined,
            label: 'A full label that wraps on narrow displays 长文本 ' + kind,
            description: 'Visible description for ' + kind,
        }
    })
    const config: PageConfig = {
        id: 'matrix-layout',
        navbar: { title: 'Shared layouts' },
        actions,
        blocks: [{ kind: 'group', id: 'native-cards', title: 'Native card', widgets: rows }],
    }
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters } })
    try {
        await flushPromises()
        expect(wrapper.get('.t-cell-group__title').text()).toBe('Native card')
        expect(wrapper.get('.t-cell-group--card').element.closest('html')?.getAttribute('theme-mode')).toBe(theme)
        for (const row of rows) {
            const mounted = wrapper.get('[data-testid="' + row.id + '"]')
            expect({
                id: row.id,
                cellCount: mounted.findAll('.t-cell').length,
                text: mounted.get('.t-cell').text(),
                hasIcon: mounted.find('.t-icon-edit').exists(),
            }).toEqual({
                id: row.id,
                cellCount: 1,
                text: expect.stringContaining(row.label),
                hasIcon: true,
            })
            expect(mounted.get('.t-cell').text()).toContain(row.description)
        }
    } finally {
        wrapper.unmount()
    }
})

it('renders busy, unfocusable Skeletons independently for all registered production combinations', () => {
    const blocks = specWidgets.map(({ kind, skeleton }) => {
        if (!isWidgetKind(kind) || !['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].includes(skeleton ?? '')) throw new Error('Missing Skeleton oracle for ' + kind)
        const layout = widgetRegistry[kind].skeleton
        expect(layout).toBe(skeleton)
        return {
            kind: 'remote',
            id: 'remote-' + kind,
            rowKind: kind,
            pagination: 'none',
            skeleton: { count: 1, layout: { template: layout } },
            source: { load: () => new Promise<never>(() => undefined) },
        } as RemoteBlock
    })
    const config: PageConfig = { id: 'matrix-skeletons', navbar: { title: 'Skeletons' }, blocks, actions }
    const wrapper = mount(CdpPage, { props: { config, adapters } })
    try {
        expect(wrapper.findAll('.cdp-skeleton')).toHaveLength(blocks.length)
        for (const block of blocks) {
            const skeleton = wrapper.get('[data-cdp-block="' + block.id + '"] .cdp-skeleton')
            expect(skeleton.classes()).toContain('cdp-skeleton--' + block.rowKind)
            expect(skeleton.attributes('aria-busy')).toBe('true')
            expect(skeleton.findAll('[tabindex], button, input')).toHaveLength(0)
        }
    } finally {
        wrapper.unmount()
    }
})
