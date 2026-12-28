import { widgetFixture } from '../pages/playground/widget-fixtures'
import { describe, expect, it } from 'vitest'
import { assertPageConfig } from '../index'
import { canSelect } from '../widget/choices'
import { createFormFixture } from '../form/fixtures'

function config(blocks: readonly unknown[], navbar: unknown = { title: 'Title' }) {
    return {
        id: 'test',
        navbar,
        blocks,
        actions: { 'fixture-action': { execute: () => ({ ok: true }) }, 'fixture-submit': { kind: 'form', execute: () => ({ ok: true }) } },
    }
}

const row = (widget: unknown) => config([{ id: 'rows', kind: 'static', widgets: [widget] }])
const rowCases = [
    [{ ...widgetFixture('slider', 'slider'), min: 7, max: 3 }, 'min must not exceed max'],
    [{ ...widgetFixture('calendar', 'calendar'), minDate: new Date(2026, 11, 5), maxDate: new Date(2026, 11, 1) }, 'minDate must not exceed maxDate'],
    [{ ...widgetFixture('picker', 'picker'), columns: [null] }, 'expected an array'],
    [
        {
            ...widgetFixture('action-sheet', 'duplicate'),
            options: [
                { id: 'first', value: 1, label: 'First' },
                { id: 'second', value: 1, label: 'Second' },
            ],
        },
        'duplicate option value',
    ],
    [
        {
            ...widgetFixture('action-sheet', 'duplicate'),
            options: [
                { id: 'same', value: 1, label: 'First' },
                { id: 'same', value: 2, label: 'Second' },
            ],
        },
        'duplicate ID',
    ],
    [{ ...widgetFixture('cascader', 'tree'), options: [{ id: 'tree', label: 'Parent', value: 'tree', children: [4] }] }, 'expected an object'],
    [{ ...widgetFixture('tag', 'tag'), icon: 'fake-icon' }, 'invalid value'],
    [{ ...widgetFixture('tag', 'tag'), tagPosition: 'description' }, 'invalid value'],
    [{ ...widgetFixture('avatar', 'avatar'), avatarPosition: 'description' }, 'invalid value'],
    [{ ...widgetFixture('readonly', 'text'), tagPosition: 'label' }, 'tagPosition'],
    [{ ...widgetFixture('avatar', 'avatar'), tagPosition: 'right' }, 'tagPosition'],
    [
        {
            ...widgetFixture('duration', 'duration'),
            units: [
                { id: 'a', label: 'Second', milliseconds: 1000 },
                { id: 'b', label: 'Thousand', milliseconds: 1000 },
            ],
        },
        'duplicate duration multiplier',
    ],
    [{ ...widgetFixture('duration', 'duration'), amounts: [-1, 0, 0] }, 'nonnegative amounts'],
    [{ ...widgetFixture('duration', 'duration'), units: [{ id: 'u', label: 'Unit', milliseconds: 0 }] }, 'invalid value'],
    [
        {
            ...widgetFixture('action-menu', 'menu'),
            actions: [
                { actionId: 'fixture-action', label: 'Run' },
                { actionId: 'fixture-action', label: 'Again' },
            ],
        },
        'duplicate ID',
    ],
    [{ ...widgetFixture('action-menu', 'menu'), actions: [{ actionId: 'fixture-action', label: 'Run', confirmation: { title: 'Sure' } }] }, 'missing message'],
    [{ ...widgetFixture('avatar-upload', 'avatar'), avatar: { src: '/preview.svg' } }, 'missing fallback'],
    [{ ...widgetFixture('navigation', 'route'), target: '//invalid.example/' }, 'internal route'],
    [{ ...widgetFixture('navigation', 'route'), target: { name: 'setting', params: { category: false } } }, 'invalid route parameter'],
    [{ ...widgetFixture('navigation', 'route'), accountAvatar: { fallback: 42 } }, 'invalid value'],
    [{ ...widgetFixture('external-link', 'invalid'), url: 'broken-address' }, 'HTTP(S)'],
    [{ ...widgetFixture('external-link', 'invalid'), url: 'file:///test' }, 'HTTP(S)'],
] as const

describe('configuration diagnostics name the invalid native contract', () => {
    it.each(rowCases)('rejects %j with %s', (widget, error) => {
        expect(() => assertPageConfig(row(widget))).toThrow(error)
    })

    it('accepts empty constrained selector sources and disables their openers', () => {
        const emptySelectors = [
            { ...widgetFixture('picker', 'picker'), columns: [] },
            { ...widgetFixture('duration', 'no-units'), units: [] },
            { ...widgetFixture('duration', 'no-amounts'), amounts: [] },
        ] as const
        for (const selector of emptySelectors) {
            expect(() => assertPageConfig(row(selector))).not.toThrow()
            expect(canSelect(selector)).toBe(false)
        }
    })

    it('rejects unmatched read and form rules and accepts shape-checked native rules', () => {
        const original = createFormFixture('demo', true)
        const wrap = (form: unknown) => config([{ id: 'editor', kind: 'form', form }])
        expect(() => assertPageConfig(wrap({ ...original, read: () => ({}) }))).toThrow('exactly one')
        expect(() => assertPageConfig(wrap({ ...original, fields: original.fields.concat(original.fields) }))).toThrow('duplicate field')
        expect(() => assertPageConfig(wrap({ ...original, fields: [] }))).toThrow('field count')
        expect(() => assertPageConfig(wrap({ ...original, rules: { text: [{ trigger: 'fake' }] } }))).toThrow('invalid value')
        expect(() =>
            assertPageConfig(
                wrap({
                    ...original,
                    rules: {
                        text: [
                            { trigger: 'blur', email: { allow_utf8_local_part: true }, max: 32, message: 'Length' },
                            { trigger: 'change', pattern: /\w/u, type: 'warning' },
                            { trigger: 'submit', validator: (value: unknown) => typeof value === 'string' && Boolean(value) },
                            { trigger: 'all', enum: ['Example'], whitespace: false },
                        ],
                    },
                }),
            ),
        ).not.toThrow()
    })

    it('validates route params, back fallbacks, remote options and switch availability independently', () => {
        expect(() => assertPageConfig(config([], { title: 'Test', back: { fallback: '/me' } }))).not.toThrow()
        expect(() => assertPageConfig(config([], { title: 'Test', back: { fallback: { name: 'routes', query: { id: ['a', null, undefined] }, params: { id: ['a'] } } } }))).not.toThrow()
        expect(() => assertPageConfig(config([], { title: 'Test', back: { fallback: 'https://example.com' } }))).toThrow('internal route')
        const validRemote = {
            id: 'rows',
            kind: 'remote',
            rowKind: 'avatar',
            source: { load: async () => ({ items: [], nextCursor: null }) },
            pagination: 'none',
            query: () => 'a',
            refreshVersion: 1,
            group: { title: 'Group', description: 'Description' },
            skeleton: { count: 2, layout: { template: 'S3', avatar: true, lines: 2 } },
        }
        expect(() => assertPageConfig(config([validRemote]))).not.toThrow()
        expect(() => assertPageConfig(config([{ ...validRemote, rowKind: 'bogus' }]))).toThrow('unknown remote row kind')
        expect(() => assertPageConfig(config([{ ...validRemote, source: { load: 'not callable' } }]))).toThrow('invalid value')
        expect(() => assertPageConfig(config([{ ...validRemote, group: { description: 'No title' } }]))).toThrow('missing title')
        expect(() => assertPageConfig(config([{ ...validRemote, pagination: 'offset' }]))).toThrow('invalid value')
        expect(() => assertPageConfig(config([{ ...validRemote, paginationTrigger: 'manual' }]))).toThrow('paginationTrigger')
        expect(() => assertPageConfig(config([{ ...validRemote, pagination: 'cursor', paginationTrigger: 'invalid' }]))).toThrow('paginationTrigger')
        expect(() => assertPageConfig(config([{ ...validRemote, pagination: 'cursor', paginationTrigger: 'scroll' }]))).not.toThrow()
    })

    it('accepts account Avatars with valid SPA destinations or as read-only rows', () => {
        const avatar = () => ({ fallback: 'A', src: '/avatar.png' })
        const base = { ...widgetFixture('navigation', 'account'), accountAvatar: avatar }
        expect(() => assertPageConfig(row({ ...base, target: { name: 'setting', params: { category: 'account' } } }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...base, target: '/setting/account' }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...base, target: { name: 'profile' } }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...base, target: undefined }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...base, target: 'https://example.org' }))).toThrow()
        expect(() => assertPageConfig(row({ ...base, target: undefined, accountAvatar: undefined }))).toThrow('missing target')
    })

    it('validates readable form drafts, individual field rules and standalone submission domains', () => {
        const fixture = createFormFixture('editor', true)
        const block = (form: unknown, id = 'form') => ({ kind: 'form', id, form })
        const readable = {
            id: fixture.id,
            title: fixture.title,
            fields: [{ kind: 'text', name: 'email', labelKey: 'example.email', rules: [{ email: true, pattern: '.+@.+', trigger: 'submit' }] }],
            submitActionId: fixture.submitActionId,
            read: () => ({ email: 'demo@example.com' }),
        }
        expect(() => assertPageConfig(config([block(readable)]))).not.toThrow()
        expect(() => assertPageConfig(config([block({ ...fixture, fields: [null] })]))).toThrow('unknown FormField kind')
        expect(() => assertPageConfig(config([block({ ...fixture, rules: { missing: [] } })]))).toThrow('rules reference unknown field')
        expect(() => assertPageConfig(config([block(readable), block(readable, 'alternate')]))).toThrow('one form submission domain')
        const dialog = widgetFixture('form-dialog', 'dialog')
        expect(() => assertPageConfig(row({ ...dialog, form: { ...readable, fields: [{ kind: 'textarea', name: 'email', label: 'Email' }] } }))).toThrow('requires an independent form page')
    })

    it('rejects malformed blocks and routes before dispatching a component', () => {
        expect(() => assertPageConfig(config([[]]))).toThrow('expected block object')
        expect(() => assertPageConfig(config([{ id: 'block', kind: 'arbitrary' }]))).toThrow('unknown block kind')
        expect(() => assertPageConfig({ ...config([]), actions: [] })).toThrow('expected an action registry')
        expect(() => assertPageConfig(config([], { title: 'Title', back: {} }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...widgetFixture('navigation', 'backslash'), target: '/\\example.com' }))).toThrow('internal route')
        const external = widgetFixture('external-link', 'external')
        expect(() => assertPageConfig(row({ ...external, url: () => 'https://example.org/' }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...external, url: 123 }))).toThrow('HTTP(S)')
    })
})
