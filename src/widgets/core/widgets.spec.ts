import { describe, expect, it } from 'vitest'
import requirements from '../../../scripts/widgets/baseline/requirements.json'
import { initialState } from './contracts'
import { catalog, defaultConfig, isWidgetId, registry, resolveWidgetId, sameCombo, widgetIds } from './registry'
import { createSession, widgetRequestId } from './session'
import { canEdit, hasValue, isWidgetConfig, matchesFile, validateValue } from './validation'
import * as values from './values'

describe('G02 independent requirement matrix', () => {
    it('includes precisely all canonical widgets and rejects aliases and inherited keys as canonical IDs', () => {
        expect([...widgetIds].sort()).toEqual(Object.keys(requirements.widgets).sort())
        expect(isWidgetId('toString')).toBe(false)
        expect(resolveWidgetId('wheel')).toBeUndefined()
        expect(resolveWidgetId('picker')).toBe('single-select')
        expect(resolveWidgetId('single-select')).toBe('single-select')
        const aliases = catalog.flatMap((item) => [...item.aliases])
        expect(new Set(aliases).size).toBe(aliases.length)
        expect(aliases.some(isWidgetId)).toBe(false)
    })
    for (const [widget, required] of Object.entries(requirements.widgets)) {
        it(`${widget}: declared tuples, defaults, empty and invalid contracts`, () => {
            if (!isWidgetId(widget)) throw new Error('Missing registry entry ' + widget)
            const record = defaultConfig(widget)
            expect(registry[widget].category).toBe(required.category)
            expect(registry[widget].supportedCombos).toEqual(required.combos)
            expect(registry[widget].defaultCombo).toEqual(required.combos[0])
            expect(isWidgetConfig(record)).toBe(true)
            expect(isWidgetConfig({ ...record, value: undefined })).toBe(true)
            expect(isWidgetConfig({ ...record, value: { wrong: () => true } })).toBe(false)
            expect(isWidgetConfig({ ...record, props: { unknown: true } })).toBe(false)
            expect(isWidgetConfig({ ...record, combo: { ...record.combo, variant: '__bogus' } })).toBe(false)
            expect(isWidgetConfig({ ...record, combo: { layout: 'standalone', editor: 'native' } })).toBe(false)
            for (const tuple of required.combos) expect(isWidgetConfig({ ...record, combo: tuple })).toBe(true)
            const original = registry[widget].defaults()
            expect(Boolean(original && typeof original === 'object' && registry[widget].defaults() === original)).toBe(false)
        })
    }
    it('enforces exact tuple and rejects unknown config fields or values', () => {
        const record = defaultConfig('number')
        expect(isWidgetConfig(null)).toBe(false)
        expect(isWidgetConfig({ ...record, widget: 'unknown' })).toBe(false)
        expect(isWidgetConfig({ ...record, arrow: true })).toBe(false)
        expect(isWidgetConfig({ ...record, description: 1 })).toBe(false)
        expect(isWidgetConfig({ ...record, icon: 'missing' })).toBe(false)
        expect(isWidgetConfig({ ...record, intent: 'skip' })).toBe(false)
        expect(isWidgetConfig({ ...record, value: Infinity })).toBe(false)
        expect(isWidgetConfig({ ...record, value: Number.NaN })).toBe(false)
        expect(isWidgetConfig({ ...record, value: null })).toBe(true)
        expect(isWidgetConfig({ ...record, value: -1 })).toBe(false)
        expect(isWidgetConfig({ ...record, value: 1.1, props: { precision: 0 } })).toBe(false)
        expect(isWidgetConfig({ ...record, combo: { layout: 'standalone', editor: 'inline', unexpected: 0 } })).toBe(false)
        expect(isWidgetConfig({ ...record, combo: { layout: 'cell', editor: 'missing' } })).toBe(false)
        expect(isWidgetConfig({ ...record, combo: { layout: 'missing', editor: 'inline' } })).toBe(false)
        expect(sameCombo({ layout: 'cell', editor: 'none' }, { layout: 'expanded', editor: 'none' })).toBe(false)
        expect(sameCombo({ layout: 'cell', editor: 'none' }, { layout: 'cell', editor: 'dialog' })).toBe(false)
        expect(isWidgetConfig({ ...defaultConfig('custom'), props: { customId: 'external.module' } })).toBe(false)
        expect(isWidgetConfig({ ...defaultConfig('switch'), value: 'false' })).toBe(false)
    })
})

describe('G02/G04 bound and temporal values', () => {
    it.each([
        ['date', '2028-02-29', '2025-02-29'],
        ['month', '2027-12', '2027-13'],
        ['year', '2028', '0000'],
        ['time', '00:00:00', '24:00'],
        ['datetime', '2028-11-05T01:30:00-04:00', '2028-11-05T01:30:00'],
        ['duration', { unlimited: true }, -1],
        ['range-slider', [0, 100], [100, 0]],
        ['otp', '0012', '00no'],
        ['json-editor', { value: null }, { value: () => true }],
        ['number', 0, {}],
        ['slider', 100, 101],
        ['color-picker', '#a0b1c2ff', '#abc'],
        ['stepper', 0, Infinity],
    ] as const)('%s accepts boundary value and rejects malformed input', (id, valid, invalid) => {
        const fixture = defaultConfig(id)
        expect(validateValue(fixture, valid)).toBe(true)
        expect(validateValue(fixture, invalid)).toBe(false)
    })
    it('validates informational status, collection and deadline representations', () => {
        expect(validateValue(defaultConfig('tag'), 'Alpha')).toBe(true)
        expect(validateValue(defaultConfig('badge'), { status: 'warning', label: 'Attention' })).toBe(true)
        expect(validateValue(defaultConfig('badge'), { status: 'unknown', label: 'Attention' })).toBe(false)
        expect(validateValue(defaultConfig('progress'), { percentage: 50, status: 'active' })).toBe(true)
        expect(validateValue(defaultConfig('progress'), { percentage: 101, status: 'success' })).toBe(false)
        expect(validateValue(defaultConfig('countdown'), { end: '2028-02-29T21:00:00Z' })).toBe(true)
        expect(validateValue(defaultConfig('countdown'), { end: '2028-02-29' })).toBe(false)
    })
    it('requires dated offsets, compares actual time points and handles explicitly overnight ranges', () => {
        const range = defaultConfig('time-range')
        const overnight = { start: '23:30', end: '01:00' }
        expect(validateValue(range, overnight)).toBe(false)
        expect(validateValue({ ...range, props: { overnight: true } }, overnight)).toBe(true)
        expect(validateValue(defaultConfig('datetime-range'), { start: '2028-11-05T01:30:00-04:00', end: '2028-11-05T01:25:00-05:00' })).toBe(true)
        expect(validateValue({ ...range, props: { min: '08:00', max: '18:00' } }, { start: '07:00', end: '09:00' })).toBe(false)
    })
    it.each([
        ['email', 'a@example.test', '@test'],
        ['url', 'https://example.test', 'javascript:alert(0)'],
        ['tel', '+1 123 456', 'abc'],
        ['username', 'abc_123', 'abc£'],
        ['hostname', 'homeserver.example', 'http://test'],
        ['regex', 'ABC', 'abc'],
    ])('validates %s when configured', (format, valid, invalid) => {
        const config = { ...defaultConfig('text'), props: { format, minLength: 1, maxLength: 70, pattern: '^[A-Z]+$' } }
        expect(isWidgetConfig({ ...config, value: valid })).toBe(true)
        expect(isWidgetConfig({ ...config, value: invalid })).toBe(false)
        expect(isWidgetConfig({ ...config, value: '' })).toBe(false)
    })
    it('checks limits, invalid patterns, unique keys and tagging bounds', () => {
        expect(isWidgetConfig({ ...defaultConfig('text'), props: { format: 'regex', pattern: '[' } })).toBe(false)
        expect(isWidgetConfig({ ...defaultConfig('text'), props: { maxLength: 2, minLength: 3 } })).toBe(false)
        expect(isWidgetConfig({ ...defaultConfig('number'), props: { max: 2, min: 3 } })).toBe(false)
        expect(isWidgetConfig({ ...defaultConfig('number'), props: { step: 0 } })).toBe(false)
        expect(isWidgetConfig({ ...defaultConfig('number'), props: { precision: 13 } })).toBe(false)
        expect(validateValue(defaultConfig('tag-input'), ['a', 'a'])).toBe(false)
        expect(validateValue(defaultConfig('tag-input'), [''])).toBe(false)
        expect(validateValue(defaultConfig('key-value-editor'), [{ id: 'a', key: '', value: '' }])).toBe(false)
        expect(
            validateValue(defaultConfig('repeater'), [
                { id: 'a', key: '', value: '' },
                { id: 'a', key: '', value: '' },
            ]),
        ).toBe(false)
    })
    it('never commits unknown, disabled or duplicate selections and validates conditional modes', () => {
        const config = defaultConfig('single-select')
        expect(validateValue(config, 'unknown')).toBe(true)
        expect(validateValue(config, 'unknown', true)).toBe(false)
        expect(validateValue(config, 'c', true)).toBe(false)
        expect(validateValue(config, 'b', true)).toBe(true)
        const multi = { ...defaultConfig('multi-select'), props: { options: [{ value: 0, label: 'Zero' }], minSelections: 1, maxSelections: 1 } }
        expect(validateValue(multi, [], true)).toBe(false)
        expect(validateValue(multi, [0, 0], true)).toBe(false)
        expect(validateValue(multi, [0, 1], true)).toBe(false)
        expect(validateValue(multi, [0], true)).toBe(true)
        const tree = defaultConfig('cascade-select')
        expect(validateValue(tree, ['north', 'a'], true)).toBe(true)
        expect(validateValue(tree, ['north'], true)).toBe(false)
        expect(validateValue(tree, ['north', 'c'], true)).toBe(false)
        expect(validateValue(defaultConfig('tree-select'), 'b', true)).toBe(true)
        expect(validateValue(defaultConfig('tree-select'), 'c', true)).toBe(false)
        expect(validateValue({ ...defaultConfig('tag-select'), props: { multiple: true, options: [] } }, 'a')).toBe(false)
        expect(
            values.choices([
                { value: 0, label: 'One' },
                { value: 0, label: 'Two' },
            ]),
        ).toBe(false)
        expect(values.choices([{ value: 'a', label: 'A', children: null }])).toBe(false)
    })
})

describe('G05 session invariants and access', () => {
    it('clones nested values and rejects duplicate or stale submissions', () => {
        const original = { nested: [{ name: 'before' }] }
        const update = { nested: [{ name: 'after' }] }
        const session = createSession('a', original)
        expect(session.dirty).toBe(false)
        original.nested[0]!.name = 'outside'
        expect(session.original).toEqual({ nested: [{ name: 'before' }] })
        session.set(update)
        update.nested[0]!.name = 'outside'
        expect(session.draft).toEqual({ nested: [{ name: 'after' }] })
        expect(session.dirty).toBe(true)
        expect(session.submit()).toBe(true)
        expect(session.submit()).toBe(false)
        session.set({ nested: [] })
        expect(session.draft).toEqual({ nested: [{ name: 'after' }] })
        session.close()
        expect(session.signal.aborted).toBe(true)
        const cancelled = createSession('a', 0)
        cancelled.close()
        expect(cancelled.submit()).toBe(false)
        expect(widgetRequestId('b')).not.toBe(widgetRequestId('b'))
    })
    it('meaningfully compares scalars, arrays and objects without coercing null', () => {
        expect(values.equalValue(null, undefined)).toBe(false)
        expect(values.equalValue(0, false)).toBe(false)
        expect(values.equalValue([], [0])).toBe(false)
        expect(values.equalValue({ a: 0 }, { b: 0 })).toBe(false)
        expect(values.equalValue({ a: 0, b: 1 }, { b: 1, a: 0 })).toBe(true)
        expect(values.equalValue([1, 2], [2, 1])).toBe(false)
        expect(values.equalValue({ a: 0, b: 1 }, { b: 1 })).toBe(false)
        for (const empty of [undefined, null, '', ' ', []]) expect(hasValue(empty)).toBe(false)
        for (const present of [0, false, [0]]) expect(hasValue(present)).toBe(true)
    })
    it('only allows changes while available, ready, visible and editable', () => {
        for (const patch of [{ visible: false }, { availability: 'unknown' }, { availability: 'unsupported' }, { access: 'readonly' }, { access: 'disabled' }, { readStatus: 'loading' }, { readStatus: 'failed' }, { writeStatus: 'pending' }] as const) expect(canEdit({ ...initialState, ...patch })).toBe(false)
        expect(canEdit(initialState)).toBe(true)
    })
})

describe('G08 security and serializable evidence', () => {
    it.each(['javascript:alert(1)', 'data:text/html,abc', '//example.test', 'https://user:pass@example.test', 'https://[', 'file:///tmp/a'])('rejects external target %s', (url) => {
        expect(validateValue(defaultConfig('external-link'), url)).toBe(false)
    })
    it('declines malformed confirmation policies and validates extension IDs', () => {
        const base = { actionId: 'sample.run' }
        for (const confirmation of [{ kind: 'confirm', message: '' }, { kind: 'destructive' }, { kind: 'typed-confirm', message: 'Confirm' }, { kind: 'fake' }]) expect(values.action({ ...base, confirmation })).toBe(false)
        expect(values.action({ ...base, confirmation: { kind: 'typed-confirm', message: 'Confirm', text: 'OK' } })).toBe(true)
        expect(values.action({ ...base, confirmation: { kind: 'reauthenticate', message: 'Confirm', extensionId: 'sample.auth' } })).toBe(true)
        expect(values.action({ ...base, confirmation: { kind: 'custom', message: 'Confirm', extensionId: () => false } })).toBe(false)
        expect(values.action({ ...base, confirmation: { kind: 'none' } })).toBe(true)
    })
    it('accepts files by validated MIME, extension and size and redacts files and sensitive values', () => {
        const file = new File(['safe'], 'sample.txt', { type: 'text/plain' })
        expect(matchesFile(file, { accept: '.txt', maxBytes: 4 })).toBe(true)
        expect(matchesFile(file, { accept: 'text/*' })).toBe(true)
        expect(matchesFile(file, { accept: 'text/plain' })).toBe(true)
        expect(matchesFile(file, { accept: 'text/html' })).toBe(false)
        expect(matchesFile(file, { maxBytes: 3 })).toBe(false)
        expect(validateValue({ ...defaultConfig('file-picker'), props: { multiple: false } }, file)).toBe(true)
        expect(validateValue(defaultConfig('file-picker'), file)).toBe(false)
        expect(values.inspectValue(file)).toEqual({ name: 'sample.txt', size: 4, type: 'text/plain' })
        expect(values.inspectValue(undefined, true)).toBeUndefined()
        expect(values.inspectValue('fake-widget-secret', true)).toBe('[redacted]')
        expect(values.inspectValue([{ password: 'fake-widget-secret', url: 'blob:sample' }])).toEqual([{ password: '[redacted]', url: '[redacted]' }])
        expect(values.json('x'.repeat(20_001))).toBe(false)
        let deeplyNested: unknown = null
        for (let depth = 0; depth < 20; depth++) deeplyNested = { deeplyNested }
        expect(values.json(deeplyNested)).toBe(false)
    })
})
