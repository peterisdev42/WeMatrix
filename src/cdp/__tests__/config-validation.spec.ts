import { describe, expect, it } from 'vitest'
import { assertPageConfig, widgetRegistry } from '../index'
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
    [{ ...widgetRegistry.slider.fixture('slider'), min: 7, max: 3 }, 'min must not exceed max'],
    [{ ...widgetRegistry.calendar.fixture('calendar'), minDate: new Date(2026, 11, 5), maxDate: new Date(2026, 11, 1) }, 'minDate must not exceed maxDate'],
    [{ ...widgetRegistry.picker.fixture('picker'), columns: [] }, 'at least one column'],
    [{ ...widgetRegistry.picker.fixture('picker'), columns: [null] }, 'expected an array'],
    [
        {
            ...widgetRegistry['action-sheet'].fixture('duplicate'),
            options: [
                { id: 'first', value: 1, label: 'First' },
                { id: 'second', value: 1, label: 'Second' },
            ],
        },
        'duplicate option value',
    ],
    [
        {
            ...widgetRegistry['action-sheet'].fixture('duplicate'),
            options: [
                { id: 'same', value: 1, label: 'First' },
                { id: 'same', value: 2, label: 'Second' },
            ],
        },
        'duplicate ID',
    ],
    [{ ...widgetRegistry.cascader.fixture('tree'), options: [{ id: 'tree', label: 'Parent', value: 'tree', children: [4] }] }, 'expected an object'],
    [{ ...widgetRegistry.tag.fixture('tag'), icon: 'fake-icon' }, 'invalid value'],
    [{ ...widgetRegistry.tag.fixture('tag'), tagPosition: 'description' }, 'invalid value'],
    [{ ...widgetRegistry.avatar.fixture('avatar'), avatarPosition: 'description' }, 'invalid value'],
    [{ ...widgetRegistry.readonly.fixture('text'), tagPosition: 'label' }, 'tagPosition'],
    [{ ...widgetRegistry.avatar.fixture('avatar'), tagPosition: 'right' }, 'tagPosition'],
    [{ ...widgetRegistry.duration.fixture('duration'), units: [] }, 'at least one unit'],
    [
        {
            ...widgetRegistry.duration.fixture('duration'),
            units: [
                { id: 'a', label: 'Second', milliseconds: 1000 },
                { id: 'b', label: 'Thousand', milliseconds: 1000 },
            ],
        },
        'duplicate duration multiplier',
    ],
    [{ ...widgetRegistry.duration.fixture('duration'), amounts: [-1, 0, 0] }, 'nonnegative amounts'],
    [{ ...widgetRegistry.duration.fixture('duration'), units: [{ id: 'u', label: 'Unit', milliseconds: 0 }] }, 'invalid value'],
    [
        {
            ...widgetRegistry['action-menu'].fixture('menu'),
            actions: [
                { actionId: 'fixture-action', label: 'Run' },
                { actionId: 'fixture-action', label: 'Again' },
            ],
        },
        'duplicate ID',
    ],
    [{ ...widgetRegistry['action-menu'].fixture('menu'), actions: [{ actionId: 'fixture-action', label: 'Run', confirmation: { title: 'Sure' } }] }, 'missing message'],
    [{ ...widgetRegistry['avatar-upload'].fixture('avatar'), avatar: { src: '/preview.svg' } }, 'missing fallback'],
    [{ ...widgetRegistry.navigation.fixture('route'), target: '//invalid.example/' }, 'internal route'],
    [{ ...widgetRegistry.navigation.fixture('route'), target: { name: 'setting', params: { category: false } } }, 'invalid route parameter'],
    [{ ...widgetRegistry.navigation.fixture('route'), accountAvatar: { fallback: 'A' } }, 'reserved for the Home account entry'],
    [{ ...widgetRegistry['external-link'].fixture('invalid'), url: 'broken-address' }, 'HTTP(S)'],
    [{ ...widgetRegistry['external-link'].fixture('invalid'), url: 'file:///test' }, 'HTTP(S)'],
] as const

describe('configuration diagnostics name the invalid native contract', () => {
    it.each(rowCases)('rejects %j with %s', (widget, error) => {
        expect(() => assertPageConfig(row(widget))).toThrow(error)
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

    it('accepts configured Home account avatars only for the account route', () => {
        const avatar = () => ({ fallback: 'A', src: '/avatar.png' })
        const base = { ...widgetRegistry.navigation.fixture('account'), accountAvatar: avatar }
        const home = (target: unknown) => ({ ...row({ ...base, target }), id: 'settings-home' })
        expect(() => assertPageConfig(home({ name: 'setting', params: { category: 'account' } }))).not.toThrow()
        expect(() => assertPageConfig(home('/setting/account'))).toThrow('reserved for the Home account entry')
        expect(() => assertPageConfig(home({ name: 'chat', params: { category: 'account' } }))).toThrow('reserved for the Home account entry')
        expect(() => assertPageConfig(home({ name: 'setting' }))).toThrow('reserved for the Home account entry')
        expect(() => assertPageConfig(home({ name: 'setting', params: { category: 'debug' } }))).toThrow('reserved for the Home account entry')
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
        const dialog = widgetRegistry['form-dialog'].fixture('dialog')
        expect(() => assertPageConfig(row({ ...dialog, form: { ...readable, fields: [{ kind: 'textarea', name: 'email', label: 'Email' }] } }))).toThrow('requires an independent form page')
    })

    it('rejects malformed blocks and routes before dispatching a component', () => {
        expect(() => assertPageConfig(config([[]]))).toThrow('expected block object')
        expect(() => assertPageConfig(config([{ id: 'block', kind: 'arbitrary' }]))).toThrow('unknown block kind')
        expect(() => assertPageConfig({ ...config([]), actions: [] })).toThrow('expected an action registry')
        expect(() => assertPageConfig(config([], { title: 'Title', back: {} }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...widgetRegistry.navigation.fixture('backslash'), target: '/\\example.com' }))).toThrow('internal route')
        const external = widgetRegistry['external-link'].fixture('external')
        expect(() => assertPageConfig(row({ ...external, url: () => 'https://example.org/' }))).not.toThrow()
        expect(() => assertPageConfig(row({ ...external, url: 123 }))).toThrow('HTTP(S)')
    })
})
