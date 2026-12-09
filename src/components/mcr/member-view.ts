import { t } from '@/i18n'
import { moderationCapabilities, type McrMember, type ModerationCapability } from '@/mcr-ui/model'
import type { McrField } from '@/mcr-ui/adapter'

export const memberFilters = ['join', 'invite', 'knock', 'ban'] as const
export type MemberFilter = (typeof memberFilters)[number]
const isCreator = (member: McrMember) => member.authority?.kind === 'creator'
const power = (member: McrMember) => (member.authority?.kind === 'power' ? member.authority.value : -Infinity)

export function sortMembers(members: readonly McrMember[], locale: string) {
    const collator = new Intl.Collator(locale)
    return [...members].sort((a, b) => Number(isCreator(b)) - Number(isCreator(a)) || (!isCreator(a) && !isCreator(b) ? power(b) - power(a) : 0) || collator.compare(a.displayName ?? a.id, b.displayName ?? b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

export function eligible(fields: readonly McrField[], member: McrMember, capability: ModerationCapability) {
    return member.actions[capability].status === 'yes' && fields.some((field) => field.capabilityId === capability && field.editable)
}

export function actionLabel(capability: ModerationCapability, membership?: string) {
    if (capability === 'membership.kick' && membership === 'invite') return t('mcrIa.revoke')
    if (capability === 'membership.kick' && membership === 'knock') return t('mcrIa.reject')
    return t(`mcrIa.${capability.split('.')[1]}`)
}

export function memberMenu(fields: readonly McrField[], member: McrMember) {
    return moderationCapabilities.filter((id) => eligible(fields, member, id)).map((id) => ({ id, label: actionLabel(id, member.membership), danger: id !== 'membership.unban' }))
}
