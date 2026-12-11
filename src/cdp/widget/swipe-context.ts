import { inject, provide, shallowRef } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'

const openIdKey: InjectionKey<ShallowRef<string | undefined>> = Symbol('CDP open swipe row')

export function provideSwipeGroup() {
    provide(openIdKey, shallowRef<string>())
}

export function useSwipeGroup() {
    const id = inject(openIdKey)
    if (!id) throw new Error('CDP SwipeCell must be hosted in a CDP List')
    return id
}
