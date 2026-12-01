import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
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
for (const file of ['README.md', 'LICENSE-COMMERCIAL.md', 'CONTRIBUTING.md', 'THIRD-PARTY-NOTICES.md', 'docs/legal/DEPLOYMENT.md', 'docs/legal/LICENSING-MAINTAINER-GUIDE.md']) {
    for (const [, target] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(?:[a-z]+:|#)/i.test(target!)) continue
        requireCheck(existsSync(join(root, dirname(file), target!.split('#')[0]!)), `Broken licensing link in ${file}: ${target}`)
    }
}
console.log('Licensing text, metadata, and local links verified.')
