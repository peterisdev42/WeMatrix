import type { LocalText, ValueSource } from '../core/values'
import type { FormConfig } from '../form/types'
import type { WidgetConfig, WidgetKind } from '../widget/types'

export interface DataSource<T> {
    load: (request: { cursor: string | null; signal: AbortSignal; query: string }) => Promise<{
        items: readonly T[]
        nextCursor: string | null
    }>
}

export type SkeletonTemplate = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6'
export interface SkeletonLayout {
    template: SkeletonTemplate
    description?: boolean
    icon?: boolean
    avatar?: boolean
    avatarPosition?: 'left' | 'right'
    lines?: number
}

export type RemoteBlock<K extends WidgetKind = WidgetKind> = {
    [Kind in K]: {
        kind: 'remote'
        id: string
        rowKind: Kind
        source: DataSource<WidgetConfig<Kind>>
        query?: ValueSource<string>
        refreshVersion?: ValueSource<number>
        group?: { title: LocalText; description?: LocalText; empty?: 'show' | 'hide' }
        visible?: ValueSource<boolean>
        empty?: 'show' | 'hide'
        emptyMessage?: LocalText
        skeleton: { count: number; layout: SkeletonLayout }
    } & ({ pagination: 'none'; paginationTrigger?: never } | { pagination: 'cursor'; paginationTrigger?: 'scroll' | 'manual' })
}[K]

// Status is scoped to the currently mounted source for a block ID.
export interface RemoteBlockStatus {
    source: RemoteBlock['source']
    result: 'loading' | 'error' | 'rows' | 'more' | 'empty'
}

export type ListBlock = { kind: 'static'; id: string; widgets: readonly WidgetConfig[] } | { kind: 'group'; id: string; title: LocalText; description?: LocalText; widgets: readonly WidgetConfig[] } | RemoteBlock | { kind: 'form'; id: string; form: FormConfig; presentation?: 'page' | 'sheet'; title?: LocalText; submitLabel?: LocalText | false }
