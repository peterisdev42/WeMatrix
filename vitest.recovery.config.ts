import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        include: ['tests/recovery/*.unit.spec.ts', 'tests/recovery/*.integration.spec.ts'],
        environment: 'node',
        setupFiles: ['tests/recovery/no-console.ts'],
        allowOnly: false,
        coverage: {
            provider: 'v8',
            include: ['src/services/recovery/**/*.ts'],
            reporter: ['text', 'json-summary'],
            reportsDirectory: 'coverage/recovery',
            thresholds: { lines: 95, statements: 95, functions: 95, branches: 90 },
        },
    },
})
