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
requireCheck(read('CLA.md').startsWith('# 贡献者许可协议 — 草案，禁止签署（DRAFT / NOT FOR SIGNATURE）') && read('docs/legal/CLA-DRAFT.md').includes('DRAFT — NOT EFFECTIVE — DO NOT SIGN'), 'Review the CLA signing and approval configuration before changing its state.')
const claWorkflow = read('.github/workflows/cla.yml')
requireCheck(
    claWorkflow.includes("vars.CLA_DOCUMENT_SHA != ''") &&
        claWorkflow.includes('uses: step-security/contributor-assistant-github-action@b9bd60bf1b766fa48dae03427059187137236239') &&
        read('CLA-PRIVACY.md').startsWith('# CLA 隐私声明 — 草案，禁止签署（DRAFT / NOT FOR SIGNATURE）'),
    'The standard CLA workflow must require an explicitly configured agreement and the privacy notice must remain a draft.',
)
requireCheck(!existsSync(join(root, 'CLA-ENTITY.md')), 'Review the CLA signing and approval configuration before enabling entity signing.')
for (const file of ['README.md', 'LICENSE-COMMERCIAL.md', 'CLA.md', 'CLA.en.md', 'CLA-PRIVACY.md', 'CLA-PRIVACY.en.md', 'CONTRIBUTING.md', 'THIRD-PARTY-NOTICES.md', 'docs/legal/DEPLOYMENT.md', 'docs/legal/CLA-DRAFT.md', 'docs/legal/LICENSING-MAINTAINER-GUIDE.md']) {
    for (const [, target] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(?:[a-z]+:|#)/i.test(target!)) continue
        requireCheck(existsSync(join(root, dirname(file), target!.split('#')[0]!)), `Broken licensing link in ${file}: ${target}`)
    }
}
console.log('Licensing text, metadata, local links, and pending CLA state verified.')
