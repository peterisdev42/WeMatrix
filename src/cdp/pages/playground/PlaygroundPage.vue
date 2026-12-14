<template>
    <CdpPage :key="current.fullPath + ':' + generation" :config="config" :adapters="adapters" />
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { CdpPage, type PageAdapters } from '@/cdp'
import { t } from '@/i18n'
import { useNavigation } from '@/router/navigation'
import { delay, playgroundLocation, playgroundPage } from './fixtures'

const current = useRoute()
const navigation = useNavigation()
const generation = ref(0)
const refresh = ref(0)
const language = ref<'en' | 'zh'>('en')
const activity = ref('No action yet')
const root = document.documentElement
const originalTheme = root.getAttribute('theme-mode')
const originalColorScheme = root.style.colorScheme
const previewTheme = ref<'light' | 'dark'>(originalTheme === 'dark' ? 'dark' : 'light')
let themeChanged = false
function setPreviewTheme(theme: 'light' | 'dark') {
    previewTheme.value = theme
    themeChanged = true
    root.setAttribute('theme-mode', theme)
    root.style.colorScheme = theme
}
onUnmounted(() => {
    if (!themeChanged || root.getAttribute('theme-mode') !== previewTheme.value) return
    if (originalTheme) root.setAttribute('theme-mode', originalTheme)
    else root.removeAttribute('theme-mode')
    root.style.colorScheme = originalColorScheme
})
const section = computed(() => (typeof current.query.section === 'string' ? current.query.section : ''))
const scenario = computed(() => (typeof current.query.scenario === 'string' ? current.query.scenario : ''))
const config = computed(() =>
    playgroundPage(section.value, scenario.value, reset, activity, refresh, language, {
        read: () => previewTheme.value,
        write: (theme) => {
            if (theme !== 'light' && theme !== 'dark') return { ok: false, error: 'Unknown preview theme' }
            setPreviewTheme(theme)
            return { ok: true }
        },
    }),
)
function reset() {
    generation.value++
    refresh.value = 0
    activity.value = 'No action yet'
}
const adapters: PageAdapters = {
    navigation: {
        navigate: async (target) => {
            if (typeof target !== 'string' && target.name === 'widget-gallery') {
                if (target.query?.section === 'navigation-error') throw new Error('Example navigation failed')
                if (target.query?.section === 'navigation-pending') await delay(900)
            }
            await navigation.router.push(target)
        },
        back: (fallback) => navigation.backTo(fallback ?? playgroundLocation()),
    },
    translate: (key) => t(key),
    browser: {
        copy: async (text) => {
            if (text === 'Copy failure example') throw new Error('Example copy failed')
            if (text === 'Slow copy example') await delay(900)
            activity.value = 'Text copied'
        },
        open: async (url) => {
            if (url.pathname === '/error') throw new Error('Example link failed')
            if (url.pathname === '/pending') await delay(900)
            activity.value = 'External link selected'
        },
        canShare: () => true,
    },
}
</script>
