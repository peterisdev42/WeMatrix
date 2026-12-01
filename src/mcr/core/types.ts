export type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json }
export type SourceKind = 'sdk-type' | 'sdk-field' | 'sdk-enum-value' | 'sdk-event' | 'sdk-api' | 'protocol' | 'extension'

export interface SourceRef {
    kind: 'sdk' | 'spec' | 'extension'
    version: string
    package?: string
    path?: string
    symbol?: string
    url?: string
}

export type TypeShape = { kind: 'primitive'; name: string } | { kind: 'literal'; value: string | number | boolean; valueType?: 'bigint' } | { kind: 'enum'; name?: string; values: readonly (string | number | boolean)[] } | { kind: 'union' | 'intersection'; members: readonly TypeShape[]; open?: boolean } | { kind: 'array'; element: TypeShape; readonly: boolean } | { kind: 'tuple'; readonly: boolean; elements: readonly { shape: TypeShape; optional: boolean; rest: boolean }[] } | { kind: 'reference'; name: string; sourceId?: string; recursive?: boolean; external?: boolean; arguments?: readonly TypeShape[] } | { kind: 'object' | 'record' | 'callable'; fields?: readonly TypeField[]; indexes?: readonly TypeIndex[]; signatures?: readonly SignatureShape[]; reference?: TypeShape; key?: string; value?: TypeShape } | { kind: 'opaque'; reason: string; text: string }

export interface TypeField {
    name: string
    optional: boolean
    readonly: boolean
    shape: TypeShape
}
export interface TypeIndex {
    key: TypeShape
    value: TypeShape
    readonly: boolean
}
export interface SignatureShape {
    parameters: readonly { name: string; optional: boolean; rest: boolean; shape: TypeShape }[]
    returns: TypeShape
    thisType?: TypeShape
    declaredParameters?: readonly string[]
    typeParameters: readonly { name: string; constraint?: TypeShape; default?: TypeShape }[]
}

export interface SourceEntry {
    id: string
    kind: SourceKind
    origin: string
    symbol?: string
    parentId?: string
    wireName?: string
    path?: readonly string[]
    shape?: TypeShape | { summary: string; related: readonly string[] }
    value?: string | number | boolean
    optional?: boolean
    readonly?: boolean
    stability: 'stable' | 'unstable' | 'deprecated' | 'unknown'
    refs: readonly SourceRef[]
    signatureHash: string
}

export type CapabilityKind = 'setting' | 'action' | 'information' | 'event' | 'system'
export interface Capability {
    id: string
    domain: string
    kind: CapabilityKind
    sourceIds: readonly string[]
    protocolStatus: 'stable' | 'unstable' | 'deprecated' | 'unknown' | 'not-applicable'
    sdkSupport: 'supported' | 'partial' | 'unsupported' | 'unknown' | 'not-applicable'
    implementation: 'unimplemented' | 'mock' | 'implemented'
    verification: 'untested' | 'passed' | 'failed'
    evidence?: { level: 'descriptor' | 'mock-contract' | 'live-integration'; testIds: readonly string[] }
    valueContractId: string
    operationContractIds: readonly string[]
    ruleIds?: readonly string[]
}

export type Disposition = { status: 'mapped'; capabilityIds: readonly string[] } | { status: 'deferred'; reason: string; followUp: string } | { status: 'internal' | 'excluded' | 'pending'; reason: string }

export type Tri = 'yes' | 'no' | 'unknown'
export interface RuntimeContext {
    mode: 'create' | 'detail'
    target: string
    roomId?: string
    roomVersion?: string
    membership?: string
    encryption: 'enabled' | 'disabled' | 'unknown'
    serverFeatures: Readonly<Record<string, Tri>>
    permissions: Readonly<Record<string, Tri>>
    roomFeatures: Readonly<Record<string, Tri>>
    confirmations?: Readonly<Record<string, Tri>>
    environment: 'mock' | 'live'
}

export type Rule = { id: string; kind: 'feature' | 'permission' | 'room-feature' | 'confirmation'; key: string } | { id: string; kind: 'membership' | 'room-version'; allowed: readonly string[] } | { id: string; kind: 'unencrypted' }

export type Mode = 'editable' | 'readonly' | 'action'
export type Presentation = 'visible' | 'advanced' | 'hidden'
export interface SurfaceEntry {
    capabilityId: string
    presentation: Presentation
    mode: Mode
    group: string
    order: number
    descriptorId?: string
    ruleIds?: readonly string[]
    reason?: string
}
export interface Surface {
    id: string
    mode: RuntimeContext['mode']
    target: RuntimeContext['target']
    entries: readonly SurfaceEntry[]
}

export interface Option {
    value: string | number | boolean
    labelKey: string
    status: 'selectable' | 'readonly' | 'excluded'
    reason?: string
    ruleIds?: readonly string[]
}

export interface Descriptor {
    id: string
    labelKey: string
    descriptionKey?: string
    widgetKind: 'input' | 'textarea' | 'switch' | 'picker' | 'upload' | 'cell' | 'custom'
    valueContractId: string
    options: readonly Option[]
    unknownValue?: 'readonly'
    mode: Mode
    operationContractId?: string
    readContract?: { phase: 'current-state'; scope: Operation['scope']; output: string }
}

export type ValueShape = { kind: 'text' | 'boolean' | 'unit' | 'mxid-list' | 'media-uri' } | { kind: 'enum' | 'join-rule'; sourceIds: readonly string[] } | { kind: 'power-levels' | 'server-acl' | 'relation' | 'directory-alias' | 'member' | 'reason' }
export interface ValueContract {
    id: string
    shape: ValueShape
}

export interface Operation {
    id: string
    phase: 'draft' | 'update' | 'action' | 'post-create'
    scope: 'creation' | 'state' | 'membership' | 'directory' | 'personal' | 'hierarchy' | 'moderation' | 'media'
    input: string
    output: 'draft-patch' | 'mock-receipt' | 'post-create-intent'
    implementation: 'mock' | 'unimplemented'
    ruleIds: readonly string[]
}

export interface RegistryInput {
    sources: readonly SourceEntry[]
    capabilities: readonly Capability[]
    dispositions: Readonly<Record<string, Disposition>>
    allow: readonly string[]
    allowReasons: Readonly<Record<string, string>>
    deny: Readonly<Record<string, string>>
    surfaces: readonly Surface[]
    descriptors: readonly Descriptor[]
    operations: readonly Operation[]
    values: readonly ValueContract[]
    rules: readonly Rule[]
    messages: readonly Readonly<Record<string, string>>[]
}

export type Availability = 'available' | 'forbidden' | 'unsupported' | 'unknown'
export interface Evaluation {
    capabilityId: string
    presentation: Presentation
    mode: Mode
    availability: Availability
    reasons: readonly string[]
    canExecute: boolean
    descriptor?: Descriptor
}

export interface Diagnostic {
    code: string
    id: string
    detail: string
}
