import { inject, type InjectionKey } from 'vue'
import type { AppNavigation } from './index'

export const navigationKey: InjectionKey<AppNavigation> = Symbol('navigation')

export function useNavigation() {
    const navigation = inject(navigationKey)
    if (!navigation) throw new Error('WeMatrix navigation is not available')
    return navigation
}
