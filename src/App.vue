<template>
    <t-config-provider :global-config="tdesignLocale">
        <div class="app-window" :class="{ 'keyboard-open': viewport?.keyboardOpen }" :style="viewportStyle">
            <RouterView v-slot="{ Component, route }">
                <Transition :name="route.meta.transition || 'page-instant'" :css="route.meta.transition === 'page-forward' || route.meta.transition === 'page-back'" @before-leave="disableOutgoingPage" @leave-cancelled="enablePage">
                    <component :is="Component" :key="pageKey(route)" />
                </Transition>
            </RouterView>
        </div>
    </t-config-provider>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, watchEffect } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { useMatrixStore } from '@/stores/matrix'
import { locale } from '@/i18n'
import enUS from 'tdesign-mobile-vue/es/locale/en_US'
import zhCN from 'tdesign-mobile-vue/es/locale/zh_CN'

const matrix = useMatrixStore()
const tdesignLocale = computed(() => (locale.value === 'en-US' ? enUS : zhCN))
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
const installedDisplay = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)')
const systemDark = shallowRef(systemTheme.matches)
const viewport = shallowRef<{ height: number; top: number; bottom: number; keyboardOpen: boolean }>()
const viewportStyle = computed(
    () =>
        viewport.value && {
            height: `${viewport.value.height}px`,
            top: `${viewport.value.top}px`,
        },
)

watchEffect(() => {
    const dark = matrix.theme === 'dark' || (matrix.theme === 'system' && systemDark.value)
    const mode = dark ? 'dark' : 'light'
    document.documentElement.setAttribute('theme-mode', mode)
    document.documentElement.style.colorScheme = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--td-bg-color-page').trim())
})

watchEffect(() => {
    const frame = viewport.value
    const style = document.documentElement.style
    style.setProperty('--app-viewport-height', frame ? `${frame.height}px` : '')
    style.setProperty('--app-viewport-bottom', frame ? `${frame.bottom}px` : '')
    style.setProperty('--app-popup-safe-bottom', frame?.keyboardOpen ? '0px' : '')
})

function pageKey(route: RouteLocationNormalizedLoaded) {
    // Query-only child views (including overlays) stay inside the same draft.
    if (route.name === 'widget-gallery') return route.query.section === 'workflow' ? route.path + ':' + String(route.query.scenario) : route.path + ':' + route.meta.historyEntryId
    return `${route.meta.historyEntryId}:${route.fullPath}`
}

function disableOutgoingPage(element: Element) {
    element.setAttribute('inert', '')
    element.setAttribute('aria-hidden', 'true')
}

function enablePage(element: Element) {
    element.removeAttribute('inert')
    element.removeAttribute('aria-hidden')
}

function updateTheme() {
    systemDark.value = systemTheme.matches
}

function updateViewport() {
    const visual = window.visualViewport
    if (!visual || visual.scale !== 1 || visual.height <= 0) return
    const field = document.activeElement
    const isEditing = field instanceof HTMLElement && (field.matches('textarea, input:not([type="button"], [type="submit"], [type="checkbox"], [type="radio"])') || field.isContentEditable)
    const keyboardOpen = isEditing && window.innerHeight - visual.height > 60
    const installed = installedDisplay.matches || ('standalone' in navigator && navigator.standalone === true)
    // Installed apps use the CSS viewport when there is no software keyboard.
    if (installed && !keyboardOpen) {
        viewport.value = undefined
        return
    }

    viewport.value = {
        height: visual.height,
        top: Math.max(0, visual.offsetTop),
        bottom: Math.max(0, window.innerHeight - visual.height - Math.max(0, visual.offsetTop)),
        keyboardOpen,
    }
}

updateViewport()

onMounted(() => {
    systemTheme.addEventListener('change', updateTheme)
    installedDisplay.addEventListener('change', updateViewport)
    window.visualViewport?.addEventListener('resize', updateViewport)
    window.visualViewport?.addEventListener('scroll', updateViewport)
    window.addEventListener('resize', updateViewport)
    document.addEventListener('focusin', updateViewport)
    document.addEventListener('focusout', updateViewport)
    updateViewport()
})

onUnmounted(() => {
    for (const property of ['--app-viewport-height', '--app-viewport-bottom', '--app-popup-safe-bottom']) {
        document.documentElement.style.removeProperty(property)
    }
    systemTheme.removeEventListener('change', updateTheme)
    installedDisplay.removeEventListener('change', updateViewport)
    window.visualViewport?.removeEventListener('resize', updateViewport)
    window.visualViewport?.removeEventListener('scroll', updateViewport)
    window.removeEventListener('resize', updateViewport)
    document.removeEventListener('focusin', updateViewport)
    document.removeEventListener('focusout', updateViewport)
})
</script>
