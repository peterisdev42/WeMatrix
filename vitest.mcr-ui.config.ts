import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig(async (env) =>
    mergeConfig(await viteConfig(env), {
        test: {
            root: fileURLToPath(new URL('./', import.meta.url)),
            environment: 'jsdom',
            allowOnly: false,
            include: ['src/__tests__/mcr-ui/**/*.spec.ts', 'scripts/mcr-ui/**/*.test.mjs'],
            coverage: {
                provider: 'v8',
                include: ['src/mcr-ui/adapter.ts', 'src/mcr-ui/model.ts', 'src/mcr-ui/bindings.ts', 'src/matrix/mcr-state.ts', 'src/matrix/mcr-execution.ts', 'src/matrix/mcr-transaction.ts', 'src/components/mcr/McrSurface.vue', 'src/components/mcr/McrValueEditor.vue', 'src/mcr-ui/ia/surface-controller.ts', 'src/components/SettingsDialog.vue'],
                reportsDirectory: 'artifacts/mcr-ui/coverage',
                reporter: ['text', 'json', 'json-summary', 'html'],
            },
        },
    }),
)
