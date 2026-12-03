import { hidden, ruleFailure, validContext, validRoomId } from './runtime.ts'
import type { Capability, Descriptor, Diagnostic, Evaluation, RegistryInput, RuntimeContext, SourceEntry, Surface, SurfaceEntry } from './types.ts'

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const nonempty = (value: string | undefined) => Boolean(value?.trim())
const owns = Object.hasOwn

function index<T extends { id: string }>(items: readonly T[]) {
    return new Map(items.map((item) => [item.id, item]))
}

function freeze<T>(value: T): T {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        Object.values(value).forEach(freeze)
        Object.freeze(value)
    }
    return value
}

export class Registry {
    readonly #input: RegistryInput
    readonly #sources
    readonly #capabilities
    readonly #surfaces
    readonly #values
    readonly #descriptors
    readonly #operations
    readonly #rules
    readonly #allow
    readonly #issues

    constructor(input: RegistryInput) {
        this.#input = freeze(structuredClone(input))
        this.#sources = index(this.#input.sources)
        this.#capabilities = index(this.#input.capabilities)
        this.#surfaces = index(this.#input.surfaces)
        this.#values = index(this.#input.values)
        this.#descriptors = index(this.#input.descriptors)
        this.#operations = index(this.#input.operations)
        this.#rules = index(this.#input.rules)
        this.#allow = new Set(this.#input.allow)
        this.#issues = freeze(this.#validate())
    }

    getSource(id: string) {
        return this.#sources.get(id)
    }
    getCapability(id: string) {
        return this.#capabilities.get(id)
    }
    getSurface(id: string) {
        return this.#surfaces.get(id)
    }
    getOperation(id: string) {
        return this.#operations.get(id)
    }
    getValue(id: string) {
        return this.#values.get(id)
    }
    getRule(id: string) {
        return this.#rules.get(id)
    }
    listSources(filter: Partial<Pick<SourceEntry, 'kind' | 'origin'>> = {}) {
        return this.#input.sources.filter((source) => (!filter.kind || source.kind === filter.kind) && (!filter.origin || source.origin === filter.origin)).sort((a, b) => compare(a.id, b.id))
    }
    listCapabilities(filter: Partial<Pick<Capability, 'kind' | 'domain'>> = {}) {
        return this.#input.capabilities.filter((capability) => (!filter.kind || capability.kind === filter.kind) && (!filter.domain || capability.domain === filter.domain)).sort((a, b) => compare(a.id, b.id))
    }

    policy(id: string) {
        if (owns(this.#input.deny, id)) return 'excluded'
        return this.#allow.has(id) ? 'included' : 'pending'
    }

    validateRegistry(): readonly Diagnostic[] {
        return this.#issues
    }

    #validate() {
        const data = this.#input
        const issues: Diagnostic[] = []
        const add = (code: string, id: string, detail: string) => issues.push({ code, id, detail })
        const distinct = (id: string, values: readonly string[]) => {
            if (new Set(values).size !== values.length) add('DUPLICATE_ID', id, 'Expected unique IDs in collection')
        }
        const rules = (id: string, ruleIds: readonly string[] = []) => {
            distinct(id, ruleIds)
            ruleIds.forEach((rule) => {
                if (!this.#rules.has(rule)) add('UNKNOWN_RULE', id, rule)
            })
        }
        for (const group of [data.sources, data.capabilities, data.surfaces, data.values, data.operations, data.descriptors, data.rules]) {
            distinct(
                group[0]?.id ?? '',
                group.map((item) => item.id),
            )
            for (const { id } of group) if (!id || id.includes('*')) add('INVALID_ID', id, 'Expected exact ID')
        }
        distinct('allow', data.allow)
        for (const key of [...data.allow, ...Object.keys(data.deny)]) {
            if (!this.#capabilities.has(key)) add('UNKNOWN_CAPABILITY', key, 'Referenced by product policy')
        }
        for (const id of data.allow) {
            if (!owns(data.allowReasons, id) || !nonempty(data.allowReasons[id])) {
                add('MISSING_ALLOW_REASON', id, 'Global inclusion requires a reason')
            }
        }
        for (const [id, reason] of Object.entries(data.deny)) {
            if (!nonempty(reason)) add('MISSING_DENY_REASON', id, 'Global exclusion requires a reason')
            if (this.#allow.has(id)) add('POLICY_CONFLICT', id, 'Both explicitly included and excluded')
        }
        for (const source of data.sources) {
            if (!source.refs.length || !/^[a-f0-9]{64}$/.test(source.signatureHash)) {
                add('SOURCE_EVIDENCE', source.id, 'Missing provenance or SHA-256 fingerprint')
            }
            if (source.kind === 'protocol' && (!source.id.startsWith('spec:') || source.refs.some((ref) => ref.kind !== 'spec' || !/^https:\/\/spec\.matrix\.org\/v\d+\.\d+\/.+#/.test(ref.url ?? '')))) {
                add('PROTOCOL_REFERENCE', source.id, 'Versioned Matrix specification anchor required')
            }
            if (source.kind === 'extension' && (source.id.startsWith('sdk:') || source.id.startsWith('spec:') || source.refs.some((ref) => ref.kind !== 'extension'))) {
                add('EXTENSION_NAMESPACE', source.id, 'Separate extension namespace required')
            }
            if (source.parentId && (source.parentId === source.id || !this.#sources.has(source.parentId))) {
                add('SOURCE_PARENT', source.id, source.parentId)
            } else {
                const seen = new Set([source.id])
                let ancestor = source.parentId
                while (ancestor) {
                    if (seen.has(ancestor)) {
                        add('SOURCE_CYCLE', source.id, ancestor)
                        break
                    }
                    seen.add(ancestor)
                    ancestor = this.#sources.get(ancestor)?.parentId
                }
            }
        }
        for (const [id, disposition] of Object.entries(data.dispositions)) {
            if (!this.#sources.has(id)) add('UNKNOWN_DISPOSITION_SOURCE', id, 'Expected a concrete source ID')
            if (disposition.status === 'mapped') {
                distinct(id, disposition.capabilityIds)
                if (!disposition.capabilityIds.length) add('EMPTY_MAPPING', id, 'At least one capability required')
                disposition.capabilityIds.forEach((capabilityId) => {
                    if (!this.#capabilities.get(capabilityId)?.sourceIds.includes(id)) {
                        add('MAPPING_MISMATCH', id, capabilityId)
                    }
                })
            } else {
                if (!nonempty(disposition.reason)) add('MISSING_DISPOSITION_REASON', id, disposition.status)
                if (disposition.status === 'deferred' && !nonempty(disposition.followUp)) {
                    add('MISSING_FOLLOW_UP', id, 'Deferred item requires follow-up')
                }
            }
        }
        for (const capability of data.capabilities) {
            const { id, sourceIds, evidence, verification, implementation, operationContractIds, valueContractId } = capability
            distinct(id, sourceIds)
            distinct(id, operationContractIds)
            if (!sourceIds.length) add('CAPABILITY_SOURCE', id, 'Source evidence required')
            for (const sourceId of sourceIds) {
                if (!this.#sources.has(sourceId)) add('CAPABILITY_SOURCE', id, sourceId)
                const disposition = data.dispositions[sourceId]
                if (disposition?.status !== 'mapped' || !disposition.capabilityIds.includes(id)) {
                    add('MAPPING_MISMATCH', id, sourceId)
                }
            }
            if (!this.#values.has(valueContractId)) add('UNKNOWN_VALUE', id, valueContractId)
            for (const operationId of operationContractIds) {
                const operation = this.#operations.get(operationId)
                if (!operation || operation.input !== valueContractId || operation.implementation !== implementation) {
                    add('OPERATION_CONTRACT', id, operationId)
                }
            }
            rules(id, capability.ruleIds)
            if (implementation === 'implemented' || evidence?.level === 'live-integration' || (verification !== 'untested' && !evidence?.testIds.length) || (evidence?.level === 'mock-contract' && implementation !== 'mock')) {
                add('IMPLEMENTATION_EVIDENCE', id, 'Expected evidence consistent with this offline pilot')
            }
        }
        for (const operation of data.operations) {
            const { id, input, ruleIds, phase, output } = operation
            if (!this.#values.has(input)) add('UNKNOWN_VALUE', id, input)
            if (!ruleIds.some((ruleId) => this.#rules.get(ruleId)?.kind === 'permission')) {
                add('OPERATION_PERMISSION', id, 'Explicit permission rule required')
            }
            if ({ draft: 'draft-patch', update: 'mock-receipt', action: 'mock-receipt', 'post-create': 'post-create-intent' }[phase] !== output) {
                add('OPERATION_OUTPUT', id, output)
            }
            rules(id, ruleIds)
        }
        for (const descriptor of data.descriptors) this.#validateDescriptor(descriptor, add, rules)
        for (const surface of data.surfaces) {
            distinct(
                surface.id,
                surface.entries.map((entry) => entry.capabilityId),
            )
            for (const entry of surface.entries) {
                const id = `${surface.id}/${entry.capabilityId}`
                const capability = this.#capabilities.get(entry.capabilityId)
                const descriptor = entry.descriptorId ? this.#descriptors.get(entry.descriptorId) : undefined
                const operation = descriptor?.operationContractId ? this.#operations.get(descriptor.operationContractId) : undefined
                if (!capability) add('UNKNOWN_CAPABILITY', id, entry.capabilityId)
                if (!Number.isFinite(entry.order) || !nonempty(entry.group)) add('SURFACE_ORDER', id, 'Missing group or order')
                if (entry.presentation === 'hidden') {
                    if (entry.mode !== 'readonly' || entry.descriptorId || !nonempty(entry.reason)) {
                        add('HIDDEN_CONTRACT', id, 'Hidden entry requires reason and no operation')
                    }
                } else {
                    if (!descriptor || descriptor.mode !== entry.mode || descriptor.valueContractId !== capability?.valueContractId) {
                        add('SURFACE_DESCRIPTOR', id, entry.descriptorId ?? '(missing)')
                    }
                    if ((surface.mode === 'detail' && entry.mode !== 'action' && !descriptor?.readContract) || (surface.mode === 'create' && descriptor?.readContract)) {
                        add('READ_CONTRACT', id, 'Current-state reads belong to detail descriptors')
                    }
                    if ((entry.mode === 'action' && capability?.kind !== 'action') || (entry.mode === 'editable' && capability?.kind !== 'setting')) {
                        add('SURFACE_MODE', id, entry.mode)
                    }
                    if (entry.mode !== 'readonly' && (!operation || !capability?.operationContractIds.includes(operation.id) || (surface.mode === 'detail' && ['draft', 'post-create'].includes(operation.phase)) || (surface.mode === 'create' && !['draft', 'post-create'].includes(operation.phase)))) {
                        add('SURFACE_OPERATION', id, operation?.id ?? '(missing)')
                    }
                }
                rules(id, entry.ruleIds)
            }
        }
        return issues
    }

    #validateDescriptor(descriptor: Descriptor, add: (code: string, id: string, detail: string) => void, rules: (id: string, ruleIds?: readonly string[]) => void) {
        const { id, labelKey, descriptionKey, options, valueContractId, operationContractId, mode } = descriptor
        for (const key of [labelKey, ...(descriptionKey ? [descriptionKey] : []), ...options.map((option) => option.labelKey)]) {
            if (!key || !this.#input.messages.length || this.#input.messages.some((locale) => !owns(locale, key) || !nonempty(locale[key]))) add('I18N_KEY', id, key)
        }
        const value = this.#values.get(valueContractId)
        if (!value) add('UNKNOWN_VALUE', id, valueContractId)
        if (descriptor.readContract && descriptor.readContract.output !== valueContractId) {
            add('READ_CONTRACT', id, 'Read output must match the descriptor value')
        }
        if (mode === 'readonly' ? Boolean(operationContractId) : !operationContractId || !this.#operations.has(operationContractId)) {
            add('DESCRIPTOR_OPERATION', id, operationContractId ?? '(missing)')
        }
        if (['power-levels', 'server-acl', 'relation', 'join-rule'].includes(value?.shape.kind ?? '') && descriptor.widgetKind !== 'custom' && mode !== 'readonly') add('CUSTOM_WIDGET', id, valueContractId)
        const actual = new Set(options.map((option) => option.value))
        if (actual.size !== options.length) add('DUPLICATE_OPTION', id, valueContractId)
        for (const option of options) {
            if (option.status !== 'selectable' && !nonempty(option.reason)) add('OPTION_REASON', id, String(option.value))
            rules(id, option.ruleIds)
        }
        if (value?.shape.kind === 'enum' || value?.shape.kind === 'join-rule') {
            const expected = new Set(value.shape.sourceIds.map((source) => this.#sources.get(source)?.value))
            if (expected.has(undefined) || actual.size !== expected.size || [...actual].some((item) => !expected.has(item)) || descriptor.unknownValue !== 'readonly') add('ENUM_OPTIONS', id, valueContractId)
        }
    }

    #evaluate(surface: Surface, entry: SurfaceEntry, context: RuntimeContext): Evaluation {
        const id = entry.capabilityId
        const policy = this.policy(id)
        if (policy !== 'included') return hidden(id, policy === 'excluded' ? 'PRODUCT_EXCLUDED' : 'PRODUCT_PENDING')
        if (!validContext(context)) return hidden(id, 'INVALID_CONTEXT')
        if (surface.mode !== context.mode || surface.target !== context.target) return hidden(id, 'SURFACE_MISMATCH')
        if (entry.presentation === 'hidden') return hidden(id, 'SURFACE_HIDDEN')
        const capability = this.#capabilities.get(id)!
        const descriptor = this.#descriptors.get(entry.descriptorId!)!
        // Entries are evaluated only after registry validation has succeeded.
        const result = { capabilityId: id, presentation: entry.presentation, mode: entry.mode, descriptor }
        if (entry.mode === 'readonly') {
            return freeze({ ...result, availability: 'available', reasons: [], canExecute: false })
        }
        const operation = this.#operations.get(descriptor.operationContractId!)!
        if (context.environment !== 'mock' || operation.implementation !== 'mock') {
            return freeze({ ...result, availability: 'unsupported', reasons: ['NO_IMPLEMENTATION'], canExecute: false })
        }
        const failures = [...new Set([...(capability.ruleIds ?? []), ...(entry.ruleIds ?? []), ...operation.ruleIds])].map((rule) => ruleFailure(this.#rules.get(rule)!, context)).filter((failure) => failure !== undefined)
        if (context.mode === 'detail' && !validRoomId(context.roomId)) {
            failures.unshift({ status: 'unknown', reason: 'ROOM_ID_REQUIRED' })
        }
        return freeze({ ...result, availability: failures[0]?.status ?? 'available', reasons: failures.map((failure) => failure.reason), canExecute: !failures.length })
    }

    evaluateCapability(id: string, context: RuntimeContext, surfaceId?: string): Evaluation {
        if (this.#issues.length) return hidden(id, 'INVALID_REGISTRY')
        if (!this.#capabilities.has(id)) return hidden(id, 'CAPABILITY_NOT_FOUND')
        const surface = surfaceId ? this.#surfaces.get(surfaceId) : undefined
        const entry = surface?.entries.find((item) => item.capabilityId === id)
        return surface && entry ? this.#evaluate(surface, entry, context) : hidden(id, 'SURFACE_NOT_SELECTED')
    }

    resolveSurface(id: string, context: RuntimeContext): readonly Evaluation[] | undefined {
        const surface = this.#surfaces.get(id)
        if (!surface) return
        return freeze([...surface.entries].sort((a, b) => compare(a.group, b.group) || a.order - b.order || compare(a.capabilityId, b.capabilityId)).map((entry) => (this.#issues.length ? hidden(entry.capabilityId, 'INVALID_REGISTRY') : this.#evaluate(surface, entry, context))))
    }

    describeValue(descriptorId: string, value: string | number | boolean) {
        const descriptor = this.#descriptors.get(descriptorId)
        if (!descriptor || this.#issues.length) return
        const option = descriptor.options.find((item) => item.value === value)
        return option ?? (descriptor.unknownValue === 'readonly' ? freeze({ value, status: 'readonly' as const, reason: 'UNRECOGNIZED_WIRE_VALUE' }) : undefined)
    }

    canSelect(descriptor: Descriptor, value: unknown, context: RuntimeContext): boolean {
        if (this.#issues.length || !validContext(context)) return false
        const registered = this.#descriptors.get(descriptor.id)
        if (!registered || registered.mode === 'readonly') return false
        const option = registered.options.find((item) => item.value === value)
        return Boolean(
            option?.status === 'selectable' &&
            option.ruleIds?.every((id) => {
                const rule = this.#rules.get(id)
                return rule && !ruleFailure(rule, context)
            }) !== false,
        )
    }
}
