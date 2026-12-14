<template>
    <CdpPage :key="current.fullPath + ':' + generation" :config="config" :adapters="adapters" />
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { CdpPage, isWidgetKind, widgetRegistry, type PageAdapters } from '@/cdp'
import { locale, setLocale, t } from '@/i18n'
import { useNavigation } from '@/router/navigation'
import { delay, playgroundLocation, playgroundPage } from './fixtures'

const current = useRoute()
const navigation = useNavigation()
const generation = ref(0)
const refresh = ref(0)
const language = computed<'en' | 'zh'>({
    get: () => (locale.value === 'en-US' ? 'en' : 'zh'),
    set: (value) => setLocale(value === 'en' ? 'en-US' : 'zh-CN'),
})
function translatePlayground(text: string) {
    const key =
        'playground.' +
        text
            .toLowerCase()
            .replace(/[^a-z0-9㐀-鿿]+/gu, '-')
            .replace(/^-|-$/gu, '')
    if (locale.value === 'en-US') return text
    return t(key, text)
}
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
const navbarScenario = ref<string>()
const scenario = computed(() => navbarScenario.value ?? (typeof current.query.scenario === 'string' ? current.query.scenario : ''))
const config = computed(() =>
    playgroundPage(
        section.value,
        scenario.value,
        reset,
        activity,
        refresh,
        language,
        {
            read: () => previewTheme.value,
            write: (theme) => {
                if (theme !== 'light' && theme !== 'dark') return { ok: false, error: translatePlayground('Unknown preview theme') }
                setPreviewTheme(theme)
                return { ok: true }
            },
        },
        translatePlayground,
    ),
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
                if (target.query?.section === 'navigation-error') throw new Error(translatePlayground('Example navigation failed'))
                if (target.query?.section === 'navigation-pending') await delay(900)
                if (section.value === 'navbar' && target.query?.section === 'navbar' && typeof target.query.scenario === 'string') {
                    navbarScenario.value = target.query.scenario
                    return
                }
            }
            await navigation.router.replace(target)
        },
        back: async (fallback) => {
            if (navbarScenario.value) {
                navbarScenario.value = undefined
                return
            }
            if (section.value === 'navbar' && scenario.value) {
                await navigation.router.replace(playgroundLocation('navbar'))
            } else if (section.value === 'widget' && isWidgetKind(scenario.value)) {
                await navigation.router.replace(playgroundLocation(widgetRegistry[scenario.value].group))
            } else if (['information', 'input-selection', 'file-action-form'].includes(section.value)) {
                await navigation.router.replace(playgroundLocation('widgets'))
            } else if (section.value) {
                await navigation.router.replace(playgroundLocation())
            } else {
                navigation.backTo(fallback ?? { name: 'setting', params: { category: 'debug' } })
            }
        },
    },
    translate: (key) => t(key),
    browser: {
        copy: async (text) => {
            if (text === translatePlayground('Copy failure example')) throw new Error(translatePlayground('Example copy failed'))
            if (text === translatePlayground('Slow copy example')) await delay(900)
            activity.value = 'Text copied'
        },
        open: async (url) => {
            if (url.pathname === '/error') throw new Error(translatePlayground('Example link failed'))
            if (url.pathname === '/pending') await delay(900)
            activity.value = 'External link selected'
        },
        canShare: () => true,
    },
}
</script>
