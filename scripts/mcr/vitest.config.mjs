import { defineConfig } from 'vitest/config'
import { coverageFiles, coverageThresholds } from './evidence.mjs'

export default defineConfig({
    test: {
        environment: 'node',
        include: ['scripts/mcr/tests/**/*.test.mjs'],
        testTimeout: 30_000,
        coverage: {
            provider: 'v8',
            include: coverageFiles,
            reportsDirectory: 'artifacts/mcr/coverage',
            reporter: ['text', 'json', 'json-summary', 'html'],
            thresholds: coverageThresholds,
        },
    },
})
