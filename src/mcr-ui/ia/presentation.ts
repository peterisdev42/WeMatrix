import { t } from '@/i18n'
import type { Widget } from '@/widgets/types'
import type { McrRoom, McrTarget } from '../model'
import { defaultOptionValue, type PresentationContext } from '../presentation'
import type { McrField } from '../adapter'

export function pageLabel(id: string, target: McrTarget) {
    if (id === 'hierarchy' && target.kind === 'room') return t('mcrIa.parent')
    if (id === 'members' && target.roomId === undefined) return t('mcrIa.invite')
    return t(`mcrIa.${id}`)
}

export function navigationWidget(id: string, target: McrTarget, fields: readonly McrField[], room: McrRoom | undefined, context: PresentationContext): Widget<'navigation'> {
    const label = pageLabel(id, target)
    const get = (id: string) => fields.find((field) => field.capabilityId === id)
    let note: string | undefined
    let description: string | undefined
    if (id === 'profile') {
        const name = get('room.name')?.value
        note = typeof name === 'string' && name.trim() ? name : context.creating ? t('mcrIa.nameRequired') : t('mcrUi.unknown')
        const topic = get('room.topic')?.value
        if (typeof topic === 'string' && topic.trim()) description = topic
    }
    if (id === 'access') {
        const rule = get('room.joinRules')
        const value = rule && (rule.currentLabel ?? (context.creating && rule.value === undefined ? rule.options.find((option) => option.value === defaultOptionValue(rule, context))?.label : undefined))
        note = value || t('mcrUi.unknown')
    }
    if (id === 'members') {
        const invite = get('membership.invite')?.value
        const count = context.creating ? (Array.isArray(invite) ? invite.length : 0) : room?.memberDetails?.filter((item) => item.membership === 'join').length
        note = count === undefined ? t('mcrUi.unknown') : String(count)
    }
    return { id, kind: 'navigation', label, note, description, value: undefined }
}
