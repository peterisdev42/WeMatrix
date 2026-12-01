import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readJson, root } from './license-inventory.mts'

const commitPattern = /^[a-f0-9]{40}$/
const hashPattern = /^[a-f0-9]{64}$/

type Approval = {
    commit: string
    archiveSha256: string
    inventorySha256: string
    evidence: Record<'rights' | 'thirdParty' | 'correspondingSource' | 'contributionGate', string>
}

function git(...args: string[]) {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
}

export function assertCleanCommit(commit: string) {
    if (git('rev-parse', 'HEAD') !== commit || git('status', '--porcelain', '--untracked-files=all', '--ignore-submodules=none')) {
        throw new Error('Public releases require an unchanged, clean Git checkout.')
    }
}

export function parseSourceUrl(value: string, commit: string) {
    if (!commitPattern.test(commit)) throw new Error('Expected a full Git commit SHA.')
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !new RegExp(`(?:/${commit}/.+|/${commit})\\.tar\\.gz$`).test(url.pathname)) {
        throw new Error('Corresponding source must be an anonymous HTTPS .tar.gz archive with the full build commit in its path.')
    }
    return url
}

export async function verifySourceArchive(url: URL, expectedHash: string) {
    // Only the maintainer-controlled release process uses this URL. No credentials,
    // redirected responses, or partial downloads are needed for the public check.
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(120_000) })
    if (response.status !== 200 || !response.body) throw new Error('Corresponding source archive is not publicly downloadable.')
    const hash = createHash('sha256')
    const signature: number[] = []
    for await (const chunk of response.body) {
        for (const byte of chunk.subarray(0, 2 - signature.length)) signature.push(byte)
        hash.update(chunk)
    }
    if (signature[0] !== 0x1f || signature[1] !== 0x8b || hash.digest('hex') !== expectedHash) {
        throw new Error('Corresponding source archive differs from the approved gzip artifact.')
    }
}

export async function releaseLicensing() {
    const value = process.env.WEMATRIX_SOURCE_URL
    const approvalPath = process.env.WEMATRIX_RELEASE_APPROVAL
    if (!value || !approvalPath) throw new Error('Set WEMATRIX_SOURCE_URL and WEMATRIX_RELEASE_APPROVAL for a public release build.')
    const commit = git('rev-parse', 'HEAD')
    assertCleanCommit(commit)
    if (process.env.WEMATRIX_DEVTOOLS === '1' || process.env.WEMATRIX_LICENSE_AUDIT === '1' || process.env.NODE_ENV === 'development') {
        throw new Error('Disable devtools, audit instrumentation and development mode for a public release.')
    }
    const url = parseSourceUrl(value, commit)
    const approval = readJson<Approval>(approvalPath)
    if (approval.commit !== commit || !hashPattern.test(approval.archiveSha256) || !hashPattern.test(approval.inventorySha256) || !(['rights', 'thirdParty', 'correspondingSource', 'contributionGate'] as const).every((field) => typeof approval.evidence?.[field] === 'string' && approval.evidence[field].trim())) {
        throw new Error('Release approval must cover this commit, source digest, inventory digest and all four review areas.')
    }
    await verifySourceArchive(url, approval.archiveSha256)
    return { commit, sourceUrl: url.href, inventorySha256: approval.inventorySha256 }
}
