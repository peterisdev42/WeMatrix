import type { LocalText, ValueSource, WriteFailure, WriteResult } from '../core/values'
import type { FormData } from '../form/types'

type RouteParam = string | number
export type NavigationTarget =
    | string
    | {
          name: string
          params?: Record<string, RouteParam | RouteParam[]>
          query?: Record<string, RouteParam | null | undefined | (RouteParam | null | undefined)[]>
          hash?: string
      }

export type FormWriteResult = { ok: true } | (WriteFailure & { fields?: Readonly<Record<string, string>> })
type ActionContext = { signal: AbortSignal }

export type PageAction = { available?: ValueSource<boolean> } & ({ kind?: 'action'; execute: (context: ActionContext) => WriteResult | Promise<WriteResult> } | { kind: 'form'; execute: (draft: Readonly<FormData>, context: ActionContext) => FormWriteResult | Promise<FormWriteResult> })

export interface ActionOption {
    actionId: string
    label: LocalText
    disabled?: ValueSource<boolean>
    confirmation?: Confirmation
}

export interface Confirmation {
    title: LocalText
    message: LocalText
    confirmLabel?: LocalText
}

export interface NavigationAdapter {
    navigate: (target: NavigationTarget) => void | Promise<void>
    back: (fallback?: NavigationTarget) => void | Promise<void>
    canNavigate?: (target: NavigationTarget) => boolean
    href?: (target: NavigationTarget) => string
}

export interface BrowserAdapter {
    canCopy?: () => boolean
    copy: (value: string) => Promise<void>
    open: (url: URL) => void | Promise<void>
    canShare: () => boolean
}
