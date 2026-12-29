import type { LocalText, ValueSource } from './values'
import type { ListBlock } from '../list/types'
import type { NavbarConfig } from '../navbar/types'
import type { BrowserAdapter, NavigationAdapter, PageAction } from '../runtime/actions'

export interface SegmentedToolbarConfig {
    label: LocalText
    options: ValueSource<readonly { value: string | number; label: LocalText; disabled?: ValueSource<boolean> }[]>
    read: () => string | number
    change: (value: string | number) => void
}

export interface PageConfig {
    id: string
    navbar: NavbarConfig
    blocks: readonly ListBlock[]
    description?: LocalText
    search?: { label: LocalText; placeholder?: LocalText; clearable?: boolean; onChange?: (query: string) => void; onSubmit?: (query: string) => void }
    segmented?: SegmentedToolbarConfig
    pullToRefresh?: boolean
    actions?: Readonly<Record<string, PageAction>>
}

export interface PageAdapters {
    navigation: NavigationAdapter
    translate: (key: string) => string
    browser: BrowserAdapter
    cardSpacing?: 'native'
    swipeKeyboard?: 'inline'
    remoteEmptyMessage?: (query: string) => string
    scroll?: { read: (pageId: string) => number; write: (pageId: string, offset: number) => void }
}
