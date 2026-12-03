export const intents = ['immediate', 'on-confirm', 'on-submit', 'on-blur', 'debounced', 'manual', 'none'] as const
export type CommitIntent = (typeof intents)[number]
export type Layout = 'cell' | 'expanded' | 'standalone'
export type Editor = 'none' | 'inline' | 'dialog' | 'sheet' | 'page' | 'native'
export type Combo = { layout: Layout; editor: Editor; variant?: string }
export type Scalar = string | number
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
export type Interval = { start: string; end: string }
export type Choice = { value: Scalar; label: string; description?: string; disabled?: boolean; reason?: string; children?: readonly Choice[] }
export type Media = { src?: string; label: string }
export type Attachment = { id: string; name: string; size: number; type: string; file?: File; reference?: string; progress?: number; status: 'queued' | 'uploading' | 'done' | 'failed' | 'canceled' }
export type RepeatedRecord = { id: string; fields: { [key: string]: Json } }
export type Entry = { id: string; key: string; value: string }
export type Confirmation = { kind: 'none' | 'confirm' | 'destructive'; message?: string } | { kind: 'typed-confirm'; text: string; message: string } | { kind: 'reauthenticate' | 'custom'; extensionId: string; message: string }
export type Action = { actionId: string; payload?: Json; confirmation?: Confirmation }
export type WidgetState = {
    visible: boolean
    access: 'editable' | 'readonly' | 'disabled'
    availability: 'available' | 'unsupported' | 'unknown'
    required?: boolean
    focused?: boolean
    dirty?: boolean
    validation: 'unvalidated' | 'valid' | 'invalid'
    readStatus: 'idle' | 'loading' | 'failed'
    writeStatus: 'idle' | 'pending' | 'saved' | 'failed' | 'conflict'
    feedback?: readonly { severity: 'info' | 'success' | 'warning' | 'error'; messageKey: string }[]
    reasonKey?: string
}

export const initialState: WidgetState = {
    visible: true,
    access: 'editable',
    availability: 'available',
    validation: 'unvalidated',
    readStatus: 'idle',
    writeStatus: 'idle',
}

export type TextProps = {
    format?: 'plain' | 'email' | 'tel' | 'url' | 'hostname' | 'username' | 'matrix-user-id' | 'matrix-room-id' | 'matrix-room-alias' | 'mxc-uri' | 'regex'
    pattern?: string
    minLength?: number
    maxLength?: number
}
export type NumericProps = { min?: number; max?: number; step?: number; precision?: number }
export type ChoiceProps = { options: readonly Choice[]; minSelections?: number; maxSelections?: number }
export type FileProps = { accept?: string; maxBytes?: number; maxFiles?: number }
export type TemporalProps = { min?: string; max?: string; overnight?: boolean }

export type WidgetEvent = { type: 'open' | 'cancel' | 'close' | 'retry-read' | 'search'; requestId: string; query?: string } | { type: 'draft' | 'commit'; requestId: string; value: unknown; intent: CommitIntent } | { type: 'action'; requestId: string; action: Action } | { type: 'navigate'; requestId: string; targetId: string } | { type: 'external-link'; requestId: string; url: string }
