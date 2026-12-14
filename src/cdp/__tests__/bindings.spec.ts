import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, shallowRef } from 'vue'
import { widgetRegistry } from '../widget/registry'
import type { WidgetConfig } from '../index'
import { isDateRange, isFiles, isScalar, isSelection, useWidgetModel } from '../widget/models'
import type { EditorValue } from '../widget/models'
import { encode, findOption, numericDraft, present, treeOptions, treePath } from '../widget/choices'

function editorValue(value: unknown): EditorValue {
    if (isScalar(value) || isSelection(value) || isDateRange(value) || isFiles(value) || value === null || value instanceof File) return value
    throw new Error('Fixture did not expose a supported editor value')
}

const editableKinds = Object.entries(widgetRegistry).filter(([, entry]) => entry.renderer === 'control' || entry.renderer === 'editor')
describe('each editable Widget binding', () => {
    it.each(editableKinds)('routes %s to the registered value writer and rejects a value from the wrong kind', async (_kind, entry) => {
        const write = vi.fn<(signal: AbortSignal) => Promise<{ ok: true }>>(async () => ({ ok: true }))
        const fixture = entry.fixture(entry.testId, { write })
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
