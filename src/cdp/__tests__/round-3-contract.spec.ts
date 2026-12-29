import { effectScope, nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import { assertPageConfig, type FormConfig, type PageConfig } from '../index'
import { useDataSource } from '../list/remote'
import { useOperation } from '../runtime/operation'

it('validates grouped form fields and named dependencies through the public page contract', () => {
    const page = (form: FormConfig): PageConfig => ({
        id: 'form-dependency', navbar: { title: 'Edit' },
        actions: { save: { kind: 'form', execute: () => ({ ok: true }) } },
        blocks: [{ kind: 'form', id: 'sheet', presentation: 'sheet', form }],
    })
    const form: FormConfig = {
        id: 'editor', title: 'Editor', submitActionId: 'save', initial: { secret: '', repeat: '' },
        groups: [{ id: 'credentials', title: 'Credentials' }],
        fields: [
            { kind: 'password', name: 'secret', label: 'Password', group: 'credentials' },
            { kind: 'password', name: 'repeat', label: 'Repeat', group: 'credentials', dependsOn: ['secret'] },
        ],
    }
    expect(() => assertPageConfig(page(form))).not.toThrow()
    expect(() => assertPageConfig(page({
        ...form, fields: [form.fields[0]!, { ...form.fields[1]!, dependsOn: ['repeat'] }],
    }))).toThrow(/invalid field dependency/)
    expect(() => assertPageConfig(page({
        ...form, fields: [form.fields[0]!, { ...form.fields[1]!, group: 'missing' }],
    }))).toThrow(/unknown field group/)
})

it('aborts the old search immediately, then issues only the latest debounced request', async () => {
    vi.useFakeTimers()
    const scope = effectScope()
    try {
        const query = ref('')
        const requests: { query: string; signal: AbortSignal }[] = []
        const source = {
            load: ({ query, signal }: { query: string; signal: AbortSignal }) => {
                requests.push({ query, signal })
                return new Promise<{ items: { id: string }[]; nextCursor: null }>((resolve) => {
                    setTimeout(() => resolve({ items: [{ id: query || 'initial' }], nextCursor: null }), 25)
                })
            },
        }
        const remote = scope.run(() => useDataSource(() => ({ source, queryDelay: 300, clearOnQueryChange: true }), () => query.value))!
        query.value = 'a'
        await nextTick()
        expect(requests[0]?.signal.aborted).toBe(true)
        await vi.advanceTimersByTimeAsync(100)
        query.value = 'ab'
        await nextTick()
        await vi.advanceTimersByTimeAsync(299)
        expect(requests.map(({ query }) => query)).toEqual([''])
        await vi.advanceTimersByTimeAsync(26)
        expect(requests.map(({ query }) => query)).toEqual(['', 'ab'])
        expect(remote.rows.value).toEqual([{ id: 'ab' }])
    } finally {
        scope.stop()
        vi.useRealTimers()
    }
})

it('keeps explicit business failures and classifies thrown failures as ordinary feedback', async () => {
    const scope = effectScope()
    try {
        const operation = scope.run(useOperation)!
        await operation.run(() => ({ ok: false, kind: 'business', error: 'Confirm quota' }))
        expect(operation.failure.value).toEqual({ ok: false, kind: 'business', error: 'Confirm quota' })
        await operation.run(() => { throw new Error('Offline') })
        expect(operation.failure.value).toEqual({ ok: false, error: 'Offline' })
        await operation.run(() => ({ ok: true }))
        expect(operation.failure.value).toBeUndefined()
    } finally {
        scope.stop()
    }
})
