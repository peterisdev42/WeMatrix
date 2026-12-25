<template>
    <CdpPage v-if="workflow" :config="workflowConfig" :adapters="adapters">
        <template #workflow>
            <component :is="workflow.view" :key="canonical.scenario" />
        </template>
    </CdpPage>
    <CdpPage v-else-if="memberStatus" v-model:search-query="memberQuery" :config="memberConfig" :adapters="memberAdapters">
        <template #leading>
            <CdpSegmentedBar v-model="memberView" :label="translatePlayground('Member status')" :options="memberOptions" />
        </template>
    </CdpPage>
    <CdpPage v-else ref="cdp" :key="example.key" :config="config" :adapters="adapters" />
</template>

<script setup lang="ts">
import { computed, provide, ref, shallowRef, useTemplateRef, watch, watchPostEffect, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { catalogExpansion, CdpPage, CdpSegmentedBar, type PageAdapters } from '@/cdp'
import { locale, setLocale, t } from '@/i18n'
import { showToast } from '@/feedback'
import { useNavigation } from '@/router/navigation'
import { memberListPage } from './member-list'
import { playgroundPage } from './fixtures'
import { rejectedClipboardSample } from './control-showcases'
import { canonicalPlaygroundRoute, directoryCategories, legacyDirectoryGroup, parentPlaygroundRoute, playgroundLocation } from './catalog'
import { createStateSession } from './state-session'
import { findWorkflow, workflowChildQuery } from './workflow-catalog'
import './workflows/reference.css'
import { readPreviewTheme, setPreviewTheme } from './theme-preview'

const current = useRoute()
const navigation = useNavigation()
const swipeStateKey = 'cdp:swipe-disabled-command'
const entry = navigation.getEntryState()
const disabledCommand = current.query.section === 'control-actions' && entry?.get(swipeStateKey) === true
entry?.delete(swipeStateKey)
const identity = computed(() => current.fullPath)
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
onUnmounted(() => lifetime.value.abort())

function clearMockState() {
    lifetime.value.abort()
    lifetime.value = new AbortController()
    refresh.value = 0
}

function queryValue(value: unknown) {
    return typeof value === 'string' ? value : ''
}
const directoryStateKey = 'wematrix.cdp.directory'
const initialDirectoryGroups = sessionStorage.getItem(directoryStateKey)?.split(',') ?? [directoryCategories[0]?.id ?? 'information']
const expanded = shallowRef(new Set(initialDirectoryGroups))
function expand(id: string, open: boolean) {
    const next = new Set(expanded.value)
    if (open) next.add(id)
    else next.delete(id)
    expanded.value = next
    sessionStorage.setItem(directoryStateKey, [...next].join(','))
}
const routeSection = computed(() => queryValue(current.query.section))
const routeExample = computed(() => queryValue(current.query.control) || queryValue(current.query.scenario))
const canonical = computed(() => canonicalPlaygroundRoute(routeSection.value, routeExample.value))
const workflow = computed(() => canonical.value.section === 'workflow' ? findWorkflow(canonical.value.scenario) : undefined)
watch(
    () => current.fullPath,
    () => {
        if (current.name !== 'widget-gallery') return
        const group = legacyDirectoryGroup(routeSection.value, routeExample.value)
        if (group) expand(group, true)
        const { section, scenario } = canonical.value
        const target = playgroundLocation(section, scenario)
        if (workflow.value) Object.assign(target.query, workflowChildQuery(workflow.value, current.query))
        if (navigation.router.resolve(target).fullPath !== current.fullPath) void navigation.router.replace(target)
    },
    { immediate: true },
)
watch(
    () => [canonical.value.section, canonical.value.scenario],
    ([section, example], [previousSection, previousExample]) => {
        if (section === previousSection && example === previousExample) return
        clearMockState()
        navbarPreview.value = false
        navbarScenario.value = undefined
    },
)
const navbarPreview = ref(false)
const section = computed(() => (navbarPreview.value ? 'navbar' : canonical.value.section))
const navbarScenario = ref<string>()
provide(catalogExpansion, {
    enabled: () => !section.value,
    expanded: (id) => expanded.value.has(id),
    change: expand,
})
const scenario = computed(() => navbarScenario.value ?? canonical.value.scenario)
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
                setPreviewTheme(navigation.router, theme)
                previewTheme.value = theme
                return { ok: true }
            },
        },
        translatePlayground,
        {
            lifetime: lifetime.value.signal,
            session: stateSession.value,
            disabledCommand,
            origin: window.location.origin,
            navigate: (target) => adapters.navigation.navigate(target),
        },
    ),
)
const workflowConfig = computed(() => ({ id: canonical.value.scenario, navbar: { title: () => translatePlayground(workflow.value?.title ?? 'CDP Playground') }, blocks: [] }))
const memberStatus = computed(() => section.value === 'control' && scenario.value === 'segmented')
const memberView = ref<string | number>('available')
const memberQueries = ref<Record<string, string>>({})
const memberQuery = computed({
    get: () => memberQueries.value[memberView.value] ?? '',
    set: (query: string) => { memberQueries.value[memberView.value] = query },
})
const memberOptions = computed(() => [
    { label: translatePlayground('Available'), value: 'available' },
    { label: translatePlayground('Away'), value: 'away' },
    { label: translatePlayground('Restricted'), value: 'restricted' },
])
const memberConfig = computed(() => memberListPage(memberView.value, translatePlayground))
watch(memberStatus, () => {
    memberView.value = 'available'
    memberQueries.value = {}
})
const page = useTemplateRef('cdp')
watchPostEffect(() => {
    if (example.value.section !== 'control' || example.value.scenario !== 'switch') return
    const root: unknown = page.value?.$el
    if (!(root instanceof HTMLElement)) return
    for (const control of root.querySelectorAll<HTMLElement>('[data-cdp-block="switch-pending"] [role="switch"]')) control.click()
})
function reset() {
    clearMockState()
    generation.value++
}
const adapters: PageAdapters = {
    cardSpacing: 'native',
    swipeKeyboard: 'inline',
    navigation: {
        canNavigate: (target) => {
            try {
                return navigation.router.resolve(target).matched.length > 0
            } catch {
                return false
            }
        },
        navigate: async (target) => {
            if (typeof target !== 'string' && target.name === 'widget-gallery') {
                if (target.query?.section === 'navbar' && target.query.scenario) {
                    navbarPreview.value = routeSection.value !== 'navbar'
                    navbarScenario.value = typeof target.query.scenario === 'string' ? target.query.scenario : ''
                    return
                }
                if (target.query?.section === 'control-actions') {
                    // Carry the originating row's availability to its keyboard action page.
                    // The public URL identifies the control and can be opened independently.
                    const entry = navigation.getEntryState()
                    entry?.set(swipeStateKey, target.query.disabledCommand === 'yes')
                    const failure = await navigation.router.replace(playgroundLocation('control-actions', queryValue(target.query.control)))
                    if (failure) entry?.delete(swipeStateKey)
                    return
                }
                if ((target.query?.section === 'list' || target.query?.section === 'workflow') && target.query.scenario) {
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
            if (section.value === 'list' && scenario.value) {
                navigation.backToParent(playgroundLocation('list'))
            } else if (section.value) {
                const parent = parentPlaygroundRoute(section.value, scenario.value)
                if (!parent.section) {
                    const id = section.value === 'control' ? directoryCategories.find(({ kinds }) => kinds.some((kind) => kind === scenario.value))?.id : section.value === 'field' ? 'fields' : 'shared'
                    if (id) expand(id, true)
                }
                await navigation.router.replace(playgroundLocation(parent.section, parent.scenario))
            } else {
                navigation.backTo(fallback ?? { name: 'setting', params: { category: 'debug' } })
            }
        },
    },
    translate: (key) => t(key),
    get scroll(): NonNullable<PageAdapters['scroll']> {
        const key = 'cdp:' + (canonical.value.section ? identity.value : '/setting/debug/widgets')
        const entry = navigation.getEntryState()
        return {
            read: () => Number(entry?.get(key)) || 0,
            write: (_id, offset) => {
                entry?.set(key, offset)
            },
        }
    },
    browser: {
        copy: async (value) => {
            if (value === rejectedClipboardSample) throw new Error(translatePlayground('Example copy failed'))
        },
        open: async (url) => {
            if (url.hash === '#mock-rejected') throw new Error(translatePlayground('Example link failed'))
            showToast(translatePlayground('Example link captured'), 'success', 1400)
        },
        canShare: () => true,
    },
}
const memberAdapters: PageAdapters = {
    cardSpacing: adapters.cardSpacing,
    navigation: adapters.navigation,
    browser: adapters.browser,
    get scroll() { return adapters.scroll },
    translate: (key) => t(key),
    remoteEmptyMessage: (query) => query.trim() ? t('cdp.noMatchingResults') : translatePlayground('No members'),
}
</script>
