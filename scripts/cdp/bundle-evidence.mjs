import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'

const directory = resolve(process.argv[2])
const output = resolve(process.argv[3])
const artifactRoot = resolve('artifacts')
if (!directory.startsWith(resolve('artifacts/cdp/acceptance') + '/') || !output.startsWith(artifactRoot + '/')) throw new Error('Expected CDP acceptance artifact directories')
const summary = JSON.parse(readFileSync(join(directory, 'report.json'), 'utf8'))
const checksums = new Map()
mkdirSync(output, { recursive: false })
const sensitive = /(?:authorization:\s*(?:bearer|basic)\s+\S+|(?:matrix-js-sdk:token|access_token|refresh_token|client_secret)\s*["']?\s*[:=]\s*["'][^"']{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/i

function copy(source, target) {
    const entry = lstatSync(source)
    if (!entry.isFile() || entry.size > 16 * 1024 * 1024) throw new Error('Not a bounded regular evidence file: ' + target)
    const bytes = readFileSync(source)
    if (!target.endsWith('.png') && sensitive.test(bytes.toString('utf8'))) throw new Error('Sensitive content in ' + target)
    const data = target.endsWith('.png') ? bytes : Buffer.from(bytes.toString('utf8').replaceAll(process.cwd() + '/', '<workspace>/'))
    writeFileSync(join(output, target), data, { flag: 'wx' })
    checksums.set(target, createHash('sha256').update(data).digest('hex'))
}

for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isFile() && /^(?:report\.json|[\w-]+\.log|[\w-]+-(?:run|list)\.json|mcr-ui-browser\.json)$/u.test(entry.name)) {
        copy(join(directory, entry.name), entry.name)
    }
}
for (const id of ['mcr-widget-accept', 'mcr-ui-accept']) {
    const artifact = summary.tests[id]?.artifact
    if (!artifact) continue
    const source = resolve(id === 'mcr-ui-accept' ? join(artifact, 'acceptance.json') : artifact)
    if (!source.startsWith(artifactRoot + '/') || !['result.json', 'acceptance.json'].includes(basename(source))) throw new Error('Unexpected child acceptance report')
    // The child reports can contain host metadata. Preserve the verdict, commit and gate status.
    const child = JSON.parse(readFileSync(source, 'utf8'))
    const data = JSON.stringify({ status: child.status ?? child.result, commit: child.commit, childReport: relative(artifactRoot, source) }, null, 2) + '\n'
    const name = id + '.json'
    writeFileSync(join(output, name), data, { flag: 'wx' })
    checksums.set(name, createHash('sha256').update(data).digest('hex'))
}
for (const block of ['cdp-playground-e2e-attachments', 'cdp-settings-e2e-attachments']) {
    const root = join(directory, block)
    if (!summary.evidence[block.replace('-attachments', '')]?.attachments) continue
    for (const folder of readdirSync(root, { withFileTypes: true })) {
        if (!folder.isDirectory() || !/^cdp-[\w-]+$/u.test(folder.name)) continue
        for (const image of readdirSync(join(root, folder.name), { withFileTypes: true })) {
            if (image.isFile() && /^(?:test-failed-1|(?:375|390|768)-(?:light|dark)-(?:en-US|zh-CN))\.png$/u.test(image.name)) {
                copy(join(root, folder.name, image.name), folder.name + '-' + image.name)
            }
        }
    }
}
if (!checksums.has('report.json')) throw new Error('Missing acceptance summary')
writeFileSync(join(output, 'SHA256SUMS'), [...checksums].sort(([a], [b]) => a.localeCompare(b)).map(([name, hash]) => hash + '  ' + name).join('\n') + '\n', { flag: 'wx' })
