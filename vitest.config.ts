import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig(async (env) =>
    mergeConfig(await viteConfig(env), {
        test: {
            environment: 'jsdom',
            exclude: [...configDefaults.exclude, 'e2e/**', 'scripts/**', 'tests/recovery/**'],
            root: fileURLToPath(new URL('./', import.meta.url)),
        },
    }),
)
