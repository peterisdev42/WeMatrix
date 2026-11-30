import type { ErrorCode, Result } from './types'

const retryable = new Set<ErrorCode>(['USER_CANCELLED_OR_TIMEOUT', 'ABORTED', 'BUSY', 'READ_FAILED', 'WRITE_FAILED', 'WRITE_UNCERTAIN', 'CONFLICT', 'MATRIX_VALIDATION_FAILED', 'MATRIX_HANDOFF_FAILED', 'CREDENTIAL_UNAVAILABLE'])

/** Safe error for Recovery ports. Never include an underlying exception. */
export class RecoveryError extends Error {
    constructor(readonly code: ErrorCode) {
        super(code)
        this.name = 'RecoveryError'
    }
}

export function fail(code: ErrorCode): never {
    throw new RecoveryError(code)
}

export function codeOf(error: unknown): ErrorCode {
    return error instanceof RecoveryError ? error.code : 'INTERNAL_ERROR'
}

export async function result<T>(operation: () => Promise<T>): Promise<Result<T>> {
    try {
        return { ok: true, value: await operation() }
    } catch (error) {
        const code = codeOf(error)
        return { ok: false, error: { code, retryable: retryable.has(code) } }
    }
}
