import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import { flushPromises } from '@vue/test-utils'
import type { DataSource, PageConfig, RemoteBlock, WidgetConfig } from '../index'
import { useDataSource, useRemote } from '../list/remote'
import { useOperation } from '../runtime/operation'

function deferred<T>() {
    let resolve: (value: T) => void = () => undefined
    let reject: (error: Error) => void = () => undefined
    const promise = new Promise<T>((yes, no) => {
        resolve = yes
        reject = no
    })
    return { promise, resolve, reject }
}

const page: PageConfig = { id: 'remote', navbar: { title: 'Remote' }, blocks: [] }
const row = (id: string): WidgetConfig<'readonly'> => ({ kind: 'readonly', id, label: id, binding: { read: () => id } })
const response = (ids: string[], nextCursor: string | null = null) => ({ items: ids.map(row), nextCursor })
const scopes = new Set<ReturnType<typeof effectScope>>()

function start(load: DataSource<WidgetConfig<'readonly'>>['load'], pagination: 'cursor' | 'none' = 'cursor') {
    const query = shallowRef('')
    const version = shallowRef(0)
    const block = shallowRef<RemoteBlock>({
        kind: 'remote',
        id: 'data',
        rowKind: 'readonly',
        pagination,
        query: () => query.value,
        refreshVersion: () => version.value,
        source: { load },
        skeleton: { count: 2, layout: { template: 'S1' } },
    })
    const scope = effectScope()
    scopes.add(scope)
    const model = scope.run(() => useRemote(block, shallowRef(page)))
    if (!model) throw new Error('Expected active remote scope')
    return { model, query, version, scope }
}

afterEach(() => {
    for (const scope of scopes) scope.stop()
    scopes.clear()
})

describe('CDP remote requests', () => {
    it('keeps independent cursors, preserves existing rows during paging, and deduplicates by row ID', async () => {
        const next = deferred<ReturnType<typeof response>>()
        const a = vi.fn<DataSource<WidgetConfig<'readonly'>>['load']>(({ cursor }) => (cursor ? next.promise : Promise.resolve(response(['first'], 'one'))))
        const b = vi.fn<DataSource<WidgetConfig<'readonly'>>['load']>(async ({ cursor }) => (cursor ? response(['last']) : response(['other'], 'two')))
        const { model: left } = start(a)
        const { model: right } = start(b)
        expect(left.state.value).toBe('initial')
        await flushPromises()
        expect(left.canLoadMore.value).toBe(true)
        void left.next()
        void left.next()
        expect(left.state.value).toBe('paging')
        expect(left.rows.value.map(({ id }) => id)).toEqual(['first'])
        await right.next()
        expect(right.rows.value.map(({ id }) => id)).toEqual(['other', 'last'])
        expect(b.mock.calls[1]?.[0].cursor).toBe('two')
        expect(a.mock.calls).toHaveLength(2)
        next.resolve(response(['first', 'last']))
        await flushPromises()
        expect(left.rows.value.map(({ id }) => id)).toEqual(['first', 'last'])
        expect(left.canLoadMore.value).toBe(false)
    })

    it('retries at the failed cursor and rejects repeated cursors without replacing content', async () => {
        const load = vi
            .fn<DataSource<WidgetConfig<'readonly'>>['load']>()
            .mockRejectedValueOnce(new Error('Initial error'))
            .mockResolvedValueOnce(response(['first'], 'one'))
            .mockResolvedValueOnce(response(['invalid'], 'one'))
            .mockResolvedValueOnce(response(['last']))
        const { model } = start(load)
        await flushPromises()
        expect(model.error.value).toBe('Initial error')
        await model.retry()
        expect(load.mock.calls[1]?.[0].cursor).toBeNull()
        await model.next()
        expect(model.error.value).toMatch(/repeated/)
        expect(model.rows.value.map(({ id }) => id)).toEqual(['first'])
        await model.retry()
        expect(load.mock.calls[3]?.[0].cursor).toBe('one')
        expect(model.rows.value.map(({ id }) => id)).toEqual(['first', 'last'])
    })

    it('aborts stale searches, retains rows until refresh success, and ignores a response on leaving', async () => {
        const old = deferred<ReturnType<typeof response>>()
        const fresh = deferred<ReturnType<typeof response>>()
        const leaving = deferred<ReturnType<typeof response>>()
        const load = vi
            .fn<DataSource<WidgetConfig<'readonly'>>['load']>()
            .mockResolvedValueOnce(response(['baseline'], 'one'))
            .mockReturnValueOnce(old.promise)
            .mockReturnValueOnce(fresh.promise)
            .mockReturnValueOnce(leaving.promise)
        const { model, query, version, scope } = start(load)
        await flushPromises()
        version.value++
        await nextTick()
        expect(model.state.value).toBe('refresh')
        expect(model.rows.value[0]?.id).toBe('baseline')
        expect(load.mock.calls[1]?.[0].cursor).toBeNull()
        query.value = 'new'
        await nextTick()
        expect(load.mock.calls[1]?.[0].signal.aborted).toBe(true)
        expect(load.mock.calls[2]?.[0].query).toBe('new')
        fresh.resolve(response(['new']))
        old.resolve(response(['old']))
        await flushPromises()
        expect(model.rows.value[0]?.id).toBe('new')
        query.value = 'leaving'
        await nextTick()
        scope.stop()
        expect(load.mock.calls[3]?.[0].signal.aborted).toBe(true)
        leaving.resolve(response(['discarded']))
        await flushPromises()
        expect(model.rows.value[0]?.id).toBe('new')
    })

    it('blocks pagination after refresh failure and retries with the same query and a null cursor', async () => {
        const load = vi.fn<DataSource<WidgetConfig<'readonly'>>['load']>()
            .mockResolvedValueOnce(response(['old'], 'old-cursor'))
            .mockRejectedValueOnce(new Error('Offline'))
            .mockResolvedValueOnce(response(['updated'], 'new-cursor'))
        const { model } = start(load)
        await flushPromises()
        await model.refresh()
        expect(model.failedIntent.value).toBe('refresh')
        expect(model.paginationFailed.value).toBe(false)
        expect(model.rows.value.map(({ id }) => id)).toEqual(['old'])
        await model.next()
        expect(load).toHaveBeenCalledTimes(2)
        await model.retry()
        expect(load.mock.calls.map(([request]) => [request.query, request.cursor])).toEqual([['', null], ['', null], ['', null]])
        expect(model.rows.value.map(({ id }) => id)).toEqual(['updated'])
        expect(model.canLoadMore.value).toBe(true)
    })

    it('marks preserved query rows stale, cancels their retry on source replacement and ignores a late rejection', async () => {
        const late = deferred<ReturnType<typeof response>>()
        const load = vi.fn<DataSource<WidgetConfig<'readonly'>>['load']>()
            .mockResolvedValueOnce(response(['old'], 'old-cursor'))
            .mockRejectedValueOnce(new Error('Query fault'))
            .mockReturnValueOnce(late.promise)
        const query = shallowRef('')
        const source = shallowRef({ load })
        const scope = effectScope()
        scopes.add(scope)
        const model = scope.run(() => useDataSource(() => ({ source: source.value, pagination: true }), () => query.value))!
        await flushPromises()
        query.value = 'different'
        await flushPromises()
        expect(model.failedIntent.value).toBe('query')
        expect(model.staleRows.value).toBe(true)
        expect(model.canLoadMore.value).toBe(false)
        void model.retry()
        expect(load.mock.calls[2]?.[0]).toMatchObject({ query: 'different', cursor: null })
        source.value = { load: vi.fn(async () => response(['replacement'])) }
        await flushPromises()
        expect(load.mock.calls[2]?.[0].signal.aborted).toBe(true)
        late.reject(new Error('Old source'))
        await flushPromises()
        expect(model.failedIntent.value).toBeUndefined()
        expect(model.staleRows.value).toBe(false)
        expect(model.rows.value.map(({ id }) => id)).toEqual(['replacement'])
    })

    it('renders the resolved empty result with no cursor for a nonpaged source', async () => {
        const { model } = start(async () => response([], 'ignored'), 'none')
        await flushPromises()
        expect(model.state.value).toBe('ready')
        expect(model.rows.value).toEqual([])
        expect(model.canLoadMore.value).toBe(false)
    })
})

it('serializes writes and prevents canceled errors from replacing a newer result', async () => {
    const scope = effectScope()
    const operation = scope.run(useOperation)
    if (!operation) throw new Error('Missing scope')
    scopes.add(scope)
    const old = deferred<{ ok: false; error: string }>()
    const work = vi.fn<() => Promise<{ ok: false; error: string }>>(() => old.promise)
    const first = operation.run(work)
    expect(operation.pending.value).toBe(true)
    expect(await operation.run(work)).toBeUndefined()
    expect(work).toHaveBeenCalledTimes(1)
    operation.cancel()
    await operation.run(() => ({ ok: false, error: 'Active error' }))
    old.reject(new Error('Stale'))
    await first
    expect(operation.error.value).toBe('Active error')
    expect(operation.pending.value).toBe(false)
})
