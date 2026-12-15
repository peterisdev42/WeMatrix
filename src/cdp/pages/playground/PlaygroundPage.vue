<template>
    <CdpPage :key="example.key" :config="config" :adapters="adapters" />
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
const entry = navigation.getEntryState()
const scrollKey = 'cdp:' + current.fullPath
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
const routeSection = computed(() => (typeof current.query.section === 'string' ? current.query.section : ''))
const navbarPreview = ref(false)
const section = computed(() => (navbarPreview.value ? 'navbar' : routeSection.value))
const navbarScenario = ref<string>()
const scenario = computed(() => navbarScenario.value ?? (typeof current.query.scenario === 'string' ? current.query.scenario : ''))
const example = computed(() => ({ key: current.fullPath + ':' + generation.value, section: section.value, scenario: scenario.value }))
const config = computed(() =>
    playgroundPage(
        example.value.section,
        example.value.scenario,
        reset,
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
}
const adapters: PageAdapters = {
    navigation: {
        navigate: async (target) => {
            if (typeof target !== 'string' && target.name === 'widget-gallery') {
                if (target.query?.section === 'navigation-error') throw new Error(translatePlayground('Example navigation failed'))
                if (target.query?.section === 'navigation-pending') await delay(900)
                if (target.query?.section === 'navbar') {
                    navbarPreview.value = routeSection.value !== 'navbar'
                    navbarScenario.value = typeof target.query.scenario === 'string' ? target.query.scenario : ''
                    return
                }
                if (target.query?.section === 'list') {
                    await navigation.router.push(target)
                    return
                }
            }
            await navigation.router.replace(target)
        },
        back: async (fallback) => {
            if (section.value === 'navbar' && scenario.value) {
                navbarScenario.value = ''
                return
            }
            if (navbarPreview.value) {
                navbarPreview.value = false
                navbarScenario.value = undefined
                return
            }
            if (section.value === 'list') {
                navigation.backToParent(scenario.value ? playgroundLocation('list') : playgroundLocation())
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
    scroll: {
        read: () => Number(entry?.get(scrollKey)) || 0,
        write: (_id, offset) => {
            entry?.set(scrollKey, offset)
        },
    },
    browser: {
        copy: async (text) => {
            if (text === translatePlayground('Copy failure example')) throw new Error(translatePlayground('Example copy failed'))
            if (text === translatePlayground('Slow copy example')) await delay(900)
        },
        open: async (url) => {
            if (url.pathname === '/error') throw new Error(translatePlayground('Example link failed'))
            if (url.pathname === '/pending') await delay(900)
        },
        canShare: () => true,
    },
}
</script>
