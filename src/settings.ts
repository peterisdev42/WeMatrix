import { noticeText } from '@/matrix/notices/text'
import { t } from '@/i18n'
import type { Theme, useMatrixStore } from '@/stores/matrix'

const notificationContentModes = ['details', 'room', 'hidden'] as const
export type NotificationContent = (typeof notificationContentModes)[number]

export function isNotificationContent(value: unknown): value is NotificationContent {
    return notificationContentModes.some((mode) => mode === value)
}

export const settingDefaults = {
    nickname: '',
    theme: 'system' as Theme,
    'message-notifications': true,
    'notification-sound': false,
    'notification-content': 'hidden' as NotificationContent,
    'read-receipts': true,
    presence: false,
}

type Store = ReturnType<typeof useMatrixStore>

type LegacyNoticeSetting = {
    id: string
    kind: 'readonly'
    label: string
    description?: string
    read: (store: Store) => string
}

export interface SettingsSection<Item = LegacyNoticeSetting> {
    id: string
    title?: string
    items: readonly Item[]
}

export function noticeRoomDetails(store: Store, roomId: string): SettingsSection[] {
    const notices = store.noticeCandidates(roomId).filter(({ action, userIds, roomId: source }) => source === roomId && (action?.kind === 'roomSettings' || userIds?.length))
    const descriptions: Partial<Record<(typeof notices)[number]['type'], string>> = {
        ROOM_UNENCRYPTED_PRIVATE: t('notices.detailPage.roomEncryption'),
        ROOM_UNENCRYPTED_PUBLIC: t('notices.detailPage.roomEncryption'),
        ROOM_ENCRYPTION_UNSUPPORTED: t('notices.detailPage.unsupportedEncryption'),
        ROOM_READ_ONLY: t('notices.detailPage.readOnly'),
        ROOM_KICKED: t('notices.detailPage.membershipHelp'),
        ROOM_BANNED: t('notices.detailPage.membershipHelp'),
        ROOM_IDENTITY_CHANGED: t('notices.detailPage.memberIdentity'),
        ROOM_IDENTITY_VERIFICATION_LOST: t('notices.detailPage.memberIdentity'),
    }
    return notices.map((notice) => {
        const { type, userIds } = notice
        return {
            id: type,
            title: t('notices.detailPage.roomStatus'),
            items: [
                { id: `status-${type}`, kind: 'readonly', label: noticeText(notice), description: descriptions[type], read: () => '' },
                ...(userIds ?? []).map((id): LegacyNoticeSetting => ({
                    id,
                    kind: 'readonly',
                    label: store.nameFor(id, roomId),
                    read: () => id,
                })),
            ],
        }
    })
}
