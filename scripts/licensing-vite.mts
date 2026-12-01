import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { inventory, packagePathForModule, distributedAssets, readJson, renderNotices, root, sha256 } from './license-inventory.mts'
import { assertCleanCommit, releaseLicensing } from './release-licensing.mts'

const virtualId = 'virtual:wematrix-licensing'
const projectFiles = ['LICENSE', 'LICENSE-COMMERCIAL.md'] as const

export async function licensingPlugin(mode: string): Promise<Plugin> {
    const release = mode === 'release' ? await releaseLicensing() : null
    const version = readJson<{ version: string }>(join(root, 'package.json')).version
    const directory = `licensing/${release?.commit ?? 'preview'}`
    const files = new Map<string, string>(projectFiles.map((name) => [name, readFileSync(join(root, name), 'utf8')]))
    files.set('THIRD-PARTY-NOTICES.txt', readFileSync(join(root, 'THIRD-PARTY-NOTICES.md'), 'utf8'))
    return {
        name: 'wematrix-licensing',
        resolveId(id) {
            if (id === virtualId) return '\0' + id
        },
        load(id) {
            if (id !== '\0' + virtualId) return
            return `
                const directory = import.meta.env.BASE_URL + ${JSON.stringify(directory + '/')}
                export const licensing = {
                    license: directory + 'LICENSE',
                    notices: directory + 'THIRD-PARTY-NOTICES.txt',
                    commercial: directory + 'LICENSE-COMMERCIAL.md',
                    source: ${JSON.stringify(release?.sourceUrl ?? null)},
                    commit: ${JSON.stringify(release?.commit ?? null)},
                    version: ${JSON.stringify(version)},
                }
            `
        },
        configureServer(server) {
            server.middlewares.use((request, response, next) => {
                const prefix = server.config.base + directory + '/'
                const path = request.url?.split('?')[0]
                if (!path?.startsWith(prefix)) return next()
                const text = files.get(path.slice(prefix.length))
                if (!text) return next()
                response.setHeader('Content-Type', 'text/plain; charset=utf-8')
                response.end(text)
            })
        },
        generateBundle: {
            order: 'post',
            handler(_options, bundle) {
                const moduleIds = new Set<string>()
                for (const item of Object.values(bundle)) {
                    if (item.type === 'chunk') {
                        for (const [id, module] of Object.entries(item.modules)) {
                            if (module.renderedLength > 0) moduleIds.add(id)
                        }
                    } else {
                        for (const id of item.originalFileNames) moduleIds.add(id)
                    }
                }
                for (const id of this.getModuleIds()) {
                    if (/\.(?:css|wasm|woff2?)(?:\?|$)/i.test(id)) moduleIds.add(id)
                }
                const bundled = [...new Set([...moduleIds].map(packagePathForModule).filter((id): id is string => Boolean(id)))].sort()
                const packages = inventory(bundled)
                const assets = distributedAssets()
                const outputAssets = Object.keys(bundle)
                    .filter((path) => !/\.(?:js|mjs|html)$/.test(path))
                    .sort()
                // The review digest covers the dependency and static asset evidence,
                // while output filenames may differ between preview and release.
                const inventorySha256 = sha256(JSON.stringify({ packages, assets }))
                if (release) {
                    assertCleanCommit(release.commit)
                    if (release.inventorySha256 !== inventorySha256) {
                        this.error('Public release inventory differs from the approved dependency and asset evidence.')
                    }
                }
                const evidence = { schemaVersion: 1, inventorySha256, tool: 'npm lockfile v3 + Vite output hooks', packages, assets, outputAssets }
                files.set('THIRD-PARTY-NOTICES.txt', renderNotices(packages))
                if (process.env.WEMATRIX_LICENSE_AUDIT === '1') {
                    files.set('build-inventory.json', JSON.stringify(evidence, null, 2) + '\n')
                }
                for (const [name, source] of files) {
                    this.emitFile({ type: 'asset', fileName: `${directory}/${name}`, source })
                }
            },
        },
    }
}
