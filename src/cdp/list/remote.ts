import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { resolveValue } from '../core/values'
import { assertRemoteWidget } from '../core/validate'
import type { PageConfig } from '../core/page'
import type { WidgetConfig } from '../widget/types'
import type { RemoteBlock } from './types'

export function useRemote(block: Readonly<Ref<RemoteBlock>>, page: Readonly<Ref<PageConfig>>, searchQuery: () => string = () => '') {
    const rows = shallowRef<readonly WidgetConfig[]>([])
    const state = shallowRef<'initial' | 'refresh' | 'paging' | 'ready' | 'error'>('initial')
    const error = shallowRef<string>()
    const cursor = shallowRef<string | null>(null)
    let active: AbortController | undefined
    let requested = new Set<string>()
    let retrying: 'first' | 'next' = 'first'
    const query = computed(() => resolveValue(block.value.query ?? searchQuery))
    const canLoadMore = computed(() => state.value === 'ready' && block.value.pagination === 'cursor' && cursor.value !== null)

    async function load(kind: 'first' | 'next') {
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
            const config = block.value
            const result = await config.source.load({ cursor: usedCursor, signal: request.signal, query: query.value })
            if (active !== request || request.signal.aborted) return
            const next = config.pagination === 'cursor' ? result.nextCursor : null
            if (next !== null && (typeof next !== 'string' || !next || next === usedCursor || requested.has(next))) {
                throw new Error('Invalid or repeated pagination cursor')
            }
            const collected = new Map<string, WidgetConfig>(kind === 'next' ? rows.value.map((row) => [row.id, row]) : [])
            for (const item of result.items) {
                assertRemoteWidget(item, config.rowKind, page.value)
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
        [query, () => resolveValue(block.value.refreshVersion ?? 0), () => block.value.source],
        ([current], previous) => {
            if (page.value.search && block.value.query === undefined && previous?.length && current !== previous[0]) rows.value = []
            void load('first')
        },
        { immediate: true },
    )
    onScopeDispose(() => active?.abort())

    const paginationFailed = computed(() => state.value === 'error' && retrying === 'next' && rows.value.length > 0)
    return { rows, state, error, canLoadMore, paginationFailed, next: () => canLoadMore.value && load('next'), retry: () => load(retrying), refresh: () => load('first') }
}
