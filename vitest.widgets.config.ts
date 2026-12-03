import { defineConfig, mergeConfig } from 'vitest/config'
import appConfig from './vitest.config.ts'

export default defineConfig(async (env) =>
    mergeConfig(await appConfig(env), {
        test: {
            include: ['src/widgets/**/*.spec.ts'],
            coverage: {
                provider: 'v8',
                exclude: ['**/*.spec.ts', '**/widget-types.ts'],
                include: ['src/widgets/core/**/*.ts', 'src/widgets/components/EditorHost.vue'],
                reporter: ['text', 'json-summary'],
                reportsDirectory: (process.env.WIDGET_EVIDENCE_DIR ?? 'artifacts/widgets/unit') + '/coverage',
                thresholds: { lines: 90, statements: 90, functions: 90, branches: 85 },
            },
        },
    }),
)
