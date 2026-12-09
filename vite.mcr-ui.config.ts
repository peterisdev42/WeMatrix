import { defineConfig, loadConfigFromFile, mergeConfig } from 'vite'

export default defineConfig(async (env) => {
    const base = await loadConfigFromFile(env, 'vite.config.ts')
    if (!base || env.command !== 'serve') throw new Error('The MCR browser fixture is available only on the local dev server')
    return mergeConfig(base.config, {
        server: { hmr: false, watch: null },
        plugins: [
            {
                name: 'mcr-ui-browser-fixture',
                enforce: 'pre',
                transform(code: string, id: string) {
                    if (id.endsWith('/src/main.ts')) return code + '\nexport { navigation as testNavigation }'
                    if (id.endsWith('/src/matrix/mock-service.ts')) {
                        return 'import { watchWire, trackIntent, trackApproval, seedMemberCoverage } from "/scripts/mcr-ui/browser-wire.ts";\n' + code.replace('setupFixture?.(fixture)', 'setupFixture?.(fixture); seedMemberCoverage(fixture)').replace('if (observeWire) observeWire(structuredClone({ sync: fixture.sync, directory: fixture.directory }))', 'if (observeWire) observeWire(structuredClone({ sync: fixture.sync, directory: fixture.directory })); watchWire(structuredClone({ sync: fixture.sync, directory: fixture.directory }))').replace('commitMcr: mcr.commitMcr,', 'commitMcr(intent, token, signal) { trackIntent(intent); return mcr.commitMcr(intent, token, signal) },').replace('confirmMcr: mcr.confirmMcr,', 'confirmMcr(intent) { trackApproval(); return mcr.confirmMcr(intent) },')
                    }
                    if (!id.endsWith('/src/mcr-ui/model.ts')) return
                    return 'import { testRegistry } from "/scripts/mcr-ui/browser-registry.ts";\n' + code.replace('productionRegistry = createPilotRegistry()', 'productionRegistry = testRegistry(createPilotRegistry())')
                },
            },
        ],
    })
})
