const widgetLinks = 'src/cdp/__tests__/'

const display = {
    default: ['Family / automated', 'Open the primary family and mount the registered Cell', 'playground.spec.ts / page.spec.ts: mounts registered Widgets'],
    icon: ['Shared / automated', 'Native Cell left icon', 'matrix-display.spec.ts: renders each production Widget'],
    description: ['Shared / automated', 'Description text in the native Cell', 'matrix-display.spec.ts: renders each production Widget'],
    'long-text': ['Shared / automated', 'Long caption in a native card', 'matrix-display.spec.ts / e2e: localized long content'],
    light: ['Shared / automated', 'Light theme context with mounted native Cell', 'matrix-display.spec.ts / e2e: localized long content'],
    dark: ['Shared / automated', 'Dark theme context with mounted native Cell', 'matrix-display.spec.ts / e2e: localized long content'],
    skeleton: ['Shared / automated', 'Busy native placeholders with no focus stops', 'matrix-display.spec.ts / e2e: six native Skeleton layouts'],
}
const binding = ['Automated', 'Commit using the production binding model and verify recorded writes and committed value', 'bindings.spec.ts: routes values and rejects a wrong type']
const mutation = ['Shared / automated', 'Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry', 'bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort']
const actions = ['Shared / automated', 'Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery', 'matrix-actions.spec.ts: blocks repeats while pending']
const form = ['Form / automated', 'Submit or leave via native Form/FormItem and verify state, errors, draft and route', 'page.spec.ts: validates a native Form / e2e: compact validation and native Form cards']
const swipe = ['Family / automated', 'Operate native swipe gestures or keyboard path and observe panel visibility and actions', 'page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions']
const colors = ['Family / automated', 'Observe native committed value or verify configured empty value', 'page.spec.ts / editor-interactions.spec.ts / e2e family tests']
const editor = ['Family / automated', 'Open and cancel the actual control before writing', 'editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options']
const validation = ['Family / automated', 'Enter invalid value and verify original value and error feedback', 'editor-interactions.spec.ts: validation / e2e Input cancel']
const secret = ['Family / automated', 'Reveal, hide and remount the native Cell', 'page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action']

function evidenceFor(kind, state, states) {
    if (display[state]) return display[state]
    if (kind === 'secret') return secret
    if (state === 'value') return states.includes('readonly') ? binding : colors
    if (state === 'empty') return colors
    if (state === 'disabled' && !states.includes('readonly')) return ['Automated', 'Inspect unavailable native row and enforce no activation', 'page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts']
    if (state === 'collapsed' || state === 'expanded') return ['Family / automated', 'Toggle the single native Collapse header Cell', 'page.spec.ts: opens a structured readonly Collapse']
    if (state.startsWith('swipe-') || state === 'keyboard') return swipe
    if (kind.includes('form-')) return form
    if (state === 'cancel') return states.includes('readonly') ? editor : actions
    if (state === 'invalid') return validation
    if (states.includes('readonly')) return mutation
    return actions
}

const notApplicable = {
    value: 'The Cell activates an action or Form. It has no committed scalar, record or selection value to display.',
    empty: 'No empty-value branch is specified for this fixture contract.',
    disabled: 'The passive primary Cell has no action to disable.',
    readonly: 'No writable Widget binding. A Form, navigation or action is governed through its own action availability.',
    saving: 'No binding or Form submission. Async adapter or command execution uses pending instead.',
    error: 'No write or action error path. The row only presents content or toggles its visible state.',
    cancel: 'No independent editor, file chooser, confirmation or gesture draft to cancel.',
    invalid: 'No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control.',
    pending: 'No async adapter or command execution. A binding write uses saving instead.',
    success: 'No action-completion result. A binding write uses the committed value instead.',
    collapsed: 'No CollapsePanel.',
    expanded: 'No CollapsePanel.',
    hidden: 'No revealable secret.',
    shown: 'No revealable secret.',
    unmounted: 'No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests.',
    'swipe-closed': 'No SwipeCell.',
    'swipe-open': 'No SwipeCell.',
    'swipe-switch': 'No SwipeCell.',
    'swipe-cancel': 'No SwipeCell.',
    keyboard: 'No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control.',
}

export function renderCoverage({ families, fieldGroups, sharedPages, widgetStates, fields }) {
    const owner = new Map()
    for (const [category, items] of Object.entries(families)) {
        for (const [family, kinds] of Object.entries(items)) {
            for (const kind of kinds) owner.set(kind, { category, family })
        }
    }
    const rows = widgetStates.flatMap(({ kind, states }) => states.map((state) => {
        const { family } = owner.get(kind)
        const [type, operation, evidence] = evidenceFor(kind, state, states)
        return `| \`${kind}\` | \`${state}\` | Applicable | ${type} | \`${family}\` · ${operation} | ${evidence} |`
    }))
    return [
        '# CDP Playground coverage inventory',
        '',
        'Generated from the independent Playground, Widget state and FormField SPEC oracles. Current run results are recorded in the [unified acceptance report](ui-composition-acceptance-report.md). An assertion reference describes the verification path. See the report for the actual run outcome and any open gaps.',
        '',
        '## Primary Widget families',
        '',
        '| Category | Family | Primary Widget kinds |',
        '|---|---|---|',
        ...Object.entries(families).flatMap(([category, items]) => Object.entries(items).map(([family, kinds]) => `| ${category} | ${family} | ${kinds.map((kind) => '`' + kind + '`').join(', ')} |`)),
        '',
        '## Widget states',
        '',
        `${rows.length} applicable kind/state pairs. Cases in the [CDP unit and component tests](../../${widgetLinks}) and [Chromium suite](../../e2e/cdp-playground.spec.ts) use the production CDP rendering path.`,
        '',
        '| Widget | State | Applies | Owner | Fixture or interaction | Assertion or evidence |',
        '|---|---|---|---|---|---|',
        ...rows,
        '',
        '## Other Widget states in the baseline inventory',
        '',
        'Rows omitted from a kind’s declared baseline states have the following disposition. The independent production probes also exercise the Collapse disabled configuration even though it has no entry in the baseline state inventory.',
        '',
        '| Widget | State | Applies | Reason or verification |',
        '|---|---|---|---|',
        ...widgetStates.flatMap(({ kind, states }) => Object.entries(notApplicable).flatMap(([state, reason]) => {
            if (states.includes(state)) return []
            if (kind === 'readonly-collapse' && state === 'disabled') {
                return ['| `readonly-collapse` | `disabled` | Supplemental | page.spec.ts checks that the disabled native header cannot expand. |']
            }
            return [`| \`${kind}\` | \`${state}\` | N/A | ${reason} |`]
        })),
        '',
        '## FormField combinations',
        '',
        '| Group | Field | Native control | Applies | Fixture and assertion |',
        '|---|---|---|---|---|',
        ...fieldGroups.flatMap((group, index) => group.map((kind) => {
            const control = fields.find((field) => field.kind === kind)?.control
            return `| ${['Input', 'Direct controls', 'Selectors', 'File and read-only'][index]} | \`${kind}\` | ${control} | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |`
        })),
        '',
        'Every field participates in the local draft and standalone Form composition. Read-only fields have no editing operation. Direct controls have no separate cancel flow. Selector cancellation applies to Popup or native Calendar/Cascader interactions. File limits apply only to Upload. Validation, retry, pending and dirty-back use compact native Forms.',
        '',
        '## Shared pages',
        '',
        ...sharedPages.map((id) => `- \`${id}\``),
        '',
        '## Non-applicable state rules',
        '',
        '- Write states apply to configured writable value and Form contracts. Read-only information mounts its real Cell and has no writer. Action error and pending exercise the action or adapter, rather than a value writer.',
        '- Empty applies to types accepting an empty value. A required scalar selection or fixed numeric/range value uses its existing value contract.',
        '- Cancel applies to native editors, confirmation, file chooser cancellation and the eligible Swipe or Form flows. An immediate write has no separate draft to cancel.',
        '- Validation applies to configured text, number, upload and Form rules. Selectors only offer configured valid choices.',
        '- Reveal and leave-page masking are secret states. Collapse expansion and Swipe gestures apply only to their native combinations.',
        '',
    ].join('\n')
}

const interactiveAvailability = new Set(['enabled', 'disabled', 'readonly', 'unavailable', 'disabled-fields', 'readonly-fields'])
const interactiveLifecycle = new Set(['pending', 'success', 'error', 'retry', 'rollback', 'aborted'])
const fieldGroupIds = ['fields-input', 'fields-direct', 'fields-selectors', 'fields-file']
const persistedDemos = new Set(['text', 'password', 'number', 'textarea', 'stepper', 'switch', 'checkbox', 'checkbox-group', 'radio-group', 'picker', 'duration', 'file-picker', 'file-upload', 'image-upload', 'avatar-upload'])
const nativeSwipeKinds = new Set(['swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action', 'swipe-form-page'])
const nativeSwipeAssertions = new Set(['swipe-open', 'swipe-closed', 'canceled'])
const commandMatrixKinds = new Set(['copy-text', 'navigation', 'external-link', 'action', 'action-menu', 'confirm-action', 'danger-action', 'download', 'share', ...nativeSwipeKinds])
const emptyBindingKinds = new Set(['text', 'textarea', 'password', 'number', 'checkbox-group', 'picker', 'cascader', 'tree-select', 'duration', 'file-picker', 'file-upload', 'image-upload', 'avatar-upload'])
const readOnlyContent = ['readonly', 'readonly-multiline', 'readonly-collapse']
const nativeDateTimeKinds = ['date-picker', 'time-picker', 'datetime-picker']
const observedNativeSelectors = new Set(['picker', 'cascader', 'tree-select', 'calendar', 'date-range', 'date-picker', 'time-picker', 'datetime-picker', 'color-picker'])
const nativeEditorCancellation = new Set(['text', 'password', 'number', 'textarea', 'picker', 'tree-select', 'color-picker', 'date-picker', 'time-picker', 'datetime-picker', 'duration', 'file-upload', 'image-upload', 'avatar-upload'])
const editedNativeFields = new Set(['text', 'password', 'number', 'textarea', 'stepper', 'slider', 'range-slider', 'rate', 'upload', 'switch', 'checkbox', 'radio-group', 'checkbox-group', 'segmented', ...observedNativeSelectors])
const asyncAssertions = {
    switch: 'Chromium: Switch pending, rollback and retry on its own family',
    text: 'Chromium: modal failure, preserved draft, retry',
    'file-upload': 'Chromium: typed Upload rejection, pending, failure and retry',
    'form-page': 'Chromium: native Form draft, failure and retry',
}
const specialPaths = {
    avatar: 'avatar-placement and state-content-control',
    status: 'status-tones and state-content-control',
    tag: 'tag-placement and state-content-control',
    calendar: 'cdp-calendar and cdp-calendar-empty',
    'date-range': 'cdp-date-range and cdp-date-range-empty',
}
const emptyWidgetExamples = {
    'copy-text': 'cdp-copy-text-empty',
    secret: 'cdp-secret-empty',
    text: 'cdp-text-empty',
    textarea: 'cdp-textarea-empty',
    password: 'cdp-password-empty',
    number: 'cdp-number-empty',
    'radio-group': 'cdp-radio-group-unselected',
    rate: 'cdp-rate-empty',
    picker: 'cdp-picker-empty',
    duration: 'cdp-duration-empty',
    cascader: 'cdp-cascader-empty',
    'tree-select': 'cdp-tree-select-empty',
    calendar: 'cdp-calendar-empty',
    'date-range': 'cdp-date-range-empty',
}
const emptyFieldExamples = new Set(['radio-group', 'checkbox-group', 'picker', 'cascader', 'tree-select', 'calendar', 'date-range'])
const swipeToneStates = new Set(['neutral', 'success-tone', 'warning', 'error-tone'])
const concreteStateAssertions = {
    'readonly-collapse': {
        collapsed: 'page.spec.ts: opens a structured readonly Collapse',
        expanded: 'page.spec.ts: opens a structured readonly Collapse',
        disabled: 'page.spec.ts: disabled native Collapse header cannot expand',
    },
    avatar: {
        image: 'Chromium: verifies real Avatar image dimensions after loading',
        'missing-image': 'Chromium: removes the Avatar image using the source menu',
        'image-loading': 'Chromium: holds a real image request and observes native Loading',
        'image-error': 'Chromium: real image rejection with configured fallback',
        fallback: 'Chromium: real image rejection and missing source show configured text',
    },
    'copy-text': {
        empty: 'Chromium: empty row has no copy icon and cannot invoke its adapter',
        populated: 'Chromium: copies the visible sample via its live registered Cell',
    },
    text: {
        opened: 'Chromium: opens a native Input Dialog',
        canceled: 'Chromium: closes Input and verifies prior committed text',
        invalid: 'editor-interactions.spec.ts: retains invalid Input draft and shows the inline alert',
        populated: 'Chromium: verifies and then changes the committed text',
    },
    password: {
        populated: 'Chromium: reopening the password editor shows the committed native input value',
        invalid: 'Chromium: the configured password rule displays an inline alert and aria-invalid',
    },
    number: {
        empty: 'editor-interactions.spec.ts: accepts clearing Number',
        bounds: 'editor-interactions.spec.ts: rejects an out-of-bounds Number before writing',
        invalid: 'editor-interactions.spec.ts: rejects an out-of-bounds Number before writing',
        populated: 'Chromium: verifies the initial bounded number and the updated committed number',
    },
    textarea: {
        opened: 'Chromium: opens the native Textarea sheet',
        'max-length': 'Chromium: shows the configured native Textarea counter',
        invalid: 'page.spec.ts: retains invalid Textarea draft and associates the inline alert with its field',
        populated: 'Chromium: reads back the committed first line after confirming multiple lines',
    },
    'action-menu': {
        opened: 'Chromium: opens the actual command ActionSheet',
        canceled: 'Chromium: cancels command ActionSheet without incrementing the action count',
        'disabled-option': 'Chromium: dispatches click to a disabled command and checks no effect',
        destructive: 'Chromium: destructive menu option requires a separate confirmation',
    },
    'action-sheet': {
        opened: 'editor-interactions.spec.ts: opens the native selection ActionSheet',
        populated: 'editor-interactions.spec.ts: checks the current option and committed native selection',
        'disabled-option': 'editor-interactions.spec.ts: refuses the unavailable native item and preserves selection',
        canceled: 'Chromium: cancels the native selection ActionSheet and preserves its committed value',
    },
    switch: {
        on: 'Chromium: starts from on and updates aria-checked with the keyboard',
        off: 'Chromium: starts from off and updates aria-checked with the keyboard',
        disabled: 'Chromium: rejects click dispatch on a disabled native Switch',
    },
    checkbox: {
        checked: 'Chromium: shows and toggles a checked native Checkbox',
        unchecked: 'Chromium: shows and toggles an unchecked native Checkbox',
    },
    'checkbox-group': {
        empty: 'Chromium: operates an empty inline CheckboxGroup and cancels without writing',
        populated: 'Chromium: commits and reads back multiple native Checkbox choices',
        partial: 'Chromium: commits one selected choice in the native CheckboxGroup',
        'disabled-option': 'Chromium: disabled native checkbox remains unselected after click dispatch',
    },
    'radio-group': {
        empty: 'Chromium: starts the inline native RadioGroup without a selected option',
        populated: 'Chromium: selects an option with Enter and reads back the committed scalar',
        'disabled-option': 'Chromium: clicking the disabled radio label leaves the group unselected',
    },
    tag: {
        'tag-themes': 'Chromium: selects each real Tag theme and resets to primary',
        single: 'Chromium: observes one native Tag in the main example',
        multiple: 'Chromium: verifies wrapping of four native Tags',
        'label-placement': 'Chromium: verifies multiple tags in the Cell title slot',
        'note-placement': 'Chromium: verifies native tags in the Cell note slot',
    },
    status: Object.fromEntries(['neutral', 'success-tone', 'warning', 'error-tone'].map((state) => [state, 'Chromium: selects each visible status text and distinct native Badge color, then resets'])),
    duration: {
        milliseconds: 'Chromium: commits one minute as 60000 milliseconds',
        populated: 'editor-interactions.spec.ts: confirms the displayed native Duration value',
    },
    picker: {
        multiple: 'Chromium: verifies independent native columns in the multi-picker',
        populated: 'editor-interactions.spec.ts: confirms the displayed native Picker value',
        'disabled-option': 'Chromium: presses the disabled wheel option and verifies the original committed selection',
    },
    'date-picker': {
        bounds: 'Chromium: verifies the configured set of days and writes the first permitted date',
    },
    cascader: {
        opened: 'editor-interactions.spec.ts: traverses the native Cascader panel',
        populated: 'editor-interactions.spec.ts: confirms and reads back the resulting Cascader path',
        'empty-result': 'Chromium: native Cascader with an empty source has no options and returns focus on cancel',
        'disabled-option': 'Chromium: disabled Cascader leaf rejects dispatch within the native panel',
        canceled: 'Chromium: Escape discards the native Cascader draft and preserves its binding',
    },
    'tree-select': {
        populated: 'editor-interactions.spec.ts: confirms an intermediate path using the native TreeSelect',
        'empty-result': 'Chromium: native TreeSelect with an empty source has no options and returns focus on cancel',
        'disabled-option': 'Chromium: tries the disabled TreeSelect node and preserves the committed path',
    },
    share: {
        unavailable: 'Chromium: unavailable share cannot invoke the local adapter',
    },
    'file-picker': {
        populated: 'editor-interactions.spec.ts: commits a native file selection',
        canceled: 'Chromium: cancels native file selection after a valid choice',
        'invalid-type': 'Chromium: rejects an invalid native file selection and preserves the empty row',
    },
    'swipe-status': {
        'disabled-option': 'Chromium: disabled SwipeCell option rejects dispatch and keeps the strip open',
    },
    'swipe-navigation': {
        keyboard: 'Chromium: Shift+F10 opens the equivalent actions and runs a command',
    },
    'file-upload': {
        'invalid-type': 'Chromium: rejects an unsupported MIME type in the native Upload Popup',
        opened: 'Chromium: stages a file in the native Upload Popup',
        canceled: 'editor-interactions.spec.ts: discards a staged replacement without writing',
        'invalid-size': 'Chromium: rejects an oversized text file before staging',
        populated: 'Chromium: commits a staged text file through a successful retry',
        remove: 'Chromium: removes a confirmed native file and commits an empty selection',
    },
    'image-upload': {
        preview: 'Chromium: previews a local image and revokes the preview URL on cancel',
        'invalid-size': 'Chromium: rejects an oversized image before staging',
        'invalid-count': 'Chromium: shows native validation on a batch over the configured count',
        multiple: 'Chromium: stages two native Upload entries simultaneously',
        remove: 'Chromium: removes one of two staged images and commits the other',
        populated: 'Chromium: reads the remaining image name after committing',
        'invalid-type': 'Chromium: presents a real error and stages nothing for a non-image file',
    },
    'avatar-upload': {
        'invalid-type': 'editor-interactions.spec.ts: rejects a non-image file before calling the writer',
        'invalid-size': 'Chromium: rejects an oversized avatar before staging',
        preview: 'Chromium: confirms the avatar as a preview URL and revokes it on reset',
        populated: 'Chromium: verifies the committed avatar image after confirmation',
        remove: 'Chromium: removes the committed local avatar and restores the configured fallback',
    },
    secret: {
        concealed: 'Chromium: secret action is available only for revealable values',
        populated: 'Chromium: native secret Cell reveals the actual configured string',
        revealed: 'Chromium: secret action is available only for revealable values',
        empty: 'Chromium: secret action is available only for revealable values',
        remount: 'Chromium: hides a revealed demo secret after remount',
    },
    calendar: {
        empty: 'Chromium: approved unselected Calendar',
        opened: 'Chromium: opens and focuses the native Calendar from its Cell with Enter',
        populated: 'Chromium: selects a day with native Calendar keyboard navigation',
        canceled: 'Chromium: dismisses a valid native draft and preserves the empty initial value',
        bounds: 'Chromium: verifies native disabled days for configured Calendar bounds',
        'disabled-option': 'Chromium: detects the disabled day semantics outside the configured limits',
    },
    'date-range': {
        empty: 'Chromium: approved unselected range Calendar',
        opened: 'Chromium: operates native range Calendar from its registered Cell',
        populated: 'Chromium: commits both native Calendar endpoints',
        ordered: 'Chromium: commits both native Calendar endpoints',
        bounds: 'Chromium: range Calendar constraints',
        'disabled-option': 'Chromium: observes disabled days outside the configured range',
        canceled: 'Chromium: dismisses an incomplete native range without writing',
    },
    'time-picker': {
        bounds: 'Chromium: reaches 00:00 and 23:59',
        canceled: 'editor-interactions.spec.ts: time-picker cancellation',
    },
    slider: {
        drag: 'Chromium: single write per slider release',
        step: 'Chromium: single write per slider release and step snapping',
        disabled: 'Chromium: disabled slider remains unchanged',
        minimum: 'Chromium: Home reaches the Slider minimum',
        maximum: 'Chromium: End reaches the Slider maximum',
    },
    'range-slider': {
        drag: 'Chromium: both RangeSlider handles commit once per release',
        ordered: 'editor-interactions.spec.ts: clamps both RangeSlider thumbs',
        minimum: 'Chromium: Home reaches zero on the lower RangeSlider thumb',
        maximum: 'Chromium: End reaches the configured maximum on the upper RangeSlider thumb',
        step: 'Chromium: ArrowRight moves the lower RangeSlider thumb by one configured step',
    },
    segmented: {
        'disabled-option': 'editor-interactions.spec.ts: skips disabled options by keyboard and click',
        populated: 'editor-interactions.spec.ts: changes and reads back the selected segment',
    },
    rate: {
        half: 'editor-interactions.spec.ts: respects native Rate half steps',
        empty: 'Chromium: Home clears the native rating',
        populated: 'Chromium: reads the configured initial star count',
        maximum: 'Chromium: End sets the native rating to its configured maximum',
    },
    stepper: {
        populated: 'Chromium: observes the initial native Stepper amount',
        minimum: 'Chromium: native Stepper cannot decrement below zero',
        maximum: 'Chromium: native Stepper cannot increment beyond ten',
        step: 'Chromium: each native increment applies one configured step of two',
    },
    'color-picker': {
        preset: 'editor-interactions.spec.ts: commits a palette swatch only on confirm',
        populated: 'editor-interactions.spec.ts: reads back the chosen palette value after confirmation',
    },
    'form-page': {
        'back-guard': 'Chromium: keeps dirty draft when canceling leave confirmation',
        dirty: 'Chromium: edits the native Form and receives the unsaved change guard',
        invalid: 'Chromium: native Form rejects cross-field validation before leaving',
        canceled: 'Chromium: cancels leaving the page and preserves the draft',
    },
    'danger-action': {
        destructive: 'matrix-actions.spec.ts: observes the native danger confirm theme and verifies cancel does not run the command',
    },
    'datetime-picker': {
        bounds: 'Chromium: chooses the earliest configured day, hour and minute from the actual DateTimePicker',
    },
}

function runtimePath(kind, state, registry) {
    if (kind === 'avatar' || state === 'image-loading') return 'CdpCell → native Avatar / Image'
    if (kind.includes('form-')) return 'CdpForm → registered form action'
    if (interactiveLifecycle.has(state)) return persistedDemos.has(kind) ? 'Widget model → binding writer' : 'Widget renderer → command or adapter'
    return registry[kind]?.composition ?? 'CdpFormField → FormItem → local form draft'
}

function stateReason(kind, state, field) {
    if (!field && state === 'invalid-count' && ['file-upload', 'avatar-upload'].includes(kind)) return 'The registered configuration only opens a single-file native chooser and exposes no configurable multi-file limit.'
    if (!field && kind === 'duration' && state === 'disabled-option') return 'Duration exposes primitive amounts and units with ID, label and multiplier. Its option contract has no disabled flag.'
    if (interactiveLifecycle.has(state)) return field ? 'The field updates the local draft. The enclosing Form owns async submission.' : 'This family scenario uses local state or owns no matching async outcome.'
    if (state === 'unavailable') return 'The production component has no matching business capability gate in this scenario.'
    if (state === 'readonly') return 'The composition has no editable binding. Static content is inherently read-only.'
    if (state === 'canceled' || state === 'opened') return 'There is no independent native editor or confirmation for this scenario.'
    if (state.startsWith('swipe-') || state === 'keyboard') return 'The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable.'
    if (state.includes('image') || state === 'fallback' || state === 'preview') return 'The control has no matching image or preview surface.'
    if (state === 'invalid' || state.startsWith('invalid-')) return 'The corresponding rejected value or constraint lies outside the configured control capability.'
    if (state === 'empty') return 'A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state.'
    return 'This state belongs to a different interaction or value capability.'
}

function intendedDemo(kind, state, family, definition) {
    if (nativeSwipeKinds.has(kind) && state === 'disabled-option') return 'family/swipe-cell · state-disable-swipe-action and cdp-' + kind
    if (['form-page', 'swipe-form-page'].includes(kind) && ['readonly-fields', 'disabled-fields'].includes(state)) return `form/${kind === 'form-page' ? 'edit' : 'swipe-edit'} · form-field-state`
    if (interactiveAvailability.has(state) && definition?.availability?.includes(kind)) return `family/${family} · state-availability-control`
    if (interactiveLifecycle.has(state)) {
        if (state === 'aborted') return `family/${family} · reset or leave during the real pending operation`
        if (kind === 'form-page') return 'form/edit · state-controlled-response'
        if (kind === 'swipe-form-page') return 'family/swipe-cell or form/swipe-edit · state-controlled-response'
        if (definition?.adapter?.includes(kind) || definition?.persistence?.includes(kind)) return `family/${family} · state-controlled-response`
        return 'Unverified'
    }
    if (state === 'empty-result' && ['cascader', 'tree-select'].includes(kind)) return `family/${family} · cdp-${kind}-no-options`
    if (state === 'empty' && emptyWidgetExamples[kind]) return `family/${family} · ${emptyWidgetExamples[kind]}`
    if (readOnlyContent.includes(kind) && ['empty', 'long'].includes(state)) return 'family/read-only · state-content-control'
    return `family/${family} · ${specialPaths[kind] ?? 'cdp-' + kind}`
}

function assertion(kind, state, definition) {
    if (concreteStateAssertions[kind]?.[state]) return concreteStateAssertions[kind][state]
    if (readOnlyContent.includes(kind) && ['empty', 'populated', 'long'].includes(state)) return 'Chromium: checks empty, populated and long content in the live Cell or Collapse'
    if (state === 'empty' && emptyBindingKinds.has(kind)) return 'bindings.spec.ts: checks the registered empty value shape for this kind'
    if (state === 'populated' && nativeDateTimeKinds.includes(kind)) return 'editor-interactions.spec.ts: round-trips this populated native date/time mode'
    if (state === 'readonly') return 'bindings.spec.ts: the configured read-only writer rejects a commit'
    if (['form-dialog', 'form-page', 'swipe-form-page'].includes(kind) && state === 'aborted') return 'interactive-state.spec.ts: unmount aborts this real Form submission before late completion'
    if (kind === 'form-dialog' && ['opened', 'canceled', 'dirty', 'pristine', 'invalid', 'disabled-fields', 'readonly-fields', 'pending', 'error', 'retry', 'success'].includes(state)) return 'Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry'
    if (['form-page', 'swipe-form-page'].includes(kind) && ['opened', 'canceled', 'dirty', 'pristine', 'invalid', 'disabled-fields', 'readonly-fields', 'pending', 'error', 'retry', 'success', 'back-guard'].includes(state)) return 'Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry'
    if (state === 'unavailable') return 'interactive-state.spec.ts: real row announces unavailable and guards click and Enter'
    if (nativeSwipeKinds.has(kind) && state === 'disabled-option') return 'Chromium: attempts the disabled secondary action on each registered SwipeCell and verifies the strip remains open'
    if (nativeSwipeKinds.has(kind) && state === 'keyboard') return 'Chromium: Shift+F10 reaches equivalent actions from each registered SwipeCell'
    if (kind === 'swipe-status' && swipeToneStates.has(state)) return 'Chromium: checks each live SwipeCell status label and its distinct native Badge color'
    if (['opened', 'canceled'].includes(state) && ['radio-group', 'checkbox-group'].includes(kind)) return 'editor-interactions.spec.ts: operates the visible inline group and cancels or confirms its draft'
    if (['opened', 'canceled'].includes(state) && nativeEditorCancellation.has(kind)) return 'editor-interactions.spec.ts: opens this registered native editor and cancels without writing'
    if (nativeSwipeKinds.has(kind) && nativeSwipeAssertions.has(state)) return 'Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures'
    if (interactiveLifecycle.has(state)) {
        if (asyncAssertions[kind] && (state !== 'aborted' || kind === 'switch')) return asyncAssertions[kind]
        if (persistedDemos.has(kind)) return 'interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked.'
        if (commandMatrixKinds.has(kind)) return 'matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort'
    }
    if (['confirm-action', 'danger-action'].includes(kind) && ['opened', 'canceled'].includes(state)) return 'matrix-actions.spec.ts: opens a real confirmation and verifies cancel never calls the adapter'
    if (['disabled', 'readonly'].includes(state) && persistedDemos.has(kind)) return 'bindings.spec.ts: independent binding writer lock'
    if (['enabled', 'disabled'].includes(state) && definition?.availability?.includes(kind)) return 'interactive-state.spec.ts: switches the live primary configuration between disabled and enabled'
    return 'Unverified'
}

function fieldAssertion(kind, state) {
    if (kind === 'text' && ['disabled', 'readonly'].includes(state)) return 'Chromium: readonly field focus and disabled field locking'
    if (state === 'readonly') return 'interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint'
    if (state === 'disabled') return 'interactive-state.spec.ts: checks the resulting field-level disabled state on the native form'
    if (state === 'opened' && observedNativeSelectors.has(kind)) return 'Chromium: opens and uses this selector from its native FormItem'
    if (['enabled', 'dirty'].includes(state) && editedNativeFields.has(kind)) return 'Chromium: edits this native FormItem and successfully saves the group draft'
    if (['populated', 'dirty'].includes(state) && observedNativeSelectors.has(kind)) return 'Chromium: commits a changed native selection to this FormItem draft'
    if (state === 'empty' && ['picker', 'cascader', 'tree-select', 'calendar', 'date-range', 'radio-group', 'checkbox-group'].includes(kind)) return 'Chromium: operates the independent empty FormItem example without writing a default'
    if (state === 'canceled' && ['picker', 'cascader', 'tree-select', 'calendar', 'date-range'].includes(kind)) return 'Chromium: dismisses the empty native selector and preserves the empty draft'
    if (state === 'empty-result' && ['cascader', 'tree-select'].includes(kind)) return 'Chromium: opens a native empty choice source from this FormItem'
    if (kind === 'picker' && state === 'multiple') return 'Chromium: opens the two-column grouped native FormItem'
    if (kind === 'color-picker' && state === 'preset') return 'Chromium: selects a native swatch within the actual color FormItem'
    if (kind === 'date-range' && state === 'ordered') return 'Chromium: confirms two ordered native endpoints on the FormItem'
    if (state === 'max-length' && ['text', 'textarea', 'password'].includes(kind)) return 'Chromium: checks the configured native maxlength on the real FormItem'
    if (kind === 'password' && ['empty', 'populated', 'concealed'].includes(state)) return 'Chromium: checks and edits the actual native password input'
    if (kind === 'number' && ['empty', 'populated', 'bounds'].includes(state)) return 'Chromium: clears the numeric FormItem and enforces its configured maximum at submit'
    if (['text', 'textarea'].includes(kind) && ['empty', 'populated'].includes(state)) return 'Chromium: clears and populates this actual grouped native input'
    if (kind === 'stepper' && ['minimum', 'maximum', 'step'].includes(state)) return 'Chromium: operates the native Form Stepper at its real limits and configured step'
    if (['slider', 'range-slider'].includes(kind) && ['minimum', 'step', 'ordered', 'drag'].includes(state)) return 'Chromium: checks Form slider bounds and ordering, then drags each visible thumb'
    if (kind === 'upload' && ['empty', 'populated', 'multiple', 'invalid-type', 'invalid-size', 'remove'].includes(state)) return 'Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem'
    if (['picker', 'cascader', 'tree-select'].includes(kind) && state === 'disabled-option') return 'Chromium: operates the real disabled option without changing the selection'
    if (['calendar', 'date-range', 'date-picker', 'time-picker', 'datetime-picker'].includes(kind) && state === 'bounds') return 'Chromium: verifies the actual FormItem selector bounds and disabled days'
    if (['date-picker', 'time-picker', 'datetime-picker', 'color-picker'].includes(kind) && state === 'canceled') return 'Chromium: edits this native selector then cancels and verifies the existing value'
    if (kind === 'switch' && ['on', 'off'].includes(state)) return 'Chromium: switches the native FormItem and checks both accessible values'
    if (kind === 'checkbox' && ['checked', 'unchecked'].includes(state)) return 'Chromium: toggles the native FormItem and checks both accessible values'
    if (['radio-group', 'checkbox-group', 'segmented'].includes(kind) && ['populated', 'disabled-option', 'partial'].includes(state)) return 'Chromium: exercises native FormItem choices including disabled and partially checked values'
    if (kind === 'rate' && ['empty', 'populated', 'half', 'maximum'].includes(state)) return 'Chromium: observes the native half-star value and exercises empty and full boundaries'
    if (kind === 'readonly' && state === 'populated') return 'Chromium: verifies visible readonly content and the absence of an editable input'
    if (state === 'invalid') return 'Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem'
    if (kind === 'text' && state === 'submission-lock') return 'Chromium: unresolved submit disables the real input and Save button'
    if (['pristine', 'submission-lock'].includes(state)) return 'interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission'
    if (['slider', 'range-slider'].includes(kind) && state === 'maximum') return 'Chromium: End sets the native FormItem slider to its configured maximum'
    if (kind === 'upload' && state === 'invalid-count') return 'editor-interactions.spec.ts: associates native count rule with the Upload FormItem'
    return 'Unverified'
}

function fieldDemo(kind, state, group) {
    let entry = kind
    if (state === 'empty' && emptyFieldExamples.has(kind)) entry = kind + '-empty'
    if (state === 'empty-result') entry = kind + '-no-options'
    if (state === 'multiple' && kind === 'picker') entry = 'multi-picker'
    if (interactiveAvailability.has(state)) entry = 'form-field-state'
    if (state === 'invalid') entry = 'form-field-validation'
    if (state === 'submission-lock') entry = 'state-controlled-response'
    return `form/${group} · ${entry}`
}

export function renderInteractiveCoverage({ families, fieldGroups, widgetStates, fieldStates, registry, demoDefinitions }) {
    const owner = new Map()
    for (const groups of Object.values(families)) {
        for (const [family, kinds] of Object.entries(groups)) for (const kind of kinds) owner.set(kind, family)
    }
    const counts = { applicable: 0, demoReferences: 0, assertionReferences: 0, runtimeReferences: 0, na: 0 }
    const groupCounts = new Map()
    const rows = []
    const exceptions = []
    for (const [oracle, field] of [[widgetStates, false], [fieldStates, true]]) {
        const universe = new Set(Object.values(oracle).flat())
        for (const [kind, applicable] of Object.entries(oracle)) {
            const family = owner.get(kind)
            const definition = demoDefinitions[family]
            const group = fieldGroupIds[fieldGroups.findIndex((kinds) => kinds.includes(kind))]
            const reasons = new Map()
            for (const state of universe) {
                if (!applicable.includes(state)) {
                    counts.na++
                    const reason = stateReason(kind, state, field)
                    const states = reasons.get(reason) ?? []
                    states.push(state)
                    reasons.set(reason, states)
                    continue
                }
                counts.applicable++
                const demo = field ? fieldDemo(kind, state, group) : intendedDemo(kind, state, family, definition)
                const test = field ? fieldAssertion(kind, state) : assertion(kind, state, definition)
                const container = field ? 'Form / ' + group : 'Widget / ' + family
                const tally = groupCounts.get(container) ?? { applicable: 0, tested: 0 }
                tally.applicable++
                if (test !== 'Unverified') tally.tested++
                groupCounts.set(container, tally)
                if (demo !== 'Unverified') counts.demoReferences++
                if (test !== 'Unverified') counts.assertionReferences++
                counts.runtimeReferences++
                rows.push(`| ${field ? 'FormField' : 'Widget'} | ${kind} | ${state} | ${demo} | ${test} | ${runtimePath(kind, state, field ? {} : registry)} |`)
            }
            for (const [reason, states] of reasons) exceptions.push(`| ${field ? 'FormField' : 'Widget'} | ${kind} | ${states.join(', ')} | ${reason} |`)
        }
    }
    const markdown = [
        '## Interactive State Coverage',
        '',
        'This matrix uses the separately maintained interactive-state oracle. Applicable entries with Unverified evidence are open. A demo or runtime path identifies the production composition to exercise. Actual run outcomes are recorded in the [interactive-state acceptance report](interactive-state-acceptance-report.md).',
        '',
        `Applicable pairs: ${counts.applicable}. Demo path references: ${counts.demoReferences}. Direct or runtime assertion references: ${counts.assertionReferences}. Runtime path references: ${counts.runtimeReferences}. N/A with reason: ${counts.na}.`,
        '',
        '| Family or form group | Applicable pairs | Assertion references | Open assertion gaps |',
        '|---|---:|---:|---:|',
        ...Array.from(groupCounts, ([group, { applicable, tested }]) => `| ${group} | ${applicable} | ${tested} | ${applicable - tested} |`),
        '',
        '| Scope | Kind | Applicable state | Demo path | Assertion evidence | Production runtime |',
        '|---|---|---|---|---|---|',
        ...rows,
        '',
        '### Non-applicable states',
        '',
        '| Scope | Kind | N/A states | Reason applicable to the listed pairs |',
        '|---|---|---|---|',
        ...exceptions,
        '',
    ].join('\n')
    return {
        markdown,
        missingDemoReferences: counts.applicable - counts.demoReferences,
        missingAssertionReferences: counts.applicable - counts.assertionReferences,
    }
}
