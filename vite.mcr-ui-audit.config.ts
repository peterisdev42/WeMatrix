import { writeFileSync } from 'node:fs'
import { defineConfig, loadConfigFromFile, mergeConfig, type Plugin } from 'vite'

export default defineConfig(async (env) => {
    const base = await loadConfigFromFile(env, 'vite.config.ts')
    if (!base || env.command !== 'build' || !process.env.MCR_UI_MODULE_GRAPH) throw new Error('Missing production build graph destination')
    return mergeConfig(base.config, {
        plugins: [
            {
                name: 'mcr-ui-production-module-audit',
                generateBundle(_options, bundle) {
                    const included = new Set(Object.values(bundle).flatMap((item) => (item.type === 'chunk' ? Object.keys(item.modules) : [])))
                    const graph = [...this.getModuleIds()].map((id) => {
                        const info = this.getModuleInfo(id)
                        return { id, importedIds: info?.importedIds ?? [], dynamicallyImportedIds: info?.dynamicallyImportedIds ?? [], isIncluded: included.has(id) }
                    })
                    writeFileSync(process.env.MCR_UI_MODULE_GRAPH!, JSON.stringify(graph, null, 2))
                },
            } satisfies Plugin,
        ],
    })
})
