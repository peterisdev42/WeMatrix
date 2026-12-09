import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const dist = resolve(process.argv[2] ?? 'dist')
const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
const tags = html.match(/<link\b[^>]*>/gi) ?? []
const manifests = tags.filter((tag) => /\brel\s*=\s*["']manifest["']/i.test(tag))
assert.equal(manifests.length, 1, 'Expected exactly one manifest link')
const href = manifests[0].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1]
assert.ok(href, 'Manifest href is missing')
const origin = 'https://wematrix.invalid'
const url = new URL(href, origin + '/')
assert.equal(url.origin, origin, 'Manifest must be same-origin')
assert.ok(url.pathname.endsWith('/site.webmanifest'), 'Unexpected manifest URL')
assert.ok(!existsSync(resolve(dist, 'manifest.webmanifest')), 'Unexpected generated manifest')
const manifest = JSON.parse(readFileSync(resolve(dist, 'site.webmanifest'), 'utf8'))
assert.equal(manifest.name, 'WeMatrix')
assert.equal(manifest.short_name, 'WeMatrix')
assert.equal(manifest.start_url, './')
assert.equal(manifest.scope, './')
assert.equal(manifest.display, 'fullscreen')
assert.ok(!Object.hasOwn(manifest, 'id'), 'Explicit ID requires deployment migration review')
for (const size of [192, 512]) {
    const icon = manifest.icons.find((entry) => entry.sizes === size + 'x' + size && entry.purpose.split(/\s+/).includes('any'))
    assert.ok(icon, 'Missing ordinary ' + size + 'px icon')
    const path = resolve(dist, icon.src)
    assert.ok(path.startsWith(dist + sep), 'Icon path escapes build directory')
    const png = readFileSync(path)
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
}
assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose.split(/\s+/).includes('maskable')), 'Missing maskable icon')
assert.ok(existsSync(resolve(dist, 'sw.js')), 'Missing generated service worker')
console.log('PWA static build checks passed (device installation not verified)')
