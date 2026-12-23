import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
    plugins: [vue()],
    cacheDir: 'node_modules/.vite-cdp-reference',
    optimizeDeps: { entries: ['cdp-reference/index.html'] },
    server: {
        host: '127.0.0.1',
        port: 5186,
        strictPort: true,
        watch: { ignored: ['**/artifacts/**', '**/docs/cdp/reference-implementation/evidence/**'] },
    },
})
