import { t } from '@/i18n'
import type { IconName } from '@/icons'
import type { TimelineMessage } from './events'

const transferable = new Set(['text', 'emote', 'notice', 'image', 'file', 'audio', 'video', 'location', 'sticker'])

export function canForwardMessage(message: TimelineMessage) {
    return transferable.has(message.kind)
}

interface PermissionContext {
    userId?: string
    canSend: boolean
    canPin: boolean
    canReact?: boolean
    canRedact?: boolean
    canReport?: boolean
    canForward?: boolean
    canReply?: boolean
    pinned: boolean
    reported: boolean
}

export type MessageActionId = 'react' | 'reply' | 'thread' | 'edit' | 'forward' | 'copy' | 'link' | 'pin' | 'download' | 'redact' | 'report'

export interface MessageAction {
    id: MessageActionId
    label: string
    icon: IconName
    danger?: boolean
}

export function messageActions(message: TimelineMessage, context: PermissionContext) {
    const items: MessageAction[] = []
    const own = message.sender === context.userId
    const visible = message.kind !== 'redacted'
    const readable = visible && message.kind !== 'encrypted'

    if (visible) {
        if (context.canReact ?? context.canSend) items.push({ id: 'react', label: t('actions.react'), icon: 'happy' })
        if (context.canReply ?? context.canSend) items.push({ id: 'reply', label: t('actions.reply'), icon: 'rollback' })
        items.push({ id: 'thread', label: t('timeline.thread'), icon: 'chat-bubble' })
    }
    if (context.canSend && own && message.kind === 'text') {
        items.push({ id: 'edit', label: t('actions.edit'), icon: 'edit' })
    }
    if (readable && canForwardMessage(message)) {
        if (context.canForward ?? context.canSend) items.push({ id: 'forward', label: t('actions.forward'), icon: 'share' })
        items.push({ id: 'copy', label: t('actions.copy'), icon: 'file-copy' })
    }
    items.push({ id: 'link', label: t('actions.link'), icon: 'link' })
    if (context.canPin && (visible || context.pinned)) {
        items.push({ id: 'pin', label: context.pinned ? t('actions.unpin') : t('actions.pin'), icon: 'pin' })
    }
    if (readable && message.media) {
        items.push({ id: 'download', label: t('actions.download'), icon: 'download' })
    }
    if ((context.canRedact ?? context.canSend) && own && visible) {
        items.push({ id: 'redact', label: t('actions.redact'), icon: 'delete', danger: true })
    }
    if ((context.canReport ?? context.canSend) && !own && visible && !context.reported) {
        items.push({ id: 'report', label: t('actions.report'), icon: 'flag', danger: true })
    }
    return items
}
