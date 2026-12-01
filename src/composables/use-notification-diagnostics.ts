import { onMounted, onScopeDispose, shallowRef } from 'vue'

type EnvironmentStatus = 'insecure' | 'unsupported'
type PermissionStatus = NotificationPermission | EnvironmentStatus
type WebPushStatus = EnvironmentStatus | 'workerNotReady' | 'unsubscribed' | 'subscribed' | 'checkFailed'

export interface NotificationDiagnostics {
    permission: PermissionStatus | 'checking'
    webPush: WebPushStatus | 'checking'
}

function readPermission(): PermissionStatus {
    if (!window.isSecureContext) return 'insecure'
    return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

async function readWebPush(): Promise<WebPushStatus> {
    if (!window.isSecureContext) return 'insecure'
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported'

    try {
        const registration = await navigator.serviceWorker.getRegistration()
        if (!registration?.active) return 'workerNotReady'
        if (!registration.pushManager) return 'unsupported'

        const subscription = await registration.pushManager.getSubscription()
        return subscription ? 'subscribed' : 'unsubscribed'
    } catch {
        return 'checkFailed'
    }
}

export function useNotificationDiagnostics() {
    const diagnostics = shallowRef<NotificationDiagnostics>({ permission: 'checking', webPush: 'checking' })
    const lifecycle = new AbortController()
    const { signal } = lifecycle
    let latestRead = 0

    async function refresh() {
        const read = ++latestRead
        const permission = readPermission()
        diagnostics.value = { ...diagnostics.value, permission }

        const webPush = await readWebPush()
        if (!signal.aborted && read === latestRead) diagnostics.value = { permission, webPush }
    }

    onMounted(() => {
        void refresh()
        window.addEventListener('focus', refresh, { signal })
        document.addEventListener(
            'visibilitychange',
            () => {
                if (document.visibilityState === 'visible') void refresh()
            },
            { signal },
        )

        if (window.isSecureContext && 'serviceWorker' in navigator) {
            navigator.serviceWorker.addEventListener('controllerchange', refresh, { signal })
        }
        // Some browsers expose Notification.permission without supporting its Permissions API descriptor.
        void navigator.permissions
            ?.query({ name: 'notifications' })
            .then((permission) => {
                if (!signal.aborted) permission.addEventListener('change', refresh, { signal })
            })
            .catch(() => undefined)
    })

    onScopeDispose(() => lifecycle.abort())
    return diagnostics
}
