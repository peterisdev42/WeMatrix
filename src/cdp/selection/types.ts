import type { LocalText, Scalar, ValueSource, WriteResult } from '../core/values'
import type { DataSource } from '../list/types'
import type { AvatarValue } from '../widget/types'
import type { PageConfig } from '../core/page'

export type SelectionOption = {
    id: string
    value: Scalar
    label: LocalText
    description?: LocalText
    avatar?: AvatarValue
    disabled?: ValueSource<boolean>
}

export type SelectionPageConfig = {
    title: LocalText
    shortTitle?: LocalText
    confirmLabel?: LocalText
    search?: PageConfig['search']
    segmented?: PageConfig['segmented']
    disabled?: ValueSource<boolean>
    emptyMessage?: LocalText
} & ({ options: ValueSource<readonly SelectionOption[]>; source?: never } | { source: DataSource<SelectionOption>; options?: never })
    & (
        | { mode: 'single'; initial: Scalar | null; write: (value: Scalar, signal: AbortSignal) => WriteResult | Promise<WriteResult> }
        | { mode: 'multiple'; initial: readonly Scalar[]; write: (value: readonly Scalar[], signal: AbortSignal) => WriteResult | Promise<WriteResult> }
    )
