<template>
    <CdpPage :key="workflow ? scenario : example.key" :config="config" :adapters="adapters">
        <template v-if="workflow" #workflow><component :is="workflow" /></template>
    </CdpPage>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { CdpPage, type PageAdapters } from '@/cdp'
import { locale, setLocale, t } from '@/i18n'
import { useNavigation } from '@/router/navigation'
import { playgroundLocation, playgroundPage } from './fixtures'
import { canonicalPlaygroundRoute, parentPlaygroundRoute } from './routes'
import { createStateSession } from '../../pages/playground/state-session'
import '../../pages/playground/workflows/reference.css'
import { readPreviewTheme, setPreviewTheme } from '../../pages/playground/theme-preview'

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
const previewTheme = ref(readPreviewTheme())
const lifetime = shallowRef(new AbortController())
const stateSession = computed(() => createStateSession(lifetime.value.signal, translatePlayground))
const shareSupported = ref(true)
const capturedLink = ref('')
onUnmounted(() => lifetime.value.abort())

function clearMockState() {
    lifetime.value.abort()
    lifetime.value = new AbortController()
    capturedLink.value = ''
    shareSupported.value = true
}

function queryValue(value: unknown) {
    return typeof value === 'string' ? value : ''
}
const routeSection = computed(() => queryValue(current.query.section))
const routeScenario = computed(() => queryValue(current.query.scenario))
const canonical = computed(() => canonicalPlaygroundRoute(routeSection.value, routeScenario.value))
watch(
    canonical,
    ({ section, scenario }, previous) => {
        if (previous && (previous.section !== section || previous.scenario !== scenario)) clearMockState()
        if (current.name === 'widget-gallery' && (section !== routeSection.value || scenario !== routeScenario.value)) {
            void navigation.router.replace(playgroundLocation(section, scenario))
        }
    },
    { immediate: true },
)
const navbarPreview = ref(false)
const section = computed(() => (navbarPreview.value ? 'navbar' : canonical.value.section))
const navbarScenario = ref<string>()
const scenario = computed(() => navbarScenario.value ?? canonical.value.scenario)
const example = computed(() => ({ key: current.fullPath + ':' + generation.value, section: section.value, scenario: scenario.value }))
const regressionWorkflows = {
    'registration-details': defineAsyncComponent(() => import('../../pages/playground/workflows/InputSample.vue')),
    'create-room': defineAsyncComponent(() => import('../../pages/playground/workflows/FormSample.vue')),
}
const workflow = computed(() => section.value === 'workflow' ? regressionWorkflows[scenario.value as keyof typeof regressionWorkflows] : undefined)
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
                setPreviewTheme(navigation.router, theme)
                previewTheme.value = theme
                return { ok: true }
            },
        },
        translatePlayground,
        {
            lifetime: lifetime.value.signal,
            session: stateSession.value,
            shareCapability: {
                read: () => shareSupported.value,
                write: (value) => {
                    shareSupported.value = value
                    return { ok: true }
                },
            },
            externalLink: {
                href: (failure) => new URL('/__cdp-regression?section=family&scenario=external-link' + (failure ? '#mock-rejected' : '#mock-captured'), window.location.origin).href,
                read: () => capturedLink.value,
            },
        },
    ),
)
function reset() {
    clearMockState()
    generation.value++
    refresh.value = 0
}
async function waitForMockAdapter() {
    const session = stateSession.value
    if (!session.controlled.value) return
    const result = await session.wait()
    if (!result.ok) throw new Error(result.error)
    session.submitted.value++
}

const adapters: PageAdapters = {
    navigation: {
        navigate: async (target) => {
            if (typeof target !== 'string' && target.name === 'widget-gallery') {
                if (target.query?.section === 'navbar') {
                    navbarPreview.value = routeSection.value !== 'navbar'
                    navbarScenario.value = typeof target.query.scenario === 'string' ? target.query.scenario : ''
                    return
                }
                if (target.query?.section === 'workflow' || target.query?.section === 'list' || (target.query?.section === 'form' && scenario.value === 'field-catalog')) {
                    await navigation.router.push(target)
                    return
                }
            }
            if (section.value === 'family' && scenario.value === 'navigation' && typeof target !== 'string' && target.query?.section === 'navigation-result') await waitForMockAdapter()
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
            } else if (section.value) {
                const parent = parentPlaygroundRoute(section.value, scenario.value)
                await navigation.router.replace(playgroundLocation(parent.section, parent.scenario))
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
        copy: waitForMockAdapter,
        open: async (url) => {
            await waitForMockAdapter()
            if (url.hash === '#mock-rejected') throw new Error(translatePlayground('Example link failed'))
            capturedLink.value = url.hash ? translatePlayground('Example link captured') : url.href
        },
        canShare: () => shareSupported.value,
    },
}
</script>
