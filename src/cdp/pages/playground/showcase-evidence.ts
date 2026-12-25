import type { FormFieldKind, WidgetKind } from '@/cdp'
import type { DemoState } from './state-catalog'

const browser = 'e2e/cdp-playground.spec.ts'
const component = 'src/cdp/__tests__/control-showcases.spec.ts'

interface Proof {
    scenario: string
    assertion: { file: string; title: string }
    states: readonly DemoState[]
}

const proof = (scenario: string, title: string, states: readonly DemoState[], file = browser): Proof => ({ scenario, assertion: { file, title }, states })
const toggle = 'shows six native Switch groups and preserves independent values across pending, failure and reset'
const form = 'submits and validates isolated FormField drafts and restores them on reset'
const retry = 'keeps a failed production Dialog draft for retry and aborts a pending write on route change'
const swipe = 'uses native SwipeCell gesture and keyboard actions on a single control page'

const picker = 'uses native single and multicolumn pickers and three time modes'
const keyboard = 'uses native Calendar and group options with the keyboard and restores row focus on dismiss'
const checkbox = 'W15 switches the native Checkbox by its description and preserves the subject label'
const slider = 'P08 keeps the whole Slider track independent of summary width in Widget and Form Cards'
const geometry = 'shows native color presets and aligned Cell controls with slash dates and numeric slider values'

export const widgetShowcaseProofs: Partial<Record<WidgetKind, readonly Proof[]>> = {
    switch: [proof('switch-default', toggle, ['enabled', 'on', 'off', 'reset']), proof('switch-disabled', toggle, ['disabled']), proof('switch-readonly', toggle, ['readonly']), proof('switch-pending', toggle, ['pending']), proof('switch-pending', 'cancels both unresolved Switch writes when the showcase resets', ['aborted'], component), proof('switch-retry', toggle, ['error', 'rollback', 'retry', 'success'])],
    text: [proof('text-default', 'uses a native Input Dialog and only saves a confirmed draft', ['enabled', 'populated', 'canceled']), proof('text-retry', retry, ['opened', 'pending', 'error', 'retry', 'success', 'rollback']), proof('text-retry', 'aborts a pending showcase write when its lifetime ends and leaves the sibling untouched', ['aborted', 'stale'], component)],
    secret: [proof('secret-concealed', 'hides a revealed demo secret after remounting its fixture', ['concealed', 'revealed', 'remount'])],
    'swipe-navigation': [proof('swipe-navigation-default', swipe, ['swipe-closed', 'swipe-open', 'keyboard']), proof('swipe-navigation-disabled', swipe, ['disabled-option'])],
    picker: [proof('picker-default', picker, ['opened', 'canceled']), proof('picker-multiple', picker, ['multiple'])],
    calendar: [proof('calendar-default', keyboard, ['opened', 'populated'])],
    checkbox: [proof('checkbox-description', checkbox, ['checked', 'unchecked']), proof('checkbox-disabled', checkbox, ['disabled']), proof('checkbox-readonly', checkbox, ['readonly'])],
    slider: [proof('slider-default', slider, ['minimum', 'maximum'])],
    'checkbox-group': [proof('checkbox-group-empty', keyboard, ['empty', 'canceled'])],
    'date-picker': [proof('date-picker-default', picker, ['opened']), proof('date-picker-default', geometry, ['populated'])],
    'time-picker': [proof('time-picker-default', picker, ['opened'])],
    'datetime-picker': [proof('datetime-picker-default', picker, ['opened'])],
    'color-picker': [proof('color-picker-presets', geometry, ['preset', 'opened'])],
    textarea: [proof('textarea-limit', 'shows the configured textarea counter and previews the first nonempty line while preserving the full draft', ['max-length', 'opened', 'populated'])],
    'file-upload': [proof('file-upload-default', 'stages an Upload file locally and commits only after confirmation', ['empty', 'opened', 'populated'])],
    'image-upload': [proof('image-upload-default', 'previews a chosen image with ImageViewer and revokes its local URL on cancel', ['preview', 'opened', 'canceled'])],
    'external-link': [proof('external-link-default', 'keeps external-link demo requests within the safe local mock and captures its result', ['enabled', 'success']), proof('external-link-failure', 'keeps external-link demo requests within the safe local mock and captures its result', ['error'])],
    avatar: [proof('avatar-image', 'centers native Avatars in leading and trailing Cell positions', ['image']), proof('avatar-fallback', 'centers native Avatars in leading and trailing Cell positions', ['fallback'])],
    tag: [proof('tag-trailing', 'wraps multiple native Tags in note and label positions', ['note-placement', 'single']), proof('tag-inline', 'wraps multiple native Tags in note and label positions', ['label-placement', 'multiple'])],
}

export const fieldShowcaseProofs: Partial<Record<FormFieldKind, readonly Proof[]>> = {
    slider: [proof('field-slider-default', slider, ['minimum', 'maximum', 'dirty'])],
    text: [proof('field-text-default', form, ['enabled', 'pristine', 'dirty', 'populated', 'reset', 'success']), proof('field-text-validation', form, ['invalid', 'empty']), proof('field-text-disabled', form, ['disabled']), proof('field-text-readonly', form, ['readonly'])],
}
