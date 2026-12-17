import { readFile } from 'node:fs/promises'

const browserFile = 'e2e/cdp-playground.spec.ts'
const actionsFile = 'src/cdp/__tests__/matrix-actions.spec.ts'
const editorsFile = 'src/cdp/__tests__/editor-interactions.spec.ts'

const browserCases = {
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
    'input/password-permission': 'CDP-PASSWORD-01 exposes keyboard reveal only with permission and preserves the draft',
}

const actionCases = {
    'action/run-action': ['action'],
    'confirm-action/confirm-operations': ['confirm-action', 'danger-action'],
    'download/mock-download': ['download'],
}

export async function verifyScenarioEvidence() {
    const [browserSource, actionsSource, editorSource] = await Promise.all([browserFile, actionsFile, editorsFile].map((file) => readFile(file, 'utf8')))
    const evidence = new Map()
    for (const [demo, title] of Object.entries(browserCases)) {
        const start = browserSource.indexOf(`test('${title}',`)
        if (start < 0) throw new Error(`Missing Chromium test for ${demo}: ${title}`)
        const line = browserSource.slice(0, start).split('\n').length
        evidence.set(demo, `[${title}](../../${browserFile}#L${line})`)
    }
    const actionCase = 'blocks repeats for %s while pending, then reports failure and recovers'
    for (const [demo, kinds] of Object.entries(actionCases)) {
        if (!actionsSource.includes(actionCase) || kinds.some((kind) => !actionsSource.includes(`['${kind}',`))) throw new Error(`Missing runtime action test for ${demo}`)
        evidence.set(demo, `[${kinds.map((kind) => actionCase.replace('%s', kind)).join(' / ')}](../../${actionsFile})`)
    }
    for (const [demo, title] of [
        ['segmented/segments', 'skips disabled Segmented choices and only saves available choices from keyboard or click'],
        ['tree-select/tree-path', 'confirms an intermediate TreeSelect path without changing it on cancel'],
        ['cascader/cascader-path', 'commits the selected Cascader leaf as its full path'],
    ]) {
        if (!editorSource.includes(title)) throw new Error(`Missing editor case for ${demo}: ${title}`)
        const related = evidence.get(demo)
        evidence.set(demo, [`[${title}](../../${editorsFile})`, related].filter(Boolean).join(' · '))
    }
    return evidence
}
