<template>
    <CdpPage v-if="workflow" :config="workflowConfig" :adapters="adapters">
        <template #workflow>
            <component :is="workflow.view" :key="canonical.scenario" />
        </template>
    </CdpPage>
    <CdpPage v-else-if="memberStatus" v-model:search-query="memberQuery" :config="memberConfig" :adapters="memberAdapters" />
    <CdpPage v-else ref="cdp" :config="config" :adapters="adapters" />
</template>

<script setup lang="ts">
import { computed, provide, ref, shallowRef, useTemplateRef, watch, watchPostEffect, onUnmounted } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { catalogExpansion, CdpPage, type PageAdapters, type PageConfig, type WidgetBinding, type WidgetConfig } from '@/cdp'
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

const props = defineProps<{ route: RouteLocationNormalizedLoaded }>()
const navigation = useNavigation()
const swipeStateKey = 'cdp:swipe-disabled-command'
const entry = navigation.getEntryState()
const savedValuesKey = 'cdp:committed-values'
const savedValues = shallowRef(new Map((entry?.get(savedValuesKey) as Map<string, unknown> | undefined) ?? []))

function restoreBinding<T>(binding: WidgetBinding<T>, id: string): WidgetBinding<T> {
    if (!binding.write) return binding
    const write = binding.write
    return {
        ...binding,
        read: () => savedValues.value.has(id) ? savedValues.value.get(id) as T : binding.read(),
        async write(value, signal) {
            const result = await write(value, signal)
            if (result.ok && !signal.aborted) {
                savedValues.value = new Map(savedValues.value).set(id, value)
                entry?.set(savedValuesKey, savedValues.value)
            }
            return result
        },
    }
}

function restoreCommitted(page: PageConfig) {
    if (section.value !== 'control') return page
    return {
        ...page,
        blocks: page.blocks.map((block) => {
            if (block.kind !== 'group' && block.kind !== 'static') return block
            return { ...block, widgets: block.widgets.map((widget): WidgetConfig => {
                if (!('binding' in widget) || widget.kind === 'password' || !widget.binding.write) return widget
                return { ...widget, binding: restoreBinding(widget.binding as WidgetBinding<unknown>, widget.id) } as WidgetConfig
            }) }
        }),
    }
}
const disabledCommand = ref(props.route.query.section === 'control-actions' && (props.route.query.disabledCommand === 'yes' || entry?.get(swipeStateKey) === true))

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
    entry?.delete(savedValuesKey)
    savedValues.value = new Map()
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
const routeSection = computed(() => queryValue(props.route.query.section))
const routeExample = computed(() => queryValue(props.route.query.control) || queryValue(props.route.query.scenario))
const canonical = computed(() => canonicalPlaygroundRoute(routeSection.value, routeExample.value, { choose: queryValue(props.route.query.choose), edit: queryValue(props.route.query.edit) }))
const workflow = computed(() => canonical.value.section === 'workflow' ? findWorkflow(canonical.value.scenario) : undefined)
watch(
    () => props.route.fullPath,
    () => {
        if (props.route.name !== 'widget-gallery') return
        const group = legacyDirectoryGroup(routeSection.value, routeExample.value)
        if (group) expand(group, true)
        const { section, scenario } = canonical.value
        if (section === 'control-actions' && props.route.query.disabledCommand === 'yes') {
            disabledCommand.value = true
            navigation.getEntryState()?.set(swipeStateKey, true)
        }
        const target = playgroundLocation(section, scenario)
        if (workflow.value) Object.assign(target.query, workflowChildQuery(workflow.value, props.route.query))
        if (navigation.router.resolve(target).fullPath !== props.route.fullPath) void navigation.router.replace(target)
    },
    { immediate: true },
)
watch(
    () => [canonical.value.section, canonical.value.scenario],
    ([section, example], [previousSection, previousExample]) => {
        if (section === previousSection && example === previousExample) return
        clearMockState()
    },
)
const section = computed(() => canonical.value.section)
provide(catalogExpansion, {
    enabled: () => !section.value,
    expanded: (id) => expanded.value.has(id),
    change: expand,
})
const scenario = computed(() => canonical.value.scenario)
const example = computed(() => ({ section: section.value, scenario: scenario.value }))
const config = computed(() =>
    restoreCommitted(playgroundPage(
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
            disabledCommand: disabledCommand.value,
            origin: window.location.origin,
            navigate: (target) => adapters.navigation.navigate(target),
        },
    )),
)
const workflowConfig = computed(() => ({ id: canonical.value.scenario, navbar: { title: () => translatePlayground(workflow.value?.title ?? 'CDP Playground') }, blocks: [] }))
const memberStatus = computed(() => section.value === 'control' && scenario.value === 'segmented')
const memberView = ref<string | number>((entry?.get('cdp:member-view') as string | undefined) ?? 'available')
const memberQueries = ref<Record<string, string>>((entry?.get('cdp:member-queries') as Record<string, string> | undefined) ?? {})
const memberQuery = computed({
    get: () => memberQueries.value[memberView.value] ?? '',
    set: (query: string) => { memberQueries.value[memberView.value] = query },
})
const memberOptions = computed(() => [
    { label: translatePlayground('Available'), value: 'available' },
    { label: translatePlayground('Away'), value: 'away' },
    { label: translatePlayground('Restricted'), value: 'restricted' },
])
const memberConfig = computed<PageConfig>(() => ({
    ...memberListPage(memberView.value, translatePlayground),
    segmented: {
        label: () => translatePlayground('Member status'),
        options: () => memberOptions.value,
        read: () => memberView.value,
        change: (value) => { memberView.value = value },
    },
}))
watch(memberView, (view) => entry?.set('cdp:member-view', view))
watch(memberQueries, (queries) => entry?.set('cdp:member-queries', { ...queries }), { deep: true })
const page = useTemplateRef('cdp')
watchPostEffect(() => {
    if (example.value.section !== 'control' || example.value.scenario !== 'switch') return
    const root: unknown = page.value?.$el
    if (!(root instanceof HTMLElement)) return
    for (const control of root.querySelectorAll<HTMLElement>('[data-cdp-block="switch-pending"] [role="switch"]')) control.click()
})
function reset() {
    page.value?.resetSearch()
    clearMockState()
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
            await navigation.router.push(target)
        },
        back: async (fallback) => {
            if (section.value) {
                const parent = parentPlaygroundRoute(section.value, scenario.value)
                if (!parent.section) {
                    const id = memberStatus.value ? 'direct-controls' : section.value === 'control' ? directoryCategories.find(({ kinds }) => kinds.some((kind) => kind === scenario.value))?.id : section.value === 'control-form' ? 'forms' : 'shared'
                    if (id) expand(id, true)
                }
                navigation.backTo(playgroundLocation(parent.section, parent.scenario))
            } else {
                navigation.backTo(fallback ?? { name: 'setting', params: { category: 'debug' } })
            }
        },
    },
    translate: (key) => t(key),
    scroll: (() => {
        const key = 'cdp:scroll'
        return {
            read: () => Number(entry?.get(key)) || 0,
            write: (_id, offset) => {
                entry?.set(key, offset)
            },
        }
    })(),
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
