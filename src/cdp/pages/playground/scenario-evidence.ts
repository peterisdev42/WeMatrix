export const browserFile = 'e2e/cdp-playground.spec.ts'
export const actionsFile = 'src/cdp/__tests__/matrix-actions.spec.ts'
export const editorsFile = 'src/cdp/__tests__/editor-interactions.spec.ts'

export const scenarioBrowserCases = {
    'read-only/text-layout': 'changes the real read-only Cell, multiline description and Collapse content from the family controller',
    'read-only/collapse-content': 'changes the real read-only Cell, multiline description and Collapse content from the family controller',
    'copy-text/copy-value': 'preserves the empty copy row and only runs the adapter for actual content',
    'secret/secret-visibility': 'shows the secret action only for values that can be revealed',
    'status/status-tones': 'changes and resets the registered Status and Tag content from their family controls',
    'tag/tag-placement': 'wraps multiple native Tags in note and label positions',
    'avatar/avatar-placement': 'shows native Avatar loading for a real image request and configured fallbacks on missing and broken sources',
    'input/text-input': 'demonstrates Input cancel, invalid numbers and shared write failure with preserved drafts',
    'input/number-input': 'demonstrates Input cancel, invalid numbers and shared write failure with preserved drafts',
    'textarea/textarea-sheet': 'opens the Textarea sheet at three quarters height and drags it to full height before saving',
    'stepper/stepper-bounds': 'operates the registered Stepper, Slider and Rate between their real native bounds',
    'switch/switch-values': 'compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged',
    'checkbox/single-checkbox': 'compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged',
    'checkbox/checkbox-group': 'selects an empty radio value and a partial checkbox group while rejecting their disabled options',
    'radio/radio-options': 'selects an empty radio value and a partial checkbox group while rejecting their disabled options',
    'slider/single-slider': 'commits each native Slider and both RangeSlider handles once per release',
    'slider/range-slider': 'commits each native Slider and both RangeSlider handles once per release',
    'slider/step-slider': 'commits each native Slider and both RangeSlider handles once per release',
    'slider/disabled-slider': 'commits each native Slider and both RangeSlider handles once per release',
    'rate/rating-modes': 'compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged',
    'action-sheet/sheet-selection': 'distinguishes ActionSheet selection from a command, and mock share from unavailable share',
    'action-sheet/sheet-command': 'distinguishes ActionSheet selection from a command, and mock share from unavailable share',
    'picker/picker-columns': 'uses native single and multicolumn pickers and three time modes',
    'picker/duration-units': 'commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes',
    'cascader/cascader-path': 'opens genuinely empty Cascader and TreeSelect option sources and leaves no committed path',
    'tree-select/tree-path': 'rejects disabled native wheel and tree options without replacing the committed selection',
    'calendar/calendar-modes': 'demonstrates approved unselected Calendars before confirming valid native days',
    'datetime-picker/datetime-modes': 'uses native single and multicolumn pickers and three time modes',
    'color-picker/color-modes': 'shows native color presets and aligned Cell controls with slash dates and numeric slider values',
    'file-picker/local-file': 'commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes',
    'upload/file-upload': 'stages an Upload file locally and commits only after confirmation',
    'upload/image-upload': 'previews a chosen image with ImageViewer and revokes its local URL on cancel',
    'upload/avatar-upload': 'commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes',
    'navigation/local-navigation': 'displays real waiting, failed, and successful operations with explicit mock release',
    'external-link/mock-link': 'keeps external-link demo requests within the safe local mock and captures its result',
    'share/share-mode': 'distinguishes ActionSheet selection from a command, and mock share from unavailable share',
    'swipe-cell/swipe-combinations': 'presents all four SwipeCell tones and opens equivalent keyboard actions for every registered swipe row',
    'swipe-cell/swipe-option-availability': 'opens registered SwipeCell actions with touch and closes a canceled gesture',
    'form-entry/form-entries': 'keeps native form cards when entering through a Cell or SwipeCell',
    'form/fields-input': 'operates grouped Input and File FormItems and retains the read-only composition',
    'form/fields-direct': 'edits native boolean and choice FormItems and enforces disabled choices',
    'form/fields-selectors': 'operates each native selector from its FormItem before saving the standalone draft',
    'form/fields-file': 'operates grouped Input and File FormItems and retains the read-only composition',
    'list/search': 'CDP-SEARCH-01 uses native Search outside Cells and Forms with pageable, abortable results',
    'form/password-permission': 'CDP-FORM-PASSWORD verifies opt-in reveal, lockout, and draft reset',
    'input/password-permission': 'CDP-PASSWORD-01 exposes keyboard reveal only with permission and preserves the draft',
}

export const scenarioActionCases = {
    'action/run-action': ['action'],
    'confirm-action/confirm-operations': ['confirm-action', 'danger-action'],
    'download/mock-download': ['download'],
}

export const scenarioEditorCases = [
    ['segmented/segments', 'skips disabled Segmented choices and only saves available choices from keyboard or click'],
    ['tree-select/tree-path', 'confirms an intermediate TreeSelect path without changing it on cancel'],
    ['cascader/cascader-path', 'commits the selected Cascader leaf as its full path'],
] as const

export const scenarioActionTitle = 'blocks repeats for %s while pending, then reports failure and recovers'

import type { FormFieldKind, WidgetKind } from '@/cdp'
import type { DemoState } from './state-catalog'

type Assertion = { file: string; title: string; parameter?: string }
type StateProof = {
    states: readonly DemoState[]
    scenario: string
    assertion: Assertion
}

const browser = (scenario: string, title: string, ...states: DemoState[]): StateProof => ({ states, scenario, assertion: { file: browserFile, title } })
const primary = (scenario: keyof typeof scenarioBrowserCases, ...states: DemoState[]): StateProof => browser(scenario, scenarioBrowserCases[scenario], ...states)
const unit = (scenario: string, file: string, title: string, ...states: DemoState[]): StateProof => ({ states, scenario, assertion: { file: 'src/cdp/__tests__/' + file, title } })
const parameters = (scenario: string, file: string, title: string, ...states: DemoState[]): StateProof => {
    const proof = unit(scenario, file, title, ...states)
    return { ...proof, assertion: { ...proof.assertion, parameter: '$kind' } }
}

const switchOperation = 'drives Switch pending, duplicate blocking, rollback and retry from its own family'
const swipe = 'opens registered SwipeCell actions with touch and closes a canceled gesture'
const swipeKeyboard = 'presents all four SwipeCell tones and opens equivalent keyboard actions for every registered swipe row'
const sharedSwipe = [browser('swipe-cell/swipe-combinations', swipe, 'swipe-open', 'swipe-closed', 'swipe-cancel', 'disabled-option'), browser('swipe-cell/swipe-combinations', swipeKeyboard, 'keyboard')]
const readonlyContent = 'changes the real read-only Cell, multiline description and Collapse content from the family controller'
const calendarCancel = 'cancels unfinished Calendar selections, preserves no date and presents native disabled days'
const passwordStates = ['concealed', 'revealed', 'reveal-permitted', 'reveal-prohibited', 'reveal-disabled', 'reveal-readonly'] as const

export const widgetProofs: Partial<Record<WidgetKind, readonly StateProof[]>> = {
    readonly: [browser('read-only/text-layout', readonlyContent, 'empty', 'populated', 'long')],
    'readonly-multiline': [browser('read-only/text-layout', readonlyContent, 'empty', 'populated', 'long')],
    'readonly-collapse': [browser('read-only/collapse-content', readonlyContent, 'empty', 'populated', 'long', 'collapsed', 'expanded')],
    'copy-text': [primary('copy-text/copy-value', 'empty', 'populated', 'success')],
    secret: [primary('secret/secret-visibility', 'empty', 'revealed', 'concealed', 'disabled'), browser('secret/secret-visibility', 'hides a revealed demo secret after remounting its fixture', 'remount')],
    status: [primary('status/status-tones', 'neutral', 'success-tone', 'warning', 'error-tone')],
    tag: [primary('tag/tag-placement', 'multiple', 'note-placement', 'label-placement'), browser('tag/tag-placement', 'changes and resets the registered Status and Tag content from their family controls', 'single', 'tag-themes')],
    avatar: [primary('avatar/avatar-placement', 'image', 'image-loading', 'missing-image', 'image-error', 'fallback')],
    text: [browser('input/text-input', 'uses a native Input Dialog and only saves a confirmed draft', 'opened', 'populated', 'canceled')],
    textarea: [primary('textarea/textarea-sheet', 'opened', 'populated'), browser('textarea/textarea-sheet', 'shows the configured textarea counter and saves only the first line to the Cell preview', 'max-length')],
    password: [primary('input/password-permission', ...passwordStates, 'disabled', 'readonly', 'opened', 'canceled', 'populated')],
    number: [primary('input/number-input', 'bounds', 'invalid', 'opened')],
    stepper: [primary('stepper/stepper-bounds', 'minimum', 'maximum', 'step', 'populated')],
    switch: [primary('switch/switch-values', 'on', 'off', 'disabled'), browser('switch/state-operations', switchOperation, 'readonly', 'pending', 'error', 'retry', 'success', 'rollback', 'duplicate-action')],
    checkbox: [primary('checkbox/single-checkbox', 'checked', 'unchecked')],
    'radio-group': [primary('radio/radio-options', 'empty', 'populated', 'disabled-option')],
    'checkbox-group': [primary('checkbox/checkbox-group', 'disabled-option', 'partial'), browser('checkbox/checkbox-group', 'uses native Calendar and group options with the keyboard and restores row focus on dismiss', 'empty', 'canceled')],
    slider: [primary('slider/single-slider', 'drag'), primary('slider/step-slider', 'step'), primary('slider/disabled-slider', 'disabled'), browser('slider/single-slider', 'operates the registered Stepper, Slider and Rate between their real native bounds', 'minimum', 'maximum')],
    'range-slider': [primary('slider/range-slider', 'drag'), browser('slider/range-slider', 'operates the registered Stepper, Slider and Rate between their real native bounds', 'minimum', 'maximum', 'step')],
    rate: [primary('rate/rating-modes', 'half', 'populated'), browser('rate/rating-modes', 'operates the registered Stepper, Slider and Rate between their real native bounds', 'empty', 'maximum')],
    'action-sheet': [primary('action-sheet/sheet-selection', 'opened', 'canceled', 'populated')],
    'action-menu': [primary('action-sheet/sheet-command', 'opened', 'canceled', 'success')],
    picker: [primary('picker/picker-columns', 'opened', 'multiple'), browser('picker/picker-columns', 'rejects disabled native wheel and tree options without replacing the committed selection', 'disabled-option')],
    duration: [primary('picker/duration-units', 'opened', 'milliseconds', 'populated')],
    cascader: [primary('cascader/cascader-path', 'empty-result', 'canceled', 'opened')],
    'tree-select': [browser('tree-select/tree-path', scenarioBrowserCases['cascader/cascader-path'], 'empty-result', 'canceled', 'opened')],
    calendar: [primary('calendar/calendar-modes', 'empty', 'populated', 'opened'), browser('calendar/calendar-modes', calendarCancel, 'canceled', 'bounds', 'disabled-option')],
    'date-range': [primary('calendar/calendar-modes', 'empty', 'populated', 'opened', 'ordered'), browser('calendar/calendar-modes', calendarCancel, 'canceled', 'bounds', 'disabled-option')],
    'date-picker': [primary('datetime-picker/datetime-modes', 'opened', 'populated')],
    'time-picker': [primary('datetime-picker/datetime-modes', 'opened', 'populated'), browser('datetime-picker/datetime-modes', 'observes range Calendar constraints and time-only natural bounds on the native pickers', 'bounds')],
    'datetime-picker': [primary('datetime-picker/datetime-modes', 'opened', 'populated')],
    'color-picker': [primary('color-picker/color-modes', 'opened', 'preset')],
    'file-picker': [primary('file-picker/local-file', 'empty', 'populated', 'invalid-type', 'canceled')],
    'file-upload': [primary('upload/file-upload', 'opened', 'populated'), browser('upload/state-operations', 'rejects typed Upload selection, then shows actual pending failure and successful retry', 'pending', 'error', 'retry', 'success', 'invalid-type')],
    'image-upload': [primary('upload/image-upload', 'opened', 'preview', 'canceled'), browser('upload/image-upload', 'enforces the real size limits across Upload variants and removes one of two staged images', 'invalid-size', 'invalid-count', 'multiple', 'remove')],
    'avatar-upload': [primary('upload/avatar-upload', 'opened', 'populated', 'invalid-type', 'preview'), browser('upload/avatar-upload', 'enforces the real size limits across Upload variants and removes one of two staged images', 'invalid-size')],
    navigation: [primary('navigation/local-navigation', 'success')],
    'external-link': [primary('external-link/mock-link', 'success', 'error')],
    share: [primary('share/share-mode', 'unavailable', 'success')],
    'swipe-navigation': sharedSwipe,
    'swipe-avatar': sharedSwipe,
    'swipe-status': [...sharedSwipe, browser('swipe-cell/swipe-combinations', swipeKeyboard, 'neutral', 'success-tone', 'warning', 'error-tone')],
    'swipe-action': sharedSwipe,
    'swipe-form-page': sharedSwipe,
    'form-dialog': [browser('form-entry/form-entries', 'validates, rejects and retries the same real Form Dialog draft and previews unavailable field modes', 'opened', 'invalid', 'pending', 'error', 'success', 'retry', 'disabled-fields', 'readonly-fields')],
}

const validation = 'shows a configured custom validation error on every editable native FormItem'
const formChoice = 'edits native boolean and choice FormItems and enforces disabled choices'
const bounds = 'enforces native Form Stepper and slider bounds, ordering, step and drag'
const fieldSelect = 'changes each native Form selector and commits the resulting standalone draft'
const fieldLimits = 'respects native Form selector limits and cancels edited date, time and color drafts'
const fieldEmpty = 'opens empty and unavailable choice sources in the actual grouped FormFields without writing a default'
const selectors = (extra: readonly DemoState[], ...proofs: StateProof[]) => [browser('form/fields-selectors', fieldSelect, 'enabled', 'dirty', 'opened', 'populated', ...extra), ...proofs]
const limits = (...states: DemoState[]) => browser('form/fields-selectors', fieldLimits, ...states)
const empty = (...states: DemoState[]) => browser('form/fields-selectors', fieldEmpty, ...states)
const password = primary('form/password-permission', ...passwordStates, 'reset', 'disabled', 'readonly')
export const fieldProofs: Partial<Record<FormFieldKind, readonly StateProof[]>> = {
    text: [browser('form/fields-input', 'exposes a real pending submission and input constraints from the grouped fields demo', 'empty', 'populated', 'max-length', 'submission-lock'), browser('form/fields-input', 'keeps readonly Form text focusable and disabled Form text inactive', 'readonly', 'disabled')],
    textarea: [primary('form/fields-input', 'populated', 'opened', 'canceled'), browser('form/fields-input', 'exposes a real pending submission and input constraints from the grouped fields demo', 'empty', 'max-length')],
    password: [password, browser('form/fields-input', 'exposes a real pending submission and input constraints from the grouped fields demo', 'empty', 'populated', 'max-length', 'submission-lock')],
    number: [browser('form/fields-input', 'exposes a real pending submission and input constraints from the grouped fields demo', 'empty', 'populated', 'bounds', 'invalid')],
    stepper: [browser('form/fields-input', bounds, 'minimum', 'maximum', 'step')],
    picker: selectors([], limits('disabled-option'), empty('empty', 'multiple', 'canceled')),
    cascader: selectors([], limits('disabled-option'), empty('empty', 'empty-result', 'canceled')),
    'tree-select': selectors([], limits('disabled-option'), empty('empty', 'empty-result', 'canceled')),
    calendar: selectors([], limits('bounds'), empty('empty', 'canceled')),
    'date-range': selectors(['ordered'], limits('bounds'), empty('empty', 'canceled')),
    'date-picker': selectors([], limits('bounds', 'canceled')),
    'time-picker': selectors([], limits('bounds', 'canceled')),
    'datetime-picker': selectors([], limits('bounds', 'canceled')),
    'color-picker': selectors(['preset'], limits('canceled')),
    switch: [browser('form/fields-direct', formChoice, 'on', 'off')],
    checkbox: [browser('form/fields-direct', formChoice, 'checked', 'unchecked')],
    'radio-group': [browser('form/fields-direct', formChoice, 'disabled-option', 'populated')],
    'checkbox-group': [browser('form/fields-direct', formChoice, 'disabled-option', 'partial', 'populated')],
    slider: [browser('form/fields-direct', bounds, 'minimum', 'maximum', 'step', 'drag')],
    'range-slider': [browser('form/fields-direct', bounds, 'minimum', 'maximum', 'step', 'drag', 'ordered')],
    upload: [browser('form/fields-file', 'leaves an empty Upload FormItem unchanged on type and size errors, then selects and removes files', 'empty', 'invalid-type', 'invalid-size', 'remove', 'populated', 'multiple')],
    readonly: [primary('form/fields-file', 'populated', 'readonly')],
}

export function widgetAdditionalProofs({ family, kind, profile }: { family: string; kind: WidgetKind; profile: { applicable: readonly DemoState[] } }) {
    const proofs: StateProof[] = []
    const existing = new Set(widgetProofs[kind]?.flatMap(({ states }) => states))
    if (profile.applicable.includes('unavailable') && !existing.has('unavailable')) {
        proofs.push(parameters(family + '/state-availability', 'interactive-state.spec.ts', 'marks $kind unavailable and prevents pointer and keyboard activation on its live demo', 'unavailable'))
    }
    const availability = (['enabled', 'disabled'] as const).filter((state) => profile.applicable.includes(state) && !existing.has(state))
    if (availability.length) proofs.push(parameters(family + '/state-availability', 'interactive-state.spec.ts', 'disables and restores activation on the mounted $kind availability example', ...availability))
    const commands = { action: 'run-action', download: 'mock-download', share: 'share-mode', 'confirm-action': 'confirm-operations', 'danger-action': 'confirm-operations' }
    if (Object.hasOwn(commands, kind)) {
        const states: DemoState[] = ['idle', 'pending', 'error', 'duplicate-action', 'retry', 'success', 'aborted', 'stale']
        if (kind === 'confirm-action' || kind === 'danger-action') states.push('opened', 'canceled')
        proofs.push(parameters(family + '/' + commands[kind as keyof typeof commands], 'interactive-state.spec.ts', 'runs the live $kind command through waiting, rejection, retry and abort', ...states.filter((state) => !existing.has(state))))
    }
    return proofs
}

export function fieldAdditionalProofs({ family, kind, profile }: { family: string; kind: FormFieldKind; profile: { applicable: readonly DemoState[] } }) {
    const proofs: StateProof[] = []
    if (profile.applicable.includes('invalid') && kind !== 'number') proofs.push(browser('form/' + family, validation, 'invalid'))
    const existing = new Set(fieldProofs[kind]?.flatMap(({ states }) => states))
    const availability = (['disabled', 'readonly'] as const).filter((state) => profile.applicable.includes(state) && !existing.has(state))
    if (availability.length) {
        const proof = unit('form/' + family, 'interactive-state.spec.ts', 'drives actual disabled and readonly props across native FormItems in %s', ...availability)
        proofs.push({ ...proof, assertion: { ...proof.assertion, parameter: family } })
    }
    if (profile.applicable.includes('submission-lock') && !existing.has('submission-lock')) {
        const proof = unit('form/' + family, 'interactive-state.spec.ts', 'locks each FormItem in %s only while its real submit is unresolved', 'submission-lock')
        proofs.push({ ...proof, assertion: { ...proof.assertion, parameter: family } })
    }
    return proofs
}

export const sharedFoundationProofs = {
    'shared/theme-locale': 'shows localized long content without horizontal overflow on mobile or tablet',
    'shared/skeleton-layout': 'matches six native Skeleton layouts to the loaded Cells without replacing the Navbar',
} as const
