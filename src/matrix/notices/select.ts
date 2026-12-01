import type { Notice, NoticeType } from './model'

const severityOrder = { error: 2, warning: 1, info: 0 }
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

function compareAnnouncements(a: Notice, b: Notice) {
    if (a.action?.kind !== 'announcement' || b.action?.kind !== 'announcement') return 0
    return (b.announcementTime ?? 0) - (a.announcementTime ?? 0) || compareText(a.action.eventId, b.action.eventId)
}

export function orderNotices(...groups: (readonly Notice[])[]): Notice[] {
    const sorted = groups.flat().sort((a, b) => b.priority - a.priority || severityOrder[b.theme] - severityOrder[a.theme] || compareText(a.type, b.type) || compareAnnouncements(a, b) || compareText(a.id, b.id))
    const seen = new Set<string>()
    return sorted.filter(({ id }) => {
        if (seen.has(id)) return false
        seen.add(id)
        return true
    })
}

const supersededByUpgrade = new Set<NoticeType>(['ROOM_READ_ONLY', 'ROOM_IDENTITY_CHANGED', 'DM_IDENTITY_UNKNOWN', 'DM_IDENTITY_UNVERIFIED'])

export function selectTabNotices(ordered: readonly Notice[], dismissed: ReadonlySet<string>): Notice[] {
    return ordered.filter(({ id }) => !dismissed.has(id))
}

export function selectRoomNotices(ordered: readonly Notice[], dismissed: Readonly<Record<string, string>> = {}): Notice[] {
    const upgraded = ordered.some(({ type }) => type === 'ROOM_UPGRADED')
    return ordered.filter(({ type, roomId, dismissPolicy, fingerprint }) => !(upgraded && supersededByUpgrade.has(type)) && !(dismissPolicy === 'until-state-change' && roomId && dismissed[roomId] === fingerprint))
}
