import type { Capability, Descriptor, Disposition, Operation, Option, RegistryInput, Rule, SourceEntry, Surface, SurfaceEntry, ValueContract, ValueShape } from '../core/types.ts'
import enUS from './en-US.json' with { type: 'json' }
import zhCN from './zh-CN.json' with { type: 'json' }
import { joinRuleVersions, roomVersions } from './room-versions.ts'
import mapping from './mapping.json' with { type: 'json' }

type Slot = 'V' | 'A' | 'R' | 'C' | 'H'
type Definition = {
    slots: readonly [Slot, Slot, Slot, Slot]
    kind: Capability['kind']
    widget: Descriptor['widgetKind']
    value: ValueShape['kind']
    scope: Operation['scope']
    feature?: string
    confirm?: boolean
    deferred?: string
}

const setting = (slots: Definition['slots'], widget: Definition['widget'], value: Definition['value'], scope: Definition['scope'] = 'state'): Definition => ({ slots, kind: 'setting', widget, value, scope })
const action = (slots: Definition['slots'], value: Definition['value'], scope: Definition['scope']): Definition => ({ slots, kind: 'action', widget: value === 'unit' ? 'cell' : 'custom', value, scope })
const information = (slots: Definition['slots'], value: Definition['value']): Definition => ({ slots, kind: 'information', widget: 'cell', value, scope: 'state' })

const definitions: Record<string, Definition> = {
    'room.name': setting(['V', 'V', 'V', 'V'], 'input', 'text'),
    'room.topic': setting(['V', 'V', 'V', 'V'], 'textarea', 'text'),
    'room.avatar': setting(['V', 'V', 'V', 'V'], 'upload', 'media-uri'),
    'room.avatar.upload': { ...action(['C', 'C', 'C', 'C'], 'media-uri', 'media'), deferred: 'Media upload needs a separate binary input and media Service contract.' },
    'room.alias': setting(['A', 'V', 'A', 'V'], 'custom', 'directory-alias', 'directory'),
    'room.directory.visibility': setting(['V', 'V', 'V', 'V'], 'picker', 'enum', 'directory'),
    'room.joinRules': setting(['V', 'V', 'V', 'V'], 'custom', 'join-rule'),
    'room.historyVisibility': setting(['A', 'A', 'H', 'H'], 'picker', 'enum'),
    'room.guestAccess': setting(['A', 'A', 'A', 'A'], 'picker', 'enum'),
    'room.encryption': { ...setting(['V', 'C', 'H', 'H'], 'switch', 'boolean'), feature: 'encryption', confirm: true },
    'room.version': { ...setting(['A', 'R', 'A', 'R'], 'picker', 'text'), feature: 'roomVersions' },
    'room.federation': setting(['A', 'R', 'A', 'R'], 'switch', 'boolean'),
    'room.preset': setting(['A', 'H', 'A', 'H'], 'picker', 'enum'),
    'room.directMarker': setting(['C', 'H', 'H', 'H'], 'switch', 'boolean', 'membership'),
    'room.directMapping': setting(['H', 'C', 'H', 'H'], 'switch', 'boolean', 'personal'),
    'room.type': information(['H', 'R', 'H', 'R'], 'enum'),
    'permission.powerLevels': { ...setting(['A', 'V', 'A', 'V'], 'custom', 'power-levels'), confirm: true },
    'membership.invite': action(['V', 'V', 'V', 'V'], 'mxid-list', 'membership'),
    'membership.inviteThirdParty': { ...action(['C', 'C', 'C', 'C'], 'member', 'membership'), feature: 'thirdPartyInvites', deferred: 'Third-party invitation needs identity-service and consent evidence.' },
    'membership.list': { ...information(['H', 'V', 'H', 'V'], 'mxid-list'), widget: 'custom' },
    'membership.kick': { ...action(['H', 'C', 'H', 'C'], 'member', 'membership'), confirm: true },
    'membership.ban': { ...action(['H', 'C', 'H', 'C'], 'member', 'membership'), confirm: true },
    'membership.unban': { ...action(['H', 'C', 'H', 'C'], 'member', 'membership'), confirm: true },
    'moderation.serverAcl': { ...setting(['A', 'A', 'A', 'A'], 'custom', 'server-acl'), feature: 'serverAcl', confirm: true },
    'room.retention': { ...setting(['C', 'C', 'H', 'H'], 'custom', 'text'), feature: 'retention', deferred: 'Retention policy and unstable spelling need server and room-version review.' },
    'room.pinnedEvents': { ...setting(['H', 'A', 'H', 'H'], 'custom', 'text'), deferred: 'Event selection and pin authorization belong to the message pilot.' },
    'space.parent': { ...setting(['C', 'V', 'C', 'V'], 'custom', 'relation', 'hierarchy'), feature: 'spaces' },
    'space.childRoom': { ...action(['H', 'H', 'C', 'V'], 'relation', 'hierarchy'), feature: 'spaces' },
    'space.childSpace': { ...action(['H', 'H', 'C', 'V'], 'relation', 'hierarchy'), feature: 'spaces' },
    'notification.roomPreferences': setting(['H', 'V', 'H', 'C'], 'switch', 'boolean', 'personal'),
    'room.upgrade': { ...action(['H', 'C', 'H', 'C'], 'text', 'moderation'), feature: 'roomVersions', confirm: true },
    'membership.leave': { ...action(['H', 'V', 'H', 'V'], 'unit', 'membership'), confirm: true },
    'room.report': { ...action(['H', 'C', 'H', 'C'], 'reason', 'moderation'), feature: 'roomReporting', deferred: 'Room reporting needs server support, consent and abuse-handling policy.' },
}

const surfaces = [
    { id: 'room.create', mode: 'create', target: 'room' },
    { id: 'room.detail', mode: 'detail', target: 'room' },
    { id: 'space.create', mode: 'create', target: 'space' },
    { id: 'space.detail', mode: 'detail', target: 'space' },
] as const

const hiddenReasons: Record<string, string> = {
    'room.historyVisibility': 'WeMatrix omits history controls from the Space pilot.',
    'room.encryption': 'WeMatrix omits encryption controls from the Space pilot.',
    'room.preset': 'Preset is consumed during creation.',
    'room.directMarker': 'Direct-invitation marker is a Room creation parameter; details use user account data.',
    'room.directMapping': 'Personal direct-chat mapping is shown only in Room details.',
    'room.type': 'Creation fixes the type according to the target; details display the recorded type.',
    'membership.list': 'Member listing requires an existing room.',
    'room.retention': 'WeMatrix omits retention controls from the Space pilot.',
    'room.pinnedEvents': 'Existing Room details are the pilot placement for pins.',
    'space.childRoom': 'Child relations are managed on Space surfaces.',
    'space.childSpace': 'Child relations are managed on Space surfaces.',
    'notification.roomPreferences': 'Personal room notifications require an existing room.',
}

const enumValues: Record<string, readonly string[]> = {
    'room.directory.visibility': ['private', 'public'],
    'room.preset': ['private_chat', 'public_chat', 'trusted_private_chat'],
    'room.joinRules': ['invite', 'knock', 'knock_restricted', 'private', 'public', 'restricted'],
    'room.historyVisibility': ['invited', 'joined', 'shared', 'world_readable'],
    'room.guestAccess': ['can_join', 'forbidden'],
    'room.type': ['io.element.video', 'm.space', 'org.matrix.msc3417.call'],
    'room.version': roomVersions,
    'room.upgrade': roomVersions,
}
const enumSources: Record<string, string> = {
    'room.directory.visibility': 'Visibility',
    'room.joinRules': 'JoinRule',
    'room.preset': 'Preset',
    'room.historyVisibility': 'HistoryVisibility',
    'room.guestAccess': 'GuestAccess',
    'room.type': 'RoomType',
}

const deny = {
    'room.rawStateEditor': 'Raw state writes are reserved for specialized, gated contracts.',
}

function optionsFor(id: string): Option[] {
    return (enumValues[id] ?? []).map((value) => {
        if (id === 'room.version' || id === 'room.upgrade') {
            return { value, labelKey: `mcr.option.roomVersion.${value}`, status: 'selectable', ruleIds: [`server:roomVersion:${value}`] }
        }
        const option = { value, labelKey: `mcr.option.${value}` }
        if (id === 'room.type') return { ...option, status: 'readonly', reason: 'Room type is fixed at creation.' }
        if (id === 'room.joinRules' && value === 'private') {
            return { ...option, status: 'excluded', reason: 'SDK reserves this deprecated wire value.' }
        }
        if (Object.hasOwn(joinRuleVersions, value)) {
            return { ...option, status: 'selectable', ruleIds: [`version:${value}`] }
        }
        if (id === 'room.preset' && value === 'trusted_private_chat') {
            return { ...option, status: 'selectable', ruleIds: ['confirm:trusted-preset'] }
        }
        return { ...option, status: 'selectable' }
    })
}

export function pilotInput(sources: readonly SourceEntry[]): RegistryInput {
    const dispositions: Record<string, Disposition> = {}
    const byCapability = new Map<string, string[]>()
    for (const [source, owners] of Object.entries(mapping.mapped)) {
        dispositions[source] = { status: 'mapped', capabilityIds: owners }
        for (const owner of owners) {
            const sourceIds = byCapability.get(owner) ?? []
            sourceIds.push(source)
            byCapability.set(owner, sourceIds)
        }
    }
    for (const group of mapping.internal) {
        for (const source of group.ids) dispositions[source] = { status: 'internal', reason: group.reason }
    }
    for (const group of mapping.deferred) {
        for (const source of group.ids) dispositions[source] = { status: 'deferred', reason: group.reason, followUp: group.followUp }
    }

    const capabilities: Capability[] = []
    const descriptors: Descriptor[] = []
    const values: ValueContract[] = []
    const operations: Operation[] = []
    const rules = new Map<string, Rule>()
    const productionSurfaces: Surface[] = surfaces.map((surface) => ({ ...surface, entries: [] }))
    const register = (rule: Rule) => {
        rules.set(rule.id, rule)
        return rule.id
    }
    const joined = register({ id: 'joined', kind: 'membership', allowed: ['join'] })
    const leave = register({ id: 'leave-from', kind: 'membership', allowed: ['join', 'invite', 'knock'] })
    for (const version of roomVersions) register({ id: `server:roomVersion:${version}`, kind: 'feature', key: `roomVersion:${version}` })
    register({ id: 'confirm:trusted-preset', kind: 'confirmation', key: 'room.preset.trusted' })
    const unencrypted = register({ id: 'unencrypted', kind: 'unencrypted' })
    for (const [feature, allowed] of Object.entries(joinRuleVersions)) {
        register({ id: `version:${feature}`, kind: 'room-version', allowed })
    }
    for (const [id, definition] of Object.entries(definitions)) {
        const { slots, kind, widget, value, scope, feature, confirm, deferred } = definition
        const valueId = `${id}.value`
        const valueShape: ValueShape =
            value === 'enum' || value === 'join-rule'
                ? {
                      kind: value,
                      sourceIds: sources.filter((source) => source.id.startsWith(`sdk:enum:${enumSources[id]}/`)).map((source) => source.id),
                  }
                : { kind: value }
        values.push({ id: valueId, shape: valueShape })
        const contractIds: string[] = []
        slots.forEach((slot, index) => {
            const surface = productionSurfaces[index]!
            const domain = id.split('.')[0]!
            const entry: SurfaceEntry = {
                capabilityId: id,
                group: domain,
                order: Object.keys(definitions).indexOf(id),
                presentation: slot === 'H' ? 'hidden' : slot === 'A' ? 'advanced' : 'visible',
                mode: 'readonly',
            }
            if (slot === 'H') {
                entry.reason = hiddenReasons[id] ?? 'This action applies to an existing room.'
            } else {
                entry.descriptorId = `${surface.id}/${id}`
                entry.mode = slot === 'R' || kind === 'information' ? 'readonly' : kind === 'action' ? 'action' : 'editable'
                let operationContractId: string | undefined
                if (entry.mode !== 'readonly') {
                    const phase = surface.mode === 'create' ? (scope === 'hierarchy' ? 'post-create' : 'draft') : entry.mode === 'action' ? 'action' : 'update'
                    const key = surface.mode === 'create' ? `create.${surface.target}` : id
                    operationContractId = entry.descriptorId
                    const ruleIds = [...(feature ? [register({ id: `server:${feature}`, kind: 'feature', key: feature })] : []), ...(surface.mode === 'detail' && scope !== 'personal' ? [id === 'membership.leave' ? leave : joined] : []), ...(id === 'room.encryption' && surface.mode === 'detail' ? [unencrypted] : []), register({ id: `permission:${key}`, kind: 'permission', key })]
                    if (scope === 'hierarchy') {
                        const key = id === 'space.parent' ? 'hierarchy.linkParent' : 'hierarchy.linkChild'
                        ruleIds.push(register({ id: `permission:${key}`, kind: 'permission', key }))
                    }
                    if (confirm) ruleIds.push(register({ id: `confirm:${id}`, kind: 'confirmation', key: id }))
                    operations.push({
                        id: operationContractId,
                        scope: phase === 'draft' ? 'creation' : scope,
                        phase,
                        input: valueId,
                        implementation: deferred ? 'unimplemented' : 'mock',
                        ruleIds,
                        output: phase === 'draft' ? 'draft-patch' : phase === 'post-create' ? 'post-create-intent' : 'mock-receipt',
                    })
                    contractIds.push(operationContractId)
                }
                descriptors.push({
                    id: entry.descriptorId,
                    labelKey: `mcr.${id}`,
                    mode: entry.mode,
                    widgetKind: entry.mode === 'readonly' && kind !== 'information' ? 'cell' : widget,
                    valueContractId: valueId,
                    options: optionsFor(id).map((option) => (entry.mode === 'readonly' && option.status === 'selectable' ? { ...option, status: 'readonly', reason: 'Current state is read-only.' } : option)),
                    operationContractId,
                    ...(surface.mode === 'detail' && entry.mode !== 'action' ? { readContract: { phase: 'current-state', scope, output: valueId } as const } : {}),
                    ...(enumValues[id] ? { unknownValue: 'readonly' } : {}),
                })
                if (deferred) entry.reason = deferred
            }
            surface.entries = [...surface.entries, entry]
        })
        capabilities.push({
            id,
            domain: id.split('.')[0]!,
            kind,
            sourceIds: byCapability.get(id) ?? [],
            protocolStatus: id === 'room.retention' ? 'unstable' : 'stable',
            sdkSupport: 'unknown',
            implementation: !contractIds.length || deferred ? 'unimplemented' : 'mock',
            verification: 'passed',
            evidence: { level: 'descriptor', testIds: ['RG-07', 'RG-09'] },
            valueContractId: valueId,
            operationContractIds: contractIds,
        })
    }
    values.push({ id: 'room.rawStateEditor.value', shape: { kind: 'unit' } })
    capabilities.push({
        id: 'room.rawStateEditor',
        domain: 'room',
        kind: 'system',
        sourceIds: byCapability.get('room.rawStateEditor') ?? [],
        protocolStatus: 'not-applicable',
        sdkSupport: 'not-applicable',
        implementation: 'unimplemented',
        verification: 'untested',
        valueContractId: 'room.rawStateEditor.value',
        operationContractIds: [],
    })

    const allowReasons = Object.fromEntries(Object.entries(definitions).map(([id, definition]) => [id, definition.deferred ? 'Include the descriptor for review; execution is deferred.' : 'Include the scoped Room and Space headless contract.']))
    return { sources, capabilities, dispositions, descriptors, operations, values, rules: [...rules.values()], allow: Object.keys(definitions), allowReasons, deny, surfaces: productionSurfaces, messages: [enUS, zhCN] }
}
