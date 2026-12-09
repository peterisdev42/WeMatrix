import type { McrField } from '../adapter'

export type PageId = 'profile' | 'access' | 'security' | 'permissions' | 'hierarchy' | 'members' | 'advanced'
export type SurfaceId = 'room.create' | 'room.detail' | 'space.create' | 'space.detail'
export type Field = { id: string; order: number }
export type Section = { id: string; order: number; fields: readonly Field[] }
export type Page = { id: PageId; sections: readonly Section[] }
export type RootItem = { id: PageId; order: number; page: Page } | { id: 'encryption' | 'mute' | 'leave'; order: number; field: Field; fallback: 'advanced' }
const fields = (...ids: string[]): Field[] => ids.map((id, i) => ({ id, order: (i + 1) * 10 }))
const section = (id: string, order: number, ...ids: string[]): Section => ({ id, order, fields: fields(...ids) })
const menu = (id: PageId, order: number, ...sections: Section[]): RootItem => ({ id, order, page: { id, sections } })
const page = (id: PageId, order: number, ...ids: string[]) => menu(id, order, section(id, 10, ...ids))
const shortcut = (id: 'encryption' | 'mute' | 'leave', order: number, capability: string): RootItem => ({ id, order, field: { id: capability, order }, fallback: 'advanced' })

const profile = (order: number) => page('profile', order, 'room.name', 'room.avatar', 'room.avatar.upload', 'room.topic')
const access = (order: number, room: boolean) => page('access', order, 'room.joinRules', 'room.directory.visibility', 'room.alias', ...(room ? ['room.historyVisibility'] : []), 'room.guestAccess')
const members = (order: number, mode: 'room-create' | 'space-create' | 'detail') => page('members', order, ...(mode === 'detail' ? ['membership.list'] : []), 'membership.invite', 'membership.inviteThirdParty', ...(mode === 'room-create' ? ['room.directMarker'] : mode === 'detail' ? ['membership.kick', 'membership.ban', 'membership.unban'] : []))
const permissions = (order: number) => page('permissions', order, 'permission.powerLevels')
const hierarchy = (order: number, spaceDetail = false) => page('hierarchy', order, 'space.parent', ...(spaceDetail ? ['space.childSpace', 'space.childRoom'] : []))
const creation = section('create', 10, 'room.preset', 'room.version', 'room.federation', 'permission.powerLevels')
const info = section('info', 30, 'room.type', 'room.version', 'room.federation')
const maintenance = section('maintenance', 40, 'room.upgrade', 'room.report')
const manage = (...extra: string[]) => section('manage', 20, 'moderation.serverAcl', ...extra)

export const ia: Readonly<Record<SurfaceId, readonly RootItem[]>> = {
    'room.create': [profile(10), access(20, true), shortcut('encryption', 30, 'room.encryption'), members(40, 'room-create'), hierarchy(50), menu('advanced', 60, creation, manage('room.retention'))],
    'space.create': [profile(10), access(20, false), members(30, 'space-create'), hierarchy(40, true), menu('advanced', 50, creation, manage())],
    'room.detail': [profile(10), members(20, 'detail'), shortcut('mute', 30, 'notification.roomPreferences'), hierarchy(40), access(50, true), page('security', 60, 'room.encryption', 'room.directMapping', 'room.retention'), permissions(70), menu('advanced', 80, manage('room.pinnedEvents'), info, maintenance), shortcut('leave', 90, 'membership.leave')],
    'space.detail': [profile(10), hierarchy(20, true), members(30, 'detail'), shortcut('mute', 40, 'notification.roomPreferences'), access(50, false), permissions(60), menu('advanced', 70, manage(), info, maintenance), shortcut('leave', 80, 'membership.leave')],
}

export function projectIa(id: string, projected: readonly McrField[]) {
    const config = Object.hasOwn(ia, id) ? ia[id as SurfaceId] : []
    const mapped = new Set(config.flatMap((item) => ('field' in item ? [item.field.id] : item.page.sections.flatMap((group) => group.fields.map((field) => field.id)))))
    const lookup = new Map(projected.filter((field) => mapped.has(field.capabilityId) && field.presentation !== 'hidden').map((field) => [field.capabilityId, field]))
    const fallback = config.flatMap((item) => ('field' in item && lookup.get(item.field.id)?.presentation === 'advanced' ? [lookup.get(item.field.id)!] : []))
    const pages = config.flatMap((item) => {
        if (!('page' in item)) return []
        const sections = item.page.sections
            .map((group) => ({
                id: group.id,
                items: group.fields.flatMap(({ id }) => {
                    const field = lookup.get(id)
                    return field ? [{ ...field, id }] : []
                }),
            }))
            .filter((group) => group.items.length)
        if (item.id === 'advanced' && fallback.length) sections.push({ id: 'fallback', items: fallback.map((field) => ({ ...field, id: field.capabilityId })) })
        return sections.length ? [{ id: item.id, sections }] : []
    })
    return {
        pages,
        root: config.flatMap((item): { id: string; page?: PageId; field?: McrField }[] => {
            if ('page' in item) return pages.some(({ id }) => id === item.id) ? [{ id: item.id, page: item.id }] : []
            const field = lookup.get(item.field.id)
            return field?.presentation === 'visible' ? [{ id: item.id, field }] : []
        }),
        unknown: projected.filter((field) => !mapped.has(field.capabilityId)).map((field) => field.capabilityId),
    }
}
