import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { resolveValue } from '../core/values'
import { assertRemoteWidget } from '../core/validate'
import type { PageConfig } from '../core/page'
import type { WidgetConfig } from '../widget/types'
import type { DataSource, RemoteBlock } from './types'

export function useRemote(block: Readonly<Ref<RemoteBlock>>, page: Readonly<Ref<PageConfig>>, searchQuery: () => string = () => '') {
    return useDataSource<WidgetConfig>(
        () => ({ source: block.value.source, pagination: block.value.pagination === 'cursor', refreshVersion: resolveValue(block.value.refreshVersion ?? 0), clearOnQueryChange: Boolean(page.value.search && block.value.query === undefined), queryDelay: page.value.search && block.value.query === undefined ? 300 : 0 }),
        () => resolveValue(block.value.query ?? searchQuery),
        (item) => assertRemoteWidget(item, block.value.rowKind, page.value),
    )
}

export function useDataSource<T extends { id: string }>(
    config: () => { source?: DataSource<T>; pagination?: boolean; refreshVersion?: number; clearOnQueryChange?: boolean; queryDelay?: number },
    query: () => string,
    validate?: (item: T) => void,
) {
    const rows = shallowRef<readonly T[]>([])
    const state = shallowRef<'initial' | 'refresh' | 'paging' | 'ready' | 'error'>('initial')
    const error = shallowRef<string>()
    const cursor = shallowRef<string | null>(null)
    let active: AbortController | undefined
    let debounce: ReturnType<typeof setTimeout> | undefined
    let requested = new Set<string>()
    let retrying: 'first' | 'next' = 'first'
    const canLoadMore = computed(() => state.value === 'ready' && config().pagination && cursor.value !== null)

    async function load(kind: 'first' | 'next') {
        clearTimeout(debounce)
        debounce = undefined
        const current = config()
        if (!current.source) return
        if (kind === 'next' && (active || cursor.value === null)) return
        active?.abort()
        const request = new AbortController()
        active = request
        retrying = kind
        if (kind === 'first') {
            cursor.value = null
            requested = new Set()
        }
        const usedCursor = kind === 'next' ? cursor.value : null
        state.value = kind === 'next' ? 'paging' : rows.value.length ? 'refresh' : 'initial'
        error.value = undefined
        try {
            const result = await current.source.load({ cursor: usedCursor, signal: request.signal, query: query() })
            if (active !== request || request.signal.aborted) return
            const next = current.pagination ? result.nextCursor : null
            if (next !== null && (typeof next !== 'string' || !next || next === usedCursor || requested.has(next))) {
                throw new Error('Invalid or repeated pagination cursor')
            }
            const collected = new Map<string, T>(kind === 'next' ? rows.value.map((row) => [row.id, row]) : [])
            for (const item of result.items) {
                validate?.(item)
                if (!collected.has(item.id)) collected.set(item.id, item)
            }
            if (usedCursor !== null) requested.add(usedCursor)
            rows.value = [...collected.values()]
            cursor.value = next
            state.value = 'ready'
        } catch (cause) {
            if (active !== request || request.signal.aborted) return
            error.value = cause instanceof Error ? cause.message : String(cause)
            state.value = 'error'
        } finally {
            if (active === request) active = undefined
        }
    }

    watch(
        [query, () => config().refreshVersion, () => config().source],
        ([current, version, source], previous) => {
            clearTimeout(debounce)
            debounce = undefined
            const options = config()
            const queryChanged = previous?.length && current !== previous[0]
            if (queryChanged && options.clearOnQueryChange) rows.value = []
            if (!source) {
                active?.abort()
                rows.value = []
                cursor.value = null
                state.value = 'ready'
                return
            }
            if (queryChanged && options.queryDelay && previous[1] === version && previous[2] === source) {
                active?.abort()
                state.value = rows.value.length ? 'refresh' : 'initial'
                debounce = setTimeout(() => void load('first'), options.queryDelay)
            } else void load('first')
        },
        { immediate: true },
    )
    onScopeDispose(() => {
        clearTimeout(debounce)
        active?.abort()
    })

    const paginationFailed = computed(() => state.value === 'error' && retrying === 'next' && rows.value.length > 0)
    return { rows, state, error, canLoadMore, paginationFailed, next: () => canLoadMore.value && load('next'), retry: () => state.value === 'error' && !active && load(retrying), refresh: () => load('first') }
}
