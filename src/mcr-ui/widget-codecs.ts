import { aclValid, powerFields, relationValid, userId, validRoomId, type Json } from '@/mcr'
import type { Widget, WidgetValue } from '@/widgets/types'
import { parseNumber } from '@/widgets/format'
import type { McrField } from './adapter'
import { scalarChoice, widgetOptions } from './widget-adapter'
import { defaultOptionValue, type PresentationContext } from './presentation'

const powerOrder = ['users_default', 'invite', 'kick', 'ban', 'redact', 'events_default', 'state_default'] as const
const powerConstraints = { integer: true, optional: true }
const restricted = (value?: Json) => value === 'restricted' || value === 'knock_restricted'
const split = (value: string) => value.split(/[\s,]+/).filter(Boolean)
const text = (value?: Json) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '')
const listText = (value?: Json) => (Array.isArray(value) ? value.join(', ') : '')
const asRecord = (value?: Json): Readonly<Record<string, Json>> => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Readonly<Record<string, Json>>) : {})

export function editorStartValue(field: McrField, context: PresentationContext): Json | undefined {
    if (field.shape === 'unit') return null
    if (!context.creating && field.capabilityId === 'room.encryption') return true
    if (!context.creating && (field.shape === 'relation' || field.capabilityId === 'room.directMapping')) return
    if (context.creating && field.shape === 'join-rule' && field.value === undefined) {
        const option = field.options.find(({ value, disabled }) => value === defaultOptionValue(field, context) && !disabled)
        if (option) return { value: option.value }
    }
    return field.value
}

export function editorValue(field: McrField, value: Json | undefined): Json | undefined {
    const record = asRecord(value)
    if (field.shape === 'join-rule') {
        const option = field.options.find((option) => option.value === record.value && !option.disabled)
        if (!option) return
        if (!restricted(option.value)) return { value: option.value }
        if (!Array.isArray(record.allow) || !record.allow.length || !record.allow.every(validRoomId)) return
        return { value: option.value, allow: record.allow }
    }
    if (field.shape === 'power-levels') {
        const entries = powerFields.flatMap((key) => (Object.hasOwn(record, key) ? [[key, record[key]!] as const] : []))
        if (!entries.length || entries.some(([, level]) => !Number.isSafeInteger(level))) return
        return Object.fromEntries(entries)
    }
    if (field.shape === 'relation' && !relationValid(value)) return
    if (field.shape === 'server-acl' && !aclValid(value)) return
    if (field.shape === 'member' && !userId(record.userId)) return
    if (field.shape === 'mxid-list' && (!Array.isArray(value) || !value.length || !value.every(userId))) return
    if (field.capabilityId === 'room.directMapping' && (!userId(record.peer) || typeof record.enabled !== 'boolean')) return
    return value
}

// These configurations expose primitive inputs. The codec owns the domain object
// and retains the lexical form of incomplete lists and numbers within one session.
export function projectChildren(field: McrField, value: Json | undefined, drafts: Readonly<Record<string, string>>, peers: readonly string[], t: PresentationContext['translate']): Widget[] {
    const record = asRecord(value)
    const config = (key: string, label: string) => ({ id: `${field.capabilityId}/${key}`, label, commit: 'inline' as const })
    const input = (key: string, label: string, maxLength?: number): Widget<'text'> => ({ ...config(key, label), kind: 'text', value: text(record[key]), maxLength })
    const list = (key: string, label: string, source = record[key]): Widget<'text'> => ({ ...config(key, label), kind: 'text', value: drafts[key] ?? listText(source) })
    const toggle = (key: string, label: string, disabled = false): Widget<'switch'> => ({ ...config(key, label), kind: 'switch', value: record[key] === true, disabled })
    switch (field.shape) {
        case 'join-rule': {
            const choice: Widget<'radio'> = { ...config('value', field.label), kind: 'radio', options: widgetOptions(field, t), value: scalarChoice(record.value) }
            return restricted(record.value) ? [choice, list('allow', t('mcrUi.allowRooms'))] : [choice]
        }
        case 'relation':
            return [input('roomId', t('mcrUi.targetRoom')), list('via', t('mcrUi.via')), ...(field.capabilityId === 'space.parent' ? [toggle('canonical', t('mcrUi.canonical'))] : [input('order', t('mcrUi.order'), 50), toggle('suggested', t('mcrUi.suggested'))])]
        case 'power-levels':
            return powerOrder.map((key) => ({ ...config(key, key), kind: 'number', value: typeof record[key] === 'number' ? record[key] : undefined, draft: drafts[key] ?? text(record[key]), inputMode: 'numeric', constraints: powerConstraints }))
        case 'server-acl':
            return [list('allow', t('mcrUi.allow')), list('deny', t('mcrUi.deny')), toggle('allowIpLiterals', t('mcrUi.allowIpLiterals'))]
        case 'member':
            return [input('userId', t('mcrUi.member')), input('reason', t('mcrUi.reason'))]
        case 'mxid-list':
            return [{ ...list('members', field.label, value), name: field.capabilityId }]
        default:
            if (field.capabilityId !== 'room.directMapping') return []
            return [{ ...config('peer', t('mcrUi.peer')), kind: 'radio', value: scalarChoice(record.peer), options: peers.map((peer) => ({ value: peer, label: peer })) }, toggle('enabled', field.label, typeof record.peer !== 'string' || !peers.includes(record.peer))]
    }
}

export function editChild(field: McrField, prior: Json | undefined, key: string, value: WidgetValue, peers: readonly string[]): { value: Json | undefined; draft?: string } {
    const record = asRecord(prior)
    if (key === 'peer') {
        if (typeof value !== 'string' || !peers.includes(value)) return { value: prior }
        return { value: { peer: value, enabled: Array.isArray(field.value) && field.value.includes(value) } }
    }
    if (field.shape === 'power-levels' && powerFields.includes(key) && typeof value === 'string') {
        const next = { ...record }
        if (!value.trim()) delete next[key]
        else next[key] = parseNumber(value, powerConstraints) ?? value
        return { value: next, draft: value }
    }
    if (key === 'members' && typeof value === 'string') return { value: split(value), draft: value }
    const base = field.shape === 'server-acl' ? { allow: [], deny: [], allowIpLiterals: false, ...record } : record
    if (typeof value === 'boolean') return { value: { ...base, [key]: value } }
    if (typeof value !== 'string') return { value: prior }
    if (key === 'allow' || key === 'deny' || key === 'via') return { value: { ...base, [key]: split(value) }, draft: value }
    return { value: { ...base, [key]: key === 'roomId' || key === 'userId' ? value.trim() : value } }
}
