import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import appConfig from './vite.config.ts'

const baseline = '1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3'
const gallery = fileURLToPath(new URL('./src/pages/WidgetGalleryPage.vue', import.meta.url))
const router = fileURLToPath(new URL('./src/router/index.ts', import.meta.url))
const fixturePath = 'virtual:wematrix-legacy-widget-gallery.vue'

function legacyWidgetFixture(): Plugin {
    return {
        name: 'wematrix-legacy-widget-browser-fixture',
        apply: 'serve',
        enforce: 'pre',
        resolveId(id) {
            if (id === fixturePath) return gallery
        },
        load(id) {
            if (id === gallery) return execFileSync('git', ['show', `${baseline}:src/pages/WidgetGalleryPage.vue`], { encoding: 'utf8' })
        },
        transform(code, id) {
            if (id !== router) return
            const expected = "import('@/cdp/pages/playground/PlaygroundPage.vue')"
            if (!code.includes(expected)) throw new Error('Legacy Widget regression route no longer matches the production route')
            return code.replace(expected, `import('${fixturePath}')`)
        },
    }
}

export default defineConfig(async (env) => {
    const config = await appConfig(env)
    return { ...config, plugins: [legacyWidgetFixture(), ...(config.plugins ?? [])] }
})
