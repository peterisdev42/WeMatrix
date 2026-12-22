import { inject, provide, shallowRef } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'

const openIdKey: InjectionKey<ShallowRef<symbol | undefined>> = Symbol('CDP open swipe row')

export function provideSwipeGroup() {
    const active = shallowRef<symbol>()
    provide(openIdKey, active)
    return active
}

export function useSwipeGroup() {
    const id = inject(openIdKey)
    if (!id) throw new Error('CDP SwipeCell must be hosted in a CDP List')
    return id
}
