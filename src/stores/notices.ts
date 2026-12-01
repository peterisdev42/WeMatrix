import { computed, shallowRef, watch } from 'vue'
import { QUERY_FAILURE_GRACE_MS, QUERY_FAILURE_MIN_ATTEMPTS, STARTUP_GRACE_MS, type MatrixNoticeData, type Read } from '@/matrix/notices/data'
import { accountKey, accountStorageKey, type Notice } from '@/matrix/notices/model'
import { publicEncryptionFingerprint, resolveAccountNotices, resolveRoomNotices } from '@/matrix/notices/resolve'

import { orderNotices, selectRoomNotices, selectTabNotices } from '@/matrix/notices/select'

const storagePrefix = 'wematrix.public-notice.'

/** One instance per Matrix store. Freshness timers refresh derived state without making requests. */
export function createNoticeStore(readData: () => MatrixNoticeData | undefined) {
    const data = computed(readData)
    const now = shallowRef(Date.now())
    const dismissed = shallowRef<ReadonlySet<string>>(new Set())
    const publicDismissals = shallowRef<Readonly<Record<string, string>>>({})
    const sessionKey = computed(() => (data.value ? accountKey(data.value.account) : undefined))
    const storageKey = computed(() => (data.value ? storagePrefix + accountStorageKey(data.value.account) : undefined))
    const accountNotices = computed(() => (data.value ? orderNotices(resolveAccountNotices(data.value.account, now.value)) : []))

    watch(sessionKey, () => (dismissed.value = new Set()), { flush: 'sync' })
    watch(
        storageKey,
        (key) => {
            publicDismissals.value = {}
            if (!key) return
            try {
                const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
                if (stored && typeof stored === 'object') {
                    publicDismissals.value = Object.fromEntries(Object.entries(stored).filter(([roomId, fingerprint]) => roomId.startsWith('!') && typeof fingerprint === 'string'))
                }
            } catch {
                // The current page can still remember dismissals in memory.
            }
        },
        { immediate: true, flush: 'sync' },
    )

    function savePublicDismissals(entries: Readonly<Record<string, string>>) {
        publicDismissals.value = entries
        if (!storageKey.value) return
        try {
            if (Object.keys(entries).length === 0) localStorage.removeItem(storageKey.value)
            else localStorage.setItem(storageKey.value, JSON.stringify(entries))
        } catch {
            // The current page can still remember dismissals in memory.
        }
    }

    watch(
        [data, storageKey],
        ([snapshot]) => {
            if (!snapshot) return
            const entries = { ...publicDismissals.value }
            let changed = false
            for (const [roomId, value] of Object.entries(entries)) {
                const room = snapshot.rooms[roomId]
                if (!room) continue
                const fingerprint = publicEncryptionFingerprint(room)
                if (fingerprint !== undefined && fingerprint !== value) {
                    delete entries[roomId]
                    changed = true
                }
            }
            if (changed) savePublicDismissals(entries)
        },
        { immediate: true, flush: 'sync' },
    )

    watch(
        data,
        (snapshot, _, onCleanup) => {
            now.value = Date.now()
            if (!snapshot) return
            const deadlines = new Set([snapshot.account.startedAt + STARTUP_GRACE_MS])
            const consider = (fact: Read<unknown> | undefined) => {
                if ((fact?.status === 'failed' || fact?.status === 'stale') && !fact.failure.terminal && fact.failure.attempts >= QUERY_FAILURE_MIN_ATTEMPTS) {
                    deadlines.add(fact.failure.since + QUERY_FAILURE_GRACE_MS)
                }
            }
            consider(snapshot.account.device)
            consider(snapshot.account.backup?.info)
            for (const room of Object.values(snapshot.rooms)) {
                for (const fact of Object.values(room?.identities ?? {})) consider(fact)
            }
            const timers = [...deadlines].filter((deadline) => deadline > now.value).map((deadline) => setTimeout(() => (now.value = Date.now()), deadline - now.value))
            onCleanup(() => timers.forEach(clearTimeout))
        },
        { immediate: true, flush: 'sync' },
    )

    watch(
        accountNotices,
        (notices) => {
            if (!dismissed.value.size) return
            const active = new Set(notices.map(({ id }) => id))
            dismissed.value = new Set([...dismissed.value].filter((id) => active.has(id)))
        },
        { flush: 'sync' },
    )

    function noticeCandidates(roomId?: string) {
        if (!roomId) return accountNotices.value
        return data.value ? orderNotices(resolveRoomNotices(data.value, roomId, now.value)) : []
    }

    function noticesFor(roomId?: string) {
        const candidates = noticeCandidates(roomId)
        return roomId ? selectRoomNotices(candidates, publicDismissals.value) : selectTabNotices(candidates, dismissed.value)
    }

    function isCurrentNotice(notice: Notice, roomId = notice.roomId) {
        return notice.accountKey === sessionKey.value && noticesFor(roomId).some((current) => current.id === notice.id && current.fingerprint === notice.fingerprint && JSON.stringify(current.action) === JSON.stringify(notice.action))
    }

    function dismiss(notice: Notice) {
        if (!isCurrentNotice(notice)) return
        if (notice.dismissPolicy === 'session') dismissed.value = new Set([...dismissed.value, notice.id])
        if (notice.dismissPolicy === 'until-state-change' && notice.roomId && notice.fingerprint) {
            savePublicDismissals({ ...publicDismissals.value, [notice.roomId]: notice.fingerprint })
        }
    }

    return { noticeCandidates, noticesFor, dismiss, isCurrentNotice }
}
