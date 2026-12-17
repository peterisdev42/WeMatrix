import { widgetFixture, widgetFixtureId } from '../pages/playground/widget-fixtures'
import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, shallowRef } from 'vue'
import { isWidgetKind, widgetRegistry } from '../widget/registry'
import type { WidgetConfig } from '../index'
import { isDateRange, isFiles, isScalar, isSelection, useWidgetModel } from '../widget/models'
import type { EditorValue } from '../widget/models'
import { encode, findOption, numericDraft, present, treeOptions, treePath } from '../widget/choices'

function editorValue(value: unknown): EditorValue {
    if (isScalar(value) || isSelection(value) || isDateRange(value) || isFiles(value) || value === null || value instanceof File) return value
    throw new Error('Fixture did not expose a supported editor value')
}

const editableKinds = Object.keys(widgetRegistry)
    .filter(isWidgetKind)
    .filter((kind) => {
        const fixture = widgetFixture(kind)
        return 'binding' in fixture && typeof fixture.binding.write === 'function'
    })
describe('each editable Widget binding', () => {
    it.each(editableKinds)('routes %s to the registered value writer and rejects a value from the wrong kind', async (kind) => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const fixture = widgetFixture(kind, widgetFixtureId(kind), { write })
        const scope = effectScope()
        const model = scope.run(() =>
            useWidgetModel(
                computed(() => fixture),
                (key) => key,
            ),
        )
        if (!model) throw new Error('Missing binding scope')
        try {
            const value = editorValue(model.value.value)
            const wrongValue = typeof value === 'string' ? [10] : 'not the expected type'
            expect(await model.commit(wrongValue)).toEqual({ ok: false, error: 'cdp.invalidValue' })
            expect(write).not.toHaveBeenCalled()
            expect(await model.commit(value)).toEqual({ ok: true })
            expect(write).toHaveBeenCalledTimes(1)
            expect(model.error.value).toBeUndefined()
        } finally {
            scope.stop()
        }
    })

    it.each(editableKinds)('covers %s read-only, disabled, pending retry, failure rollback and late abort', async (kind) => {
        const config = shallowRef(widgetFixture(kind))
        const scope = effectScope()
        const model = scope.run(() =>
            useWidgetModel(
                computed(() => config.value),
                (key) => key,
            ),
        )
        if (!model) throw new Error('Missing binding scope')
        type Outcome = { ok: true } | { ok: false; error: string }
        let reply: ((outcome: Outcome) => void) | undefined
        const execute = vi.fn<(signal: AbortSignal) => Promise<Outcome>>(
            (_signal: AbortSignal) =>
                new Promise<Outcome>((resolve) => {
                    reply = resolve
                }),
        )
        try {
            for (const behavior of [{ disabled: true }, { readonly: true }]) {
                config.value = widgetFixture(kind, widgetFixtureId(kind), { ...behavior, write: execute })
                expect(await model.commit(editorValue(model.value.value))).toEqual({ ok: false, error: 'cdp.unavailable' })
            }
            expect(execute).not.toHaveBeenCalled()
            config.value = widgetFixture(kind, widgetFixtureId(kind), { write: execute })
            const initial = editorValue(model.value.value)
            const next = typeof initial === 'boolean' ? !initial : typeof initial === 'number' ? initial + 1 : typeof initial === 'string' ? 'matrix-value' : initial === null ? new File(['example'], 'example.txt') : initial instanceof File ? new File(['updated'], 'updated.txt') : Array.isArray(initial) ? (initial.slice(0, 1) as typeof initial) : { ...initial, end: '2026-12-20' }
            // A range slider retains both endpoints, and upload values contain only Files.
            const update = config.value.kind === 'range-slider' && Array.isArray(initial) ? ([21, 61] as [number, number]) : config.value.kind === 'image-upload' || config.value.kind === 'file-upload' ? [new File(['updated'], 'updated.txt')] : next
            const failed = model.commit(update)
            expect(model.pending.value).toBe(true)
            expect(model.value.value).toEqual(initial)
            expect(await model.commit(update)).toBeUndefined()
            expect(execute).toHaveBeenCalledTimes(1)
            reply?.({ ok: false, error: 'rejected' })
            expect(await failed).toEqual({ ok: false, error: 'rejected' })
            expect(model.error.value).toBe('rejected')
            expect(model.value.value).toEqual(initial)
            const saved = model.commit(update)
            reply?.({ ok: true })
            expect(await saved).toEqual({ ok: true })
            expect(model.value.value).toEqual(update)
            const late = model.commit(initial)
            const signal = execute.mock.lastCall?.[0]
            scope.stop()
            expect(signal?.aborted).toBe(true)
            reply?.({ ok: true })
            expect(await late).toBeUndefined()
            expect(model.value.value).toEqual(update)
        } finally {
            scope.stop()
        }
    })

    it('ignores an invalidated write and exposes a new binding after row reuse', async () => {
        const available = shallowRef(true)
        let settle: () => void = () => undefined
        const finished = new Promise<void>((resolve) => {
            settle = resolve
        })
        const invoke = vi.fn<(value: string, signal: AbortSignal) => Promise<{ ok: false; error: string } | { ok: true; value: string }>>(async (value, signal) => {
            await finished
            return signal.aborted ? { ok: false as const, error: 'Canceled' } : { ok: true as const, value }
        })
        const config = shallowRef<WidgetConfig>({
            id: 'first',
            kind: 'text',
            label: 'First',
            binding: { read: () => 'First', available: () => available.value, write: invoke },
        })
        const scope = effectScope()
        const model = scope.run(() =>
            useWidgetModel(
                computed(() => config.value),
                (key) => key,
            ),
        )
        if (!model) throw new Error('Missing operation scope')
        try {
            const writing = model.commit('New')
            expect(invoke).toHaveBeenCalledTimes(1)
            expect(model.pending.value).toBe(true)
            available.value = false
            expect(invoke.mock.lastCall?.[1].aborted).toBe(true)
            config.value = { id: 'second', kind: 'readonly', label: 'Second', binding: { read: () => 'Second', error: 'Unavailable' } }
            settle()
            expect(await writing).toBeUndefined()
            expect(model.pending.value).toBe(false)
            expect(model.value.value).toBe('Second')
            expect(model.error.value).toBe('Unavailable')
            expect(model.readonly.value).toBe(true)
        } finally {
            scope.stop()
        }
    })
})

// These fixture inputs exercise the runtime's alternate serialized value shapes.
const emptyCases = ['text', 'textarea', 'password', 'number', 'checkbox-group', 'picker', 'cascader', 'tree-select', 'duration', 'file-picker', 'file-upload', 'image-upload', 'avatar-upload'].map((kind) => ({ kind }))
it.each(emptyCases)('uses the registered empty value shape for $kind', ({ kind }) => {
    if (!isWidgetKind(kind)) throw new Error('Invalid empty fixture kind: ' + kind)
    const fixture = widgetFixture(kind, 'empty-fixture', { empty: true })
    if (!('binding' in fixture)) throw new Error('Missing binding for empty fixture: ' + kind)
    const value = fixture.binding.read()
    expect(['', null, 'array']).toContain(Array.isArray(value) && value.length === 0 ? 'array' : value)
})

describe('native value conversion', () => {
    it.each([
        ['', null],
        [' ', null],
        ['0', 0],
        ['+0.5', 0.5],
        ['2e2', 200],
        ['-1.25', -1.25],
        ['Infinity', undefined],
        ['0x10', undefined],
        ['2px', undefined],
        ['2e999', undefined],
    ])('strictly parses %j as %j', (input, expected) => expect(numericDraft(input)).toBe(expected))

    it('distinguishes numeric, boolean and textual values and refuses disabled or stale paths', () => {
        const options = [
            { id: 'number', value: 1, label: 'One' },
            { id: 'string', value: '1', label: () => 'Text' },
            { id: 'boolean', value: true, label: 'On', disabled: () => true },
        ]
        expect(options.map(present).map(({ value }) => value)).toEqual(['number:1', 'string:1', 'boolean:true'])
        expect(findOption(options, encode('1'))?.label).toEqual(expect.any(Function))
        expect(findOption(options, encode(true))).toBeUndefined()
        const tree = [{ ...options[0]!, children: options.slice(1) }]
        expect(treeOptions(tree)[0]?.children?.[0]?.label).toBe('Text')
        expect(treePath(tree, ['number:1', 'string:1'])).toEqual([1, '1'])
        expect(treePath(tree, ['number:1', 'boolean:true'])).toBeUndefined()
        expect(treePath(tree, ['string:1'])).toBeUndefined()
    })
})
