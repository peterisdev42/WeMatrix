import type { FormFieldKind, WidgetKind } from '@/cdp'
import { demoCatalog, type FamilyId } from './catalog'

export const demoStates = ['aborted', 'back-guard', 'bounds', 'canceled', 'checked', 'collapsed', 'concealed', 'dark', 'destructive', 'dirty', 'disabled', 'disabled-fields', 'disabled-option', 'drag', 'duplicate-action', 'empty', 'empty-result', 'enabled', 'error', 'error-tone', 'expanded', 'fallback', 'half', 'idle', 'image', 'image-error', 'image-loading', 'invalid', 'invalid-count', 'invalid-size', 'invalid-type', 'keyboard', 'keyboard-focus', 'label-placement', 'light', 'long', 'long-localization', 'max-length', 'maximum', 'milliseconds', 'minimum', 'missing-image', 'multiple', 'narrow-viewport', 'neutral', 'note-placement', 'off', 'on', 'opened', 'ordered', 'partial', 'pending', 'populated', 'preset', 'preview', 'pristine', 'readonly', 'readonly-fields', 'remount', 'remove', 'reset', 'retry', 'reveal-disabled', 'reveal-permitted', 'reveal-prohibited', 'reveal-readonly', 'revealed', 'rollback', 'single', 'skeleton', 'stale', 'step', 'submission-lock', 'success', 'success-tone', 'swipe-cancel', 'swipe-closed', 'swipe-open', 'swipe-switch', 'tag-themes', 'unavailable', 'unchecked', 'warning'] as const
export type DemoState = (typeof demoStates)[number]

interface ControlStates {
    applicable: readonly DemoState[]
    async?: 'binding' | 'adapter'
}

export const widgetStates = {
    readonly: { applicable: ['empty', 'populated', 'long'] },
    'readonly-multiline': { applicable: ['empty', 'populated', 'long'] },
    'readonly-collapse': { applicable: ['enabled', 'disabled', 'empty', 'populated', 'long', 'expanded', 'collapsed'] },
    'copy-text': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    secret: { applicable: ['enabled', 'disabled', 'empty', 'populated', 'concealed', 'revealed', 'remount'] },
    status: { applicable: ['neutral', 'success-tone', 'warning', 'error-tone'] },
    tag: { applicable: ['tag-themes', 'single', 'multiple', 'note-placement', 'label-placement'] },
    avatar: { applicable: ['image', 'missing-image', 'image-loading', 'image-error', 'fallback'] },
    text: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    textarea: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid', 'max-length', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    password: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid', 'idle', 'duplicate-action', 'stale', 'concealed', 'revealed', 'reveal-permitted', 'reveal-prohibited', 'reveal-disabled', 'reveal-readonly'], async: 'binding' },
    number: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid', 'bounds', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    stepper: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'minimum', 'populated', 'maximum', 'step', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    switch: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'on', 'off', 'rollback', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    checkbox: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'checked', 'unchecked', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    'checkbox-group': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'canceled', 'partial', 'disabled-option', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    'radio-group': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'canceled', 'disabled-option', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    segmented: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'disabled-option'] },
    slider: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'minimum', 'maximum', 'step', 'drag'] },
    'range-slider': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'minimum', 'maximum', 'step', 'drag', 'ordered'] },
    rate: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'empty', 'populated', 'half', 'maximum'] },
    'action-sheet': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'disabled-option'] },
    'action-menu': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'opened', 'canceled', 'disabled-option', 'destructive', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    picker: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'disabled-option', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'multiple', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    duration: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'milliseconds', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    cascader: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'disabled-option', 'empty', 'empty-result'] },
    'tree-select': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'disabled-option', 'empty', 'empty-result'] },
    calendar: { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'disabled-option', 'empty', 'bounds'] },
    'date-range': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'disabled-option', 'empty', 'bounds', 'ordered'] },
    'date-picker': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'bounds'] },
    'time-picker': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'bounds'] },
    'datetime-picker': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'bounds'] },
    'color-picker': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'populated', 'opened', 'canceled', 'preset'] },
    'file-picker': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'invalid-type', 'canceled', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    'file-upload': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid-type', 'invalid-size', 'remove', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    'image-upload': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid-type', 'invalid-size', 'invalid-count', 'multiple', 'preview', 'remove', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    'avatar-upload': { applicable: ['enabled', 'disabled', 'readonly', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'empty', 'populated', 'opened', 'canceled', 'invalid-type', 'invalid-size', 'preview', 'remove', 'idle', 'duplicate-action', 'stale'], async: 'binding' },
    navigation: { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'external-link': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    action: { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'confirm-action': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'opened', 'canceled', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'danger-action': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'opened', 'canceled', 'destructive', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    download: { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    share: { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'swipe-navigation': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'swipe-closed', 'swipe-open', 'swipe-cancel', 'swipe-switch', 'disabled-option', 'keyboard', 'canceled', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'swipe-avatar': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'swipe-closed', 'swipe-open', 'swipe-cancel', 'swipe-switch', 'disabled-option', 'keyboard', 'canceled', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'swipe-status': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'swipe-closed', 'swipe-open', 'swipe-cancel', 'swipe-switch', 'disabled-option', 'keyboard', 'canceled', 'neutral', 'success-tone', 'warning', 'error-tone', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'swipe-action': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'swipe-closed', 'swipe-open', 'swipe-cancel', 'swipe-switch', 'disabled-option', 'keyboard', 'canceled', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'form-dialog': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'opened', 'canceled', 'pristine', 'dirty', 'invalid', 'readonly-fields', 'disabled-fields', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'form-page': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'opened', 'canceled', 'pristine', 'dirty', 'invalid', 'readonly-fields', 'disabled-fields', 'back-guard', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
    'swipe-form-page': { applicable: ['enabled', 'disabled', 'unavailable', 'pending', 'success', 'error', 'retry', 'aborted', 'opened', 'canceled', 'pristine', 'dirty', 'invalid', 'readonly-fields', 'disabled-fields', 'swipe-closed', 'swipe-open', 'swipe-cancel', 'swipe-switch', 'disabled-option', 'keyboard', 'back-guard', 'idle', 'duplicate-action', 'stale'], async: 'adapter' },
} as const satisfies Record<WidgetKind, ControlStates>

export const fieldStates = {
    text: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'max-length', 'reset'] },
    textarea: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'max-length', 'reset', 'opened', 'canceled'] },
    password: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'max-length', 'concealed', 'reset', 'revealed', 'reveal-permitted', 'reveal-prohibited', 'reveal-disabled', 'reveal-readonly'] },
    number: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'bounds', 'reset'] },
    stepper: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'minimum', 'maximum', 'step', 'reset'] },
    switch: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'on', 'off', 'reset'] },
    checkbox: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'checked', 'unchecked', 'reset'] },
    'radio-group': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'disabled-option', 'reset'] },
    'checkbox-group': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'partial', 'disabled-option', 'reset'] },
    picker: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'empty', 'multiple', 'disabled-option', 'reset'] },
    cascader: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'empty', 'empty-result', 'disabled-option', 'reset'] },
    'tree-select': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'empty', 'empty-result', 'disabled-option', 'reset'] },
    calendar: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'empty', 'bounds', 'reset'] },
    'date-range': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'empty', 'ordered', 'bounds', 'reset'] },
    'date-picker': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'bounds', 'reset'] },
    'time-picker': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'bounds', 'reset'] },
    'datetime-picker': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'bounds', 'reset'] },
    'color-picker': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'opened', 'canceled', 'populated', 'preset', 'reset'] },
    slider: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'minimum', 'maximum', 'step', 'drag', 'reset'] },
    'range-slider': { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'minimum', 'maximum', 'step', 'drag', 'ordered', 'reset'] },
    rate: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'half', 'maximum', 'reset'] },
    segmented: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'populated', 'disabled-option', 'reset'] },
    upload: { applicable: ['enabled', 'disabled', 'readonly', 'pristine', 'dirty', 'invalid', 'submission-lock', 'empty', 'populated', 'multiple', 'invalid-type', 'invalid-size', 'invalid-count', 'remove', 'reset'] },
    readonly: { applicable: ['populated', 'readonly'] },
} as const satisfies Record<FormFieldKind, ControlStates>

export function widgetStateProfile(kind: WidgetKind): ControlStates {
    return widgetStates[kind]
}

export function familyStateDemos(family: FamilyId) {
    const kinds = demoCatalog.flatMap(({ families }) => [...families]).find(({ id }) => id === family)?.kinds ?? []
    return {
        availability: kinds.filter((kind) => widgetStateProfile(kind).applicable.includes('disabled')),
        persistence: kinds.filter((kind) => widgetStateProfile(kind).async === 'binding'),
        adapter: kinds.filter((kind) => widgetStateProfile(kind).async === 'adapter'),
    }
}

export const stateRequirements = {
    aborted: 'cancellation of an unresolved request',
    'back-guard': 'a page navigation guard for unsaved form changes',
    bounds: 'configured constraints on the selectable input',
    canceled: 'a staged edit or user decision that can be dismissed',
    checked: 'a binary checkbox selection',
    collapsed: 'expandable content with a closed panel',
    concealed: 'a value rendered as a mask',
    dark: 'a dedicated shared theme comparison',
    destructive: 'a command with destructive confirmation',
    dirty: 'a mutable form draft with changes',
    disabled: 'an operable control that can reject input when disabled',
    'disabled-fields': 'a form operation containing disabled fields',
    'disabled-option': 'selectable options with individual availability',
    drag: 'direct dragging of a slider thumb',
    'duplicate-action': 'an unresolved write or command that blocks another invocation',
    empty: 'a meaningful empty value or selection',
    'empty-result': 'an open selector with an empty option source',
    enabled: 'an availability switch between operable and disabled configurations',
    error: 'an observable rejected asynchronous operation',
    'error-tone': 'a status indicator with an error tone',
    expanded: 'expandable content with an open panel',
    fallback: 'an image substitute such as avatar initials',
    half: 'a star rating with half increments',
    idle: 'an asynchronous operation before invocation',
    image: 'an avatar image source',
    'image-error': 'a failed avatar image request with fallback',
    'image-loading': 'an unresolved avatar image request',
    invalid: 'a rejected draft or selection with validation feedback',
    'invalid-count': 'an enforced limit on the number of uploaded files',
    'invalid-size': 'an enforced upload byte limit',
    'invalid-type': 'a file selector with a file-type constraint',
    keyboard: 'the equivalent keyboard route for SwipeCell actions',
    'keyboard-focus': 'a shared focus or overlay navigation contract',
    'label-placement': 'an inline Tag next to the label',
    light: 'a dedicated shared theme comparison',
    long: 'expandable or wrapping content which materially changes with length',
    'long-localization': 'a shared layout stress test for long localized captions',
    'max-length': 'an editable string capped by a character limit',
    maximum: 'an operable upper numerical endpoint',
    milliseconds: 'a duration converted from a unit and amount',
    minimum: 'an operable lower numerical endpoint',
    'missing-image': 'an avatar intentionally configured without an image source',
    multiple: 'a visible variant with multiple files, tags, choices or columns',
    'narrow-viewport': 'a shared layout stress test at a narrow width',
    neutral: 'a status indicator with a neutral tone',
    'note-placement': 'a trailing Tag in the Cell note',
    off: 'a switch that can be turned off',
    on: 'a switch that can be turned on',
    opened: 'an overlay, selector or form entry which opens for editing',
    ordered: 'two ordered endpoints in a range',
    partial: 'a group with some but not all options selected',
    pending: 'observable waiting on an unresolved operation',
    populated: 'a visible nonempty content value or confirmed selection',
    preset: 'a native color palette with preset swatches',
    preview: 'a preview of a staged local image',
    pristine: 'a form draft matching its initial data',
    readonly: 'a displayable value that has a distinct edit lock or read-only mode',
    'readonly-fields': 'a form operation containing read-only fields',
    remount: 'sensitive visibility state that must be cleared when the example remounts',
    remove: 'a removable staged upload',
    reset: 'a form draft restored to its initial data',
    retry: 'a fresh invocation after an operation fails',
    'reveal-disabled': 'password reveal permission that is hidden while the field is disabled',
    'reveal-permitted': 'an explicit opt-in to password reveal',
    'reveal-prohibited': 'a password configured without reveal permission',
    'reveal-readonly': 'password reveal permission that is hidden while the field is read-only',
    revealed: 'a masked value shown after explicit user activation',
    rollback: 'a visible committed value preserved or restored after rejection',
    single: 'a separately observable single-item display variant',
    skeleton: 'a shared remote-data placeholder before rows exist',
    stale: 'an obsolete asynchronous result which must not overwrite current data',
    step: 'discrete numerical movement by a configured increment',
    'submission-lock': 'an unresolved form submit that locks a field in the draft',
    success: 'a resolved operation reflected in the visible result',
    'success-tone': 'a status indicator with a success tone',
    'swipe-cancel': 'a partial swipe that closes without exposing operations',
    'swipe-closed': 'a SwipeCell with hidden actions',
    'swipe-open': 'a swipe gesture exposing the action strip',
    'swipe-switch': 'closing the previous action strip when another row is swiped',
    'tag-themes': 'a semantic native Tag theme',
    unavailable: 'a binding, action or adapter whose availability can be revoked',
    unchecked: 'a binary checkbox with no selection',
    warning: 'a status indicator with a warning tone',
} as const satisfies Record<DemoState, string>

const foundationStates: ReadonlySet<DemoState> = new Set(['dark', 'light', 'narrow-viewport', 'long-localization', 'keyboard-focus', 'skeleton'])
const operationStates: ReadonlySet<DemoState> = new Set(['aborted', 'duplicate-action', 'error', 'idle', 'pending', 'retry', 'rollback', 'stale', 'success'])

export function stateDecisions(profile: ControlStates, subject: string, scope: 'widget' | 'field') {
    const applicable = new Set<DemoState>(profile.applicable)
    if (applicable.size !== profile.applicable.length || profile.applicable.some((state) => !Object.hasOwn(stateRequirements, state))) throw new Error('Invalid or duplicate state in ' + subject)
    return demoStates.map((state) => {
        const requirement = stateRequirements[state]
        if (applicable.has(state)) return { state, applicable: true, expected: requirement } as const
        const reason = foundationStates.has(state) ? `${subject} is exercised through its control behavior. The shared foundation owns ${requirement}.` : scope === 'field' && operationStates.has(state) ? `${subject} changes the local draft. The enclosing Form submits and owns ${requirement}.` : operationStates.has(state) && !profile.async ? `${subject} uses a local value or synchronous interaction in this example and has no asynchronous path for ${requirement}.` : `${subject} does not expose ${requirement} in its production composition.`
        return { state, applicable: false, reason } as const
    })
}
