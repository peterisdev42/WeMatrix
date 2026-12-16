const widgetLinks = 'src/cdp/__tests__/'

const display = {
    default: ['Family / automated', 'Open the primary family and mount the registered Cell', 'playground.spec.ts / page.spec.ts: mounts all 51 widgets'],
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
        'Generated from the independent Playground, Widget state and FormField SPEC oracles. Command results and evidence are recorded in the [acceptance report](playground-refinement-acceptance-report.md). An assertion reference describes the verification path. See the report for the actual run outcome and any open gaps.',
        '',
        '## Primary Widget families',
        '',
        '| Category | Family | Primary Widget kinds |',
        '|---|---|---|',
        ...Object.entries(families).flatMap(([category, items]) => Object.entries(items).map(([family, kinds]) => `| ${category} | ${family} | ${kinds.map((kind) => '\`' + kind + '\`').join(', ')} |`)),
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
