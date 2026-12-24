import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { TDesignResolver } from '@tdesign-vue-next/auto-import-resolver'

import { VitePWA } from 'vite-plugin-pwa'
import { licensingPlugin } from './scripts/licensing-vite.mts'

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => ({
    optimizeDeps: mode === 'cdp-test' ? { entries: ['index.html'] } : undefined,
    plugins: [
        vue(),
        await licensingPlugin(mode),
        process.env.WEMATRIX_DEVTOOLS === '1' && vueDevTools(),
        AutoImport({
            dts: 'node_modules/.tmp/auto-imports.d.ts',
            resolvers: [
                TDesignResolver({
                    library: 'mobile-vue',
                }),
            ],
        }),
        Components({
            resolvers: [
                TDesignResolver({
                    library: 'mobile-vue',
                }),
            ],
        }),
        VitePWA({
            // The static manifest linked by index.html is the sole app manifest.
            manifest: false,
            registerType: 'autoUpdate',
            workbox: {
                globPatterns: ['**/*.{js,css,html}', 'licensing/**/{LICENSE,*.txt,*.md}'],
                navigateFallbackDenylist: [/\/licensing\//],
                sourcemap: process.env.WEMATRIX_LICENSE_AUDIT === '1',
            },
        }),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
}))
