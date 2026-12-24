import { computed, nextTick, onScopeDispose, ref, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter, type RouteLocationNormalized } from 'vue-router'

import { useNavigation } from '@/router/navigation'
import { trapTab } from '@/cdp'
export { activate } from '@/cdp'

export function useWorkflowBack() {
    const navigation = useNavigation()
    return () => navigation.backToParent({ name: 'widget-gallery' })
}

export function useLayer(blocked = () => false, fallbackFocus?: () => HTMLElement | null) {
    const route = useRoute()
    const navigation = useNavigation()
    const router = navigation.router
    const initialLayer = route.query.layer
    if (initialLayer) void router.replace({ query: { ...route.query, layer: undefined } })
    const layer = computed(() => (typeof route.query.layer === 'string' ? route.query.layer : ''))
    let opener: HTMLElement | undefined
    let opening = false
    let closing = false

    async function open(name: string, trigger?: EventTarget | null) {
        if (layer.value || opening) return
        opening = true
        opener = trigger instanceof HTMLElement ? trigger : undefined
        try {
            await router.push({ query: { ...route.query, layer: name } })
        } finally {
            opening = false
        }
    }

    function close(force = false) {
        if (!layer.value || closing || (!force && blocked())) return
        closing = true
        navigation.backToParent({ query: { ...route.query, layer: undefined } })
    }

    onBeforeRouteUpdate((to, from) => {
        if (from.query.layer && !to.query.layer && !closing && blocked()) {
            closing = false
            return false
        }
    })

    watch(layer, async (current, previous) => {
        if (!current && previous) {
            closing = false
            await nextTick()
            const target = opener?.isConnected && !opener.matches(':disabled') && !opener.closest('[inert]') ? opener : fallbackFocus?.()
            target?.focus({ preventScroll: true })
        }
    })

    function keyboard(event: KeyboardEvent) {
        if (!layer.value || event.defaultPrevented || event.isComposing) return
        if (event.key === 'Escape') {
            event.preventDefault()
            close()
        }
        const surfaces = Array.from(document.querySelectorAll('.reference-layer')).filter((element) => element.checkVisibility())
        trapTab(event, surfaces.at(-1) ?? null)
    }
    document.addEventListener('keydown', keyboard)
    onScopeDispose(() => document.removeEventListener('keydown', keyboard))
    return { layer, open, close }
}

export function useDraftLeave(dirty: () => boolean, busy: () => boolean, exitsEditor?: (to: RouteLocationNormalized, from: RouteLocationNormalized) => boolean) {
    const router = useRouter()
    const asking = ref(false)
    let accepted = false
    let destination = ''
    let trigger: HTMLElement | undefined
    watch(asking, async (visible) => {
        if (visible || accepted) return
        await nextTick()
        trigger?.focus({ preventScroll: true })
    })

    function allow(to: RouteLocationNormalized) {
        if (accepted) {
            accepted = false
            return true
        }
        if (busy()) return false
        if (!dirty()) return true
        destination = to.fullPath
        if (!asking.value && document.activeElement instanceof HTMLElement) trigger = document.activeElement
        asking.value = true
        return false
    }
    onBeforeRouteLeave(allow)
    onBeforeRouteUpdate((to, from) => {
        if (to.query.scenario !== from.query.scenario || to.query.section !== from.query.section) return allow(to)
    })
    if (exitsEditor) {
        onBeforeRouteUpdate((to, from) => (exitsEditor(to, from) ? allow(to) : true))
    }
    function discard() {
        asking.value = false
        accepted = true
        if (router.options.history.state.back === destination) router.back()
        else void router.replace(destination)
    }
    return { asking, discard }
}
