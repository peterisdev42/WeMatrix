import { licensing } from 'virtual:wematrix-licensing'
import { noticeText } from '@/matrix/notices/text'
import { activeServerNotices } from '@/matrix/notices/resolve'
import { languageOptions, locale, setLocale, t } from '@/i18n'
import type { IconName } from '@/icons'
import type { NotificationDiagnostics } from '@/composables/use-notification-diagnostics'
import type { RoomSnapshot, SpaceSnapshot } from '@/matrix/service'
import type { Theme, useMatrixStore } from '@/stores/matrix'
import { shallowReactive } from 'vue'
import { accountScenarios, directDemoRoom, directScenarios, groupDemoRoom, groupScenarios, type NoticeScenarioScope } from '@/matrix/notices/mock'
import { roomLocation } from '@/router'
import { showToast } from '@/feedback'
import type { RouteLocationRaw } from 'vue-router'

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

export const categories = [
    {
        id: 'account',
        get title() {
            return t('login.account')
        },
        icon: 'user',
    },
    {
        id: 'general',
        get title() {
            return t('settings.general')
        },
        icon: 'setting',
    },
    {
        id: 'notifications',
        get title() {
            return t('settings.notifications')
        },
        icon: 'notification',
    },
    {
        id: 'privacy',
        get title() {
            return t('settings.privacy')
        },
        icon: 'lock-on',
    },
    {
        id: 'about',
        get title() {
            return t('settings.about')
        },
        icon: 'info-circle',
    },
] as const

export type Category = (typeof categories)[number]['id']
type Store = ReturnType<typeof useMatrixStore>

interface SettingBase {
    id: string
    label: string
    description?: string
    icon?: IconName
}

type WriteResult = void | Promise<{ ok: true } | { ok: false; error: string }>
type WritableSetting<Value> = { read: (store: Store) => Value; write: (store: Store, value: Value) => WriteResult }

export type Setting = SettingBase & ({ kind: 'readonly'; read: (store: Store) => string } | { kind: 'link'; to: RouteLocationRaw } | ({ kind: 'input'; inputType?: 'password' | 'textarea'; inputMode?: 'url' | 'decimal'; placeholder?: string; maxLength?: number } & WritableSetting<string>) | ({ kind: 'file'; accept?: string } & WritableSetting<string>) | (({ kind: 'switch' } | { kind: 'checkbox' }) & WritableSetting<boolean>) | ({ kind: 'choice'; presentation: 'sheet' | 'picker'; options: { value: string; label: string }[] } & WritableSetting<string>) | ({ kind: 'calendar'; minDate?: Date; maxDate?: Date } & WritableSetting<Date>) | ({ kind: 'datetime' } & WritableSetting<string>) | { kind: 'action'; action: 'logout' } | { kind: 'action'; action: 'confirm'; message: string; confirm: (store: Store) => WriteResult })

export type SelectionSetting = Extract<Setting, { kind: 'choice' | 'calendar' | 'datetime' }>

interface SettingsSection {
    id: string
    title: string
    items: Setting[]
}

export const settings: Record<Category, SettingsSection[]> = {
    account: [
        {
            id: 'profile',
            get title() {
                return t('settings.profile')
            },
            items: [
                {
                    id: 'nickname',
                    kind: 'input',
                    get label() {
                        return t('settings.nickname')
                    },
                    icon: 'edit',
                    maxLength: 32,
                    get placeholder() {
                        return t('settings.nicknamePlaceholder')
                    },
                    read: (store) => store.profileName,
                    write: (store, value) => store.setDisplayName(value),
                },
                { id: 'matrix-id', kind: 'readonly', label: 'Matrix ID', read: (store) => store.session?.user_id ?? '' },
                { id: 'homeserver', kind: 'readonly', label: 'Homeserver URL', read: (store) => store.session?.baseUrl ?? '' },
            ],
        },
        {
            id: 'session',
            get title() {
                return t('settings.demoSession')
            },
            items: [
                {
                    id: 'logout',
                    kind: 'action',
                    get label() {
                        return t('settings.logout')
                    },
                    icon: 'logout',
                    action: 'logout',
                },
            ],
        },
    ],
    general: [
        {
            id: 'appearance',
            get title() {
                return t('settings.appearance')
            },
            items: [
                {
                    id: 'language',
                    kind: 'choice',
                    presentation: 'sheet',
                    get label() {
                        return t('settings.language')
                    },
                    icon: 'translate',
                    read: () => locale.value,
                    write: (_store, value) => setLocale(value),
                    options: [...languageOptions],
                },
                {
                    id: 'theme',
                    kind: 'choice',
                    presentation: 'sheet',
                    get label() {
                        return t('settings.theme')
                    },
                    get description() {
                        return t('settings.themeDescription')
                    },
                    icon: 'palette',
                    read: (store) => store.theme,
                    write: (store, value) => {
                        if (value === 'system' || value === 'light' || value === 'dark') store.setTheme(value)
                    },
                    options: [
                        {
                            value: 'system',
                            get label() {
                                return t('settings.system')
                            },
                        },
                        {
                            value: 'light',
                            get label() {
                                return t('settings.light')
                            },
                        },
                        {
                            value: 'dark',
                            get label() {
                                return t('settings.dark')
                            },
                        },
                    ],
                },
            ],
        },
    ],
    notifications: [
        {
            id: 'notifications',
            get title() {
                return t('settings.messageAlerts')
            },
            items: [
                {
                    id: 'message-notifications',
                    kind: 'switch',
                    get label() {
                        return t('settings.messageNotifications')
                    },
                    icon: 'notification',
                    read: (store) => store.notifications,
                    write: (store, value) => store.setNotifications(value),
                },
                {
                    id: 'notification-sound',
                    kind: 'switch',
                    get label() {
                        return t('settings.notificationSound')
                    },
                    icon: 'sound',
                    read: (store) => store.notificationSound,
                    write: (store, value) => store.setNotificationSound(value),
                },
                {
                    id: 'notification-content',
                    kind: 'choice',
                    presentation: 'sheet',
                    get label() {
                        return t('settings.notificationContent.title')
                    },
                    icon: 'lock-on',
                    read: (store) => store.notificationContent,
                    write: (store, value) => store.setNotificationContent(value),
                    options: notificationContentModes.map((value) => ({
                        value,
                        get label() {
                            return t(`settings.notificationContent.${value}`)
                        },
                    })),
                },
            ],
        },
    ],
    privacy: [
        {
            id: 'visibility',
            get title() {
                return t('settings.visibility')
            },
            items: [
                {
                    id: 'read-receipts',
                    kind: 'switch',
                    get label() {
                        return t('settings.readReceipts')
                    },
                    get description() {
                        return t('settings.readReceiptsDescription')
                    },
                    read: (store) => store.readReceipts,
                    write: (store, value) => store.setReadReceipts(value),
                },
                {
                    id: 'presence',
                    kind: 'switch',
                    get label() {
                        return t('settings.presence')
                    },
                    get description() {
                        return t('settings.presenceDescription')
                    },
                    read: (store) => store.showPresence,
                    write: (store, value) => store.setPresence(value),
                },
            ],
        },
    ],
    about: [
        {
            id: 'application',
            get title() {
                return t('settings.appInfo')
            },
            items: [
                {
                    id: 'app-name',
                    kind: 'readonly',
                    get label() {
                        return t('settings.app')
                    },
                    read: () => 'WeMatrix',
                },
                {
                    id: 'version',
                    kind: 'readonly',
                    get label() {
                        return t('settings.version')
                    },
                    read: () => (licensing.commit ? `${licensing.version} · Mock · ${licensing.commit.slice(0, 12)}` : `${licensing.version} · Mock`),
                },
                {
                    id: 'protocol',
                    kind: 'readonly',
                    get label() {
                        return t('settings.sampleSpec')
                    },
                    read: () => 'Matrix v1.19',
                },
            ],
        },
    ],
}

export function notificationDiagnosticsSettings(readDiagnostics: () => NotificationDiagnostics): SettingsSection {
    return {
        id: 'notification-diagnostics',
        get title() {
            return t('settings.notificationDiagnostics.title')
        },
        items: [
            {
                id: 'notification-permission',
                kind: 'readonly',
                get label() {
                    return t('settings.notificationDiagnostics.permission')
                },
                read: () => t(`settings.notificationDiagnostics.states.${readDiagnostics().permission}`),
            },
            {
                id: 'web-push-subscription',
                kind: 'readonly',
                get label() {
                    return t('settings.notificationDiagnostics.webPush')
                },
                get description() {
                    return t('settings.notificationDiagnostics.webPushDescription')
                },
                read: () => t(`settings.notificationDiagnostics.states.${readDiagnostics().webPush}`),
            },
        ],
    }
}

// Contextual settings use the same sections and cell renderer as personal settings.
export const contextualSettings = {
    room: {
        get title() {
            return t('settings.roomSettings')
        },
        sections: (room: RoomSnapshot): SettingsSection[] => [
            {
                id: 'info',
                get title() {
                    return t('settings.roomInfo')
                },
                items: [
                    {
                        id: 'room-name',
                        get label() {
                            return t('common.name')
                        },
                        kind: 'readonly',
                        read: () => room.name,
                    },
                    {
                        id: 'room-topic',
                        get label() {
                            return t('common.description')
                        },
                        kind: 'readonly',
                        read: () => room.topic,
                    },
                    {
                        id: 'room-members',
                        get label() {
                            return t('details.members')
                        },
                        kind: 'readonly',
                        read: () => String(room.num_joined_members),
                    },
                    {
                        id: 'room-id',
                        get label() {
                            return t('details.roomId')
                        },
                        kind: 'readonly',
                        read: () => room.room_id,
                    },
                ],
            },
            {
                id: 'notifications',
                get title() {
                    return t('settings.notifications')
                },
                items: [
                    {
                        id: 'mute-room',
                        get label() {
                            return t('settings.mute')
                        },
                        kind: 'switch',
                        read: (store) => store.roomFor(room.room_id)?.muted ?? false,
                        write: (store, value) => store.setRoomMuted(room.room_id, value),
                    },
                ],
            },
        ],
    },
    space: {
        get title() {
            return t('settings.spaceSettings')
        },
        sections: (space: SpaceSnapshot): SettingsSection[] => [
            {
                id: 'info',
                get title() {
                    return t('settings.spaceInfo')
                },
                items: [
                    {
                        id: 'space-name',
                        get label() {
                            return t('common.name')
                        },
                        kind: 'readonly',
                        read: () => space.name,
                    },
                    {
                        id: 'space-rooms',
                        get label() {
                            return t('settings.roomCount')
                        },
                        kind: 'readonly',
                        read: () => String(space.children.length),
                    },
                    {
                        id: 'space-id',
                        get label() {
                            return t('settings.spaceId')
                        },
                        kind: 'readonly',
                        read: () => space.room_id,
                    },
                ],
            },
        ],
    },
}

export function createDebugControls(): SettingsSection {
    const today = new Date()
    const year = today.getFullYear()
    const month = today.getMonth()
    const state = shallowReactive({
        text: '',
        paragraph: '',
        file: '',
        enabled: false,
        sheet: '1',
        picker: '1',
        date: new Date(year, month, 15),
        datetime: `${year}-06-15 09:30`,
        checked: false,
    })
    const options = Array.from({ length: 5 }, (_, index) => ({
        value: String(index + 1),
        get label() {
            return t('settings.option', { count: index + 1 })
        },
    }))
    function bind<Key extends keyof typeof state>(key: Key): WritableSetting<(typeof state)[Key]> {
        return {
            read: () => state[key],
            write: (_store, value) => {
                state[key] = value
            },
        }
    }
    return {
        id: 'debug-controls',
        get title() {
            return t('settings.controls')
        },
        items: [
            {
                id: 'debug-readonly',
                kind: 'readonly',
                get label() {
                    return t('settings.readonly')
                },
                icon: 'info-circle',
                read: () => t('settings.readonlyExample'),
            },
            {
                id: 'debug-link',
                kind: 'link',
                get label() {
                    return t('settings.link')
                },
                icon: 'link',
                to: { name: 'setting', params: { category: 'about' } },
            },
            {
                id: 'debug-switch',
                kind: 'switch',
                get label() {
                    return t('settings.switch')
                },
                icon: 'setting',
                ...bind('enabled'),
            },
            {
                id: 'debug-action-sheet',
                kind: 'choice',
                presentation: 'sheet',
                get label() {
                    return t('settings.actionSheet')
                },
                icon: 'view-module',
                options,
                ...bind('sheet'),
            },
            {
                id: 'debug-picker',
                kind: 'choice',
                presentation: 'picker',
                get label() {
                    return t('settings.picker')
                },
                icon: 'view-module',
                options,
                ...bind('picker'),
            },
            {
                id: 'debug-calendar',
                kind: 'calendar',
                get label() {
                    return t('settings.calendar')
                },
                icon: 'calendar',
                minDate: new Date(year, month, 1),
                maxDate: new Date(year, month + 3, 0),
                ...bind('date'),
            },
            {
                id: 'debug-datetime',
                kind: 'datetime',
                get label() {
                    return t('settings.dateTime')
                },
                icon: 'time',
                ...bind('datetime'),
            },
            {
                id: 'debug-checkbox',
                kind: 'checkbox',
                get label() {
                    return t('settings.checkbox')
                },
                icon: 'check-rectangle',
                ...bind('checked'),
            },
            {
                id: 'debug-input',
                kind: 'input',
                get label() {
                    return t('settings.textInput')
                },
                icon: 'edit',
                ...bind('text'),
            },
            {
                id: 'debug-textarea',
                kind: 'input',
                inputType: 'textarea',
                get label() {
                    return t('settings.textarea')
                },
                icon: 'edit',
                ...bind('paragraph'),
            },
            {
                id: 'debug-file',
                kind: 'file',
                get label() {
                    return t('settings.fileInput')
                },
                icon: 'file',
                ...bind('file'),
            },
            {
                id: 'debug-confirm',
                kind: 'action',
                action: 'confirm',
                icon: 'check',
                get label() {
                    return t('settings.confirmAction')
                },
                get message() {
                    return t('settings.confirmDemoMessage')
                },
                confirm() {
                    showToast(t('settings.confirmDemoDone'), 'success')
                },
            },
        ],
    }
}

export function noticeDebugSettings(): SettingsSection {
    function scenario(scope: NoticeScenarioScope, options: readonly string[]): Setting {
        return {
            id: `notice-${scope}`,
            kind: 'choice',
            presentation: 'sheet',
            get label() {
                return t(`notices.mock.${scope}`)
            },
            read: (store) => store.noticeScenarios?.[scope] ?? 'normal',
            write: (store, value) => store.setNoticeScenario(scope, value),
            options: options.map((value) => ({
                value,
                get label() {
                    return t(`notices.mock.scenarios.${value}`)
                },
            })),
        }
    }
    return {
        id: 'notice-scenarios',
        get title() {
            return t('notices.mock.title')
        },
        items: [
            scenario('account', accountScenarios),
            scenario('direct', directScenarios),
            {
                id: 'notice-open-direct',
                kind: 'link',
                get label() {
                    return t('notices.mock.openDirect')
                },
                to: roomLocation(directDemoRoom),
            },
            scenario('group', groupScenarios),
            {
                id: 'notice-open-group',
                kind: 'link',
                get label() {
                    return t('notices.mock.openGroup')
                },
                to: roomLocation(groupDemoRoom),
            },
        ],
    }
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
                ...(userIds ?? []).map((id): Setting => ({
                    id,
                    kind: 'readonly',
                    label: store.nameFor(id, roomId),
                    read: () => id,
                })),
            ],
        }
    })
}

export function announcementDetails(store: Store, roomId: string, eventId: string): SettingsSection[] {
    const room = store.snapshot?.noticeData?.account.serverRooms.find((candidate) => candidate.roomId === roomId)
    const event = room && activeServerNotices(room).find((candidate) => candidate.eventId === eventId)
    if (!event) return []

    const body = { id: 'announcement-body', kind: 'readonly', label: t('notices.detailPage.announcement'), description: event.body, read: () => '' } satisfies Setting
    const items: Setting[] = [body]
    if (event.limited) {
        const limitMessage = event.limitType === 'monthly_active_user' ? 'monthlyActiveUserLimit' : 'genericServerLimit'
        items.push({ id: 'announcement-limit', kind: 'readonly', label: t('notices.detailPage.limit'), description: t(`notices.details.${limitMessage}`), read: () => '' })
        if (event.adminContact) {
            items.push({ id: 'announcement-contact', kind: 'readonly', label: t('notices.detailPage.contact'), description: event.adminContact, read: () => '' })
        }
    }
    return [{ id: eventId, title: store.roomFor(roomId)?.name ?? t('notices.detailPage.announcement'), items }]
}
