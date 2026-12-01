import { contextFact } from '../core/runtime.ts'
import type { Tri } from '../core/types.ts'

export const roomVersions = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const

export const joinRuleVersions: Readonly<Record<string, readonly string[]>> = {
    knock: ['7', '8', '9', '10', '11', '12'],
    restricted: ['8', '9', '10', '11', '12'],
    knock_restricted: ['10', '11', '12'],
}

export function acceptsRoomVersion(version: string, features: Readonly<Record<string, Tri>>) {
    return (roomVersions as readonly string[]).includes(version) && contextFact(features, `roomVersion:${version}`) === 'yes'
}
