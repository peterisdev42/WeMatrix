import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../', import.meta.url))
export const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
export const byId = (a, b) => compare(a.id, b.id)

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical)
    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.keys(value)
                .sort(compare)
                .map((key) => [key, canonical(value[key])]),
        )
    }
    return value
}

export const json = (value) => JSON.stringify(canonical(value))
export const document = (value) => JSON.stringify(canonical(value), null, 2) + '\n'
export const sha = (value) => createHash('sha256').update(value).digest('hex')
export const fingerprint = (value) => sha(json(value))
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
