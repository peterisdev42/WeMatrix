import { useRouter, type RouteLocationRaw } from 'vue-router'
import { showToast } from '@/feedback'
import type { Notice, NoticeAction } from '@/matrix/notices/model'
import { roomLocation } from '@/router'
import { useMatrixStore } from '@/stores/matrix'

export function noticeActionLocation(action?: NoticeAction): RouteLocationRaw | undefined {
    switch (action?.kind) {
        case 'roomSettings':
            return { name: 'setting', params: { category: 'room' }, query: { id: action.target } }
        case 'openRoom':
            return roomLocation(action.target)
        case 'announcement':
            return { name: 'setting', params: { category: 'announcement' }, query: { id: action.target, event: action.eventId } }
    }
}

export function useNoticeActions() {
    const router = useRouter()
    const matrix = useMatrixStore()

    function availableAction(notice?: Notice) {
        const action = notice?.action
        if (!action) return
        if (action.kind === 'openRoom' && !matrix.joinedIds.includes(action.target)) return
        if (action.kind === 'unignore' && !matrix.unignoreFromNotice) return
        if (action.kind === 'retryBackup' && !matrix.retryBackup) return
        if ((action.kind === 'joinRoom' || action.kind === 'acceptInvite') && !matrix.joinFromNotice) return
        return action
    }

    async function run(notice: Notice) {
        const action = availableAction(notice)
        if (!action || !matrix.isCurrentNotice(notice)) return
        const location = noticeActionLocation(action)
        if (location) {
            await router.push(location)
            return
        }

        const execute = () => {
            switch (action.kind) {
                case 'retryBackup':
                    return matrix.retryBackup!()
                case 'unignore':
                    return matrix.unignoreFromNotice!(action.target)
                case 'joinRoom':
                case 'acceptInvite':
                    return matrix.joinFromNotice!(action.target)
                default:
                    return Promise.resolve()
            }
        }
        const result = await matrix.runNoticeAction(notice.id, execute)
        if (result && !result.ok && matrix.isCurrentNotice(notice)) showToast(result.error, 'error')
    }

    return { availableAction, run }
}
