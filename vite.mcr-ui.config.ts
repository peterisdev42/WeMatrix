import { defineConfig, loadConfigFromFile, mergeConfig } from 'vite'

export default defineConfig(async (env) => {
    const base = await loadConfigFromFile(env, 'vite.config.ts')
    if (!base || env.command !== 'serve') throw new Error('The MCR browser fixture is available only on the local dev server')
    return mergeConfig(base.config, {
        plugins: [
            {
                name: 'mcr-ui-browser-fixture',
                transform(code: string, id: string) {
                    if (!id.endsWith('/src/mcr-ui/model.ts')) return
                    return 'import { testRegistry } from "/scripts/mcr-ui/browser-registry.ts";\n' + code.replace('productionRegistry = createPilotRegistry()', 'productionRegistry = testRegistry(createPilotRegistry())')
                },
            },
        ],
    })
})
