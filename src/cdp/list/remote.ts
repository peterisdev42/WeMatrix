import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { resolveValue } from '../core/values'
import { assertRemoteWidget } from '../core/validate'
import type { PageConfig } from '../core/page'
import type { WidgetConfig } from '../widget/types'
import type { DataSource, RemoteBlock } from './types'

export function useRemote(block: Readonly<Ref<RemoteBlock>>, page: Readonly<Ref<PageConfig>>, searchQuery: () => string = () => '') {
    const usesPageSearch = () => Boolean(page.value.search && block.value.query === undefined)
    return useDataSource<WidgetConfig>(
        () => ({
            source: block.value.source,
            identity: page.value.id,
            pagination: block.value.pagination === 'cursor',
            refreshVersion: resolveValue(block.value.refreshVersion ?? 0),
            clearOnQueryChange: usesPageSearch(),
            queryDelay: usesPageSearch() ? 300 : 0,
        }),
        () => resolveValue(block.value.query ?? searchQuery),
        (item) => assertRemoteWidget(item, block.value.rowKind, page.value),
    )
}

type Intent = 'initial' | 'refresh' | 'next' | 'query'
type Phase = 'initial' | 'refresh' | 'paging' | 'ready' | 'error'
type Options<T> = {
    source?: DataSource<T>
    identity?: string
    pagination?: boolean
    refreshVersion?: number
    clearOnQueryChange?: boolean
    queryDelay?: number
}

export const failureMessage = {
    initial: 'cdp.loadFailed',
    refresh: 'cdp.refreshFailed',
    next: 'cdp.loadMoreFailed',
    query: 'cdp.queryFailed',
} as const satisfies Record<Intent, string>

export function useDataSource<T extends { id: string }>(config: () => Options<T>, query: () => string, validate?: (item: T) => void) {
    const context = computed(() => {
        const { source, identity, pagination, refreshVersion } = config()
        return [source, query(), identity, Boolean(pagination), refreshVersion] as const
    })
    type Context = typeof context.value
    type Attempt = { context: Context; intent: Intent; cursor: string | null }

    const rows = shallowRef<readonly T[]>([])
    const phase = shallowRef<Phase>('initial')
    const settledContext = shallowRef<Context>()
    const failure = shallowRef<Attempt>()
    const error = shallowRef<string>()
    const cursor = shallowRef<string | null>(null)
    const requested = new Set<string>()
    let active: AbortController | undefined
    let debounce: ReturnType<typeof setTimeout> | undefined
    let scheduled: Attempt | undefined
    let lastIntent: Intent = 'initial'
    let disposed = false

    const sameContext = (snapshot: Context | undefined) => snapshot?.every((value, index) => value === context.value[index]) === true
    const state = computed(() => sameContext(settledContext.value) ? phase.value : 'initial')
    const failedIntent = computed(() => sameContext(failure.value?.context) ? failure.value?.intent : undefined)
    const staleRows = shallowRef(false)
    const canLoadMore = computed(() => state.value === 'ready' && context.value[3] && cursor.value !== null)

    function cancel() {
        clearTimeout(debounce)
        scheduled = undefined
        active?.abort()
        active = undefined
    }

    function prepare(attempt: Attempt, retry: boolean) {
        lastIntent = attempt.intent
        settledContext.value = attempt.context
        if (!retry) failure.value = undefined
        error.value = undefined
        if (attempt.intent !== 'next') {
            cursor.value = null
            requested.clear()
        }
        phase.value = attempt.intent === 'next' ? 'paging' : rows.value.length ? 'refresh' : 'initial'
    }

    async function load(attempt: Attempt, retry = false) {
        const [source, requestQuery, , pagination] = attempt.context
        if (disposed || !source || !sameContext(attempt.context)) return
        cancel()
        const request = new AbortController()
        active = request
        prepare(attempt, retry)
        const current = () => active === request && !request.signal.aborted && sameContext(attempt.context)
        try {
            const result = await source.load({ cursor: attempt.cursor, signal: request.signal, query: requestQuery })
            if (!current()) return
            const next = pagination ? result.nextCursor : null
            if (next !== null && (typeof next !== 'string' || !next || next === attempt.cursor || requested.has(next))) {
                throw new Error('Invalid or repeated pagination cursor')
            }
            const collected = new Map<string, T>(attempt.intent === 'next' ? rows.value.map((row) => [row.id, row]) : [])
            for (const item of result.items) {
                validate?.(item)
                if (!collected.has(item.id)) collected.set(item.id, item)
            }
            if (attempt.cursor !== null) requested.add(attempt.cursor)
            rows.value = [...collected.values()]
            staleRows.value = false
            cursor.value = next
            failure.value = undefined
            phase.value = 'ready'
        } catch (cause) {
            if (!current()) return
            error.value = cause instanceof Error ? cause.message : String(cause)
            failure.value = attempt
            phase.value = 'error'
        } finally {
            if (active === request) active = undefined
        }
    }

    watch(context, (current, previous) => {
        if (previous && sameContext(previous)) return
        cancel()
        const [source, currentQuery, identity, pagination, version] = current
        const replacing = !previous || source !== previous[0] || identity !== previous[2] || pagination !== previous[3]
        const queryChanged = !replacing && currentQuery !== previous[1]
        const options = config()
        if (replacing || (queryChanged && options.clearOnQueryChange)) rows.value = []
        staleRows.value = rows.value.length > 0 && (staleRows.value || queryChanged)
        const unresolvedQuery = lastIntent === 'query' && phase.value !== 'ready'
        const intent = replacing ? 'initial' : queryChanged || staleRows.value || unresolvedQuery ? 'query' : 'refresh'
        const attempt: Attempt = { context: current, intent, cursor: null }
        if (source && !(queryChanged && options.queryDelay && version === previous[4])) {
            void load(attempt)
            return
        }
        prepare(attempt, false)
        if (source) {
            scheduled = attempt
            debounce = setTimeout(() => void load(attempt), options.queryDelay)
        } else {
            phase.value = 'ready'
        }
    }, { immediate: true })

    onScopeDispose(() => {
        disposed = true
        cancel()
    })

    return {
        rows, state, error, canLoadMore, failedIntent, staleRows,
        paginationFailed: computed(() => failedIntent.value === 'next' && state.value === 'error'),
        next: () => canLoadMore.value && load({ context: context.value, intent: 'next', cursor: cursor.value }),
        retry: () => failure.value && state.value === 'error' && !active && load(failure.value, true),
        refresh: () => {
            if (!sameContext(settledContext.value)) return
            const intent = scheduled?.intent ?? (staleRows.value || failedIntent.value === 'query' ? 'query' : 'refresh')
            return load({ context: context.value, intent, cursor: null })
        },
    }
}
