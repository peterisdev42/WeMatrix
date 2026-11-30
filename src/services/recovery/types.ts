export type ErrorCode = 'INVALID_INPUT' | 'UNSUPPORTED_ENVIRONMENT' | 'PRF_UNAVAILABLE' | 'CREDENTIAL_UNAVAILABLE' | 'USER_CANCELLED_OR_TIMEOUT' | 'ABORTED' | 'BUSY' | 'SESSION_CHANGED' | 'NO_SECRET_STORAGE_KEY' | 'INVALID_RECOVERY_KEY' | 'STALE_SECRET_STORAGE_KEY' | 'NOT_CONFIGURED' | 'ALREADY_CONFIGURED' | 'BINDING_NOT_FOUND' | 'DUPLICATE_CREDENTIAL' | 'BINDING_LIMIT' | 'LAST_BINDING' | 'CORRUPT_DATA' | 'UNSUPPORTED_VERSION' | 'CONTEXT_MISMATCH' | 'DECRYPT_FAILED' | 'READ_FAILED' | 'WRITE_FAILED' | 'WRITE_UNCERTAIN' | 'CONFLICT' | 'MATRIX_VALIDATION_FAILED' | 'MATRIX_HANDOFF_FAILED' | 'INTERNAL_ERROR' | 'RP_ID_UNAVAILABLE' | 'LEGACY_MIGRATION_REQUIRED'

export type Result<T> = { ok: true; value: T } | { ok: false; error: { code: ErrorCode; retryable: boolean } }

export interface TrustedContext {
    readonly userId: string
    readonly origin: string
    readonly rpId: string
    readonly eventType: string
    /** Runtime marker for a portable v2 WebAuthn ceremony; never trust persisted metadata. */
    readonly protocol?: 2
}

export interface BindingV1 {
    credentialId: string
    prfSalt: string
    hkdfSalt: string
    iv: string
    ciphertext: string
}

export interface EnvelopeV1 {
    version: 1
    state: 'active' | 'disabled'
    userId: string
    origin: string
    rpId: string
    secretStorageKeyId: string
    algorithm: 'HKDF-SHA-256/AES-256-GCM'
    revision: string
    bindings: BindingV1[]
}

export interface SecretStorageDescriptor {
    keyId: string
}

export interface AccountDataPort<T extends RecoveryEnvelope = EnvelopeV1> {
    read(): Promise<unknown>
    write(envelope: T): Promise<void>
}

export interface MatrixRecoveryPort {
    currentDefaultKey(): Promise<SecretStorageDescriptor | null>
    verifyKey(keyId: string, key: Uint8Array): Promise<boolean>
    acceptRecoveredKey(keyId: string, key: Uint8Array): Promise<void>
}

export interface SessionGuard {
    assertCurrent(): void
}

export interface PasskeyPort {
    probe(): Promise<Capability>
    create(input: { context: TrustedContext; excludeIds: string[]; signal?: AbortSignal }): Promise<{ credentialId: string }>
    /** Transfers ownership of the returned PRF bytes to the caller. */
    evaluate(input: { context: TrustedContext; credentialId: string; prfSalt: Uint8Array; signal?: AbortSignal }): Promise<Uint8Array>
}

export type Capability = 'unsupported' | 'unknown' | 'available'
export type ConfigState = 'unconfigured' | 'enabled' | 'disabled' | 'stale' | 'corrupt' | 'unsupported-version' | 'context-mismatch'

export interface RecoveryStatus {
    capability: Capability
    configuration: ConfigState
    secretStorage: 'absent' | 'present'
    bindings: ReadonlyArray<{ credentialId: string }>
}

export interface OperationOptions {
    signal?: AbortSignal
}
export interface SetupInput extends OperationOptions {
    recoveryKey: Uint8Array
}
export type UnlockProof = { kind: 'passkey'; credentialId: string } | { kind: 'manual'; recoveryKey: Uint8Array }

export interface RecoveryService {
    isSupported(): Promise<Result<Capability>>
    getStatus(options?: OperationOptions): Promise<Result<RecoveryStatus>>
    setup(input: SetupInput): Promise<Result<{ credentialId: string }>>
    recover(input: OperationOptions & { credentialId?: string }): Promise<Result<{ keyId: string }>>
    addPasskey(input: OperationOptions & { proof: UnlockProof }): Promise<Result<{ credentialId: string }>>
    removePasskey(input: OperationOptions & { credentialId: string; proof: UnlockProof }): Promise<Result<void>>
    disable(input: OperationOptions & { manualRecoveryKey: Uint8Array }): Promise<Result<void>>
}

export interface RecoveryDependencies {
    context: TrustedContext
    accountData: AccountDataPort
    matrix: MatrixRecoveryPort
    passkeys: PasskeyPort
    session: SessionGuard
    crypto?: Crypto
}

/** v2 binds each ciphertext to its own RP, not to its creation origin. */
export interface BindingV2 extends BindingV1 {
    rpId: string
}

export interface EnvelopeV2 extends Omit<EnvelopeV1, 'version' | 'origin' | 'rpId' | 'bindings'> {
    version: 2
    bindings: BindingV2[]
}

export type RecoveryEnvelope = EnvelopeV1 | EnvelopeV2
export type RpAccess = 'direct' | 'authorized' | 'denied' | 'unknown' | 'unsupported'
export interface RpCandidate {
    rpId: string
    kind: 'client' | 'homeserver' | 'advanced'
    access: RpAccess
}
export interface RpDiscoveryPort {
    capability(): Promise<Capability>
    authorization(rpId: string, origin: string, signal?: AbortSignal): Promise<'authorized' | 'denied' | 'unknown'>
}
export interface RpPolicy {
    /** Optional parent domains, independently validated by the trusted deployment using a current PSL. */
    readonly clientParentRpId?: string
    readonly homeserverParentRpId?: string
}
export interface RecoveryStatusV2 extends Omit<RecoveryStatus, 'bindings'> {
    version?: 1 | 2
    bindings: ReadonlyArray<{ credentialId: string; rpId?: string }>
}
export interface RecoveryV2Dependencies extends Omit<RecoveryDependencies, 'accountData'> {
    accountData: AccountDataPort<RecoveryEnvelope>
    discovery: RpDiscoveryPort
    policy?: RpPolicy
}
export interface RecoveryServiceV2 extends RecoveryService {
    getStatus(options?: OperationOptions): Promise<Result<RecoveryStatusV2>>
    discoverRpIds(options?: OperationOptions): Promise<Result<RpCandidate[]>>
    setup(input: SetupInput & { rpId?: string }): Promise<Result<{ credentialId: string }>>
    addPasskey(input: OperationOptions & { proof: UnlockProof; rpId?: string }): Promise<Result<{ credentialId: string }>>
    migratePasskey(
        input: OperationOptions & {
            credentialId: string
            targetRpId: string
            proof: UnlockProof
            retainOld?: boolean
            /** Explicit consent to replace ALL legacy bindings when upgrading v1. */
            replaceLegacy?: boolean
        },
    ): Promise<Result<{ credentialId: string }>>
}
