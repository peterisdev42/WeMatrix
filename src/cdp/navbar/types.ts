import type { CdpIconName, LocalText, ValueSource } from '../core/values'
import type { NavigationTarget } from '../runtime/actions'

interface NavbarAction {
    actionId: string
    disabled?: ValueSource<boolean>
    pending?: ValueSource<boolean>
}

export interface NavbarConfig {
    title: LocalText
    titleMaxLength?: number
    back?: false | { fallback?: NavigationTarget }
    right?: NavbarAction & ({ kind: 'text'; label: LocalText } | { kind: 'icon'; icon: CdpIconName; ariaLabel: LocalText })
}
