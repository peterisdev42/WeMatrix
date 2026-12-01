import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { approval } from './cla/approval.mjs'
import { config as claConfig } from './cla/config.mjs'
import { readJson, root, sha256 } from './license-inventory.mts'

const officialDigest = '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0'
function requireCheck(condition: unknown, message: string): asserts condition {
    if (!condition) throw new Error(message)
}
const read = (file: string) => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')

requireCheck(sha256(read('LICENSE')) === officialDigest, 'LICENSE differs from the official GNU AGPLv3 text.')
const manifest = readJson<{ license?: string; workspaces?: unknown }>(join(root, 'package.json'))
const lock = readJson<{ packages: Record<string, { license?: string }> }>(join(root, 'package-lock.json'))
requireCheck(!manifest.workspaces, 'Review workspace licensing before extending this check.')
requireCheck(manifest.license === 'AGPL-3.0-only' && lock.packages['']?.license === manifest.license, 'Root package licensing metadata differs.')
const readme = read('README.md')
requireCheck(readme.includes('(LICENSE)') && readme.includes('(LICENSE-COMMERCIAL.md)') && readme.includes(manifest.license), 'README licensing links or SPDX identifier are missing.')
const policy = read('LICENSE-COMMERCIAL.md')
for (const boundary of ['separate written agreement', 'grants no alternative license', 'permits commercial use', 'third-party components']) {
    requireCheck(policy.includes(boundary), `Commercial policy needs review: missing "${boundary}".`)
}
requireCheck(read('CLA.md').includes('**Pending approval.**') && read('docs/legal/CLA-DRAFT.md').includes('DRAFT — NOT EFFECTIVE — DO NOT SIGN'), 'Review the CLA signing and approval configuration before changing its state.')
const claWorkflow = read('.github/workflows/cla.yml')
requireCheck(
    claWorkflow.includes('CLA_DOCUMENT_SHA: ${{ vars.CLA_DOCUMENT_SHA }}') &&
        claWorkflow.includes('run: node scripts/cla/verify.mjs'),
    'The CLA workflow must route the configured agreement through the trusted verifier.',
)
const candidate = '0'.repeat(40)
const draftApi = {
    branchHead: async () => candidate,
    file: async (path: string) => read(path),
}
requireCheck(
    (await approval(draftApi, claConfig, '', candidate, Date.now())) === null &&
        (await approval(draftApi, claConfig, candidate, candidate, Date.now())) === null,
    'The CLA verifier must keep an unconfigured or draft agreement disabled.',
)
requireCheck(!existsSync(join(root, 'CLA-ENTITY.md')), 'Review the CLA signing and approval configuration before enabling entity signing.')
for (const file of ['README.md', 'LICENSE-COMMERCIAL.md', 'CLA.md', 'CONTRIBUTING.md', 'THIRD-PARTY-NOTICES.md', 'docs/legal/DEPLOYMENT.md', 'docs/legal/CLA-DRAFT.md', 'docs/legal/LICENSING-MAINTAINER-GUIDE.md']) {
    for (const [, target] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(?:[a-z]+:|#)/i.test(target!)) continue
        requireCheck(existsSync(join(root, dirname(file), target!.split('#')[0]!)), `Broken licensing link in ${file}: ${target}`)
    }
}
console.log('Licensing text, metadata, local links, and pending CLA state verified.')
