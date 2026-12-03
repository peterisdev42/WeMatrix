import { appendFileSync } from 'node:fs'

function append(path: string | undefined, value: object) {
    if (!path) return
    appendFileSync(path, JSON.stringify({ ...value, runId: process.env.MCR_UI_RUN_ID, measuredAt: new Date().toISOString() }) + '\n')
}

export function rememberMutation(id: string, input: object, result: object) {
    append(process.env.MCR_UI_MUTATION_LOG, { id, input, result })
}

export function rememberOperation(operationId: string, observed: unknown, expected: unknown, wireType: string, wireField: string, input: unknown) {
    append(process.env.MCR_UI_OPERATION_LOG, { operationId, input, observed, expected, wireType, wireField })
}
