import { canonicalRpId } from './context'
import type { Capability, RpCandidate, RpDiscoveryPort, RpPolicy, TrustedContext } from './types'

/** Matrix server name, not the delegated API base URL; ports are never part of an RP ID. */
export function homeserverRpId(userId: string): string | undefined {
    const colon = userId.indexOf(':')
    if (!userId.startsWith('@') || colon < 2) return undefined
    const server = userId.slice(colon + 1)
    if (!/^[a-zA-Z0-9.-]+(?::[0-9]{1,5})?$/.test(server)) return undefined
    try {
        const host = new URL('https://' + server).hostname
        return canonicalRpId(host) && host.includes('.') ? host : undefined
    } catch {
        return undefined
    }
}

function parent(host: string | undefined, candidate: string | undefined): candidate is string {
    return !!host && canonicalRpId(candidate) && candidate.includes('.') && host.endsWith('.' + candidate)
}

/** Candidate generation is based on the authenticated account and trusted configuration, never the envelope. */
export function rpCandidates(context: TrustedContext, policy: RpPolicy = {}): Omit<RpCandidate, 'access'>[] {
    const host = new URL(context.origin).hostname
    const home = homeserverRpId(context.userId)
    const candidates: Omit<RpCandidate, 'access'>[] = canonicalRpId(host) ? [{ rpId: host, kind: 'client' }] : []
    if (home && home !== host) candidates.push({ rpId: home, kind: 'homeserver' })
    for (const rpId of [parent(host, policy.clientParentRpId) ? policy.clientParentRpId : undefined, parent(home, policy.homeserverParentRpId) ? policy.homeserverParentRpId : undefined]) {
        if (rpId && !candidates.some((candidate) => candidate.rpId === rpId)) candidates.push({ rpId, kind: 'advanced' })
    }
    return candidates
}

export async function discoverRpIds(context: TrustedContext, discovery: RpDiscoveryPort, policy?: RpPolicy, signal?: AbortSignal): Promise<RpCandidate[]> {
    const candidates = rpCandidates(context, policy)
    const host = new URL(context.origin).hostname
    const capability = await discovery.capability().catch((): Capability => 'unknown')
    return Promise.all(
        candidates.map(async (candidate): Promise<RpCandidate> => {
            const { rpId } = candidate
            if (rpId === host || host.endsWith('.' + rpId)) return { ...candidate, access: 'direct' }
            if (capability !== 'available') return { ...candidate, access: capability === 'unsupported' ? 'unsupported' : 'unknown' }
            const access = await discovery.authorization(rpId, context.origin, signal).catch(() => 'unknown' as const)
            return { ...candidate, access }
        }),
    )
}
