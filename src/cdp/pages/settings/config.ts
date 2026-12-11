import type { PageConfig, WidgetBinding, WidgetConfig, ListBlock, Option, LocalText, CdpIconName, Scalar, WriteResult } from '@/cdp'
import { licensing } from 'virtual:wematrix-licensing'
import { languageOptions, locale, setLocale, t } from '@/i18n'
import { accountScenarios, directDemoRoom, directScenarios, groupDemoRoom, groupScenarios, type NoticeScenarioScope } from '@/matrix/notices/mock'
import { activeServerNotices } from '@/matrix/notices/resolve'
import type { NotificationDiagnostics } from '@/composables/use-notification-diagnostics'
import type { useMatrixStore } from '@/stores/matrix'

type Store = ReturnType<typeof useMatrixStore>
type Write = void | WriteResult | Promise<void | WriteResult>
const ok = { ok: true } as const
const tr = (key: string) => () => t(key)

function bound<T>(read: WidgetBinding<T>['read'], write: (value: T) => Write): WidgetBinding<T> {
    return { read, write: async (value) => (await write(value)) ?? ok }
}
function display(id: string, label: LocalText, read: () => string, description?: LocalText): WidgetConfig<'readonly'> {
    return { id, kind: 'readonly', label, binding: { read }, description }
}
function toggle(id: string, label: LocalText, read: () => boolean, write: (value: boolean) => Write, icon?: CdpIconName, description?: LocalText): WidgetConfig<'switch'> {
    return { id, kind: 'switch', label, icon, description, binding: bound(read, write) }
}
function choices(values: readonly string[], prefix: string): Option[] {
    return values.map((value) => ({ id: value, value, label: tr(prefix + value) }))
}
const group = (id: string, title: LocalText, widgets: readonly WidgetConfig[]): ListBlock => ({ id, kind: 'group', title, widgets })
const route = (category: string) => ({ name: 'setting', params: { category } })

const settingsCategories = {
    account: ['login.account', 'user'],
    general: ['settings.general', 'setting'],
    notifications: ['settings.notifications', 'notification'],
    privacy: ['settings.privacy', 'lock-on'],
    about: ['settings.about', 'info-circle'],
    debug: ['settings.debug', 'bug'],
} as const satisfies Record<string, readonly [string, CdpIconName]>

type Category = keyof typeof settingsCategories

export function homeSettings(matrix: Store): PageConfig {
    const [debugLabel, debugIcon] = settingsCategories.debug
    const links = (['general', 'notifications', 'privacy', 'about'] as const).map((category): WidgetConfig<'navigation'> => {
        const [labelKey, icon] = settingsCategories[category]
        return { id: category, kind: 'navigation', labelKey, icon, target: route(category) }
    })
    return {
        id: 'settings-home',
        navbar: { title: tr('navigation.me'), back: { fallback: { name: 'message' } } },
        blocks: [
            {
                kind: 'static',
                id: 'account',
                widgets: [
                    {
                        id: 'account',
                        kind: 'navigation',
                        label: () => matrix.profileName,
                        description: () => matrix.session?.user_id ?? '',
                        target: { name: 'setting', params: { category: 'account' } },
                        accountAvatar: () => ({ fallback: matrix.profileName.charAt(0).toUpperCase() }),
                    },
                ],
            },
            { kind: 'static', id: 'settings', widgets: links },
            { kind: 'static', id: 'debug', widgets: [{ id: 'debug', kind: 'navigation', labelKey: debugLabel, icon: debugIcon, target: route('debug') }] },
        ],
    }
}

export function noticeDebugWidgets(matrix: Store): readonly WidgetConfig[] {
    function scenario(scope: NoticeScenarioScope, values: readonly string[]): WidgetConfig<'action-sheet'> {
        return {
            id: `notice-${scope}`,
            kind: 'action-sheet',
            labelKey: `notices.mock.${scope}`,
            options: choices(values, 'notices.mock.scenarios.'),
            binding: bound<Scalar>(
                () => matrix.noticeScenarios?.[scope] ?? 'normal',
                (value) => {
                    if (typeof value === 'string') matrix.setNoticeScenario(scope, value)
                },
            ),
        }
    }
    return [scenario('account', accountScenarios), scenario('direct', directScenarios), { id: 'notice-open-direct', kind: 'navigation', labelKey: 'notices.mock.openDirect', target: { name: 'room', params: { roomId: directDemoRoom } } }, scenario('group', groupScenarios), { id: 'notice-open-group', kind: 'navigation', labelKey: 'notices.mock.openGroup', target: { name: 'room', params: { roomId: groupDemoRoom } } }]
}

function announcement(matrix: Store, roomId: string, eventId: string): ListBlock[] {
    const room = matrix.snapshot?.noticeData?.account.serverRooms.find((candidate) => candidate.roomId === roomId)
    const event = room && activeServerNotices(room).find((candidate) => candidate.eventId === eventId)
    if (!event) return []
    const widgets: WidgetConfig<'readonly-multiline'>[] = [{ id: 'announcement-body', kind: 'readonly-multiline', labelKey: 'notices.detailPage.announcement', binding: { read: () => event.body } }]
    if (event.limited) {
        const key = event.limitType === 'monthly_active_user' ? 'monthlyActiveUserLimit' : 'genericServerLimit'
        widgets.push({ id: 'announcement-limit', kind: 'readonly-multiline', labelKey: 'notices.detailPage.limit', binding: { read: tr(`notices.details.${key}`) } })
        if (event.adminContact) widgets.push({ id: 'announcement-contact', kind: 'readonly-multiline', labelKey: 'notices.detailPage.contact', binding: { read: () => event.adminContact ?? '' } })
    }
    return [group(eventId, () => matrix.roomFor(roomId)?.name ?? t('notices.detailPage.announcement'), widgets)]
}

function legalWidgets(): WidgetConfig[] {
    const links = [
        [licensing.source, 'licensing-source', 'licensing.source'],
        [licensing.license, 'licensing-open-source', 'licensing.openSourceLicenses'],
        [licensing.notices, 'licensing-notices', 'licensing.notices'],
        [licensing.commercial, 'licensing-commercial', 'licensing.commercial'],
    ] as const
    return [display('licensing-summary', tr('licensing.license'), () => 'AGPL-3.0-only', tr('licensing.warranty')), ...links.map(([href, id, labelKey]): WidgetConfig => (href ? { id, kind: 'external-link', labelKey, url: () => new URL(href, window.location.href).href } : display(id, tr(labelKey), tr('licensing.preview'))))]
}

export function settingsPage(category: string, matrix: Store, diagnostics: () => NotificationDiagnostics, logout: () => Promise<WriteResult>, roomId?: string, eventId?: string): PageConfig {
    const sections: Record<Category, () => ListBlock[]> = {
        account: () => [
            group('profile', tr('settings.profile'), [
                {
                    id: 'nickname',
                    kind: 'text',
                    labelKey: 'settings.nickname',
                    icon: 'edit',
                    editor: { maxLength: 32, placeholder: tr('settings.nicknamePlaceholder') },
                    binding: bound(
                        () => matrix.profileName,
                        (value) => matrix.setDisplayName(value.trim()),
                    ),
                },
                display('matrix-id', 'Matrix ID', () => matrix.session?.user_id ?? ''),
                display('homeserver', 'Homeserver URL', () => matrix.session?.baseUrl ?? ''),
            ]),
            group('session', tr('settings.demoSession'), [{ id: 'logout', kind: 'confirm-action', labelKey: 'settings.logout', icon: 'logout', actionId: 'logout', confirmation: { title: tr('settings.logout'), message: tr('settings.logoutMessage'), confirmLabel: tr('common.exit') } }]),
        ],
        general: () => [
            group('appearance', tr('settings.appearance'), [
                {
                    id: 'language',
                    kind: 'picker',
                    labelKey: 'settings.language',
                    icon: 'translate',
                    columns: [languageOptions.map(({ value, label }) => ({ id: value, value, label }))],
                    binding: bound<Scalar[]>(
                        () => [locale.value],
                        ([value]) => {
                            if (typeof value === 'string') setLocale(value)
                        },
                    ),
                },
                {
                    id: 'theme',
                    kind: 'action-sheet',
                    labelKey: 'settings.theme',
                    description: tr('settings.themeDescription'),
                    icon: 'palette',
                    options: choices(['system', 'light', 'dark'], 'settings.'),
                    binding: bound<Scalar>(
                        () => matrix.theme,
                        (value) => {
                            if (value === 'system' || value === 'light' || value === 'dark') matrix.setTheme(value)
                        },
                    ),
                },
            ]),
        ],
        notifications: () => [
            group('notifications', tr('settings.messageAlerts'), [
                toggle(
                    'message-notifications',
                    tr('settings.messageNotifications'),
                    () => matrix.notifications,
                    (value) => matrix.setNotifications(value),
                    'notification',
                ),
                toggle(
                    'notification-sound',
                    tr('settings.notificationSound'),
                    () => matrix.notificationSound,
                    (value) => matrix.setNotificationSound(value),
                    'sound',
                ),
                {
                    id: 'notification-content',
                    kind: 'action-sheet',
                    labelKey: 'settings.notificationContent.title',
                    icon: 'lock-on',
                    options: choices(['details', 'room', 'hidden'], 'settings.notificationContent.'),
                    binding: bound<Scalar>(
                        () => matrix.notificationContent,
                        (value) => {
                            if (typeof value === 'string') matrix.setNotificationContent(value)
                        },
                    ),
                },
            ]),
            group('notification-diagnostics', tr('settings.notificationDiagnostics.title'), [display('notification-permission', tr('settings.notificationDiagnostics.permission'), () => t(`settings.notificationDiagnostics.states.${diagnostics().permission}`)), display('web-push-subscription', tr('settings.notificationDiagnostics.webPush'), () => t(`settings.notificationDiagnostics.states.${diagnostics().webPush}`), tr('settings.notificationDiagnostics.webPushDescription'))]),
        ],
        privacy: () => [
            group('visibility', tr('settings.visibility'), [
                toggle(
                    'read-receipts',
                    tr('settings.readReceipts'),
                    () => matrix.readReceipts,
                    (value) => matrix.setReadReceipts(value),
                    undefined,
                    tr('settings.readReceiptsDescription'),
                ),
                toggle(
                    'presence',
                    tr('settings.presence'),
                    () => matrix.showPresence,
                    (value) => matrix.setPresence(value),
                    undefined,
                    tr('settings.presenceDescription'),
                ),
            ]),
        ],
        about: () => [group('application', tr('settings.appInfo'), [display('app-name', tr('settings.app'), () => 'WeMatrix'), display('version', tr('settings.version'), () => (licensing.commit ? `${licensing.version} · Mock · ${licensing.commit.slice(0, 12)}` : `${licensing.version} · Mock`)), display('protocol', tr('settings.sampleSpec'), () => 'Matrix v1.19'), ...legalWidgets()])],
        debug: () => [...(matrix.noticeScenarios ? [group('notice-scenarios', tr('notices.mock.title'), noticeDebugWidgets(matrix))] : []), { id: 'widget-gallery', kind: 'static', widgets: [{ id: 'widget-gallery', kind: 'navigation', labelKey: 'widgets.title', icon: 'view-module', target: { name: 'widget-gallery' } }] }],
    }
    const fallback = { name: 'me' }
    if (category === 'announcement')
        return {
            id: 'settings-announcement',
            navbar: { title: tr('notices.detailPage.announcement'), back: { fallback } },
            blocks: roomId && eventId ? announcement(matrix, roomId, eventId) : [],
        }
    const key = category || 'general'
    const valid = Object.hasOwn(settingsCategories, key)
    const title = valid ? settingsCategories[key as Category][0] : 'settings.title'
    return {
        id: 'settings-' + key,
        navbar: { title: tr(title), back: { fallback } },
        blocks: valid ? sections[key as Category]() : [],
        actions: { logout: { execute: logout } },
    }
}
