import type { InjectionKey } from 'vue'
import type { Attachment, Choice, Confirmation } from '../core/contracts'

export type PageEditorSession = { requestId: string; label: string; signal: AbortSignal }
export interface WidgetAdapters {
    openPage?: (request: PageEditorSession) => void
    closePage?: (id: string) => void
    options?: (query: string, signal: AbortSignal) => Promise<readonly Choice[]>
    upload?: (file: File, options: { signal: AbortSignal; progress: (percent: number) => void }) => Promise<string>
    confirm?: (policy: Extract<Confirmation, { extensionId: string }>, signal: AbortSignal) => Promise<boolean>
}
export const widgetAdapters: InjectionKey<WidgetAdapters> = Symbol('widget adapters')
export type { Attachment }
