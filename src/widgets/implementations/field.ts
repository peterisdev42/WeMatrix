import type { Combo } from '../core/contracts'
import type { WidgetConfig } from '../core/registry'

export type FieldProps = {
    config: WidgetConfig
    combo: Combo
    value: unknown
    label: string
    disabled: boolean
    required?: boolean
}
