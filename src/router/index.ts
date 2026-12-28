import type { Pinia } from 'pinia'
import { createRouter, createWebHistory, type RouterHistory, type RouteLocationRaw } from 'vue-router'
import { useMatrixStore, type HomeTab } from '@/stores/matrix'
import LoginPage from '@/pages/LoginPage.vue'
import HomePage from '@/pages/HomePage.vue'
import RoomPage from '@/pages/RoomPage.vue'
import SettingsPage from '@/pages/SettingsPage.vue'
import SettingsRoute from '@/pages/SettingsRoute.vue'
import DetailsPage from '@/pages/DetailsPage.vue'

type TransitionName = 'page-forward' | 'page-back' | 'page-instant'
type HistoryEntry = { path: string; id: string; state: Map<string, unknown> }

declare module 'vue-router' {
    interface RouteMeta {
        transition?: TransitionName
        historyEntryId?: string
    }
}

const homeTabs = ['message', 'space', 'discover', 'me'] as const
const entryKey = 'wematrixEntry'
const resetKey = 'wematrixReset'

export function createAppRouter(pinia: Pinia, history: RouterHistory = createWebHistory(import.meta.env.BASE_URL)) {
    let sequence = 0
    const appId = Math.random().toString(36).slice(2)
    const nextId = () => `${appId}-${++sequence}`
    let entries: HistoryEntry[] = []
    let cursor = -1
    let operation: 'push' | 'replace' | 'reset' | 'pop' = 'reset'
    let delta = 0

    const push = history.push.bind(history)
    const replace = history.replace.bind(history)
    history.push = (to, data) => {
        operation = 'push'
        push(to, { ...data, [entryKey]: nextId() })
    }
    history.replace = (to, data) => {
        const reset = Boolean(data?.[resetKey]) || cursor === -1
        const state = { ...data }
        delete state[resetKey]
        operation = reset ? 'reset' : 'replace'
        replace(to, { ...state, [entryKey]: reset ? nextId() : (history.state[entryKey] ?? nextId()) })
    }
    history.listen((_to, _from, info) => {
        operation = 'pop'
        delta = info.delta
    })

    const router = createRouter({
        history,
        routes: [{ path: '/', redirect: { name: 'message' } }, { path: '/login', name: 'login', component: LoginPage }, ...homeTabs.map((tab) => ({ path: `/${tab}`, name: tab, component: HomePage, props: { tab } })), { path: '/create/room', name: 'create-room', component: SettingsPage, props: { category: 'room', creating: true } }, { path: '/create/space', name: 'create-space', component: SettingsPage, props: { category: 'space', creating: true } }, { path: '/create/:kind(room|space)/members/:member', name: 'create-member', component: SettingsPage, props: (route) => ({ category: route.params.kind, creating: true, section: 'members', member: route.params.member }) }, { path: '/create/:kind(room|space)/:section', name: 'create-section', component: SettingsPage, props: (route) => ({ category: route.params.kind, creating: true, section: route.params.section }) }, { path: '/setting/:kind(room|space)/members/:member', name: 'setting-member', component: SettingsPage, props: (route) => ({ category: route.params.kind, section: 'members', member: route.params.member, id: typeof route.query.id === 'string' ? route.query.id : undefined }) }, { path: '/setting/:kind(room|space)/:section', name: 'setting-section', component: SettingsPage, props: (route) => ({ category: route.params.kind, section: route.params.section, id: typeof route.query.id === 'string' ? route.query.id : undefined }) }, { path: '/room/:roomId', name: 'room', component: RoomPage, props: true }, { path: '/discover/:roomId', name: 'public-room', component: DetailsPage, props: (route) => ({ kind: 'room', id: route.params.roomId }) }, { path: '/user/:userId', name: 'user', component: DetailsPage, props: (route) => ({ kind: 'user', id: route.params.userId }) }, { path: '/setting/debug/widgets', name: 'widget-gallery', component: () => import('@/cdp/pages/playground/PlaygroundPage.vue'), props: (route) => ({ route }) }, { path: '/setting/:category?', name: 'setting', component: SettingsRoute, props: (route) => ({ category: route.params.category, id: typeof route.query.id === 'string' ? route.query.id : undefined, eventId: typeof route.query.event === 'string' ? route.query.event : undefined }) }, { path: '/:pathMatch(.*)*', redirect: { name: 'message' } }],
    })

    router.beforeEach((to) => {
        const signedIn = Boolean(useMatrixStore(pinia).session)
        if (!signedIn && to.name !== 'login') return { name: 'login', replace: true, state: { [resetKey]: true } }
        if (signedIn && to.name === 'login') return { name: 'message', replace: true, state: { [resetKey]: true } }
    })

    router.afterEach((to, _from, failure) => {
        if (failure) return
        const stateId = history.state[entryKey]
        const id = typeof stateId === 'string' ? stateId : nextId()
        const newEntry = (): HistoryEntry => ({ id, path: to.fullPath, state: new Map() })
        let name: TransitionName = 'page-instant'
        if (operation === 'reset' || cursor < 0) {
            entries = [newEntry()]
            cursor = 0
        } else if (operation === 'push') {
            entries = [...entries.slice(0, cursor + 1), newEntry()]
            cursor++
            name = 'page-forward'
        } else if (operation === 'pop') {
            if (delta) name = delta < 0 ? 'page-back' : 'page-forward'
            const position = entries.findIndex((entry) => entry.id === id)
            if (position >= 0) cursor = position
            else {
                entries = [newEntry()]
                cursor = 0
            }
        } else {
            const previous = entries[cursor]
            entries[cursor] = previous?.id === id ? { ...previous, path: to.fullPath } : newEntry()
        }
        to.meta.transition = name
        to.meta.historyEntryId = id
    })

    function backTo(fallback: HomeTab | RouteLocationRaw) {
        if (cursor > 0) router.back()
        else void router.replace(typeof fallback === 'string' ? { name: fallback } : fallback)
    }

    function backToParent(target: RouteLocationRaw) {
        if (cursor > 0 && entries[cursor - 1]?.path === router.resolve(target).fullPath) router.back()
        else void router.replace(target)
    }

    function replaceRoot(name: 'login' | 'message') {
        return router.replace({ name, state: { [resetKey]: true } })
    }

    return { router, backTo, backToParent, replaceRoot, getEntryState: () => entries[cursor]?.state }
}

export type AppNavigation = ReturnType<typeof createAppRouter>

export function roomLocation(id: string): RouteLocationRaw {
    return { name: 'room', params: { roomId: id } }
}
