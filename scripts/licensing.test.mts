import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { test } from 'node:test'
import { classifyLicense, sha256 } from './license-inventory.mts'
import { parseSourceUrl, verifySourceArchive } from './release-licensing.mts'

const commit = 'a'.repeat(40)

test('unknown, missing and composite license evidence needs review or blocks', () => {
    for (const license of [null, 'UNLICENSED', 'NOASSERTION']) {
        assert.equal(classifyLicense(license, false).publicAgpl, 'BLOCKED')
    }
    for (const license of ['custom', 'MIT OR GPL-3.0-only', 'MIT AND GPL-2.0-only', 'GPL-2.0-only WITH Classpath-exception-2.0']) {
        const finding = classifyLicense(license, true)
        assert.equal(finding.publicAgpl, 'REVIEW')
        assert.equal(finding.commercial, 'REVIEW')
    }
    assert.equal(classifyLicense('MIT', false).commercial, 'REVIEW')
    assert.equal(classifyLicense('Apache-2.0', true).publicAgpl, 'PASS')
})

test('source links can point to a fork, and must use an exact commit and anonymous HTTPS', () => {
    const fork = `https://fork.example/releases/${commit}/source.tar.gz`
    assert.equal(parseSourceUrl(fork, commit).href, fork)
    assert.equal(parseSourceUrl(`https://fork.example/${commit}.tar.gz`, commit).hostname, 'fork.example')
    for (const url of ['https://fork.example/main/source.tar.gz', `https://fork.example/${'b'.repeat(40)}/source.tar.gz`, `http://fork.example/${commit}/source.tar.gz`, `https://account@fork.example/${commit}/source.tar.gz`, fork + '?token=example', fork + '#download']) {
        assert.throws(() => parseSourceUrl(url, commit), /anonymous HTTPS/)
    }
})

test('source archive validation rejects inaccessible, redirected or mismatching content', async (context) => {
    const url = parseSourceUrl(`https://fork.example/${commit}.tar.gz`, commit)
    const body = new Uint8Array(gzipSync('test source'))
    const fetch = context.mock.method(globalThis, 'fetch', async () => new Response(body))
    await verifySourceArchive(url, sha256(Buffer.from(body)))
    assert.equal(fetch.mock.calls[0]?.arguments[1]?.redirect, 'error')
    await assert.rejects(verifySourceArchive(url, '0'.repeat(64)), /differs/)
    fetch.mock.mockImplementation(async () => new Response(null, { status: 404 }))
    await assert.rejects(verifySourceArchive(url, sha256(Buffer.from(body))), /not publicly downloadable/)
    fetch.mock.mockImplementation(async () => new Response(null, { status: 302 }))
    await assert.rejects(verifySourceArchive(url, sha256(Buffer.from(body))), /not publicly downloadable/)
})
