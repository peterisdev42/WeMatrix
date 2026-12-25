import type { CalendarLimits, Caption, CdpIconName, DateRange, FileLimits, LocalText, NumericLimits, Range, Scalar, TreeOption, Option, Validator, ValueSource, WidgetBinding } from '../core/values'
import type { FormConfig } from '../form/types'
import type { ActionOption, Confirmation, NavigationTarget } from '../runtime/actions'

export type StatusValue = { label: string; tone: 'neutral' | 'success' | 'warning' | 'error' }
export type TagValue = { label: string; theme: 'default' | 'primary' | 'warning' | 'danger' | 'success' }
export type AvatarValue = { src?: string; fallback: string }
export type AvatarBadge = { count: number; maxCount?: number; showZero?: boolean }
export type CollapseValue = { text: string } | { items: readonly { label: string; value: string }[] }

type Value<T> = { binding: WidgetBinding<T> }
type ReadonlyValue<T> = { binding: Omit<WidgetBinding<T>, 'write'> & { write?: never } }
type Editor<T> = {
    title?: LocalText
    description?: LocalText
    placeholder?: LocalText
    maxLength?: number
    validate?: Validator<T>
}
type Edit<T> = Value<T> & { editor?: Editor<T> }
type TextOptions<T> = Value<T> & { title?: LocalText }
type Options<T> = TextOptions<T> & { options: ValueSource<readonly Option[]> }
type Tree = TextOptions<Scalar[]> & { options: ValueSource<readonly TreeOption[]> }
type Time = TextOptions<string> & { start?: string | number; end?: string | number }
type Swipe = { actions: readonly ActionOption[]; equivalent: NavigationTarget }
type AvatarPosition = { avatarPosition?: 'left' | 'right' }
type Navigate = { target: NavigationTarget }
type Action = { actionId: string }
type Form = { form: FormConfig }

interface WidgetOptions {
    readonly: ReadonlyValue<string>
    'readonly-multiline': ReadonlyValue<string>
    'readonly-collapse': ReadonlyValue<CollapseValue> & { defaultExpanded?: boolean }
    'copy-text': ReadonlyValue<string>
    secret: ReadonlyValue<string>
    status: ReadonlyValue<StatusValue> & { badgePlacement?: 'trailing' | 'inline' }
    tag: ReadonlyValue<TagValue | readonly TagValue[]> & { tagPosition?: 'right' | 'label'; placement?: 'trailing' | 'inline' }
    avatar: ReadonlyValue<AvatarValue> & AvatarPosition & { allowPreview?: ValueSource<boolean>; badge?: AvatarBadge & { placement: 'avatar' } }
    text: Edit<string>
    textarea: Edit<string>
    password: Value<string> & { editor?: Editor<string> & { allowReveal?: boolean } }
    number: Edit<number | null> & NumericLimits
    stepper: Value<number> & NumericLimits
    switch: Value<boolean>
    checkbox: Value<boolean>
    'radio-group': Options<Scalar>
    'checkbox-group': Options<Scalar[]>
    'action-sheet': Options<Scalar>
    picker: TextOptions<Scalar[]> & { columns: ValueSource<readonly (readonly Option[])[]> }
    cascader: Tree
    'tree-select': Tree
    segmented: Value<Scalar> & { options: ValueSource<readonly Option[]> }
    slider: Value<number> & NumericLimits
    'range-slider': Value<Range> & NumericLimits
    rate: Value<number> & { count?: number; allowHalf?: boolean }
    'color-picker': TextOptions<string> & { swatchColors?: readonly string[] | null }
    calendar: TextOptions<string> & CalendarLimits
    'date-range': TextOptions<DateRange> & CalendarLimits
    'date-picker': Time
    'time-picker': Time
    'datetime-picker': Time
    duration: TextOptions<number | null> & {
        amounts: readonly number[]
        units: readonly { id: string; label: LocalText; milliseconds: number }[]
    }
    'file-picker': Value<File | null> & Pick<FileLimits, 'accept'>
    'file-upload': TextOptions<File[]> & Omit<FileLimits, 'maxFiles'>
    'image-upload': TextOptions<File[]> & FileLimits
    'avatar-upload': TextOptions<File | null> & Omit<FileLimits, 'maxFiles'> & { avatar: ValueSource<AvatarValue>; allowPreview?: ValueSource<boolean> } & AvatarPosition
    navigation: (Navigate & { accountAvatar?: never }) | { target: { name: 'setting'; params: { category: 'account' } }; accountAvatar: ValueSource<AvatarValue> }
    'external-link': { url: ValueSource<string> }
    action: Action & { actionLabel?: LocalText }
    'action-menu': { actions: readonly ActionOption[] }
    'confirm-action': Action & { confirmation: Confirmation }
    'danger-action': Action & { confirmation: Confirmation }
    download: Action
    share: Action & { unavailableReason: LocalText }
    'swipe-navigation': Navigate & Swipe
    'swipe-avatar': Navigate & Swipe & { avatar: ValueSource<AvatarValue> } & AvatarPosition
    'swipe-status': ReadonlyValue<StatusValue> & Swipe
    'swipe-action': Action & Swipe & { actionLabel?: LocalText }
    'form-dialog': Form
    'form-page': Form & Navigate
    'swipe-form-page': Form & Navigate & Swipe
}

export type WidgetKind = keyof WidgetOptions

type WidgetCommon<K extends WidgetKind> = Caption & {
    id: string
    kind: K
    description?: LocalText
    icon?: CdpIconName
    visible?: ValueSource<boolean>
    disabled?: ValueSource<boolean>
    disabledReason?: LocalText
}

export type WidgetConfig<K extends WidgetKind = WidgetKind> = {
    [Kind in K]: WidgetCommon<Kind> & WidgetOptions[Kind]
}[K]
