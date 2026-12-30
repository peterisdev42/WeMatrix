export const browserFile = 'e2e/cdp-playground.spec.ts'
export const actionsFile = 'src/cdp/__tests__/matrix-actions.spec.ts'
export const editorsFile = 'src/cdp/__tests__/editor-interactions.spec.ts'

export const scenarioBrowserCases = {
    'read-only/text-layout': 'changes the real read-only Cell, multiline description and Collapse content from the family controller',
    'read-only/collapse-content': 'changes the real read-only Cell, multiline description and Collapse content from the family controller',
    'copy-text/copy-value': 'preserves the empty copy row and only runs the adapter for actual content',
    'secret/secret-visibility': 'shows the secret action only for values that can be revealed',
    'status/status-tones': 'changes and resets the registered Status and Tag content from their family controls',
    'tag/tag-placement': 'fits native Tags on one line and opens complete details from the remaining count',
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
    'navigation/local-navigation': 'displays real waiting, failed, and successful operations with a natural retry',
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
    ['tree-select/tree-path', 'confirms an intermediate TreeSelect path without changing it on cancel'],
    ['cascader/cascader-path', 'commits the selected Cascader leaf as its full path'],
] as const

export const scenarioActionTitle = 'blocks repeats for %s while pending, then reports failure and recovers'

export const sharedFoundationProofs = {
    'control/readonly': 'shows localized long content without horizontal overflow on mobile or tablet',
    'control/loading': 'matches six native Skeleton layouts to the loaded Cells without replacing the Navbar',
    'control/navigation': 'displays real waiting, failed, and successful operations with a natural retry',
    'control/text': 'keeps a failed production Dialog draft for retry and aborts a pending write on route change',
    'control/swipe-navigation': 'uses native SwipeCell gesture and keyboard actions on a single control page',
    navbar: 'updates Navbar in place and shows the pending spinner and result Toasts',
} as const
