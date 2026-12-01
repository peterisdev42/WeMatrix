import { t } from '@/i18n'
import { onScopeDispose, shallowRef } from 'vue'

export function mediaError(error: unknown, device: string) {
    const name = error instanceof Error ? error.name : ''
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        return t('device.denied', { device })
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return t('device.notFound', { device })
    if (name === 'NotReadableError') return t('device.busy', { device })
    return error instanceof Error ? error.message : t('device.accessFailed', { device })
}

export function useDeviceMedia() {
    const stream = shallowRef<MediaStream>()
    let request = 0

    function release() {
        request++
        stream.value?.getTracks().forEach((track) => track.stop())
        stream.value = undefined
    }

    async function acquire(constraints: MediaStreamConstraints) {
        release()
        const current = request
        try {
            if (!navigator.mediaDevices?.getUserMedia) throw new Error(t('device.secureContext'))
            const media = await navigator.mediaDevices.getUserMedia(constraints)
            if (current !== request) {
                media.getTracks().forEach((track) => track.stop())
                return
            }
            stream.value = media
            return media
        } catch (error) {
            if (current === request) throw error
        }
    }

    onScopeDispose(release)
    return { stream, acquire, release }
}
