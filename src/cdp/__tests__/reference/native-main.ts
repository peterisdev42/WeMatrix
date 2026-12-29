import { createApp, h } from 'vue'
import 'tdesign-mobile-vue/es/style/index.css'
import '@/styles.css'
import '@/cdp/pages/playground/workflows/reference.css'
import { i18n } from '@/i18n'
import NativeComparison from './NativeComparison.vue'

const root = document.documentElement
root.setAttribute('theme-mode', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
const sample = new URLSearchParams(location.search).get('sample') ?? ''
if (/^r(?:0[1-9]|1[01])$/.test(sample)) {
    createApp(() => h(NativeComparison, { sample })).use(i18n).mount('#app')
}
