# CDP Playground coverage inventory

Generated from the independent Playground, Widget state and FormField SPEC oracles. Current run results are recorded in the [unified acceptance report](ui-composition-acceptance-report.md). An assertion reference describes the verification path. See the report for the actual run outcome and any open gaps.

## Primary Widget families

| Category | Family | Primary Widget kinds |
|---|---|---|
| information | read-only | `readonly`, `readonly-multiline`, `readonly-collapse` |
| information | copy-text | `copy-text` |
| information | secret | `secret` |
| information | status | `status` |
| information | tag | `tag` |
| information | avatar | `avatar` |
| input-controls | input | `text`, `password`, `number` |
| input-controls | textarea | `textarea` |
| input-controls | stepper | `stepper` |
| input-controls | switch | `switch` |
| input-controls | checkbox | `checkbox`, `checkbox-group` |
| input-controls | radio | `radio-group` |
| input-controls | segmented | `segmented` |
| input-controls | slider | `slider`, `range-slider` |
| input-controls | rate | `rate` |
| selectors | action-sheet | `action-sheet`, `action-menu` |
| selectors | picker | `picker`, `duration` |
| selectors | cascader | `cascader` |
| selectors | tree-select | `tree-select` |
| selectors | calendar | `calendar`, `date-range` |
| selectors | datetime-picker | `date-picker`, `time-picker`, `datetime-picker` |
| selectors | color-picker | `color-picker` |
| file-media | file-picker | `file-picker` |
| file-media | upload | `file-upload`, `image-upload`, `avatar-upload` |
| navigation-actions | navigation | `navigation` |
| navigation-actions | external-link | `external-link` |
| navigation-actions | action | `action` |
| navigation-actions | confirm-action | `confirm-action`, `danger-action` |
| navigation-actions | download | `download` |
| navigation-actions | share | `share` |
| swipe | swipe-cell | `swipe-navigation`, `swipe-avatar`, `swipe-status`, `swipe-action`, `swipe-form-page` |
| forms | form-entry | `form-dialog`, `form-page` |

## Widget states

659 applicable kind/state pairs. Cases in the [CDP unit and component tests](../../src/cdp/__tests__/) and [Chromium suite](../../e2e/cdp-playground.spec.ts) use the production CDP rendering path.

| Widget | State | Applies | Owner | Fixture or interaction | Assertion or evidence |
|---|---|---|---|---|---|
| `readonly` | `default` | Applicable | Family / automated | `read-only` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `readonly` | `icon` | Applicable | Shared / automated | `read-only` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `readonly` | `description` | Applicable | Shared / automated | `read-only` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `readonly` | `long-text` | Applicable | Shared / automated | `read-only` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `readonly` | `light` | Applicable | Shared / automated | `read-only` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly` | `dark` | Applicable | Shared / automated | `read-only` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly` | `skeleton` | Applicable | Shared / automated | `read-only` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `readonly` | `value` | Applicable | Family / automated | `read-only` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `readonly-multiline` | `default` | Applicable | Family / automated | `read-only` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `readonly-multiline` | `icon` | Applicable | Shared / automated | `read-only` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `readonly-multiline` | `description` | Applicable | Shared / automated | `read-only` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `readonly-multiline` | `long-text` | Applicable | Shared / automated | `read-only` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `readonly-multiline` | `light` | Applicable | Shared / automated | `read-only` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-multiline` | `dark` | Applicable | Shared / automated | `read-only` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-multiline` | `skeleton` | Applicable | Shared / automated | `read-only` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `readonly-multiline` | `value` | Applicable | Family / automated | `read-only` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `readonly-collapse` | `default` | Applicable | Family / automated | `read-only` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `readonly-collapse` | `icon` | Applicable | Shared / automated | `read-only` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `readonly-collapse` | `description` | Applicable | Shared / automated | `read-only` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `readonly-collapse` | `long-text` | Applicable | Shared / automated | `read-only` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `readonly-collapse` | `light` | Applicable | Shared / automated | `read-only` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-collapse` | `dark` | Applicable | Shared / automated | `read-only` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-collapse` | `skeleton` | Applicable | Shared / automated | `read-only` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `readonly-collapse` | `value` | Applicable | Family / automated | `read-only` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `readonly-collapse` | `collapsed` | Applicable | Family / automated | `read-only` · Toggle the single native Collapse header Cell | page.spec.ts: opens a structured readonly Collapse |
| `readonly-collapse` | `expanded` | Applicable | Family / automated | `read-only` · Toggle the single native Collapse header Cell | page.spec.ts: opens a structured readonly Collapse |
| `copy-text` | `default` | Applicable | Family / automated | `copy-text` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `copy-text` | `icon` | Applicable | Shared / automated | `copy-text` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `copy-text` | `description` | Applicable | Shared / automated | `copy-text` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `copy-text` | `long-text` | Applicable | Shared / automated | `copy-text` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `copy-text` | `light` | Applicable | Shared / automated | `copy-text` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `copy-text` | `dark` | Applicable | Shared / automated | `copy-text` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `copy-text` | `skeleton` | Applicable | Shared / automated | `copy-text` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `copy-text` | `value` | Applicable | Family / automated | `copy-text` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `copy-text` | `disabled` | Applicable | Automated | `copy-text` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `copy-text` | `pending` | Applicable | Shared / automated | `copy-text` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `copy-text` | `error` | Applicable | Shared / automated | `copy-text` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `copy-text` | `success` | Applicable | Shared / automated | `copy-text` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `secret` | `default` | Applicable | Family / automated | `secret` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `secret` | `icon` | Applicable | Shared / automated | `secret` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `secret` | `description` | Applicable | Shared / automated | `secret` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `secret` | `long-text` | Applicable | Shared / automated | `secret` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `secret` | `light` | Applicable | Shared / automated | `secret` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `secret` | `dark` | Applicable | Shared / automated | `secret` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `secret` | `skeleton` | Applicable | Shared / automated | `secret` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `secret` | `value` | Applicable | Family / automated | `secret` · Reveal, hide and remount the native Cell | page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action |
| `secret` | `disabled` | Applicable | Family / automated | `secret` · Reveal, hide and remount the native Cell | page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action |
| `secret` | `empty` | Applicable | Family / automated | `secret` · Reveal, hide and remount the native Cell | page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action |
| `secret` | `hidden` | Applicable | Family / automated | `secret` · Reveal, hide and remount the native Cell | page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action |
| `secret` | `shown` | Applicable | Family / automated | `secret` · Reveal, hide and remount the native Cell | page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action |
| `secret` | `unmounted` | Applicable | Family / automated | `secret` · Reveal, hide and remount the native Cell | page.spec.ts: copies a read-only value and hides a revealed secret / e2e secret action |
| `status` | `default` | Applicable | Family / automated | `status` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `status` | `icon` | Applicable | Shared / automated | `status` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `status` | `description` | Applicable | Shared / automated | `status` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `status` | `long-text` | Applicable | Shared / automated | `status` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `status` | `light` | Applicable | Shared / automated | `status` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `status` | `dark` | Applicable | Shared / automated | `status` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `status` | `skeleton` | Applicable | Shared / automated | `status` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `status` | `value` | Applicable | Family / automated | `status` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `tag` | `default` | Applicable | Family / automated | `tag` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `tag` | `icon` | Applicable | Shared / automated | `tag` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `tag` | `description` | Applicable | Shared / automated | `tag` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `tag` | `long-text` | Applicable | Shared / automated | `tag` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `tag` | `light` | Applicable | Shared / automated | `tag` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `tag` | `dark` | Applicable | Shared / automated | `tag` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `tag` | `skeleton` | Applicable | Shared / automated | `tag` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `tag` | `value` | Applicable | Family / automated | `tag` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `avatar` | `default` | Applicable | Family / automated | `avatar` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `avatar` | `icon` | Applicable | Shared / automated | `avatar` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `avatar` | `description` | Applicable | Shared / automated | `avatar` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `avatar` | `long-text` | Applicable | Shared / automated | `avatar` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `avatar` | `light` | Applicable | Shared / automated | `avatar` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `avatar` | `dark` | Applicable | Shared / automated | `avatar` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `avatar` | `skeleton` | Applicable | Shared / automated | `avatar` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `avatar` | `value` | Applicable | Family / automated | `avatar` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `text` | `default` | Applicable | Family / automated | `input` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `text` | `icon` | Applicable | Shared / automated | `input` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `text` | `description` | Applicable | Shared / automated | `input` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `text` | `long-text` | Applicable | Shared / automated | `input` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `text` | `light` | Applicable | Shared / automated | `input` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `text` | `dark` | Applicable | Shared / automated | `input` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `text` | `skeleton` | Applicable | Shared / automated | `input` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `text` | `value` | Applicable | Automated | `input` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `text` | `disabled` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `text` | `readonly` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `text` | `saving` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `text` | `error` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `text` | `cancel` | Applicable | Family / automated | `input` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `text` | `empty` | Applicable | Family / automated | `input` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `text` | `invalid` | Applicable | Family / automated | `input` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `textarea` | `default` | Applicable | Family / automated | `textarea` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `textarea` | `icon` | Applicable | Shared / automated | `textarea` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `textarea` | `description` | Applicable | Shared / automated | `textarea` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `textarea` | `long-text` | Applicable | Shared / automated | `textarea` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `textarea` | `light` | Applicable | Shared / automated | `textarea` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `textarea` | `dark` | Applicable | Shared / automated | `textarea` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `textarea` | `skeleton` | Applicable | Shared / automated | `textarea` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `textarea` | `value` | Applicable | Automated | `textarea` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `textarea` | `disabled` | Applicable | Shared / automated | `textarea` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `textarea` | `readonly` | Applicable | Shared / automated | `textarea` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `textarea` | `saving` | Applicable | Shared / automated | `textarea` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `textarea` | `error` | Applicable | Shared / automated | `textarea` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `textarea` | `cancel` | Applicable | Family / automated | `textarea` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `textarea` | `empty` | Applicable | Family / automated | `textarea` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `textarea` | `invalid` | Applicable | Family / automated | `textarea` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `password` | `default` | Applicable | Family / automated | `input` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `password` | `icon` | Applicable | Shared / automated | `input` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `password` | `description` | Applicable | Shared / automated | `input` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `password` | `long-text` | Applicable | Shared / automated | `input` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `password` | `light` | Applicable | Shared / automated | `input` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `password` | `dark` | Applicable | Shared / automated | `input` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `password` | `skeleton` | Applicable | Shared / automated | `input` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `password` | `value` | Applicable | Automated | `input` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `password` | `disabled` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `password` | `readonly` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `password` | `saving` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `password` | `error` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `password` | `cancel` | Applicable | Family / automated | `input` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `password` | `empty` | Applicable | Family / automated | `input` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `password` | `invalid` | Applicable | Family / automated | `input` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `number` | `default` | Applicable | Family / automated | `input` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `number` | `icon` | Applicable | Shared / automated | `input` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `number` | `description` | Applicable | Shared / automated | `input` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `number` | `long-text` | Applicable | Shared / automated | `input` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `number` | `light` | Applicable | Shared / automated | `input` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `number` | `dark` | Applicable | Shared / automated | `input` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `number` | `skeleton` | Applicable | Shared / automated | `input` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `number` | `value` | Applicable | Automated | `input` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `number` | `disabled` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `number` | `readonly` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `number` | `saving` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `number` | `error` | Applicable | Shared / automated | `input` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `number` | `cancel` | Applicable | Family / automated | `input` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `number` | `empty` | Applicable | Family / automated | `input` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `number` | `invalid` | Applicable | Family / automated | `input` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `stepper` | `default` | Applicable | Family / automated | `stepper` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `stepper` | `icon` | Applicable | Shared / automated | `stepper` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `stepper` | `description` | Applicable | Shared / automated | `stepper` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `stepper` | `long-text` | Applicable | Shared / automated | `stepper` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `stepper` | `light` | Applicable | Shared / automated | `stepper` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `stepper` | `dark` | Applicable | Shared / automated | `stepper` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `stepper` | `skeleton` | Applicable | Shared / automated | `stepper` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `stepper` | `value` | Applicable | Automated | `stepper` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `stepper` | `disabled` | Applicable | Shared / automated | `stepper` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `stepper` | `readonly` | Applicable | Shared / automated | `stepper` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `stepper` | `saving` | Applicable | Shared / automated | `stepper` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `stepper` | `error` | Applicable | Shared / automated | `stepper` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `switch` | `default` | Applicable | Family / automated | `switch` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `switch` | `icon` | Applicable | Shared / automated | `switch` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `switch` | `description` | Applicable | Shared / automated | `switch` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `switch` | `long-text` | Applicable | Shared / automated | `switch` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `switch` | `light` | Applicable | Shared / automated | `switch` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `switch` | `dark` | Applicable | Shared / automated | `switch` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `switch` | `skeleton` | Applicable | Shared / automated | `switch` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `switch` | `value` | Applicable | Automated | `switch` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `switch` | `disabled` | Applicable | Shared / automated | `switch` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `switch` | `readonly` | Applicable | Shared / automated | `switch` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `switch` | `saving` | Applicable | Shared / automated | `switch` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `switch` | `error` | Applicable | Shared / automated | `switch` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox` | `default` | Applicable | Family / automated | `checkbox` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `checkbox` | `icon` | Applicable | Shared / automated | `checkbox` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `checkbox` | `description` | Applicable | Shared / automated | `checkbox` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `checkbox` | `long-text` | Applicable | Shared / automated | `checkbox` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `checkbox` | `light` | Applicable | Shared / automated | `checkbox` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `checkbox` | `dark` | Applicable | Shared / automated | `checkbox` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `checkbox` | `skeleton` | Applicable | Shared / automated | `checkbox` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `checkbox` | `value` | Applicable | Automated | `checkbox` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `checkbox` | `disabled` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox` | `readonly` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox` | `saving` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox` | `error` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `radio-group` | `default` | Applicable | Family / automated | `radio` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `radio-group` | `icon` | Applicable | Shared / automated | `radio` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `radio-group` | `description` | Applicable | Shared / automated | `radio` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `radio-group` | `long-text` | Applicable | Shared / automated | `radio` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `radio-group` | `light` | Applicable | Shared / automated | `radio` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `radio-group` | `dark` | Applicable | Shared / automated | `radio` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `radio-group` | `skeleton` | Applicable | Shared / automated | `radio` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `radio-group` | `value` | Applicable | Automated | `radio` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `radio-group` | `disabled` | Applicable | Shared / automated | `radio` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `radio-group` | `readonly` | Applicable | Shared / automated | `radio` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `radio-group` | `saving` | Applicable | Shared / automated | `radio` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `radio-group` | `error` | Applicable | Shared / automated | `radio` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `radio-group` | `cancel` | Applicable | Family / automated | `radio` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `checkbox-group` | `default` | Applicable | Family / automated | `checkbox` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `checkbox-group` | `icon` | Applicable | Shared / automated | `checkbox` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `checkbox-group` | `description` | Applicable | Shared / automated | `checkbox` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `checkbox-group` | `long-text` | Applicable | Shared / automated | `checkbox` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `checkbox-group` | `light` | Applicable | Shared / automated | `checkbox` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `checkbox-group` | `dark` | Applicable | Shared / automated | `checkbox` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `checkbox-group` | `skeleton` | Applicable | Shared / automated | `checkbox` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `checkbox-group` | `value` | Applicable | Automated | `checkbox` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `checkbox-group` | `disabled` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox-group` | `readonly` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox-group` | `saving` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox-group` | `error` | Applicable | Shared / automated | `checkbox` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `checkbox-group` | `cancel` | Applicable | Family / automated | `checkbox` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `checkbox-group` | `empty` | Applicable | Family / automated | `checkbox` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `action-sheet` | `default` | Applicable | Family / automated | `action-sheet` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `action-sheet` | `icon` | Applicable | Shared / automated | `action-sheet` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `action-sheet` | `description` | Applicable | Shared / automated | `action-sheet` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `action-sheet` | `long-text` | Applicable | Shared / automated | `action-sheet` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `action-sheet` | `light` | Applicable | Shared / automated | `action-sheet` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `action-sheet` | `dark` | Applicable | Shared / automated | `action-sheet` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `action-sheet` | `skeleton` | Applicable | Shared / automated | `action-sheet` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `action-sheet` | `value` | Applicable | Automated | `action-sheet` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `action-sheet` | `disabled` | Applicable | Shared / automated | `action-sheet` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `action-sheet` | `readonly` | Applicable | Shared / automated | `action-sheet` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `action-sheet` | `saving` | Applicable | Shared / automated | `action-sheet` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `action-sheet` | `error` | Applicable | Shared / automated | `action-sheet` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `action-sheet` | `cancel` | Applicable | Family / automated | `action-sheet` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `picker` | `default` | Applicable | Family / automated | `picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `picker` | `icon` | Applicable | Shared / automated | `picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `picker` | `description` | Applicable | Shared / automated | `picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `picker` | `long-text` | Applicable | Shared / automated | `picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `picker` | `light` | Applicable | Shared / automated | `picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `picker` | `dark` | Applicable | Shared / automated | `picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `picker` | `skeleton` | Applicable | Shared / automated | `picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `picker` | `value` | Applicable | Automated | `picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `picker` | `disabled` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `picker` | `readonly` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `picker` | `saving` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `picker` | `error` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `picker` | `cancel` | Applicable | Family / automated | `picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `picker` | `empty` | Applicable | Family / automated | `picker` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `cascader` | `default` | Applicable | Family / automated | `cascader` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `cascader` | `icon` | Applicable | Shared / automated | `cascader` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `cascader` | `description` | Applicable | Shared / automated | `cascader` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `cascader` | `long-text` | Applicable | Shared / automated | `cascader` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `cascader` | `light` | Applicable | Shared / automated | `cascader` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `cascader` | `dark` | Applicable | Shared / automated | `cascader` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `cascader` | `skeleton` | Applicable | Shared / automated | `cascader` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `cascader` | `value` | Applicable | Automated | `cascader` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `cascader` | `disabled` | Applicable | Shared / automated | `cascader` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `cascader` | `readonly` | Applicable | Shared / automated | `cascader` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `cascader` | `saving` | Applicable | Shared / automated | `cascader` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `cascader` | `error` | Applicable | Shared / automated | `cascader` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `cascader` | `cancel` | Applicable | Family / automated | `cascader` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `cascader` | `empty` | Applicable | Family / automated | `cascader` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `tree-select` | `default` | Applicable | Family / automated | `tree-select` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `tree-select` | `icon` | Applicable | Shared / automated | `tree-select` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `tree-select` | `description` | Applicable | Shared / automated | `tree-select` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `tree-select` | `long-text` | Applicable | Shared / automated | `tree-select` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `tree-select` | `light` | Applicable | Shared / automated | `tree-select` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `tree-select` | `dark` | Applicable | Shared / automated | `tree-select` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `tree-select` | `skeleton` | Applicable | Shared / automated | `tree-select` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `tree-select` | `value` | Applicable | Automated | `tree-select` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `tree-select` | `disabled` | Applicable | Shared / automated | `tree-select` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `tree-select` | `readonly` | Applicable | Shared / automated | `tree-select` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `tree-select` | `saving` | Applicable | Shared / automated | `tree-select` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `tree-select` | `error` | Applicable | Shared / automated | `tree-select` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `tree-select` | `cancel` | Applicable | Family / automated | `tree-select` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `tree-select` | `empty` | Applicable | Family / automated | `tree-select` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `segmented` | `default` | Applicable | Family / automated | `segmented` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `segmented` | `icon` | Applicable | Shared / automated | `segmented` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `segmented` | `description` | Applicable | Shared / automated | `segmented` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `segmented` | `long-text` | Applicable | Shared / automated | `segmented` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `segmented` | `light` | Applicable | Shared / automated | `segmented` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `segmented` | `dark` | Applicable | Shared / automated | `segmented` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `segmented` | `skeleton` | Applicable | Shared / automated | `segmented` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `segmented` | `value` | Applicable | Automated | `segmented` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `segmented` | `disabled` | Applicable | Shared / automated | `segmented` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `segmented` | `readonly` | Applicable | Shared / automated | `segmented` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `segmented` | `saving` | Applicable | Shared / automated | `segmented` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `segmented` | `error` | Applicable | Shared / automated | `segmented` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `slider` | `default` | Applicable | Family / automated | `slider` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `slider` | `icon` | Applicable | Shared / automated | `slider` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `slider` | `description` | Applicable | Shared / automated | `slider` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `slider` | `long-text` | Applicable | Shared / automated | `slider` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `slider` | `light` | Applicable | Shared / automated | `slider` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `slider` | `dark` | Applicable | Shared / automated | `slider` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `slider` | `skeleton` | Applicable | Shared / automated | `slider` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `slider` | `value` | Applicable | Automated | `slider` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `slider` | `disabled` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `slider` | `readonly` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `slider` | `saving` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `slider` | `error` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `range-slider` | `default` | Applicable | Family / automated | `slider` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `range-slider` | `icon` | Applicable | Shared / automated | `slider` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `range-slider` | `description` | Applicable | Shared / automated | `slider` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `range-slider` | `long-text` | Applicable | Shared / automated | `slider` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `range-slider` | `light` | Applicable | Shared / automated | `slider` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `range-slider` | `dark` | Applicable | Shared / automated | `slider` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `range-slider` | `skeleton` | Applicable | Shared / automated | `slider` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `range-slider` | `value` | Applicable | Automated | `slider` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `range-slider` | `disabled` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `range-slider` | `readonly` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `range-slider` | `saving` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `range-slider` | `error` | Applicable | Shared / automated | `slider` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `rate` | `default` | Applicable | Family / automated | `rate` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `rate` | `icon` | Applicable | Shared / automated | `rate` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `rate` | `description` | Applicable | Shared / automated | `rate` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `rate` | `long-text` | Applicable | Shared / automated | `rate` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `rate` | `light` | Applicable | Shared / automated | `rate` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `rate` | `dark` | Applicable | Shared / automated | `rate` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `rate` | `skeleton` | Applicable | Shared / automated | `rate` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `rate` | `value` | Applicable | Automated | `rate` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `rate` | `disabled` | Applicable | Shared / automated | `rate` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `rate` | `readonly` | Applicable | Shared / automated | `rate` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `rate` | `saving` | Applicable | Shared / automated | `rate` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `rate` | `error` | Applicable | Shared / automated | `rate` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `color-picker` | `default` | Applicable | Family / automated | `color-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `color-picker` | `icon` | Applicable | Shared / automated | `color-picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `color-picker` | `description` | Applicable | Shared / automated | `color-picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `color-picker` | `long-text` | Applicable | Shared / automated | `color-picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `color-picker` | `light` | Applicable | Shared / automated | `color-picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `color-picker` | `dark` | Applicable | Shared / automated | `color-picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `color-picker` | `skeleton` | Applicable | Shared / automated | `color-picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `color-picker` | `value` | Applicable | Automated | `color-picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `color-picker` | `disabled` | Applicable | Shared / automated | `color-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `color-picker` | `readonly` | Applicable | Shared / automated | `color-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `color-picker` | `saving` | Applicable | Shared / automated | `color-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `color-picker` | `error` | Applicable | Shared / automated | `color-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `color-picker` | `cancel` | Applicable | Family / automated | `color-picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `calendar` | `default` | Applicable | Family / automated | `calendar` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `calendar` | `icon` | Applicable | Shared / automated | `calendar` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `calendar` | `description` | Applicable | Shared / automated | `calendar` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `calendar` | `long-text` | Applicable | Shared / automated | `calendar` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `calendar` | `light` | Applicable | Shared / automated | `calendar` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `calendar` | `dark` | Applicable | Shared / automated | `calendar` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `calendar` | `skeleton` | Applicable | Shared / automated | `calendar` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `calendar` | `value` | Applicable | Automated | `calendar` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `calendar` | `disabled` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `calendar` | `readonly` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `calendar` | `saving` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `calendar` | `error` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `calendar` | `cancel` | Applicable | Family / automated | `calendar` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `date-range` | `default` | Applicable | Family / automated | `calendar` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `date-range` | `icon` | Applicable | Shared / automated | `calendar` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `date-range` | `description` | Applicable | Shared / automated | `calendar` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `date-range` | `long-text` | Applicable | Shared / automated | `calendar` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `date-range` | `light` | Applicable | Shared / automated | `calendar` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `date-range` | `dark` | Applicable | Shared / automated | `calendar` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `date-range` | `skeleton` | Applicable | Shared / automated | `calendar` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `date-range` | `value` | Applicable | Automated | `calendar` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `date-range` | `disabled` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-range` | `readonly` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-range` | `saving` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-range` | `error` | Applicable | Shared / automated | `calendar` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-range` | `cancel` | Applicable | Family / automated | `calendar` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `date-picker` | `default` | Applicable | Family / automated | `datetime-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `date-picker` | `icon` | Applicable | Shared / automated | `datetime-picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `date-picker` | `description` | Applicable | Shared / automated | `datetime-picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `date-picker` | `long-text` | Applicable | Shared / automated | `datetime-picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `date-picker` | `light` | Applicable | Shared / automated | `datetime-picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `date-picker` | `dark` | Applicable | Shared / automated | `datetime-picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `date-picker` | `skeleton` | Applicable | Shared / automated | `datetime-picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `date-picker` | `value` | Applicable | Automated | `datetime-picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `date-picker` | `disabled` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-picker` | `readonly` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-picker` | `saving` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-picker` | `error` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `date-picker` | `cancel` | Applicable | Family / automated | `datetime-picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `time-picker` | `default` | Applicable | Family / automated | `datetime-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `time-picker` | `icon` | Applicable | Shared / automated | `datetime-picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `time-picker` | `description` | Applicable | Shared / automated | `datetime-picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `time-picker` | `long-text` | Applicable | Shared / automated | `datetime-picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `time-picker` | `light` | Applicable | Shared / automated | `datetime-picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `time-picker` | `dark` | Applicable | Shared / automated | `datetime-picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `time-picker` | `skeleton` | Applicable | Shared / automated | `datetime-picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `time-picker` | `value` | Applicable | Automated | `datetime-picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `time-picker` | `disabled` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `time-picker` | `readonly` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `time-picker` | `saving` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `time-picker` | `error` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `time-picker` | `cancel` | Applicable | Family / automated | `datetime-picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `datetime-picker` | `default` | Applicable | Family / automated | `datetime-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `datetime-picker` | `icon` | Applicable | Shared / automated | `datetime-picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `datetime-picker` | `description` | Applicable | Shared / automated | `datetime-picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `datetime-picker` | `long-text` | Applicable | Shared / automated | `datetime-picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `datetime-picker` | `light` | Applicable | Shared / automated | `datetime-picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `datetime-picker` | `dark` | Applicable | Shared / automated | `datetime-picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `datetime-picker` | `skeleton` | Applicable | Shared / automated | `datetime-picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `datetime-picker` | `value` | Applicable | Automated | `datetime-picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `datetime-picker` | `disabled` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `datetime-picker` | `readonly` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `datetime-picker` | `saving` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `datetime-picker` | `error` | Applicable | Shared / automated | `datetime-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `datetime-picker` | `cancel` | Applicable | Family / automated | `datetime-picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `duration` | `default` | Applicable | Family / automated | `picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `duration` | `icon` | Applicable | Shared / automated | `picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `duration` | `description` | Applicable | Shared / automated | `picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `duration` | `long-text` | Applicable | Shared / automated | `picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `duration` | `light` | Applicable | Shared / automated | `picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `duration` | `dark` | Applicable | Shared / automated | `picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `duration` | `skeleton` | Applicable | Shared / automated | `picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `duration` | `value` | Applicable | Automated | `picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `duration` | `disabled` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `duration` | `readonly` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `duration` | `saving` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `duration` | `error` | Applicable | Shared / automated | `picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `duration` | `cancel` | Applicable | Family / automated | `picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `duration` | `empty` | Applicable | Family / automated | `picker` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `file-picker` | `default` | Applicable | Family / automated | `file-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `file-picker` | `icon` | Applicable | Shared / automated | `file-picker` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `file-picker` | `description` | Applicable | Shared / automated | `file-picker` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `file-picker` | `long-text` | Applicable | Shared / automated | `file-picker` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `file-picker` | `light` | Applicable | Shared / automated | `file-picker` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `file-picker` | `dark` | Applicable | Shared / automated | `file-picker` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `file-picker` | `skeleton` | Applicable | Shared / automated | `file-picker` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `file-picker` | `value` | Applicable | Automated | `file-picker` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `file-picker` | `disabled` | Applicable | Shared / automated | `file-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-picker` | `readonly` | Applicable | Shared / automated | `file-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-picker` | `saving` | Applicable | Shared / automated | `file-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-picker` | `error` | Applicable | Shared / automated | `file-picker` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-picker` | `cancel` | Applicable | Family / automated | `file-picker` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `file-picker` | `empty` | Applicable | Family / automated | `file-picker` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `file-upload` | `default` | Applicable | Family / automated | `upload` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `file-upload` | `icon` | Applicable | Shared / automated | `upload` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `file-upload` | `description` | Applicable | Shared / automated | `upload` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `file-upload` | `long-text` | Applicable | Shared / automated | `upload` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `file-upload` | `light` | Applicable | Shared / automated | `upload` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `file-upload` | `dark` | Applicable | Shared / automated | `upload` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `file-upload` | `skeleton` | Applicable | Shared / automated | `upload` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `file-upload` | `value` | Applicable | Automated | `upload` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `file-upload` | `disabled` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-upload` | `readonly` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-upload` | `saving` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-upload` | `error` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `file-upload` | `cancel` | Applicable | Family / automated | `upload` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `file-upload` | `empty` | Applicable | Family / automated | `upload` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `file-upload` | `invalid` | Applicable | Family / automated | `upload` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `image-upload` | `default` | Applicable | Family / automated | `upload` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `image-upload` | `icon` | Applicable | Shared / automated | `upload` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `image-upload` | `description` | Applicable | Shared / automated | `upload` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `image-upload` | `long-text` | Applicable | Shared / automated | `upload` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `image-upload` | `light` | Applicable | Shared / automated | `upload` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `image-upload` | `dark` | Applicable | Shared / automated | `upload` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `image-upload` | `skeleton` | Applicable | Shared / automated | `upload` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `image-upload` | `value` | Applicable | Automated | `upload` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `image-upload` | `disabled` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `image-upload` | `readonly` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `image-upload` | `saving` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `image-upload` | `error` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `image-upload` | `cancel` | Applicable | Family / automated | `upload` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `image-upload` | `empty` | Applicable | Family / automated | `upload` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `image-upload` | `invalid` | Applicable | Family / automated | `upload` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `avatar-upload` | `default` | Applicable | Family / automated | `upload` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `avatar-upload` | `icon` | Applicable | Shared / automated | `upload` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `avatar-upload` | `description` | Applicable | Shared / automated | `upload` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `avatar-upload` | `long-text` | Applicable | Shared / automated | `upload` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `avatar-upload` | `light` | Applicable | Shared / automated | `upload` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `avatar-upload` | `dark` | Applicable | Shared / automated | `upload` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `avatar-upload` | `skeleton` | Applicable | Shared / automated | `upload` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `avatar-upload` | `value` | Applicable | Automated | `upload` · Commit using the production binding model and verify recorded writes and committed value | bindings.spec.ts: routes values and rejects a wrong type |
| `avatar-upload` | `disabled` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `avatar-upload` | `readonly` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `avatar-upload` | `saving` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `avatar-upload` | `error` | Applicable | Shared / automated | `upload` · Exercise the real binding operation with a deferred result and assert permissions, pending rejection, rollback and retry | bindings.spec.ts: read-only, disabled, pending retry, failure rollback and late abort |
| `avatar-upload` | `cancel` | Applicable | Family / automated | `upload` · Open and cancel the actual control before writing | editor-interactions.spec.ts: cancels native editor / e2e Calendar and group options |
| `avatar-upload` | `empty` | Applicable | Family / automated | `upload` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `avatar-upload` | `invalid` | Applicable | Family / automated | `upload` · Enter invalid value and verify original value and error feedback | editor-interactions.spec.ts: validation / e2e Input cancel |
| `navigation` | `default` | Applicable | Family / automated | `navigation` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `navigation` | `icon` | Applicable | Shared / automated | `navigation` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `navigation` | `description` | Applicable | Shared / automated | `navigation` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `navigation` | `long-text` | Applicable | Shared / automated | `navigation` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `navigation` | `light` | Applicable | Shared / automated | `navigation` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `navigation` | `dark` | Applicable | Shared / automated | `navigation` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `navigation` | `skeleton` | Applicable | Shared / automated | `navigation` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `navigation` | `disabled` | Applicable | Automated | `navigation` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `navigation` | `pending` | Applicable | Shared / automated | `navigation` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `navigation` | `error` | Applicable | Shared / automated | `navigation` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `navigation` | `success` | Applicable | Shared / automated | `navigation` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `external-link` | `default` | Applicable | Family / automated | `external-link` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `external-link` | `icon` | Applicable | Shared / automated | `external-link` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `external-link` | `description` | Applicable | Shared / automated | `external-link` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `external-link` | `long-text` | Applicable | Shared / automated | `external-link` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `external-link` | `light` | Applicable | Shared / automated | `external-link` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `external-link` | `dark` | Applicable | Shared / automated | `external-link` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `external-link` | `skeleton` | Applicable | Shared / automated | `external-link` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `external-link` | `disabled` | Applicable | Automated | `external-link` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `external-link` | `pending` | Applicable | Shared / automated | `external-link` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `external-link` | `error` | Applicable | Shared / automated | `external-link` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `external-link` | `success` | Applicable | Shared / automated | `external-link` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action` | `default` | Applicable | Family / automated | `action` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `action` | `icon` | Applicable | Shared / automated | `action` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `action` | `description` | Applicable | Shared / automated | `action` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `action` | `long-text` | Applicable | Shared / automated | `action` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `action` | `light` | Applicable | Shared / automated | `action` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `action` | `dark` | Applicable | Shared / automated | `action` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `action` | `skeleton` | Applicable | Shared / automated | `action` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `action` | `disabled` | Applicable | Automated | `action` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `action` | `pending` | Applicable | Shared / automated | `action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action` | `error` | Applicable | Shared / automated | `action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action` | `success` | Applicable | Shared / automated | `action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action-menu` | `default` | Applicable | Family / automated | `action-sheet` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `action-menu` | `icon` | Applicable | Shared / automated | `action-sheet` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `action-menu` | `description` | Applicable | Shared / automated | `action-sheet` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `action-menu` | `long-text` | Applicable | Shared / automated | `action-sheet` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `action-menu` | `light` | Applicable | Shared / automated | `action-sheet` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `action-menu` | `dark` | Applicable | Shared / automated | `action-sheet` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `action-menu` | `skeleton` | Applicable | Shared / automated | `action-sheet` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `action-menu` | `disabled` | Applicable | Automated | `action-sheet` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `action-menu` | `pending` | Applicable | Shared / automated | `action-sheet` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action-menu` | `error` | Applicable | Shared / automated | `action-sheet` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action-menu` | `success` | Applicable | Shared / automated | `action-sheet` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `action-menu` | `cancel` | Applicable | Shared / automated | `action-sheet` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `confirm-action` | `default` | Applicable | Family / automated | `confirm-action` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `confirm-action` | `icon` | Applicable | Shared / automated | `confirm-action` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `confirm-action` | `description` | Applicable | Shared / automated | `confirm-action` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `confirm-action` | `long-text` | Applicable | Shared / automated | `confirm-action` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `confirm-action` | `light` | Applicable | Shared / automated | `confirm-action` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `confirm-action` | `dark` | Applicable | Shared / automated | `confirm-action` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `confirm-action` | `skeleton` | Applicable | Shared / automated | `confirm-action` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `confirm-action` | `disabled` | Applicable | Automated | `confirm-action` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `confirm-action` | `pending` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `confirm-action` | `error` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `confirm-action` | `success` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `confirm-action` | `cancel` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `danger-action` | `default` | Applicable | Family / automated | `confirm-action` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `danger-action` | `icon` | Applicable | Shared / automated | `confirm-action` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `danger-action` | `description` | Applicable | Shared / automated | `confirm-action` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `danger-action` | `long-text` | Applicable | Shared / automated | `confirm-action` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `danger-action` | `light` | Applicable | Shared / automated | `confirm-action` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `danger-action` | `dark` | Applicable | Shared / automated | `confirm-action` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `danger-action` | `skeleton` | Applicable | Shared / automated | `confirm-action` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `danger-action` | `disabled` | Applicable | Automated | `confirm-action` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `danger-action` | `pending` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `danger-action` | `error` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `danger-action` | `success` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `danger-action` | `cancel` | Applicable | Shared / automated | `confirm-action` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `download` | `default` | Applicable | Family / automated | `download` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `download` | `icon` | Applicable | Shared / automated | `download` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `download` | `description` | Applicable | Shared / automated | `download` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `download` | `long-text` | Applicable | Shared / automated | `download` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `download` | `light` | Applicable | Shared / automated | `download` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `download` | `dark` | Applicable | Shared / automated | `download` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `download` | `skeleton` | Applicable | Shared / automated | `download` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `download` | `disabled` | Applicable | Automated | `download` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `download` | `pending` | Applicable | Shared / automated | `download` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `download` | `error` | Applicable | Shared / automated | `download` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `download` | `success` | Applicable | Shared / automated | `download` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `share` | `default` | Applicable | Family / automated | `share` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `share` | `icon` | Applicable | Shared / automated | `share` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `share` | `description` | Applicable | Shared / automated | `share` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `share` | `long-text` | Applicable | Shared / automated | `share` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `share` | `light` | Applicable | Shared / automated | `share` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `share` | `dark` | Applicable | Shared / automated | `share` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `share` | `skeleton` | Applicable | Shared / automated | `share` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `share` | `disabled` | Applicable | Automated | `share` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `share` | `pending` | Applicable | Shared / automated | `share` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `share` | `error` | Applicable | Shared / automated | `share` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `share` | `success` | Applicable | Shared / automated | `share` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-navigation` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `swipe-navigation` | `icon` | Applicable | Shared / automated | `swipe-cell` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `swipe-navigation` | `description` | Applicable | Shared / automated | `swipe-cell` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `swipe-navigation` | `long-text` | Applicable | Shared / automated | `swipe-cell` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `swipe-navigation` | `light` | Applicable | Shared / automated | `swipe-cell` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-navigation` | `dark` | Applicable | Shared / automated | `swipe-cell` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-navigation` | `skeleton` | Applicable | Shared / automated | `swipe-cell` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `swipe-navigation` | `disabled` | Applicable | Automated | `swipe-cell` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `swipe-navigation` | `pending` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-navigation` | `error` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-navigation` | `success` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-navigation` | `cancel` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-navigation` | `swipe-closed` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-navigation` | `swipe-open` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-navigation` | `swipe-switch` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-navigation` | `swipe-cancel` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-navigation` | `keyboard` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-avatar` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `swipe-avatar` | `icon` | Applicable | Shared / automated | `swipe-cell` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `swipe-avatar` | `description` | Applicable | Shared / automated | `swipe-cell` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `swipe-avatar` | `long-text` | Applicable | Shared / automated | `swipe-cell` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `swipe-avatar` | `light` | Applicable | Shared / automated | `swipe-cell` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-avatar` | `dark` | Applicable | Shared / automated | `swipe-cell` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-avatar` | `skeleton` | Applicable | Shared / automated | `swipe-cell` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `swipe-avatar` | `disabled` | Applicable | Automated | `swipe-cell` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `swipe-avatar` | `pending` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-avatar` | `error` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-avatar` | `success` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-avatar` | `cancel` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-avatar` | `swipe-closed` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-avatar` | `swipe-open` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-avatar` | `swipe-switch` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-avatar` | `swipe-cancel` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-avatar` | `keyboard` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-status` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `swipe-status` | `icon` | Applicable | Shared / automated | `swipe-cell` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `swipe-status` | `description` | Applicable | Shared / automated | `swipe-cell` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `swipe-status` | `long-text` | Applicable | Shared / automated | `swipe-cell` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `swipe-status` | `light` | Applicable | Shared / automated | `swipe-cell` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-status` | `dark` | Applicable | Shared / automated | `swipe-cell` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-status` | `skeleton` | Applicable | Shared / automated | `swipe-cell` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `swipe-status` | `value` | Applicable | Family / automated | `swipe-cell` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `swipe-status` | `disabled` | Applicable | Automated | `swipe-cell` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `swipe-status` | `pending` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-status` | `error` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-status` | `success` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-status` | `cancel` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-status` | `swipe-closed` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-status` | `swipe-open` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-status` | `swipe-switch` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-status` | `swipe-cancel` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-status` | `keyboard` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-action` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `swipe-action` | `icon` | Applicable | Shared / automated | `swipe-cell` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `swipe-action` | `description` | Applicable | Shared / automated | `swipe-cell` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `swipe-action` | `long-text` | Applicable | Shared / automated | `swipe-cell` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `swipe-action` | `light` | Applicable | Shared / automated | `swipe-cell` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-action` | `dark` | Applicable | Shared / automated | `swipe-cell` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-action` | `skeleton` | Applicable | Shared / automated | `swipe-cell` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `swipe-action` | `disabled` | Applicable | Automated | `swipe-cell` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `swipe-action` | `pending` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-action` | `error` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-action` | `success` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-action` | `cancel` | Applicable | Shared / automated | `swipe-cell` · Activate native Cell, ActionSheet, Dialog or Swipe play path; verify adapter counts, busy, rejection and recovery | matrix-actions.spec.ts: blocks repeats while pending |
| `swipe-action` | `swipe-closed` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-action` | `swipe-open` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-action` | `swipe-switch` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-action` | `swipe-cancel` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-action` | `keyboard` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `form-dialog` | `default` | Applicable | Family / automated | `form-entry` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `form-dialog` | `icon` | Applicable | Shared / automated | `form-entry` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `form-dialog` | `description` | Applicable | Shared / automated | `form-entry` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `form-dialog` | `long-text` | Applicable | Shared / automated | `form-entry` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `form-dialog` | `light` | Applicable | Shared / automated | `form-entry` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `form-dialog` | `dark` | Applicable | Shared / automated | `form-entry` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `form-dialog` | `skeleton` | Applicable | Shared / automated | `form-entry` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `form-dialog` | `disabled` | Applicable | Automated | `form-entry` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `form-dialog` | `pending` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-dialog` | `error` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-dialog` | `success` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-dialog` | `cancel` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-dialog` | `invalid` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-dialog` | `saving` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-page` | `default` | Applicable | Family / automated | `form-entry` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `form-page` | `icon` | Applicable | Shared / automated | `form-entry` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `form-page` | `description` | Applicable | Shared / automated | `form-entry` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `form-page` | `long-text` | Applicable | Shared / automated | `form-entry` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `form-page` | `light` | Applicable | Shared / automated | `form-entry` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `form-page` | `dark` | Applicable | Shared / automated | `form-entry` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `form-page` | `skeleton` | Applicable | Shared / automated | `form-entry` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `form-page` | `disabled` | Applicable | Automated | `form-entry` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `form-page` | `pending` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-page` | `error` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-page` | `success` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-page` | `cancel` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-page` | `invalid` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `form-page` | `saving` | Applicable | Form / automated | `form-entry` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts registered Widgets |
| `swipe-form-page` | `icon` | Applicable | Shared / automated | `swipe-cell` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `swipe-form-page` | `description` | Applicable | Shared / automated | `swipe-cell` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `swipe-form-page` | `long-text` | Applicable | Shared / automated | `swipe-cell` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `swipe-form-page` | `light` | Applicable | Shared / automated | `swipe-cell` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-form-page` | `dark` | Applicable | Shared / automated | `swipe-cell` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `swipe-form-page` | `skeleton` | Applicable | Shared / automated | `swipe-cell` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `swipe-form-page` | `disabled` | Applicable | Automated | `swipe-cell` · Inspect unavailable native row and enforce no activation | page.spec.ts: removes native arrows for disabled Widgets / matrix-actions.spec.ts |
| `swipe-form-page` | `pending` | Applicable | Form / automated | `swipe-cell` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `error` | Applicable | Form / automated | `swipe-cell` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `success` | Applicable | Form / automated | `swipe-cell` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `cancel` | Applicable | Form / automated | `swipe-cell` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `invalid` | Applicable | Form / automated | `swipe-cell` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `saving` | Applicable | Form / automated | `swipe-cell` · Submit or leave via native Form/FormItem and verify state, errors, draft and route | page.spec.ts: validates a native Form / e2e: compact validation and native Form cards |
| `swipe-form-page` | `swipe-closed` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-form-page` | `swipe-open` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-form-page` | `swipe-switch` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-form-page` | `swipe-cancel` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |
| `swipe-form-page` | `keyboard` | Applicable | Family / automated | `swipe-cell` · Operate native swipe gestures or keyboard path and observe panel visibility and actions | page.spec.ts: switches native swipe panels / e2e: registered SwipeCell actions |

## Other Widget states in the baseline inventory

Rows omitted from a kind’s declared baseline states have the following disposition. The independent production probes also exercise the Collapse disabled configuration even though it has no entry in the baseline state inventory.

| Widget | State | Applies | Reason or verification |
|---|---|---|---|
| `readonly` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `readonly` | `disabled` | N/A | The passive primary Cell has no action to disable. |
| `readonly` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `readonly` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `readonly` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `readonly` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `readonly` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `readonly` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `readonly` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `readonly` | `collapsed` | N/A | No CollapsePanel. |
| `readonly` | `expanded` | N/A | No CollapsePanel. |
| `readonly` | `hidden` | N/A | No revealable secret. |
| `readonly` | `shown` | N/A | No revealable secret. |
| `readonly` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `readonly` | `swipe-closed` | N/A | No SwipeCell. |
| `readonly` | `swipe-open` | N/A | No SwipeCell. |
| `readonly` | `swipe-switch` | N/A | No SwipeCell. |
| `readonly` | `swipe-cancel` | N/A | No SwipeCell. |
| `readonly` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `readonly-multiline` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `readonly-multiline` | `disabled` | N/A | The passive primary Cell has no action to disable. |
| `readonly-multiline` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `readonly-multiline` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `readonly-multiline` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `readonly-multiline` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `readonly-multiline` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `readonly-multiline` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `readonly-multiline` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `readonly-multiline` | `collapsed` | N/A | No CollapsePanel. |
| `readonly-multiline` | `expanded` | N/A | No CollapsePanel. |
| `readonly-multiline` | `hidden` | N/A | No revealable secret. |
| `readonly-multiline` | `shown` | N/A | No revealable secret. |
| `readonly-multiline` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `readonly-multiline` | `swipe-closed` | N/A | No SwipeCell. |
| `readonly-multiline` | `swipe-open` | N/A | No SwipeCell. |
| `readonly-multiline` | `swipe-switch` | N/A | No SwipeCell. |
| `readonly-multiline` | `swipe-cancel` | N/A | No SwipeCell. |
| `readonly-multiline` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `readonly-collapse` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `readonly-collapse` | `disabled` | Supplemental | page.spec.ts checks that the disabled native header cannot expand. |
| `readonly-collapse` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `readonly-collapse` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `readonly-collapse` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `readonly-collapse` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `readonly-collapse` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `readonly-collapse` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `readonly-collapse` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `readonly-collapse` | `hidden` | N/A | No revealable secret. |
| `readonly-collapse` | `shown` | N/A | No revealable secret. |
| `readonly-collapse` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `readonly-collapse` | `swipe-closed` | N/A | No SwipeCell. |
| `readonly-collapse` | `swipe-open` | N/A | No SwipeCell. |
| `readonly-collapse` | `swipe-switch` | N/A | No SwipeCell. |
| `readonly-collapse` | `swipe-cancel` | N/A | No SwipeCell. |
| `readonly-collapse` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `copy-text` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `copy-text` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `copy-text` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `copy-text` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `copy-text` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `copy-text` | `collapsed` | N/A | No CollapsePanel. |
| `copy-text` | `expanded` | N/A | No CollapsePanel. |
| `copy-text` | `hidden` | N/A | No revealable secret. |
| `copy-text` | `shown` | N/A | No revealable secret. |
| `copy-text` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `copy-text` | `swipe-closed` | N/A | No SwipeCell. |
| `copy-text` | `swipe-open` | N/A | No SwipeCell. |
| `copy-text` | `swipe-switch` | N/A | No SwipeCell. |
| `copy-text` | `swipe-cancel` | N/A | No SwipeCell. |
| `copy-text` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `secret` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `secret` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `secret` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `secret` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `secret` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `secret` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `secret` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `secret` | `collapsed` | N/A | No CollapsePanel. |
| `secret` | `expanded` | N/A | No CollapsePanel. |
| `secret` | `swipe-closed` | N/A | No SwipeCell. |
| `secret` | `swipe-open` | N/A | No SwipeCell. |
| `secret` | `swipe-switch` | N/A | No SwipeCell. |
| `secret` | `swipe-cancel` | N/A | No SwipeCell. |
| `secret` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `status` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `status` | `disabled` | N/A | The passive primary Cell has no action to disable. |
| `status` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `status` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `status` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `status` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `status` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `status` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `status` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `status` | `collapsed` | N/A | No CollapsePanel. |
| `status` | `expanded` | N/A | No CollapsePanel. |
| `status` | `hidden` | N/A | No revealable secret. |
| `status` | `shown` | N/A | No revealable secret. |
| `status` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `status` | `swipe-closed` | N/A | No SwipeCell. |
| `status` | `swipe-open` | N/A | No SwipeCell. |
| `status` | `swipe-switch` | N/A | No SwipeCell. |
| `status` | `swipe-cancel` | N/A | No SwipeCell. |
| `status` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `tag` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `tag` | `disabled` | N/A | The passive primary Cell has no action to disable. |
| `tag` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `tag` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `tag` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `tag` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `tag` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `tag` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `tag` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `tag` | `collapsed` | N/A | No CollapsePanel. |
| `tag` | `expanded` | N/A | No CollapsePanel. |
| `tag` | `hidden` | N/A | No revealable secret. |
| `tag` | `shown` | N/A | No revealable secret. |
| `tag` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `tag` | `swipe-closed` | N/A | No SwipeCell. |
| `tag` | `swipe-open` | N/A | No SwipeCell. |
| `tag` | `swipe-switch` | N/A | No SwipeCell. |
| `tag` | `swipe-cancel` | N/A | No SwipeCell. |
| `tag` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `avatar` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `avatar` | `disabled` | N/A | The passive primary Cell has no action to disable. |
| `avatar` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `avatar` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `avatar` | `error` | N/A | No write or action error path. The row only presents content or toggles its visible state. |
| `avatar` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `avatar` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `avatar` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `avatar` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `avatar` | `collapsed` | N/A | No CollapsePanel. |
| `avatar` | `expanded` | N/A | No CollapsePanel. |
| `avatar` | `hidden` | N/A | No revealable secret. |
| `avatar` | `shown` | N/A | No revealable secret. |
| `avatar` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `avatar` | `swipe-closed` | N/A | No SwipeCell. |
| `avatar` | `swipe-open` | N/A | No SwipeCell. |
| `avatar` | `swipe-switch` | N/A | No SwipeCell. |
| `avatar` | `swipe-cancel` | N/A | No SwipeCell. |
| `avatar` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `text` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `text` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `text` | `collapsed` | N/A | No CollapsePanel. |
| `text` | `expanded` | N/A | No CollapsePanel. |
| `text` | `hidden` | N/A | No revealable secret. |
| `text` | `shown` | N/A | No revealable secret. |
| `text` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `text` | `swipe-closed` | N/A | No SwipeCell. |
| `text` | `swipe-open` | N/A | No SwipeCell. |
| `text` | `swipe-switch` | N/A | No SwipeCell. |
| `text` | `swipe-cancel` | N/A | No SwipeCell. |
| `text` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `textarea` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `textarea` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `textarea` | `collapsed` | N/A | No CollapsePanel. |
| `textarea` | `expanded` | N/A | No CollapsePanel. |
| `textarea` | `hidden` | N/A | No revealable secret. |
| `textarea` | `shown` | N/A | No revealable secret. |
| `textarea` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `textarea` | `swipe-closed` | N/A | No SwipeCell. |
| `textarea` | `swipe-open` | N/A | No SwipeCell. |
| `textarea` | `swipe-switch` | N/A | No SwipeCell. |
| `textarea` | `swipe-cancel` | N/A | No SwipeCell. |
| `textarea` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `password` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `password` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `password` | `collapsed` | N/A | No CollapsePanel. |
| `password` | `expanded` | N/A | No CollapsePanel. |
| `password` | `hidden` | N/A | No revealable secret. |
| `password` | `shown` | N/A | No revealable secret. |
| `password` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `password` | `swipe-closed` | N/A | No SwipeCell. |
| `password` | `swipe-open` | N/A | No SwipeCell. |
| `password` | `swipe-switch` | N/A | No SwipeCell. |
| `password` | `swipe-cancel` | N/A | No SwipeCell. |
| `password` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `number` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `number` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `number` | `collapsed` | N/A | No CollapsePanel. |
| `number` | `expanded` | N/A | No CollapsePanel. |
| `number` | `hidden` | N/A | No revealable secret. |
| `number` | `shown` | N/A | No revealable secret. |
| `number` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `number` | `swipe-closed` | N/A | No SwipeCell. |
| `number` | `swipe-open` | N/A | No SwipeCell. |
| `number` | `swipe-switch` | N/A | No SwipeCell. |
| `number` | `swipe-cancel` | N/A | No SwipeCell. |
| `number` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `stepper` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `stepper` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `stepper` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `stepper` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `stepper` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `stepper` | `collapsed` | N/A | No CollapsePanel. |
| `stepper` | `expanded` | N/A | No CollapsePanel. |
| `stepper` | `hidden` | N/A | No revealable secret. |
| `stepper` | `shown` | N/A | No revealable secret. |
| `stepper` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `stepper` | `swipe-closed` | N/A | No SwipeCell. |
| `stepper` | `swipe-open` | N/A | No SwipeCell. |
| `stepper` | `swipe-switch` | N/A | No SwipeCell. |
| `stepper` | `swipe-cancel` | N/A | No SwipeCell. |
| `stepper` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `switch` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `switch` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `switch` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `switch` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `switch` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `switch` | `collapsed` | N/A | No CollapsePanel. |
| `switch` | `expanded` | N/A | No CollapsePanel. |
| `switch` | `hidden` | N/A | No revealable secret. |
| `switch` | `shown` | N/A | No revealable secret. |
| `switch` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `switch` | `swipe-closed` | N/A | No SwipeCell. |
| `switch` | `swipe-open` | N/A | No SwipeCell. |
| `switch` | `swipe-switch` | N/A | No SwipeCell. |
| `switch` | `swipe-cancel` | N/A | No SwipeCell. |
| `switch` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `checkbox` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `checkbox` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `checkbox` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `checkbox` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `checkbox` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `checkbox` | `collapsed` | N/A | No CollapsePanel. |
| `checkbox` | `expanded` | N/A | No CollapsePanel. |
| `checkbox` | `hidden` | N/A | No revealable secret. |
| `checkbox` | `shown` | N/A | No revealable secret. |
| `checkbox` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `checkbox` | `swipe-closed` | N/A | No SwipeCell. |
| `checkbox` | `swipe-open` | N/A | No SwipeCell. |
| `checkbox` | `swipe-switch` | N/A | No SwipeCell. |
| `checkbox` | `swipe-cancel` | N/A | No SwipeCell. |
| `checkbox` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `radio-group` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `radio-group` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `radio-group` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `radio-group` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `radio-group` | `collapsed` | N/A | No CollapsePanel. |
| `radio-group` | `expanded` | N/A | No CollapsePanel. |
| `radio-group` | `hidden` | N/A | No revealable secret. |
| `radio-group` | `shown` | N/A | No revealable secret. |
| `radio-group` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `radio-group` | `swipe-closed` | N/A | No SwipeCell. |
| `radio-group` | `swipe-open` | N/A | No SwipeCell. |
| `radio-group` | `swipe-switch` | N/A | No SwipeCell. |
| `radio-group` | `swipe-cancel` | N/A | No SwipeCell. |
| `radio-group` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `checkbox-group` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `checkbox-group` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `checkbox-group` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `checkbox-group` | `collapsed` | N/A | No CollapsePanel. |
| `checkbox-group` | `expanded` | N/A | No CollapsePanel. |
| `checkbox-group` | `hidden` | N/A | No revealable secret. |
| `checkbox-group` | `shown` | N/A | No revealable secret. |
| `checkbox-group` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `checkbox-group` | `swipe-closed` | N/A | No SwipeCell. |
| `checkbox-group` | `swipe-open` | N/A | No SwipeCell. |
| `checkbox-group` | `swipe-switch` | N/A | No SwipeCell. |
| `checkbox-group` | `swipe-cancel` | N/A | No SwipeCell. |
| `checkbox-group` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `action-sheet` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `action-sheet` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `action-sheet` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `action-sheet` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `action-sheet` | `collapsed` | N/A | No CollapsePanel. |
| `action-sheet` | `expanded` | N/A | No CollapsePanel. |
| `action-sheet` | `hidden` | N/A | No revealable secret. |
| `action-sheet` | `shown` | N/A | No revealable secret. |
| `action-sheet` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `action-sheet` | `swipe-closed` | N/A | No SwipeCell. |
| `action-sheet` | `swipe-open` | N/A | No SwipeCell. |
| `action-sheet` | `swipe-switch` | N/A | No SwipeCell. |
| `action-sheet` | `swipe-cancel` | N/A | No SwipeCell. |
| `action-sheet` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `picker` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `picker` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `picker` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `picker` | `collapsed` | N/A | No CollapsePanel. |
| `picker` | `expanded` | N/A | No CollapsePanel. |
| `picker` | `hidden` | N/A | No revealable secret. |
| `picker` | `shown` | N/A | No revealable secret. |
| `picker` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `picker` | `swipe-closed` | N/A | No SwipeCell. |
| `picker` | `swipe-open` | N/A | No SwipeCell. |
| `picker` | `swipe-switch` | N/A | No SwipeCell. |
| `picker` | `swipe-cancel` | N/A | No SwipeCell. |
| `picker` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `cascader` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `cascader` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `cascader` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `cascader` | `collapsed` | N/A | No CollapsePanel. |
| `cascader` | `expanded` | N/A | No CollapsePanel. |
| `cascader` | `hidden` | N/A | No revealable secret. |
| `cascader` | `shown` | N/A | No revealable secret. |
| `cascader` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `cascader` | `swipe-closed` | N/A | No SwipeCell. |
| `cascader` | `swipe-open` | N/A | No SwipeCell. |
| `cascader` | `swipe-switch` | N/A | No SwipeCell. |
| `cascader` | `swipe-cancel` | N/A | No SwipeCell. |
| `cascader` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `tree-select` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `tree-select` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `tree-select` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `tree-select` | `collapsed` | N/A | No CollapsePanel. |
| `tree-select` | `expanded` | N/A | No CollapsePanel. |
| `tree-select` | `hidden` | N/A | No revealable secret. |
| `tree-select` | `shown` | N/A | No revealable secret. |
| `tree-select` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `tree-select` | `swipe-closed` | N/A | No SwipeCell. |
| `tree-select` | `swipe-open` | N/A | No SwipeCell. |
| `tree-select` | `swipe-switch` | N/A | No SwipeCell. |
| `tree-select` | `swipe-cancel` | N/A | No SwipeCell. |
| `tree-select` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `segmented` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `segmented` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `segmented` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `segmented` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `segmented` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `segmented` | `collapsed` | N/A | No CollapsePanel. |
| `segmented` | `expanded` | N/A | No CollapsePanel. |
| `segmented` | `hidden` | N/A | No revealable secret. |
| `segmented` | `shown` | N/A | No revealable secret. |
| `segmented` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `segmented` | `swipe-closed` | N/A | No SwipeCell. |
| `segmented` | `swipe-open` | N/A | No SwipeCell. |
| `segmented` | `swipe-switch` | N/A | No SwipeCell. |
| `segmented` | `swipe-cancel` | N/A | No SwipeCell. |
| `segmented` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `slider` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `slider` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `slider` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `slider` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `slider` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `slider` | `collapsed` | N/A | No CollapsePanel. |
| `slider` | `expanded` | N/A | No CollapsePanel. |
| `slider` | `hidden` | N/A | No revealable secret. |
| `slider` | `shown` | N/A | No revealable secret. |
| `slider` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `slider` | `swipe-closed` | N/A | No SwipeCell. |
| `slider` | `swipe-open` | N/A | No SwipeCell. |
| `slider` | `swipe-switch` | N/A | No SwipeCell. |
| `slider` | `swipe-cancel` | N/A | No SwipeCell. |
| `slider` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `range-slider` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `range-slider` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `range-slider` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `range-slider` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `range-slider` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `range-slider` | `collapsed` | N/A | No CollapsePanel. |
| `range-slider` | `expanded` | N/A | No CollapsePanel. |
| `range-slider` | `hidden` | N/A | No revealable secret. |
| `range-slider` | `shown` | N/A | No revealable secret. |
| `range-slider` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `range-slider` | `swipe-closed` | N/A | No SwipeCell. |
| `range-slider` | `swipe-open` | N/A | No SwipeCell. |
| `range-slider` | `swipe-switch` | N/A | No SwipeCell. |
| `range-slider` | `swipe-cancel` | N/A | No SwipeCell. |
| `range-slider` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `rate` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `rate` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `rate` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `rate` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `rate` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `rate` | `collapsed` | N/A | No CollapsePanel. |
| `rate` | `expanded` | N/A | No CollapsePanel. |
| `rate` | `hidden` | N/A | No revealable secret. |
| `rate` | `shown` | N/A | No revealable secret. |
| `rate` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `rate` | `swipe-closed` | N/A | No SwipeCell. |
| `rate` | `swipe-open` | N/A | No SwipeCell. |
| `rate` | `swipe-switch` | N/A | No SwipeCell. |
| `rate` | `swipe-cancel` | N/A | No SwipeCell. |
| `rate` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `color-picker` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `color-picker` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `color-picker` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `color-picker` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `color-picker` | `collapsed` | N/A | No CollapsePanel. |
| `color-picker` | `expanded` | N/A | No CollapsePanel. |
| `color-picker` | `hidden` | N/A | No revealable secret. |
| `color-picker` | `shown` | N/A | No revealable secret. |
| `color-picker` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `color-picker` | `swipe-closed` | N/A | No SwipeCell. |
| `color-picker` | `swipe-open` | N/A | No SwipeCell. |
| `color-picker` | `swipe-switch` | N/A | No SwipeCell. |
| `color-picker` | `swipe-cancel` | N/A | No SwipeCell. |
| `color-picker` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `calendar` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `calendar` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `calendar` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `calendar` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `calendar` | `collapsed` | N/A | No CollapsePanel. |
| `calendar` | `expanded` | N/A | No CollapsePanel. |
| `calendar` | `hidden` | N/A | No revealable secret. |
| `calendar` | `shown` | N/A | No revealable secret. |
| `calendar` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `calendar` | `swipe-closed` | N/A | No SwipeCell. |
| `calendar` | `swipe-open` | N/A | No SwipeCell. |
| `calendar` | `swipe-switch` | N/A | No SwipeCell. |
| `calendar` | `swipe-cancel` | N/A | No SwipeCell. |
| `calendar` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `date-range` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `date-range` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `date-range` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `date-range` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `date-range` | `collapsed` | N/A | No CollapsePanel. |
| `date-range` | `expanded` | N/A | No CollapsePanel. |
| `date-range` | `hidden` | N/A | No revealable secret. |
| `date-range` | `shown` | N/A | No revealable secret. |
| `date-range` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `date-range` | `swipe-closed` | N/A | No SwipeCell. |
| `date-range` | `swipe-open` | N/A | No SwipeCell. |
| `date-range` | `swipe-switch` | N/A | No SwipeCell. |
| `date-range` | `swipe-cancel` | N/A | No SwipeCell. |
| `date-range` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `date-picker` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `date-picker` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `date-picker` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `date-picker` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `date-picker` | `collapsed` | N/A | No CollapsePanel. |
| `date-picker` | `expanded` | N/A | No CollapsePanel. |
| `date-picker` | `hidden` | N/A | No revealable secret. |
| `date-picker` | `shown` | N/A | No revealable secret. |
| `date-picker` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `date-picker` | `swipe-closed` | N/A | No SwipeCell. |
| `date-picker` | `swipe-open` | N/A | No SwipeCell. |
| `date-picker` | `swipe-switch` | N/A | No SwipeCell. |
| `date-picker` | `swipe-cancel` | N/A | No SwipeCell. |
| `date-picker` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `time-picker` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `time-picker` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `time-picker` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `time-picker` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `time-picker` | `collapsed` | N/A | No CollapsePanel. |
| `time-picker` | `expanded` | N/A | No CollapsePanel. |
| `time-picker` | `hidden` | N/A | No revealable secret. |
| `time-picker` | `shown` | N/A | No revealable secret. |
| `time-picker` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `time-picker` | `swipe-closed` | N/A | No SwipeCell. |
| `time-picker` | `swipe-open` | N/A | No SwipeCell. |
| `time-picker` | `swipe-switch` | N/A | No SwipeCell. |
| `time-picker` | `swipe-cancel` | N/A | No SwipeCell. |
| `time-picker` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `datetime-picker` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `datetime-picker` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `datetime-picker` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `datetime-picker` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `datetime-picker` | `collapsed` | N/A | No CollapsePanel. |
| `datetime-picker` | `expanded` | N/A | No CollapsePanel. |
| `datetime-picker` | `hidden` | N/A | No revealable secret. |
| `datetime-picker` | `shown` | N/A | No revealable secret. |
| `datetime-picker` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `datetime-picker` | `swipe-closed` | N/A | No SwipeCell. |
| `datetime-picker` | `swipe-open` | N/A | No SwipeCell. |
| `datetime-picker` | `swipe-switch` | N/A | No SwipeCell. |
| `datetime-picker` | `swipe-cancel` | N/A | No SwipeCell. |
| `datetime-picker` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `duration` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `duration` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `duration` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `duration` | `collapsed` | N/A | No CollapsePanel. |
| `duration` | `expanded` | N/A | No CollapsePanel. |
| `duration` | `hidden` | N/A | No revealable secret. |
| `duration` | `shown` | N/A | No revealable secret. |
| `duration` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `duration` | `swipe-closed` | N/A | No SwipeCell. |
| `duration` | `swipe-open` | N/A | No SwipeCell. |
| `duration` | `swipe-switch` | N/A | No SwipeCell. |
| `duration` | `swipe-cancel` | N/A | No SwipeCell. |
| `duration` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `file-picker` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `file-picker` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `file-picker` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `file-picker` | `collapsed` | N/A | No CollapsePanel. |
| `file-picker` | `expanded` | N/A | No CollapsePanel. |
| `file-picker` | `hidden` | N/A | No revealable secret. |
| `file-picker` | `shown` | N/A | No revealable secret. |
| `file-picker` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `file-picker` | `swipe-closed` | N/A | No SwipeCell. |
| `file-picker` | `swipe-open` | N/A | No SwipeCell. |
| `file-picker` | `swipe-switch` | N/A | No SwipeCell. |
| `file-picker` | `swipe-cancel` | N/A | No SwipeCell. |
| `file-picker` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `file-upload` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `file-upload` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `file-upload` | `collapsed` | N/A | No CollapsePanel. |
| `file-upload` | `expanded` | N/A | No CollapsePanel. |
| `file-upload` | `hidden` | N/A | No revealable secret. |
| `file-upload` | `shown` | N/A | No revealable secret. |
| `file-upload` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `file-upload` | `swipe-closed` | N/A | No SwipeCell. |
| `file-upload` | `swipe-open` | N/A | No SwipeCell. |
| `file-upload` | `swipe-switch` | N/A | No SwipeCell. |
| `file-upload` | `swipe-cancel` | N/A | No SwipeCell. |
| `file-upload` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `image-upload` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `image-upload` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `image-upload` | `collapsed` | N/A | No CollapsePanel. |
| `image-upload` | `expanded` | N/A | No CollapsePanel. |
| `image-upload` | `hidden` | N/A | No revealable secret. |
| `image-upload` | `shown` | N/A | No revealable secret. |
| `image-upload` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `image-upload` | `swipe-closed` | N/A | No SwipeCell. |
| `image-upload` | `swipe-open` | N/A | No SwipeCell. |
| `image-upload` | `swipe-switch` | N/A | No SwipeCell. |
| `image-upload` | `swipe-cancel` | N/A | No SwipeCell. |
| `image-upload` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `avatar-upload` | `pending` | N/A | No async adapter or command execution. A binding write uses saving instead. |
| `avatar-upload` | `success` | N/A | No action-completion result. A binding write uses the committed value instead. |
| `avatar-upload` | `collapsed` | N/A | No CollapsePanel. |
| `avatar-upload` | `expanded` | N/A | No CollapsePanel. |
| `avatar-upload` | `hidden` | N/A | No revealable secret. |
| `avatar-upload` | `shown` | N/A | No revealable secret. |
| `avatar-upload` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `avatar-upload` | `swipe-closed` | N/A | No SwipeCell. |
| `avatar-upload` | `swipe-open` | N/A | No SwipeCell. |
| `avatar-upload` | `swipe-switch` | N/A | No SwipeCell. |
| `avatar-upload` | `swipe-cancel` | N/A | No SwipeCell. |
| `avatar-upload` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `navigation` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `navigation` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `navigation` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `navigation` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `navigation` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `navigation` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `navigation` | `collapsed` | N/A | No CollapsePanel. |
| `navigation` | `expanded` | N/A | No CollapsePanel. |
| `navigation` | `hidden` | N/A | No revealable secret. |
| `navigation` | `shown` | N/A | No revealable secret. |
| `navigation` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `navigation` | `swipe-closed` | N/A | No SwipeCell. |
| `navigation` | `swipe-open` | N/A | No SwipeCell. |
| `navigation` | `swipe-switch` | N/A | No SwipeCell. |
| `navigation` | `swipe-cancel` | N/A | No SwipeCell. |
| `navigation` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `external-link` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `external-link` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `external-link` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `external-link` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `external-link` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `external-link` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `external-link` | `collapsed` | N/A | No CollapsePanel. |
| `external-link` | `expanded` | N/A | No CollapsePanel. |
| `external-link` | `hidden` | N/A | No revealable secret. |
| `external-link` | `shown` | N/A | No revealable secret. |
| `external-link` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `external-link` | `swipe-closed` | N/A | No SwipeCell. |
| `external-link` | `swipe-open` | N/A | No SwipeCell. |
| `external-link` | `swipe-switch` | N/A | No SwipeCell. |
| `external-link` | `swipe-cancel` | N/A | No SwipeCell. |
| `external-link` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `action` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `action` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `action` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `action` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `action` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `action` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `action` | `collapsed` | N/A | No CollapsePanel. |
| `action` | `expanded` | N/A | No CollapsePanel. |
| `action` | `hidden` | N/A | No revealable secret. |
| `action` | `shown` | N/A | No revealable secret. |
| `action` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `action` | `swipe-closed` | N/A | No SwipeCell. |
| `action` | `swipe-open` | N/A | No SwipeCell. |
| `action` | `swipe-switch` | N/A | No SwipeCell. |
| `action` | `swipe-cancel` | N/A | No SwipeCell. |
| `action` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `action-menu` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `action-menu` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `action-menu` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `action-menu` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `action-menu` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `action-menu` | `collapsed` | N/A | No CollapsePanel. |
| `action-menu` | `expanded` | N/A | No CollapsePanel. |
| `action-menu` | `hidden` | N/A | No revealable secret. |
| `action-menu` | `shown` | N/A | No revealable secret. |
| `action-menu` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `action-menu` | `swipe-closed` | N/A | No SwipeCell. |
| `action-menu` | `swipe-open` | N/A | No SwipeCell. |
| `action-menu` | `swipe-switch` | N/A | No SwipeCell. |
| `action-menu` | `swipe-cancel` | N/A | No SwipeCell. |
| `action-menu` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `confirm-action` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `confirm-action` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `confirm-action` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `confirm-action` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `confirm-action` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `confirm-action` | `collapsed` | N/A | No CollapsePanel. |
| `confirm-action` | `expanded` | N/A | No CollapsePanel. |
| `confirm-action` | `hidden` | N/A | No revealable secret. |
| `confirm-action` | `shown` | N/A | No revealable secret. |
| `confirm-action` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `confirm-action` | `swipe-closed` | N/A | No SwipeCell. |
| `confirm-action` | `swipe-open` | N/A | No SwipeCell. |
| `confirm-action` | `swipe-switch` | N/A | No SwipeCell. |
| `confirm-action` | `swipe-cancel` | N/A | No SwipeCell. |
| `confirm-action` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `danger-action` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `danger-action` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `danger-action` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `danger-action` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `danger-action` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `danger-action` | `collapsed` | N/A | No CollapsePanel. |
| `danger-action` | `expanded` | N/A | No CollapsePanel. |
| `danger-action` | `hidden` | N/A | No revealable secret. |
| `danger-action` | `shown` | N/A | No revealable secret. |
| `danger-action` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `danger-action` | `swipe-closed` | N/A | No SwipeCell. |
| `danger-action` | `swipe-open` | N/A | No SwipeCell. |
| `danger-action` | `swipe-switch` | N/A | No SwipeCell. |
| `danger-action` | `swipe-cancel` | N/A | No SwipeCell. |
| `danger-action` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `download` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `download` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `download` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `download` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `download` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `download` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `download` | `collapsed` | N/A | No CollapsePanel. |
| `download` | `expanded` | N/A | No CollapsePanel. |
| `download` | `hidden` | N/A | No revealable secret. |
| `download` | `shown` | N/A | No revealable secret. |
| `download` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `download` | `swipe-closed` | N/A | No SwipeCell. |
| `download` | `swipe-open` | N/A | No SwipeCell. |
| `download` | `swipe-switch` | N/A | No SwipeCell. |
| `download` | `swipe-cancel` | N/A | No SwipeCell. |
| `download` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `share` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `share` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `share` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `share` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `share` | `cancel` | N/A | No independent editor, file chooser, confirmation or gesture draft to cancel. |
| `share` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `share` | `collapsed` | N/A | No CollapsePanel. |
| `share` | `expanded` | N/A | No CollapsePanel. |
| `share` | `hidden` | N/A | No revealable secret. |
| `share` | `shown` | N/A | No revealable secret. |
| `share` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `share` | `swipe-closed` | N/A | No SwipeCell. |
| `share` | `swipe-open` | N/A | No SwipeCell. |
| `share` | `swipe-switch` | N/A | No SwipeCell. |
| `share` | `swipe-cancel` | N/A | No SwipeCell. |
| `share` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `swipe-navigation` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `swipe-navigation` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `swipe-navigation` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `swipe-navigation` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `swipe-navigation` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `swipe-navigation` | `collapsed` | N/A | No CollapsePanel. |
| `swipe-navigation` | `expanded` | N/A | No CollapsePanel. |
| `swipe-navigation` | `hidden` | N/A | No revealable secret. |
| `swipe-navigation` | `shown` | N/A | No revealable secret. |
| `swipe-navigation` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `swipe-avatar` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `swipe-avatar` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `swipe-avatar` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `swipe-avatar` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `swipe-avatar` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `swipe-avatar` | `collapsed` | N/A | No CollapsePanel. |
| `swipe-avatar` | `expanded` | N/A | No CollapsePanel. |
| `swipe-avatar` | `hidden` | N/A | No revealable secret. |
| `swipe-avatar` | `shown` | N/A | No revealable secret. |
| `swipe-avatar` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `swipe-status` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `swipe-status` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `swipe-status` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `swipe-status` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `swipe-status` | `collapsed` | N/A | No CollapsePanel. |
| `swipe-status` | `expanded` | N/A | No CollapsePanel. |
| `swipe-status` | `hidden` | N/A | No revealable secret. |
| `swipe-status` | `shown` | N/A | No revealable secret. |
| `swipe-status` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `swipe-action` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `swipe-action` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `swipe-action` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `swipe-action` | `saving` | N/A | No binding or Form submission. Async adapter or command execution uses pending instead. |
| `swipe-action` | `invalid` | N/A | No configurable validation-error state for this combination. Fixed option and numeric boundaries are tested through its native control. |
| `swipe-action` | `collapsed` | N/A | No CollapsePanel. |
| `swipe-action` | `expanded` | N/A | No CollapsePanel. |
| `swipe-action` | `hidden` | N/A | No revealable secret. |
| `swipe-action` | `shown` | N/A | No revealable secret. |
| `swipe-action` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `form-dialog` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `form-dialog` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `form-dialog` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `form-dialog` | `collapsed` | N/A | No CollapsePanel. |
| `form-dialog` | `expanded` | N/A | No CollapsePanel. |
| `form-dialog` | `hidden` | N/A | No revealable secret. |
| `form-dialog` | `shown` | N/A | No revealable secret. |
| `form-dialog` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `form-dialog` | `swipe-closed` | N/A | No SwipeCell. |
| `form-dialog` | `swipe-open` | N/A | No SwipeCell. |
| `form-dialog` | `swipe-switch` | N/A | No SwipeCell. |
| `form-dialog` | `swipe-cancel` | N/A | No SwipeCell. |
| `form-dialog` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `form-page` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `form-page` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `form-page` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `form-page` | `collapsed` | N/A | No CollapsePanel. |
| `form-page` | `expanded` | N/A | No CollapsePanel. |
| `form-page` | `hidden` | N/A | No revealable secret. |
| `form-page` | `shown` | N/A | No revealable secret. |
| `form-page` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |
| `form-page` | `swipe-closed` | N/A | No SwipeCell. |
| `form-page` | `swipe-open` | N/A | No SwipeCell. |
| `form-page` | `swipe-switch` | N/A | No SwipeCell. |
| `form-page` | `swipe-cancel` | N/A | No SwipeCell. |
| `form-page` | `keyboard` | N/A | No separate keyboard equivalent for SwipeCell. General keyboard activation applies to the native control. |
| `swipe-form-page` | `value` | N/A | The Cell activates an action or Form. It has no committed scalar, record or selection value to display. |
| `swipe-form-page` | `empty` | N/A | No empty-value branch is specified for this fixture contract. |
| `swipe-form-page` | `readonly` | N/A | No writable Widget binding. A Form, navigation or action is governed through its own action availability. |
| `swipe-form-page` | `collapsed` | N/A | No CollapsePanel. |
| `swipe-form-page` | `expanded` | N/A | No CollapsePanel. |
| `swipe-form-page` | `hidden` | N/A | No revealable secret. |
| `swipe-form-page` | `shown` | N/A | No revealable secret. |
| `swipe-form-page` | `unmounted` | N/A | No secret visibility to clear on unmount. General lifecycle remains covered by runtime tests. |

## FormField combinations

| Group | Field | Native control | Applies | Fixture and assertion |
|---|---|---|---|---|
| Input | `text` | Cell + Input | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `password` | Cell + password input | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `number` | Cell + Input(type=number) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `textarea` | Cell → Sheet + Textarea | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `stepper` | Cell + Stepper | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `switch` | Cell + Switch | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `checkbox` | Cell + square Checkbox | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `radio-group` | Cell + RadioGroup + circular Radio | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `checkbox-group` | Cell + CheckboxGroup + square Checkbox | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `segmented` | Cell description + Segmented | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `slider` | Cell description + Slider; live note | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `range-slider` | Cell description + Slider(range); live note | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `rate` | Cell + Rate | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `picker` | Cell(arrow) → Popup(bottom) + Picker | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `cascader` | Cell(arrow) → Cascader | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `tree-select` | Cell(arrow) → Popup + TreeSelect + Buttons | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `calendar` | Cell(arrow) → Calendar(single) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `date-range` | Cell(arrow) → Calendar(range) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `date-picker` | Cell(arrow) → Popup(bottom) + DateTimePicker(date) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `time-picker` | Cell(arrow) → Popup(bottom) + DateTimePicker(time) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `datetime-picker` | Cell(arrow) → Popup(bottom) + DateTimePicker(datetime) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `color-picker` | Cell(arrow) → Popup + ColorPicker + Buttons | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| File and read-only | `upload` | Cell + Upload(autoUpload=false) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| File and read-only | `readonly` | Cell + note | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |

Every field participates in the local draft and standalone Form composition. Read-only fields have no editing operation. Direct controls have no separate cancel flow. Selector cancellation applies to Popup or native Calendar/Cascader interactions. File limits apply only to Upload. Validation, retry, pending and dirty-back use compact native Forms.

## Shared pages

- `cell-layout`
- `theme-locale`
- `skeleton-layout`
- `editing-binding`
- `operation-feedback`

## Non-applicable state rules

- Write states apply to configured writable value and Form contracts. Read-only information mounts its real Cell and has no writer. Action error and pending exercise the action or adapter, rather than a value writer.
- Empty applies to types accepting an empty value. A required scalar selection or fixed numeric/range value uses its existing value contract.
- Cancel applies to native editors, confirmation, file chooser cancellation and the eligible Swipe or Form flows. An immediate write has no separate draft to cancel.
- Validation applies to configured text, number, upload and Form rules. Selectors only offer configured valid choices.
- Reveal and leave-page masking are secret states. Collapse expansion and Swipe gestures apply only to their native combinations.

## Production inventory and visible scenarios

51 Widgets, 24 FormFields, 32 Widget families, 4 FormField groups and 8 composition patterns.

Rendered example IDs come from the Playground catalog. The evidence matrix below tracks observable assertions independently. A fixture or field ID identifies the production render target.

| Scope | Kind | Family | Pattern | Production renderer | Visible examples | Fixture or field ID |
|---|---|---|---|---|---|---|
| Widget | readonly | read-only | display | information | read-only/text-layout | cdp-readonly |
| Widget | readonly-multiline | read-only | display | information | read-only/text-layout | cdp-readonly-multiline |
| Widget | readonly-collapse | read-only | display | information | read-only/collapse-content | cdp-readonly-collapse |
| Widget | copy-text | copy-text | display | information | copy-text/copy-value | cdp-copy-text |
| Widget | secret | secret | display | information | secret/secret-visibility | cdp-secret |
| Widget | status | status | display | information | status/status-tones | cdp-status |
| Widget | tag | tag | display | information | tag/tag-placement | cdp-tag |
| Widget | avatar | avatar | display | information | avatar/avatar-placement | cdp-avatar |
| Widget | text | input | form-input | editor | input/text-input | cdp-text |
| Widget | textarea | textarea | form-input | editor | textarea/textarea-sheet | cdp-textarea |
| Widget | password | input | form-input | editor | input/text-input | cdp-password |
| Widget | number | input | form-input | editor | input/number-input | cdp-number |
| Widget | stepper | stepper | inline-control | control | stepper/stepper-bounds | cdp-stepper |
| Widget | switch | switch | inline-control | control | switch/switch-values | cdp-switch |
| Widget | checkbox | checkbox | inline-control | control | checkbox/single-checkbox | cdp-checkbox |
| Widget | radio-group | radio | inline-control | editor | radio/radio-options | cdp-radio-group |
| Widget | checkbox-group | checkbox | inline-control | editor | checkbox/checkbox-group | cdp-checkbox-group |
| Widget | action-sheet | action-sheet | popup-input | editor | action-sheet/sheet-selection | cdp-action-sheet |
| Widget | picker | picker | popup-input | editor | picker/picker-columns | cdp-picker |
| Widget | cascader | cascader | popup-input | editor | cascader/cascader-path | cdp-cascader |
| Widget | tree-select | tree-select | popup-input | editor | tree-select/tree-path | cdp-tree-select |
| Widget | segmented | segmented | inline-control | control | segmented/segments | cdp-segmented |
| Widget | slider | slider | inline-control | control | slider/single-slider, slider/step-slider, slider/disabled-slider | cdp-slider |
| Widget | range-slider | slider | inline-control | control | slider/range-slider | cdp-range-slider |
| Widget | rate | rate | inline-control | control | rate/rating-modes | cdp-rate |
| Widget | color-picker | color-picker | popup-input | editor | color-picker/color-modes | cdp-color-picker |
| Widget | calendar | calendar | popup-input | editor | calendar/calendar-modes | cdp-calendar |
| Widget | date-range | calendar | popup-input | editor | calendar/calendar-modes | cdp-date-range |
| Widget | date-picker | datetime-picker | popup-input | editor | datetime-picker/datetime-modes | cdp-date-picker |
| Widget | time-picker | datetime-picker | popup-input | editor | datetime-picker/datetime-modes | cdp-time-picker |
| Widget | datetime-picker | datetime-picker | popup-input | editor | datetime-picker/datetime-modes | cdp-datetime-picker |
| Widget | duration | picker | popup-input | editor | picker/duration-units | cdp-duration |
| Widget | file-picker | file-picker | file-media | editor | file-picker/local-file | cdp-file-picker |
| Widget | file-upload | upload | file-media | editor | upload/file-upload | cdp-file-upload |
| Widget | image-upload | upload | file-media | editor | upload/image-upload | cdp-image-upload |
| Widget | avatar-upload | upload | file-media | editor | upload/avatar-upload | cdp-avatar-upload |
| Widget | navigation | navigation | navigation-action | action | navigation/local-navigation | cdp-navigation |
| Widget | external-link | external-link | navigation-action | action | external-link/mock-link | cdp-external-link |
| Widget | action | action | navigation-action | action | action/run-action | cdp-action |
| Widget | action-menu | action-sheet | popup-input | action | action-sheet/sheet-command | cdp-action-menu |
| Widget | confirm-action | confirm-action | navigation-action | action | confirm-action/confirm-operations | cdp-confirm-action |
| Widget | danger-action | confirm-action | navigation-action | action | confirm-action/confirm-operations | cdp-danger-action |
| Widget | download | download | navigation-action | action | download/mock-download | cdp-download |
| Widget | share | share | navigation-action | action | share/share-mode | cdp-share |
| Widget | swipe-navigation | swipe-cell | swipe-cell | action | swipe-cell/swipe-combinations, swipe-cell/swipe-option-availability | cdp-swipe-navigation |
| Widget | swipe-avatar | swipe-cell | swipe-cell | action | swipe-cell/swipe-combinations, swipe-cell/swipe-option-availability | cdp-swipe-avatar |
| Widget | swipe-status | swipe-cell | swipe-cell | information | swipe-cell/swipe-combinations | cdp-swipe-status |
| Widget | swipe-action | swipe-cell | swipe-cell | action | swipe-cell/swipe-combinations, swipe-cell/swipe-option-availability | cdp-swipe-action |
| Widget | form-dialog | form-entry | form-entry | form | form-entry/form-entries | cdp-form-dialog |
| Widget | form-page | form-entry | form-entry | form | form-entry/form-entries | cdp-form-page |
| Widget | swipe-form-page | swipe-cell | swipe-cell | form | swipe-cell/swipe-combinations, swipe-cell/swipe-option-availability | cdp-swipe-form-page |
| FormField | text | fields-input | form-input | FormItem | form/fields-input | text |
| FormField | textarea | fields-input | form-input | FormItem | form/fields-input | textarea |
| FormField | password | fields-input | form-input | FormItem | form/fields-input | password |
| FormField | number | fields-input | form-input | FormItem | form/fields-input | number |
| FormField | stepper | fields-input | inline-control | FormItem | form/fields-input | stepper |
| FormField | switch | fields-direct | inline-control | FormItem | form/fields-direct | switch |
| FormField | checkbox | fields-direct | inline-control | FormItem | form/fields-direct | checkbox |
| FormField | radio-group | fields-direct | inline-control | FormItem | form/fields-direct | radio-group |
| FormField | checkbox-group | fields-direct | inline-control | FormItem | form/fields-direct | checkbox-group |
| FormField | picker | fields-selectors | popup-input | FormItem | form/fields-selectors | picker |
| FormField | cascader | fields-selectors | popup-input | FormItem | form/fields-selectors | cascader |
| FormField | tree-select | fields-selectors | popup-input | FormItem | form/fields-selectors | tree-select |
| FormField | calendar | fields-selectors | popup-input | FormItem | form/fields-selectors | calendar |
| FormField | date-range | fields-selectors | popup-input | FormItem | form/fields-selectors | date-range |
| FormField | date-picker | fields-selectors | popup-input | FormItem | form/fields-selectors | date-picker |
| FormField | time-picker | fields-selectors | popup-input | FormItem | form/fields-selectors | time-picker |
| FormField | datetime-picker | fields-selectors | popup-input | FormItem | form/fields-selectors | datetime-picker |
| FormField | color-picker | fields-selectors | popup-input | FormItem | form/fields-selectors | color-picker |
| FormField | slider | fields-direct | inline-control | FormItem | form/fields-direct | slider |
| FormField | range-slider | fields-direct | inline-control | FormItem | form/fields-direct | range-slider |
| FormField | rate | fields-direct | inline-control | FormItem | form/fields-direct | rate |
| FormField | segmented | fields-direct | inline-control | FormItem | form/fields-direct | segmented |
| FormField | upload | fields-file | file-media | FormItem | form/fields-file | upload |
| FormField | readonly | fields-file | display | FormItem | form/fields-file | readonly |

| Demo | Dimension | Initial fixture IDs | Interaction or expected result | Reset | Test ID |
|---|---|---|---|---|---|
| read-only/text-layout | Basic | cdp-readonly, cdp-readonly-multiline | Compare notes and multiline descriptions. | Reset example | [changes the real read-only Cell, multiline description and Collapse content from the family controller](../../e2e/cdp-playground.spec.ts#L387) |
| read-only/collapse-content | Interaction | cdp-readonly-collapse, cdp-readonly-collapse-structured | Expand and collapse plain and structured content. | Reset example | [changes the real read-only Cell, multiline description and Collapse content from the family controller](../../e2e/cdp-playground.spec.ts#L387) |
| copy-text/copy-value | Basic | cdp-copy-text, cdp-copy-text-empty | Copy the sample text to the mock clipboard. | Reset example | [preserves the empty copy row and only runs the adapter for actual content](../../e2e/cdp-playground.spec.ts#L1426) |
| secret/secret-visibility | Basic | cdp-secret, cdp-secret-empty | Reveal or hide the sample. An empty value cannot be revealed. | Reset example | [shows the secret action only for values that can be revealed](../../e2e/cdp-playground.spec.ts#L1412) |
| status/status-tones | Basic | cdp-status-neutral, cdp-status, cdp-status-warning, cdp-status-error | The four values have distinct status tones. | Reset example | [changes and resets the registered Status and Tag content from their family controls](../../e2e/cdp-playground.spec.ts#L1376) |
| tag/tag-placement | Basic | cdp-tag, cdp-tag-label | Compare a single note tag with multiple tags beside the label. | Reset example | [wraps multiple native Tags in note and label positions](../../e2e/cdp-playground.spec.ts#L1357) |
| avatar/avatar-placement | Basic | cdp-avatar, cdp-avatar-right, cdp-avatar-broken | Compare a fallback on the left with a local image on the right. | Reset example | [shows native Avatar loading for a real image request and configured fallbacks on missing and broken sources](../../e2e/cdp-playground.spec.ts#L2047) |
| input/text-input | Basic | cdp-text, cdp-text-with-editor-description, cdp-password, cdp-password-empty, cdp-text-empty | Open each Dialog, edit, then confirm or cancel. | Reset example | [demonstrates Input cancel, invalid numbers and shared write failure with preserved drafts](../../e2e/cdp-playground.spec.ts#L223) |
| input/number-input | Interaction | cdp-number-empty, cdp-number | An empty value stays empty. The bounded example rejects out-of-range numbers. | Reset example | [demonstrates Input cancel, invalid numbers and shared write failure with preserved drafts](../../e2e/cdp-playground.spec.ts#L223) |
| textarea/textarea-sheet | Basic | cdp-textarea, cdp-textarea-empty | The sheet opens at three quarters height and can be dragged to full height. | Reset example | [opens the Textarea sheet at three quarters height and drags it to full height before saving](../../e2e/cdp-playground.spec.ts#L1440) |
| stepper/stepper-bounds | Basic | cdp-stepper, cdp-stepper-disabled | Step by two from zero through ten. | Reset example | [operates the registered Stepper, Slider and Rate between their real native bounds](../../e2e/cdp-playground.spec.ts#L1504) |
| switch/switch-values | Basic | cdp-switch, cdp-switch-off, cdp-switch-disabled | Toggle either enabled example. The disabled switch keeps its original value. | Reset example | [compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged](../../e2e/cdp-playground.spec.ts#L1466) |
| checkbox/single-checkbox | Basic | cdp-checkbox, cdp-checkbox-checked, cdp-checkbox-disabled | Toggle the checked and unchecked examples. | Reset example | [compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged](../../e2e/cdp-playground.spec.ts#L1466) |
| checkbox/checkbox-group | Interaction | cdp-checkbox-group, cdp-checkbox-group-multiple | Confirm multiple choices or cancel to keep the original selection. | Reset example | [selects an empty radio value and a partial checkbox group while rejecting their disabled options](../../e2e/cdp-playground.spec.ts#L1543) |
| radio/radio-options | Basic | cdp-radio-group, cdp-radio-group-unselected | Change the selected option, then confirm or cancel. | Reset example | [selects an empty radio value and a partial checkbox group while rejecting their disabled options](../../e2e/cdp-playground.spec.ts#L1543) |
| segmented/segments | Basic | cdp-segmented, cdp-segmented-disabled | Select a segment. Disabled options and controls retain their selection. | Reset example | [skips disabled Segmented choices and only saves available choices from keyboard or click](../../src/cdp/__tests__/editor-interactions.spec.ts) |
| slider/single-slider | Basic | cdp-slider, slider-drag-writes | Drag and release to commit once. | Reset example | [commits each native Slider and both RangeSlider handles once per release](../../e2e/cdp-playground.spec.ts#L458) |
| slider/range-slider | Interaction | cdp-range-slider, range-slider-drag-writes | Drag either endpoint and release to commit once. | Reset example | [commits each native Slider and both RangeSlider handles once per release](../../e2e/cdp-playground.spec.ts#L458) |
| slider/step-slider | boundaries | cdp-slider-step, slider-step-drag-writes | Each step changes the value by ten. | Reset example | [commits each native Slider and both RangeSlider handles once per release](../../e2e/cdp-playground.spec.ts#L458) |
| slider/disabled-slider | availability | cdp-slider-disabled, slider-disabled-drag-writes | Dragging leaves the value and write count unchanged. | Reset example | [commits each native Slider and both RangeSlider handles once per release](../../e2e/cdp-playground.spec.ts#L458) |
| rate/rating-modes | Basic | cdp-rate, cdp-rate-half, cdp-rate-disabled, cdp-rate-empty, cdp-rate-full | Compare whole stars and half stars. | Reset example | [compares actual Switch, Checkbox and Rate modes and leaves disabled controls unchanged](../../e2e/cdp-playground.spec.ts#L1466) |
| action-sheet/sheet-selection | Basic | cdp-action-sheet | Selecting an option writes the selection. | Reset example | [distinguishes ActionSheet selection from a command, and mock share from unavailable share](../../e2e/cdp-playground.spec.ts#L1570) |
| action-sheet/sheet-command | Interaction | cdp-action-menu, action-menu-count | Selecting an option runs a command. Cancel keeps the count unchanged. | Reset example | [distinguishes ActionSheet selection from a command, and mock share from unavailable share](../../e2e/cdp-playground.spec.ts#L1570) |
| picker/picker-columns | Basic | cdp-picker, cdp-picker-empty, cdp-picker-multiple | Confirm a single choice or independent choices from two columns. | Reset example | [uses native single and multicolumn pickers and three time modes](../../e2e/cdp-playground.spec.ts#L333) |
| picker/duration-units | Interaction | cdp-duration, cdp-duration-empty | One minute commits 60000 milliseconds. | Reset example | [commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes](../../e2e/cdp-playground.spec.ts#L1746) |
| cascader/cascader-path | Basic | cdp-cascader, cdp-cascader-empty, cdp-cascader-no-options | Changing the parent changes the visible child options. | Reset example | [commits the selected Cascader leaf as its full path](../../src/cdp/__tests__/editor-interactions.spec.ts) · [opens genuinely empty Cascader and TreeSelect option sources and leaves no committed path](../../e2e/cdp-playground.spec.ts#L413) |
| tree-select/tree-path | Basic | cdp-tree-select, cdp-tree-select-empty, cdp-tree-select-no-options | Select a node and confirm or cancel the path. | Reset example | [confirms an intermediate TreeSelect path without changing it on cancel](../../src/cdp/__tests__/editor-interactions.spec.ts) · [rejects disabled native wheel and tree options without replacing the committed selection](../../e2e/cdp-playground.spec.ts#L429) |
| calendar/calendar-modes | Basic | cdp-calendar, cdp-date-range, cdp-calendar-empty, cdp-date-range-empty | Select a day or range within the permitted dates. | Reset example | [demonstrates approved unselected Calendars before confirming valid native days](../../e2e/cdp-playground.spec.ts#L1918) |
| datetime-picker/datetime-modes | Basic | cdp-date-picker, cdp-time-picker, cdp-datetime-picker | Compare date, time, and date with time. Confirm each mode at its boundaries. | Reset example | [uses native single and multicolumn pickers and three time modes](../../e2e/cdp-playground.spec.ts#L333) |
| color-picker/color-modes | Basic | cdp-color-picker, cdp-color-picker-swatches | Choose freely or select from a configured palette. | Reset example | [shows native color presets and aligned Cell controls with slash dates and numeric slider values](../../e2e/cdp-playground.spec.ts#L1266) |
| file-picker/local-file | Basic | cdp-file-picker | Choose a local text file or cancel without changing the selection. | Reset example | [commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes](../../e2e/cdp-playground.spec.ts#L1746) |
| upload/file-upload | Basic | cdp-file-upload | Stage one file locally and confirm or cancel. | Reset example | [stages an Upload file locally and commits only after confirmation](../../e2e/cdp-playground.spec.ts#L990) |
| upload/image-upload | Interaction | cdp-image-upload | Choose and preview up to two local images. | Reset example | [previews a chosen image with ImageViewer and revokes its local URL on cancel](../../e2e/cdp-playground.spec.ts#L1000) |
| upload/avatar-upload | Interaction | cdp-avatar-upload, cdp-avatar-upload-right | Choose a small local image to replace the avatar. | Reset example | [commits Duration in milliseconds and stages local FilePicker and Avatar Upload changes](../../e2e/cdp-playground.spec.ts#L1746) |
| navigation/local-navigation | Basic | cdp-navigation | Open a local destination and return. | Reset example | [displays real waiting, failed, and successful operations with explicit mock release](../../e2e/cdp-playground.spec.ts#L1032) |
| external-link/mock-link | Basic | cdp-external-link, cdp-external-link-error, captured-link | Capture the mock HTTP link or observe a mock failure. | Reset example | [keeps external-link demo requests within the safe local mock and captures its result](../../e2e/cdp-playground.spec.ts#L1799) |
| action/run-action | Basic | cdp-action, cdp-action-labeled, action-count | Each activation calls the mock operation once. | Reset example | [blocks repeats for action while pending, then reports failure and recovers](../../src/cdp/__tests__/matrix-actions.spec.ts) |
| confirm-action/confirm-operations | Basic | cdp-confirm-action, cdp-danger-action, confirmation-count | Cancel executes nothing. Confirm executes once. | Reset example | [blocks repeats for confirm-action while pending, then reports failure and recovers / blocks repeats for danger-action while pending, then reports failure and recovers](../../src/cdp/__tests__/matrix-actions.spec.ts) |
| download/mock-download | Basic | cdp-download, download-count | Record a local mock request. | Reset example | [blocks repeats for download while pending, then reports failure and recovers](../../src/cdp/__tests__/matrix-actions.spec.ts) |
| share/share-mode | Basic | share-capability, cdp-share, share-count | Toggle the mock capability to see the unavailable reason. | Reset example | [distinguishes ActionSheet selection from a command, and mock share from unavailable share](../../e2e/cdp-playground.spec.ts#L1570) |
| swipe-cell/swipe-combinations | Basic | cell-alignment, cdp-swipe-navigation, cdp-swipe-avatar, cdp-swipe-avatar-right, cdp-swipe-status-neutral, cdp-swipe-status, cdp-swipe-status-warning, cdp-swipe-status-error, cdp-swipe-action, cdp-swipe-form-page, actions | Swipe to reveal actions, or open the keyboard equivalent. | Reset example | [presents all four SwipeCell tones and opens equivalent keyboard actions for every registered swipe row](../../e2e/cdp-playground.spec.ts#L1125) |
| swipe-cell/swipe-option-availability | availability | state-disable-swipe-action | Disable the secondary action before swiping. | Reset example | [opens registered SwipeCell actions with touch and closes a canceled gesture](../../e2e/cdp-playground.spec.ts#L1056) |
| form-entry/form-entries | Basic | cdp-form-dialog, cdp-form-page, swipe-form-link, standalone-form-link, field-catalog-link | Compare modal confirmation with a separate editing page. | Reset example | [keeps native form cards when entering through a Cell or SwipeCell](../../e2e/cdp-playground.spec.ts#L1095) |
| form/fields-input | Basic and interaction | text, password, number, textarea, stepper | Edit the Form draft and submit through the Navbar | Leave and reopen | [operates grouped Input and File FormItems and retains the read-only composition](../../e2e/cdp-playground.spec.ts#L1822) |
| form/fields-direct | Basic and interaction | switch, checkbox, radio-group, checkbox-group, segmented, slider, range-slider, rate | Edit the Form draft and submit through the Navbar | Leave and reopen | [edits native boolean and choice FormItems and enforces disabled choices](../../e2e/cdp-playground.spec.ts#L750) |
| form/fields-selectors | Basic and interaction | picker, cascader, tree-select, calendar, date-range, date-picker, time-picker, datetime-picker, color-picker | Edit the Form draft and submit through the Navbar | Leave and reopen | [operates each native selector from its FormItem before saving the standalone draft](../../e2e/cdp-playground.spec.ts#L647) |
| form/fields-file | Basic and interaction | upload, readonly | Edit the Form draft and submit through the Navbar | Leave and reopen | [operates grouped Input and File FormItems and retains the read-only composition](../../e2e/cdp-playground.spec.ts#L1822) |
| list/search | Basic, interaction and async | search-results | Type or clear a query, load another page and retry a rejected local request | Reset example | [CDP-SEARCH-01 uses native Search outside Cells and Forms with pageable, abortable results](../../e2e/cdp-playground.spec.ts#L2261) |
| input/password-permission | Availability | cdp-password, cdp-password-empty | Toggle permitted reveal and verify the eye is absent when prohibited | Close Dialog or Reset example | [CDP-PASSWORD-01 exposes keyboard reveal only with permission and preserves the draft](../../e2e/cdp-playground.spec.ts#L2301) |

Search is a page primitive and uses the native List query, cursor and retry runtime.

Planned items without their own kind include generic Badge, standalone Radio, Sheet, upload list, media preview and retry action. Native Badge, Radio, Sheet, previews and retry are used within the compositions that require them.

## Interactive State Coverage

This matrix uses the separately maintained interactive-state oracle. Applicable entries with Unverified evidence are open. A demo or runtime path identifies the production composition to exercise. Actual run outcomes are recorded in the [interactive-state acceptance report](interactive-state-acceptance-report.md).

Applicable pairs: 810. Demo path references: 810. Direct or runtime assertion references: 810. Runtime path references: 810. N/A with reason: 3348.

| Family or form group | Applicable pairs | Assertion references | Open assertion gaps |
|---|---:|---:|---:|
| Widget / read-only | 13 | 13 | 0 |
| Widget / copy-text | 10 | 10 | 0 |
| Widget / secret | 7 | 7 | 0 |
| Widget / status | 4 | 4 | 0 |
| Widget / tag | 5 | 5 | 0 |
| Widget / avatar | 5 | 5 | 0 |
| Widget / input | 43 | 43 | 0 |
| Widget / textarea | 15 | 15 | 0 |
| Widget / stepper | 13 | 13 | 0 |
| Widget / switch | 12 | 12 | 0 |
| Widget / checkbox | 26 | 26 | 0 |
| Widget / radio | 14 | 14 | 0 |
| Widget / segmented | 6 | 6 | 0 |
| Widget / slider | 17 | 17 | 0 |
| Widget / rate | 8 | 8 | 0 |
| Widget / action-sheet | 20 | 20 | 0 |
| Widget / picker | 29 | 29 | 0 |
| Widget / cascader | 10 | 10 | 0 |
| Widget / tree-select | 10 | 10 | 0 |
| Widget / calendar | 21 | 21 | 0 |
| Widget / datetime-picker | 24 | 24 | 0 |
| Widget / color-picker | 8 | 8 | 0 |
| Widget / file-picker | 13 | 13 | 0 |
| Widget / upload | 52 | 52 | 0 |
| Widget / navigation | 8 | 8 | 0 |
| Widget / external-link | 8 | 8 | 0 |
| Widget / action | 8 | 8 | 0 |
| Widget / confirm-action | 21 | 21 | 0 |
| Widget / download | 8 | 8 | 0 |
| Widget / share | 8 | 8 | 0 |
| Widget / swipe-cell | 76 | 76 | 0 |
| Widget / form-entry | 31 | 31 | 0 |
| Form / fields-input | 51 | 51 | 0 |
| Form / fields-direct | 82 | 82 | 0 |
| Form / fields-selectors | 108 | 108 | 0 |
| Form / fields-file | 16 | 16 | 0 |

| Scope | Kind | Applicable state | Demo path | Assertion evidence | Production runtime |
|---|---|---|---|---|---|
| Widget | readonly | empty | family/read-only · state-content-control | Chromium: checks empty, populated and long content in the live Cell or Collapse | Cell + note |
| Widget | readonly | populated | family/read-only · cdp-readonly | Chromium: checks empty, populated and long content in the live Cell or Collapse | Cell + note |
| Widget | readonly | long | family/read-only · state-content-control | Chromium: checks empty, populated and long content in the live Cell or Collapse | Cell + note |
| Widget | readonly-multiline | empty | family/read-only · state-content-control | Chromium: checks empty, populated and long content in the live Cell or Collapse | Cell + description |
| Widget | readonly-multiline | populated | family/read-only · cdp-readonly-multiline | Chromium: checks empty, populated and long content in the live Cell or Collapse | Cell + description |
| Widget | readonly-multiline | long | family/read-only · state-content-control | Chromium: checks empty, populated and long content in the live Cell or Collapse | Cell + description |
| Widget | readonly-collapse | empty | family/read-only · state-content-control | Chromium: checks empty, populated and long content in the live Cell or Collapse | Collapse + CollapsePanel + native header Cell |
| Widget | readonly-collapse | populated | family/read-only · cdp-readonly-collapse | Chromium: checks empty, populated and long content in the live Cell or Collapse | Collapse + CollapsePanel + native header Cell |
| Widget | readonly-collapse | long | family/read-only · state-content-control | Chromium: checks empty, populated and long content in the live Cell or Collapse | Collapse + CollapsePanel + native header Cell |
| Widget | readonly-collapse | enabled | family/read-only · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Collapse + CollapsePanel + native header Cell |
| Widget | readonly-collapse | disabled | family/read-only · state-availability-control | page.spec.ts: disabled native Collapse header cannot expand | Collapse + CollapsePanel + native header Cell |
| Widget | readonly-collapse | expanded | family/read-only · cdp-readonly-collapse | page.spec.ts: opens a structured readonly Collapse | Collapse + CollapsePanel + native header Cell |
| Widget | readonly-collapse | collapsed | family/read-only · cdp-readonly-collapse | page.spec.ts: opens a structured readonly Collapse | Collapse + CollapsePanel + native header Cell |
| Widget | copy-text | empty | family/copy-text · cdp-copy-text-empty | Chromium: empty row has no copy icon and cannot invoke its adapter | Cell + note + copy Icon |
| Widget | copy-text | populated | family/copy-text · cdp-copy-text | Chromium: copies the visible sample via its live registered Cell | Cell + note + copy Icon |
| Widget | copy-text | enabled | family/copy-text · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + note + copy Icon |
| Widget | copy-text | disabled | family/copy-text · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + note + copy Icon |
| Widget | copy-text | unavailable | family/copy-text · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + note + copy Icon |
| Widget | copy-text | pending | family/copy-text · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | copy-text | success | family/copy-text · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | copy-text | error | family/copy-text · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | copy-text | retry | family/copy-text · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | copy-text | aborted | family/copy-text · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | secret | empty | family/secret · cdp-secret-empty | Chromium: secret action is available only for revealable values | Cell + masked note + visibility Icon |
| Widget | secret | populated | family/secret · cdp-secret | Chromium: native secret Cell reveals the actual configured string | Cell + masked note + visibility Icon |
| Widget | secret | enabled | family/secret · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + masked note + visibility Icon |
| Widget | secret | disabled | family/secret · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + masked note + visibility Icon |
| Widget | secret | concealed | family/secret · cdp-secret | Chromium: secret action is available only for revealable values | Cell + masked note + visibility Icon |
| Widget | secret | revealed | family/secret · cdp-secret | Chromium: secret action is available only for revealable values | Cell + masked note + visibility Icon |
| Widget | secret | remount | family/secret · cdp-secret | Chromium: hides a revealed demo secret after remount | Cell + masked note + visibility Icon |
| Widget | status | neutral | family/status · status-tones and state-content-control | Chromium: selects each visible status text and distinct native Badge color, then resets | Cell + Badge + status text |
| Widget | status | success-tone | family/status · status-tones and state-content-control | Chromium: selects each visible status text and distinct native Badge color, then resets | Cell + Badge + status text |
| Widget | status | warning | family/status · status-tones and state-content-control | Chromium: selects each visible status text and distinct native Badge color, then resets | Cell + Badge + status text |
| Widget | status | error-tone | family/status · status-tones and state-content-control | Chromium: selects each visible status text and distinct native Badge color, then resets | Cell + Badge + status text |
| Widget | tag | tag-themes | family/tag · tag-placement and state-content-control | Chromium: selects each real Tag theme and resets to primary | Cell + Tag (note or label) |
| Widget | tag | single | family/tag · tag-placement and state-content-control | Chromium: observes one native Tag in the main example | Cell + Tag (note or label) |
| Widget | tag | multiple | family/tag · tag-placement and state-content-control | Chromium: verifies wrapping of four native Tags | Cell + Tag (note or label) |
| Widget | tag | note-placement | family/tag · tag-placement and state-content-control | Chromium: verifies native tags in the Cell note slot | Cell + Tag (note or label) |
| Widget | tag | label-placement | family/tag · tag-placement and state-content-control | Chromium: verifies multiple tags in the Cell title slot | Cell + Tag (note or label) |
| Widget | avatar | image | family/avatar · avatar-placement and state-content-control | Chromium: verifies real Avatar image dimensions after loading | CdpCell → native Avatar / Image |
| Widget | avatar | missing-image | family/avatar · avatar-placement and state-content-control | Chromium: removes the Avatar image using the source menu | CdpCell → native Avatar / Image |
| Widget | avatar | image-loading | family/avatar · avatar-placement and state-content-control | Chromium: holds a real image request and observes native Loading | CdpCell → native Avatar / Image |
| Widget | avatar | image-error | family/avatar · avatar-placement and state-content-control | Chromium: real image rejection with configured fallback | CdpCell → native Avatar / Image |
| Widget | avatar | fallback | family/avatar · avatar-placement and state-content-control | Chromium: real image rejection and missing source show configured text | CdpCell → native Avatar / Image |
| Widget | text | empty | family/input · cdp-text-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | populated | family/input · cdp-text | Chromium: verifies and then changes the committed text | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | enabled | family/input · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | disabled | family/input · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | unavailable | family/input · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | pending | family/input · state-controlled-response | Chromium: modal failure, preserved draft, retry | Widget model → binding writer |
| Widget | text | success | family/input · state-controlled-response | Chromium: modal failure, preserved draft, retry | Widget model → binding writer |
| Widget | text | error | family/input · state-controlled-response | Chromium: modal failure, preserved draft, retry | Widget model → binding writer |
| Widget | text | retry | family/input · state-controlled-response | Chromium: modal failure, preserved draft, retry | Widget model → binding writer |
| Widget | text | aborted | family/input · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | text | readonly | family/input · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | opened | family/input · cdp-text | Chromium: opens a native Input Dialog | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | canceled | family/input · cdp-text | Chromium: closes Input and verifies prior committed text | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | text | invalid | family/input · cdp-text | editor-interactions.spec.ts: retains invalid Input draft and shows the inline alert | Cell → Dialog + Form + FormItem + Cell + Input |
| Widget | textarea | empty | family/textarea · cdp-textarea-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | populated | family/textarea · cdp-textarea | Chromium: reads back the committed first line after confirming multiple lines | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | enabled | family/textarea · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | disabled | family/textarea · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | unavailable | family/textarea · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | pending | family/textarea · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | textarea | success | family/textarea · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | textarea | error | family/textarea · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | textarea | retry | family/textarea · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | textarea | aborted | family/textarea · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | textarea | readonly | family/textarea · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | opened | family/textarea · cdp-textarea | Chromium: opens the native Textarea sheet | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | canceled | family/textarea · cdp-textarea | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | invalid | family/textarea · cdp-textarea | page.spec.ts: retains invalid Textarea draft and associates the inline alert with its field | Cell → Sheet + Form + FormItem + Textarea |
| Widget | textarea | max-length | family/textarea · cdp-textarea | Chromium: shows the configured native Textarea counter | Cell → Sheet + Form + FormItem + Textarea |
| Widget | password | empty | family/input · cdp-password-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | populated | family/input · cdp-password | Chromium: reopening the password editor shows the committed native input value | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | enabled | family/input · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | disabled | family/input · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | unavailable | family/input · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | pending | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | password | success | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | password | error | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | password | retry | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | password | aborted | family/input · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | password | readonly | family/input · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | opened | family/input · cdp-password | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | canceled | family/input · cdp-password | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | password | invalid | family/input · cdp-password | Chromium: the configured password rule displays an inline alert and aria-invalid | Cell → Dialog + Form + FormItem + Cell + password input |
| Widget | number | empty | family/input · cdp-number-empty | editor-interactions.spec.ts: accepts clearing Number | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | populated | family/input · cdp-number | Chromium: verifies the initial bounded number and the updated committed number | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | enabled | family/input · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | disabled | family/input · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | unavailable | family/input · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | pending | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | number | success | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | number | error | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | number | retry | family/input · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | number | aborted | family/input · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | number | readonly | family/input · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | opened | family/input · cdp-number | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | canceled | family/input · cdp-number | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | invalid | family/input · cdp-number | editor-interactions.spec.ts: rejects an out-of-bounds Number before writing | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | number | bounds | family/input · cdp-number | editor-interactions.spec.ts: rejects an out-of-bounds Number before writing | Cell → Dialog + Form + FormItem + Cell + Input(type=number) |
| Widget | stepper | populated | family/stepper · cdp-stepper | Chromium: observes the initial native Stepper amount | Cell + Stepper |
| Widget | stepper | enabled | family/stepper · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Stepper |
| Widget | stepper | disabled | family/stepper · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell + Stepper |
| Widget | stepper | unavailable | family/stepper · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + Stepper |
| Widget | stepper | pending | family/stepper · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | stepper | success | family/stepper · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | stepper | error | family/stepper · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | stepper | retry | family/stepper · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | stepper | aborted | family/stepper · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | stepper | readonly | family/stepper · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell + Stepper |
| Widget | stepper | minimum | family/stepper · cdp-stepper | Chromium: native Stepper cannot decrement below zero | Cell + Stepper |
| Widget | stepper | maximum | family/stepper · cdp-stepper | Chromium: native Stepper cannot increment beyond ten | Cell + Stepper |
| Widget | stepper | step | family/stepper · cdp-stepper | Chromium: each native increment applies one configured step of two | Cell + Stepper |
| Widget | switch | enabled | family/switch · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Switch |
| Widget | switch | disabled | family/switch · state-availability-control | Chromium: rejects click dispatch on a disabled native Switch | Cell + Switch |
| Widget | switch | unavailable | family/switch · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + Switch |
| Widget | switch | pending | family/switch · state-controlled-response | Chromium: Switch pending, rollback and retry on its own family | Widget model → binding writer |
| Widget | switch | success | family/switch · state-controlled-response | Chromium: Switch pending, rollback and retry on its own family | Widget model → binding writer |
| Widget | switch | error | family/switch · state-controlled-response | Chromium: Switch pending, rollback and retry on its own family | Widget model → binding writer |
| Widget | switch | retry | family/switch · state-controlled-response | Chromium: Switch pending, rollback and retry on its own family | Widget model → binding writer |
| Widget | switch | aborted | family/switch · reset or leave during the real pending operation | Chromium: Switch pending, rollback and retry on its own family | Widget model → binding writer |
| Widget | switch | readonly | family/switch · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell + Switch |
| Widget | switch | on | family/switch · cdp-switch | Chromium: starts from on and updates aria-checked with the keyboard | Cell + Switch |
| Widget | switch | off | family/switch · cdp-switch | Chromium: starts from off and updates aria-checked with the keyboard | Cell + Switch |
| Widget | switch | rollback | family/switch · state-controlled-response | Chromium: Switch pending, rollback and retry on its own family | Widget model → binding writer |
| Widget | checkbox | enabled | family/checkbox · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Checkbox |
| Widget | checkbox | disabled | family/checkbox · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell + Checkbox |
| Widget | checkbox | unavailable | family/checkbox · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + Checkbox |
| Widget | checkbox | pending | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox | success | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox | error | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox | retry | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox | aborted | family/checkbox · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox | readonly | family/checkbox · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell + Checkbox |
| Widget | checkbox | checked | family/checkbox · cdp-checkbox | Chromium: shows and toggles a checked native Checkbox | Cell + Checkbox |
| Widget | checkbox | unchecked | family/checkbox · cdp-checkbox | Chromium: shows and toggles an unchecked native Checkbox | Cell + Checkbox |
| Widget | checkbox-group | empty | family/checkbox · cdp-checkbox-group | Chromium: operates an empty inline CheckboxGroup and cancels without writing | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | populated | family/checkbox · cdp-checkbox-group | Chromium: commits and reads back multiple native Checkbox choices | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | enabled | family/checkbox · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | disabled | family/checkbox · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | unavailable | family/checkbox · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | pending | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox-group | success | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox-group | error | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox-group | retry | family/checkbox · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox-group | aborted | family/checkbox · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | checkbox-group | readonly | family/checkbox · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | opened | family/checkbox · cdp-checkbox-group | editor-interactions.spec.ts: operates the visible inline group and cancels or confirms its draft | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | canceled | family/checkbox · cdp-checkbox-group | editor-interactions.spec.ts: operates the visible inline group and cancels or confirms its draft | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | partial | family/checkbox · cdp-checkbox-group | Chromium: commits one selected choice in the native CheckboxGroup | Cell description + square CheckboxGroup + draft actions |
| Widget | checkbox-group | disabled-option | family/checkbox · cdp-checkbox-group | Chromium: disabled native checkbox remains unselected after click dispatch | Cell description + square CheckboxGroup + draft actions |
| Widget | radio-group | empty | family/radio · cdp-radio-group-unselected | Chromium: starts the inline native RadioGroup without a selected option | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | populated | family/radio · cdp-radio-group | Chromium: selects an option with Enter and reads back the committed scalar | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | enabled | family/radio · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | disabled | family/radio · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | unavailable | family/radio · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | pending | family/radio · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | radio-group | success | family/radio · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | radio-group | error | family/radio · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | radio-group | retry | family/radio · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | radio-group | aborted | family/radio · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | radio-group | readonly | family/radio · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | opened | family/radio · cdp-radio-group | editor-interactions.spec.ts: operates the visible inline group and cancels or confirms its draft | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | canceled | family/radio · cdp-radio-group | editor-interactions.spec.ts: operates the visible inline group and cancels or confirms its draft | Cell description + circular RadioGroup + draft actions |
| Widget | radio-group | disabled-option | family/radio · cdp-radio-group | Chromium: clicking the disabled radio label leaves the group unselected | Cell description + circular RadioGroup + draft actions |
| Widget | segmented | populated | family/segmented · cdp-segmented | editor-interactions.spec.ts: changes and reads back the selected segment | Cell + Segmented below content |
| Widget | segmented | enabled | family/segmented · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Segmented below content |
| Widget | segmented | disabled | family/segmented · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Segmented below content |
| Widget | segmented | unavailable | family/segmented · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + Segmented below content |
| Widget | segmented | readonly | family/segmented · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell + Segmented below content |
| Widget | segmented | disabled-option | family/segmented · cdp-segmented | editor-interactions.spec.ts: skips disabled options by keyboard and click | Cell + Segmented below content |
| Widget | slider | enabled | family/slider · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell description + Slider; live note |
| Widget | slider | disabled | family/slider · state-availability-control | Chromium: disabled slider remains unchanged | Cell description + Slider; live note |
| Widget | slider | unavailable | family/slider · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell description + Slider; live note |
| Widget | slider | readonly | family/slider · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell description + Slider; live note |
| Widget | slider | minimum | family/slider · cdp-slider | Chromium: Home reaches the Slider minimum | Cell description + Slider; live note |
| Widget | slider | maximum | family/slider · cdp-slider | Chromium: End reaches the Slider maximum | Cell description + Slider; live note |
| Widget | slider | step | family/slider · cdp-slider | Chromium: single write per slider release and step snapping | Cell description + Slider; live note |
| Widget | slider | drag | family/slider · cdp-slider | Chromium: single write per slider release | Cell description + Slider; live note |
| Widget | range-slider | enabled | family/slider · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell description + Slider(range); live note |
| Widget | range-slider | disabled | family/slider · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell description + Slider(range); live note |
| Widget | range-slider | unavailable | family/slider · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell description + Slider(range); live note |
| Widget | range-slider | readonly | family/slider · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell description + Slider(range); live note |
| Widget | range-slider | minimum | family/slider · cdp-range-slider | Chromium: Home reaches zero on the lower RangeSlider thumb | Cell description + Slider(range); live note |
| Widget | range-slider | maximum | family/slider · cdp-range-slider | Chromium: End reaches the configured maximum on the upper RangeSlider thumb | Cell description + Slider(range); live note |
| Widget | range-slider | step | family/slider · cdp-range-slider | Chromium: ArrowRight moves the lower RangeSlider thumb by one configured step | Cell description + Slider(range); live note |
| Widget | range-slider | drag | family/slider · cdp-range-slider | Chromium: both RangeSlider handles commit once per release | Cell description + Slider(range); live note |
| Widget | range-slider | ordered | family/slider · cdp-range-slider | editor-interactions.spec.ts: clamps both RangeSlider thumbs | Cell description + Slider(range); live note |
| Widget | rate | empty | family/rate · cdp-rate-empty | Chromium: Home clears the native rating | Cell + Rate |
| Widget | rate | populated | family/rate · cdp-rate | Chromium: reads the configured initial star count | Cell + Rate |
| Widget | rate | enabled | family/rate · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Rate |
| Widget | rate | disabled | family/rate · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Rate |
| Widget | rate | unavailable | family/rate · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + Rate |
| Widget | rate | readonly | family/rate · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell + Rate |
| Widget | rate | maximum | family/rate · cdp-rate | Chromium: End sets the native rating to its configured maximum | Cell + Rate |
| Widget | rate | half | family/rate · cdp-rate | editor-interactions.spec.ts: respects native Rate half steps | Cell + Rate |
| Widget | action-sheet | populated | family/action-sheet · cdp-action-sheet | editor-interactions.spec.ts: checks the current option and committed native selection | Cell → ActionSheet |
| Widget | action-sheet | enabled | family/action-sheet · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → ActionSheet |
| Widget | action-sheet | disabled | family/action-sheet · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → ActionSheet |
| Widget | action-sheet | unavailable | family/action-sheet · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → ActionSheet |
| Widget | action-sheet | readonly | family/action-sheet · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → ActionSheet |
| Widget | action-sheet | opened | family/action-sheet · cdp-action-sheet | editor-interactions.spec.ts: opens the native selection ActionSheet | Cell → ActionSheet |
| Widget | action-sheet | canceled | family/action-sheet · cdp-action-sheet | Chromium: cancels the native selection ActionSheet and preserves its committed value | Cell → ActionSheet |
| Widget | action-sheet | disabled-option | family/action-sheet · cdp-action-sheet | editor-interactions.spec.ts: refuses the unavailable native item and preserves selection | Cell → ActionSheet |
| Widget | action-menu | enabled | family/action-sheet · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → ActionSheet |
| Widget | action-menu | disabled | family/action-sheet · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → ActionSheet |
| Widget | action-menu | unavailable | family/action-sheet · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → ActionSheet |
| Widget | action-menu | pending | family/action-sheet · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action-menu | success | family/action-sheet · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action-menu | error | family/action-sheet · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action-menu | retry | family/action-sheet · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action-menu | aborted | family/action-sheet · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action-menu | opened | family/action-sheet · cdp-action-menu | Chromium: opens the actual command ActionSheet | Cell → ActionSheet |
| Widget | action-menu | canceled | family/action-sheet · cdp-action-menu | Chromium: cancels command ActionSheet without incrementing the action count | Cell → ActionSheet |
| Widget | action-menu | disabled-option | family/action-sheet · cdp-action-menu | Chromium: dispatches click to a disabled command and checks no effect | Cell → ActionSheet |
| Widget | action-menu | destructive | family/action-sheet · cdp-action-menu | Chromium: destructive menu option requires a separate confirmation | Cell → ActionSheet |
| Widget | picker | empty | family/picker · cdp-picker-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Popup(bottom) + Picker |
| Widget | picker | populated | family/picker · cdp-picker | editor-interactions.spec.ts: confirms the displayed native Picker value | Cell → Popup(bottom) + Picker |
| Widget | picker | enabled | family/picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + Picker |
| Widget | picker | disabled | family/picker · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Popup(bottom) + Picker |
| Widget | picker | unavailable | family/picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup(bottom) + Picker |
| Widget | picker | pending | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | picker | success | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | picker | error | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | picker | retry | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | picker | aborted | family/picker · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | picker | multiple | family/picker · cdp-picker | Chromium: verifies independent native columns in the multi-picker | Cell → Popup(bottom) + Picker |
| Widget | picker | readonly | family/picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup(bottom) + Picker |
| Widget | picker | opened | family/picker · cdp-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + Picker |
| Widget | picker | canceled | family/picker · cdp-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + Picker |
| Widget | picker | disabled-option | family/picker · cdp-picker | Chromium: presses the disabled wheel option and verifies the original committed selection | Cell → Popup(bottom) + Picker |
| Widget | duration | empty | family/picker · cdp-duration-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | populated | family/picker · cdp-duration | editor-interactions.spec.ts: confirms the displayed native Duration value | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | enabled | family/picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | disabled | family/picker · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | unavailable | family/picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | pending | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | duration | success | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | duration | error | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | duration | retry | family/picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | duration | aborted | family/picker · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | duration | readonly | family/picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | opened | family/picker · cdp-duration | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | canceled | family/picker · cdp-duration | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | duration | milliseconds | family/picker · cdp-duration | Chromium: commits one minute as 60000 milliseconds | Cell → Popup(bottom) + Picker(amount and unit) |
| Widget | cascader | empty | family/cascader · cdp-cascader-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Cascader |
| Widget | cascader | populated | family/cascader · cdp-cascader | editor-interactions.spec.ts: confirms and reads back the resulting Cascader path | Cell → Cascader |
| Widget | cascader | enabled | family/cascader · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Cascader |
| Widget | cascader | disabled | family/cascader · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Cascader |
| Widget | cascader | unavailable | family/cascader · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Cascader |
| Widget | cascader | readonly | family/cascader · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Cascader |
| Widget | cascader | opened | family/cascader · cdp-cascader | editor-interactions.spec.ts: traverses the native Cascader panel | Cell → Cascader |
| Widget | cascader | canceled | family/cascader · cdp-cascader | Chromium: Escape discards the native Cascader draft and preserves its binding | Cell → Cascader |
| Widget | cascader | disabled-option | family/cascader · cdp-cascader | Chromium: disabled Cascader leaf rejects dispatch within the native panel | Cell → Cascader |
| Widget | cascader | empty-result | family/cascader · cdp-cascader-no-options | Chromium: native Cascader with an empty source has no options and returns focus on cancel | Cell → Cascader |
| Widget | tree-select | empty | family/tree-select · cdp-tree-select-empty | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | populated | family/tree-select · cdp-tree-select | editor-interactions.spec.ts: confirms an intermediate path using the native TreeSelect | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | enabled | family/tree-select · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | disabled | family/tree-select · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | unavailable | family/tree-select · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | readonly | family/tree-select · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | opened | family/tree-select · cdp-tree-select | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | canceled | family/tree-select · cdp-tree-select | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | disabled-option | family/tree-select · cdp-tree-select | Chromium: tries the disabled TreeSelect node and preserves the committed path | Cell → Popup + TreeSelect + Buttons |
| Widget | tree-select | empty-result | family/tree-select · cdp-tree-select-no-options | Chromium: native TreeSelect with an empty source has no options and returns focus on cancel | Cell → Popup + TreeSelect + Buttons |
| Widget | calendar | empty | family/calendar · cdp-calendar-empty | Chromium: approved unselected Calendar | Cell → Calendar(single) |
| Widget | calendar | populated | family/calendar · cdp-calendar and cdp-calendar-empty | Chromium: selects a day with native Calendar keyboard navigation | Cell → Calendar(single) |
| Widget | calendar | enabled | family/calendar · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Calendar(single) |
| Widget | calendar | disabled | family/calendar · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Calendar(single) |
| Widget | calendar | unavailable | family/calendar · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Calendar(single) |
| Widget | calendar | readonly | family/calendar · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Calendar(single) |
| Widget | calendar | opened | family/calendar · cdp-calendar and cdp-calendar-empty | Chromium: opens and focuses the native Calendar from its Cell with Enter | Cell → Calendar(single) |
| Widget | calendar | canceled | family/calendar · cdp-calendar and cdp-calendar-empty | Chromium: dismisses a valid native draft and preserves the empty initial value | Cell → Calendar(single) |
| Widget | calendar | bounds | family/calendar · cdp-calendar and cdp-calendar-empty | Chromium: verifies native disabled days for configured Calendar bounds | Cell → Calendar(single) |
| Widget | calendar | disabled-option | family/calendar · cdp-calendar and cdp-calendar-empty | Chromium: detects the disabled day semantics outside the configured limits | Cell → Calendar(single) |
| Widget | date-range | empty | family/calendar · cdp-date-range-empty | Chromium: approved unselected range Calendar | Cell → Calendar(range) |
| Widget | date-range | populated | family/calendar · cdp-date-range and cdp-date-range-empty | Chromium: commits both native Calendar endpoints | Cell → Calendar(range) |
| Widget | date-range | enabled | family/calendar · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Calendar(range) |
| Widget | date-range | disabled | family/calendar · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Calendar(range) |
| Widget | date-range | unavailable | family/calendar · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Calendar(range) |
| Widget | date-range | readonly | family/calendar · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Calendar(range) |
| Widget | date-range | opened | family/calendar · cdp-date-range and cdp-date-range-empty | Chromium: operates native range Calendar from its registered Cell | Cell → Calendar(range) |
| Widget | date-range | canceled | family/calendar · cdp-date-range and cdp-date-range-empty | Chromium: dismisses an incomplete native range without writing | Cell → Calendar(range) |
| Widget | date-range | bounds | family/calendar · cdp-date-range and cdp-date-range-empty | Chromium: range Calendar constraints | Cell → Calendar(range) |
| Widget | date-range | disabled-option | family/calendar · cdp-date-range and cdp-date-range-empty | Chromium: observes disabled days outside the configured range | Cell → Calendar(range) |
| Widget | date-range | ordered | family/calendar · cdp-date-range and cdp-date-range-empty | Chromium: commits both native Calendar endpoints | Cell → Calendar(range) |
| Widget | date-picker | populated | family/datetime-picker · cdp-date-picker | editor-interactions.spec.ts: round-trips this populated native date/time mode | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | enabled | family/datetime-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | disabled | family/datetime-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | unavailable | family/datetime-picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | readonly | family/datetime-picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | opened | family/datetime-picker · cdp-date-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | canceled | family/datetime-picker · cdp-date-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | date-picker | bounds | family/datetime-picker · cdp-date-picker | Chromium: verifies the configured set of days and writes the first permitted date | Cell → Popup(bottom) + DateTimePicker(date) |
| Widget | time-picker | populated | family/datetime-picker · cdp-time-picker | editor-interactions.spec.ts: round-trips this populated native date/time mode | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | enabled | family/datetime-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | disabled | family/datetime-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | unavailable | family/datetime-picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | readonly | family/datetime-picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | opened | family/datetime-picker · cdp-time-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | canceled | family/datetime-picker · cdp-time-picker | editor-interactions.spec.ts: time-picker cancellation | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | time-picker | bounds | family/datetime-picker · cdp-time-picker | Chromium: reaches 00:00 and 23:59 | Cell → Popup(bottom) + DateTimePicker(time) |
| Widget | datetime-picker | populated | family/datetime-picker · cdp-datetime-picker | editor-interactions.spec.ts: round-trips this populated native date/time mode | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | enabled | family/datetime-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | disabled | family/datetime-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | unavailable | family/datetime-picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | readonly | family/datetime-picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | opened | family/datetime-picker · cdp-datetime-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | canceled | family/datetime-picker · cdp-datetime-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | datetime-picker | bounds | family/datetime-picker · cdp-datetime-picker | Chromium: chooses the earliest configured day, hour and minute from the actual DateTimePicker | Cell → Popup(bottom) + DateTimePicker(datetime) |
| Widget | color-picker | populated | family/color-picker · cdp-color-picker | editor-interactions.spec.ts: reads back the chosen palette value after confirmation | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | enabled | family/color-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | disabled | family/color-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | unavailable | family/color-picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | readonly | family/color-picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | opened | family/color-picker · cdp-color-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | canceled | family/color-picker · cdp-color-picker | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup + ColorPicker + Buttons |
| Widget | color-picker | preset | family/color-picker · cdp-color-picker | editor-interactions.spec.ts: commits a palette swatch only on confirm | Cell → Popup + ColorPicker + Buttons |
| Widget | file-picker | empty | family/file-picker · cdp-file-picker | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → HTML file input |
| Widget | file-picker | populated | family/file-picker · cdp-file-picker | editor-interactions.spec.ts: commits a native file selection | Cell → HTML file input |
| Widget | file-picker | enabled | family/file-picker · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → HTML file input |
| Widget | file-picker | disabled | family/file-picker · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → HTML file input |
| Widget | file-picker | unavailable | family/file-picker · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → HTML file input |
| Widget | file-picker | pending | family/file-picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | file-picker | success | family/file-picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | file-picker | error | family/file-picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | file-picker | retry | family/file-picker · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | file-picker | aborted | family/file-picker · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | file-picker | readonly | family/file-picker · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → HTML file input |
| Widget | file-picker | canceled | family/file-picker · cdp-file-picker | Chromium: cancels native file selection after a valid choice | Cell → HTML file input |
| Widget | file-picker | invalid-type | family/file-picker · cdp-file-picker | Chromium: rejects an invalid native file selection and preserves the empty row | Cell → HTML file input |
| Widget | file-upload | empty | family/upload · cdp-file-upload | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Popup + Upload + Buttons |
| Widget | file-upload | populated | family/upload · cdp-file-upload | Chromium: commits a staged text file through a successful retry | Cell → Popup + Upload + Buttons |
| Widget | file-upload | enabled | family/upload · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup + Upload + Buttons |
| Widget | file-upload | disabled | family/upload · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Popup + Upload + Buttons |
| Widget | file-upload | unavailable | family/upload · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup + Upload + Buttons |
| Widget | file-upload | pending | family/upload · state-controlled-response | Chromium: typed Upload rejection, pending, failure and retry | Widget model → binding writer |
| Widget | file-upload | success | family/upload · state-controlled-response | Chromium: typed Upload rejection, pending, failure and retry | Widget model → binding writer |
| Widget | file-upload | error | family/upload · state-controlled-response | Chromium: typed Upload rejection, pending, failure and retry | Widget model → binding writer |
| Widget | file-upload | retry | family/upload · state-controlled-response | Chromium: typed Upload rejection, pending, failure and retry | Widget model → binding writer |
| Widget | file-upload | aborted | family/upload · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | file-upload | readonly | family/upload · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup + Upload + Buttons |
| Widget | file-upload | opened | family/upload · cdp-file-upload | Chromium: stages a file in the native Upload Popup | Cell → Popup + Upload + Buttons |
| Widget | file-upload | canceled | family/upload · cdp-file-upload | editor-interactions.spec.ts: discards a staged replacement without writing | Cell → Popup + Upload + Buttons |
| Widget | file-upload | invalid-type | family/upload · cdp-file-upload | Chromium: rejects an unsupported MIME type in the native Upload Popup | Cell → Popup + Upload + Buttons |
| Widget | file-upload | invalid-size | family/upload · cdp-file-upload | Chromium: rejects an oversized text file before staging | Cell → Popup + Upload + Buttons |
| Widget | file-upload | remove | family/upload · cdp-file-upload | Chromium: removes a confirmed native file and commits an empty selection | Cell → Popup + Upload + Buttons |
| Widget | image-upload | empty | family/upload · cdp-image-upload | bindings.spec.ts: checks the registered empty value shape for this kind | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | populated | family/upload · cdp-image-upload | Chromium: reads the remaining image name after committing | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | enabled | family/upload · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | disabled | family/upload · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | unavailable | family/upload · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | pending | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | image-upload | success | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | image-upload | error | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | image-upload | retry | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | image-upload | aborted | family/upload · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | image-upload | multiple | family/upload · cdp-image-upload | Chromium: stages two native Upload entries simultaneously | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | readonly | family/upload · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | opened | family/upload · cdp-image-upload | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | canceled | family/upload · cdp-image-upload | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | invalid-type | family/upload · cdp-image-upload | Chromium: presents a real error and stages nothing for a non-image file | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | invalid-size | family/upload · cdp-image-upload | Chromium: rejects an oversized image before staging | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | remove | family/upload · cdp-image-upload | Chromium: removes one of two staged images and commits the other | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | invalid-count | family/upload · cdp-image-upload | Chromium: shows native validation on a batch over the configured count | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | image-upload | preview | family/upload · cdp-image-upload | Chromium: previews a local image and revokes the preview URL on cancel | Cell → Popup + Upload + ImageViewer + Buttons |
| Widget | avatar-upload | empty | family/upload · cdp-avatar-upload | bindings.spec.ts: checks the registered empty value shape for this kind | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | populated | family/upload · cdp-avatar-upload | Chromium: verifies the committed avatar image after confirmation | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | enabled | family/upload · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | disabled | family/upload · state-availability-control | bindings.spec.ts: independent binding writer lock | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | unavailable | family/upload · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | pending | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | avatar-upload | success | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | avatar-upload | error | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | avatar-upload | retry | family/upload · state-controlled-response | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | avatar-upload | aborted | family/upload · reset or leave during the real pending operation | interactive-state.spec.ts: primary demo writer rejects, retries and aborts. Native visibility separately tracked. | Widget model → binding writer |
| Widget | avatar-upload | readonly | family/upload · state-availability-control | bindings.spec.ts: the configured read-only writer rejects a commit | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | opened | family/upload · cdp-avatar-upload | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | canceled | family/upload · cdp-avatar-upload | editor-interactions.spec.ts: opens this registered native editor and cancels without writing | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | invalid-type | family/upload · cdp-avatar-upload | editor-interactions.spec.ts: rejects a non-image file before calling the writer | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | invalid-size | family/upload · cdp-avatar-upload | Chromium: rejects an oversized avatar before staging | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | remove | family/upload · cdp-avatar-upload | Chromium: removes the committed local avatar and restores the configured fallback | Cell + Avatar → Popup + Upload + Buttons |
| Widget | avatar-upload | preview | family/upload · cdp-avatar-upload | Chromium: confirms the avatar as a preview URL and revokes it on reset | Cell + Avatar → Popup + Upload + Buttons |
| Widget | navigation | enabled | family/navigation · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell(arrow) + Router adapter; Home account retains native Avatar |
| Widget | navigation | disabled | family/navigation · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell(arrow) + Router adapter; Home account retains native Avatar |
| Widget | navigation | unavailable | family/navigation · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell(arrow) + Router adapter; Home account retains native Avatar |
| Widget | navigation | pending | family/navigation · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | navigation | success | family/navigation · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | navigation | error | family/navigation · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | navigation | retry | family/navigation · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | navigation | aborted | family/navigation · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | external-link | enabled | family/external-link · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + external-link Icon |
| Widget | external-link | disabled | family/external-link · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + external-link Icon |
| Widget | external-link | unavailable | family/external-link · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + external-link Icon |
| Widget | external-link | pending | family/external-link · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | external-link | success | family/external-link · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | external-link | error | family/external-link · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | external-link | retry | family/external-link · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | external-link | aborted | family/external-link · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action | enabled | family/action · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + action label |
| Widget | action | disabled | family/action · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + action label |
| Widget | action | unavailable | family/action · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + action label |
| Widget | action | pending | family/action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action | success | family/action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action | error | family/action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action | retry | family/action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | action | aborted | family/action · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | confirm-action | enabled | family/confirm-action · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Dialog |
| Widget | confirm-action | disabled | family/confirm-action · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell → Dialog |
| Widget | confirm-action | unavailable | family/confirm-action · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell → Dialog |
| Widget | confirm-action | pending | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | confirm-action | success | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | confirm-action | error | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | confirm-action | retry | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | confirm-action | aborted | family/confirm-action · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | confirm-action | opened | family/confirm-action · cdp-confirm-action | matrix-actions.spec.ts: opens a real confirmation and verifies cancel never calls the adapter | Cell → Dialog |
| Widget | confirm-action | canceled | family/confirm-action · cdp-confirm-action | matrix-actions.spec.ts: opens a real confirmation and verifies cancel never calls the adapter | Cell → Dialog |
| Widget | danger-action | enabled | family/confirm-action · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell(danger) → Dialog(danger confirm) |
| Widget | danger-action | disabled | family/confirm-action · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell(danger) → Dialog(danger confirm) |
| Widget | danger-action | unavailable | family/confirm-action · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell(danger) → Dialog(danger confirm) |
| Widget | danger-action | pending | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | danger-action | success | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | danger-action | error | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | danger-action | retry | family/confirm-action · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | danger-action | aborted | family/confirm-action · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | danger-action | opened | family/confirm-action · cdp-danger-action | matrix-actions.spec.ts: opens a real confirmation and verifies cancel never calls the adapter | Cell(danger) → Dialog(danger confirm) |
| Widget | danger-action | canceled | family/confirm-action · cdp-danger-action | matrix-actions.spec.ts: opens a real confirmation and verifies cancel never calls the adapter | Cell(danger) → Dialog(danger confirm) |
| Widget | danger-action | destructive | family/confirm-action · cdp-danger-action | matrix-actions.spec.ts: observes the native danger confirm theme and verifies cancel does not run the command | Cell(danger) → Dialog(danger confirm) |
| Widget | download | enabled | family/download · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + download Icon |
| Widget | download | disabled | family/download · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + download Icon |
| Widget | download | unavailable | family/download · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | Cell + download Icon |
| Widget | download | pending | family/download · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | download | success | family/download · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | download | error | family/download · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | download | retry | family/download · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | download | aborted | family/download · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | share | enabled | family/share · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + share Icon |
| Widget | share | disabled | family/share · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | Cell + share Icon |
| Widget | share | unavailable | family/share · state-availability-control | Chromium: unavailable share cannot invoke the local adapter | Cell + share Icon |
| Widget | share | pending | family/share · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | share | success | family/share · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | share | error | family/share · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | share | retry | family/share · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | share | aborted | family/share · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-navigation | enabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | disabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | unavailable | family/swipe-cell · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | pending | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-navigation | success | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-navigation | error | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-navigation | retry | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-navigation | aborted | family/swipe-cell · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-navigation | canceled | family/swipe-cell · cdp-swipe-navigation | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | disabled-option | family/swipe-cell · state-disable-swipe-action and cdp-swipe-navigation | Chromium: attempts the disabled secondary action on each registered SwipeCell and verifies the strip remains open | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | swipe-closed | family/swipe-cell · cdp-swipe-navigation | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | swipe-open | family/swipe-cell · cdp-swipe-navigation | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-navigation | keyboard | family/swipe-cell · cdp-swipe-navigation | Chromium: Shift+F10 opens the equivalent actions and runs a command | SwipeCell + navigation Cell + right Buttons |
| Widget | swipe-avatar | enabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | disabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | unavailable | family/swipe-cell · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | pending | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-avatar | success | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-avatar | error | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-avatar | retry | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-avatar | aborted | family/swipe-cell · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-avatar | canceled | family/swipe-cell · cdp-swipe-avatar | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | disabled-option | family/swipe-cell · state-disable-swipe-action and cdp-swipe-avatar | Chromium: attempts the disabled secondary action on each registered SwipeCell and verifies the strip remains open | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | swipe-closed | family/swipe-cell · cdp-swipe-avatar | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | swipe-open | family/swipe-cell · cdp-swipe-avatar | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-avatar | keyboard | family/swipe-cell · cdp-swipe-avatar | Chromium: Shift+F10 reaches equivalent actions from each registered SwipeCell | SwipeCell + Cell(arrow) + Avatar + right Buttons |
| Widget | swipe-status | enabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | disabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | unavailable | family/swipe-cell · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | pending | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-status | success | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-status | error | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-status | retry | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-status | aborted | family/swipe-cell · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-status | neutral | family/swipe-cell · cdp-swipe-status | Chromium: checks each live SwipeCell status label and its distinct native Badge color | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | success-tone | family/swipe-cell · cdp-swipe-status | Chromium: checks each live SwipeCell status label and its distinct native Badge color | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | warning | family/swipe-cell · cdp-swipe-status | Chromium: checks each live SwipeCell status label and its distinct native Badge color | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | error-tone | family/swipe-cell · cdp-swipe-status | Chromium: checks each live SwipeCell status label and its distinct native Badge color | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | canceled | family/swipe-cell · cdp-swipe-status | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | disabled-option | family/swipe-cell · state-disable-swipe-action and cdp-swipe-status | Chromium: disabled SwipeCell option rejects dispatch and keeps the strip open | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | swipe-closed | family/swipe-cell · cdp-swipe-status | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | swipe-open | family/swipe-cell · cdp-swipe-status | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + status Cell + right Buttons |
| Widget | swipe-status | keyboard | family/swipe-cell · cdp-swipe-status | Chromium: Shift+F10 reaches equivalent actions from each registered SwipeCell | SwipeCell + status Cell + right Buttons |
| Widget | swipe-action | enabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | disabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | unavailable | family/swipe-cell · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | pending | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-action | success | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-action | error | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-action | retry | family/swipe-cell · state-controlled-response | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-action | aborted | family/swipe-cell · reset or leave during the real pending operation | matrix-actions.spec.ts: verifies this registered adapter or command, rejection, recovery and late abort | Widget renderer → command or adapter |
| Widget | swipe-action | canceled | family/swipe-cell · cdp-swipe-action | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | disabled-option | family/swipe-cell · state-disable-swipe-action and cdp-swipe-action | Chromium: attempts the disabled secondary action on each registered SwipeCell and verifies the strip remains open | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | swipe-closed | family/swipe-cell · cdp-swipe-action | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | swipe-open | family/swipe-cell · cdp-swipe-action | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | SwipeCell + action Cell + right Buttons |
| Widget | swipe-action | keyboard | family/swipe-cell · cdp-swipe-action | Chromium: Shift+F10 reaches equivalent actions from each registered SwipeCell | SwipeCell + action Cell + right Buttons |
| Widget | form-dialog | enabled | family/form-entry · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | CdpForm → registered form action |
| Widget | form-dialog | disabled | family/form-entry · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | CdpForm → registered form action |
| Widget | form-dialog | unavailable | family/form-entry · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | CdpForm → registered form action |
| Widget | form-dialog | pending | family/form-entry · state-controlled-response | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | success | family/form-entry · state-controlled-response | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | error | family/form-entry · state-controlled-response | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | retry | family/form-entry · state-controlled-response | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | aborted | family/form-entry · reset or leave during the real pending operation | interactive-state.spec.ts: unmount aborts this real Form submission before late completion | CdpForm → registered form action |
| Widget | form-dialog | opened | family/form-entry · cdp-form-dialog | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | canceled | family/form-entry · cdp-form-dialog | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | invalid | family/form-entry · cdp-form-dialog | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | pristine | family/form-entry · cdp-form-dialog | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | dirty | family/form-entry · cdp-form-dialog | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | readonly-fields | family/form-entry · state-availability-control | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-dialog | disabled-fields | family/form-entry · state-availability-control | Chromium: exercises native Form Dialog modes, validation, pending, rollback and retry | CdpForm → registered form action |
| Widget | form-page | enabled | family/form-entry · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | CdpForm → registered form action |
| Widget | form-page | disabled | family/form-entry · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | CdpForm → registered form action |
| Widget | form-page | unavailable | family/form-entry · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | CdpForm → registered form action |
| Widget | form-page | pending | form/edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | success | form/edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | error | form/edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | retry | form/edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | aborted | family/form-entry · reset or leave during the real pending operation | interactive-state.spec.ts: unmount aborts this real Form submission before late completion | CdpForm → registered form action |
| Widget | form-page | opened | family/form-entry · cdp-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | canceled | family/form-entry · cdp-form-page | Chromium: cancels leaving the page and preserves the draft | CdpForm → registered form action |
| Widget | form-page | invalid | family/form-entry · cdp-form-page | Chromium: native Form rejects cross-field validation before leaving | CdpForm → registered form action |
| Widget | form-page | pristine | family/form-entry · cdp-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | dirty | family/form-entry · cdp-form-page | Chromium: edits the native Form and receives the unsaved change guard | CdpForm → registered form action |
| Widget | form-page | readonly-fields | form/edit · form-field-state | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | disabled-fields | form/edit · form-field-state | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | form-page | back-guard | family/form-entry · cdp-form-page | Chromium: keeps dirty draft when canceling leave confirmation | CdpForm → registered form action |
| Widget | swipe-form-page | enabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | CdpForm → registered form action |
| Widget | swipe-form-page | disabled | family/swipe-cell · state-availability-control | interactive-state.spec.ts: switches the live primary configuration between disabled and enabled | CdpForm → registered form action |
| Widget | swipe-form-page | unavailable | family/swipe-cell · state-availability-control | interactive-state.spec.ts: real row announces unavailable and guards click and Enter | CdpForm → registered form action |
| Widget | swipe-form-page | pending | family/swipe-cell or form/swipe-edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | success | family/swipe-cell or form/swipe-edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | error | family/swipe-cell or form/swipe-edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | retry | family/swipe-cell or form/swipe-edit · state-controlled-response | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | aborted | family/swipe-cell · reset or leave during the real pending operation | interactive-state.spec.ts: unmount aborts this real Form submission before late completion | CdpForm → registered form action |
| Widget | swipe-form-page | opened | family/swipe-cell · cdp-swipe-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | canceled | family/swipe-cell · cdp-swipe-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | invalid | family/swipe-cell · cdp-swipe-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | disabled-option | family/swipe-cell · state-disable-swipe-action and cdp-swipe-form-page | Chromium: attempts the disabled secondary action on each registered SwipeCell and verifies the strip remains open | CdpForm → registered form action |
| Widget | swipe-form-page | swipe-closed | family/swipe-cell · cdp-swipe-form-page | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | CdpForm → registered form action |
| Widget | swipe-form-page | swipe-open | family/swipe-cell · cdp-swipe-form-page | Chromium: tests the registered row’s closed, canceled and open SwipeCell gestures | CdpForm → registered form action |
| Widget | swipe-form-page | keyboard | family/swipe-cell · cdp-swipe-form-page | Chromium: Shift+F10 reaches equivalent actions from each registered SwipeCell | CdpForm → registered form action |
| Widget | swipe-form-page | pristine | family/swipe-cell · cdp-swipe-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | dirty | family/swipe-cell · cdp-swipe-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | readonly-fields | form/swipe-edit · form-field-state | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | disabled-fields | form/swipe-edit · form-field-state | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| Widget | swipe-form-page | back-guard | family/swipe-cell · cdp-swipe-form-page | Chromium: exercises this native Form Page, validation, pending, Back guard, rollback and retry | CdpForm → registered form action |
| FormField | text | enabled | form/fields-input · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | text | disabled | form/fields-input · form-field-state | Chromium: readonly field focus and disabled field locking | CdpFormField → FormItem → local form draft |
| FormField | text | readonly | form/fields-input · form-field-state | Chromium: readonly field focus and disabled field locking | CdpFormField → FormItem → local form draft |
| FormField | text | pristine | form/fields-input · text | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | text | dirty | form/fields-input · text | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | text | invalid | form/fields-input · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | text | submission-lock | form/fields-input · state-controlled-response | Chromium: unresolved submit disables the real input and Save button | CdpFormField → FormItem → local form draft |
| FormField | text | empty | form/fields-input · text | Chromium: clears and populates this actual grouped native input | CdpFormField → FormItem → local form draft |
| FormField | text | populated | form/fields-input · text | Chromium: clears and populates this actual grouped native input | CdpFormField → FormItem → local form draft |
| FormField | text | max-length | form/fields-input · text | Chromium: checks the configured native maxlength on the real FormItem | CdpFormField → FormItem → local form draft |
| FormField | textarea | enabled | form/fields-input · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | textarea | disabled | form/fields-input · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | textarea | readonly | form/fields-input · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | textarea | pristine | form/fields-input · textarea | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | textarea | dirty | form/fields-input · textarea | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | textarea | invalid | form/fields-input · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | textarea | submission-lock | form/fields-input · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | textarea | empty | form/fields-input · textarea | Chromium: clears and populates this actual grouped native input | CdpFormField → FormItem → local form draft |
| FormField | textarea | populated | form/fields-input · textarea | Chromium: clears and populates this actual grouped native input | CdpFormField → FormItem → local form draft |
| FormField | textarea | max-length | form/fields-input · textarea | Chromium: checks the configured native maxlength on the real FormItem | CdpFormField → FormItem → local form draft |
| FormField | password | enabled | form/fields-input · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | password | disabled | form/fields-input · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | password | readonly | form/fields-input · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | password | pristine | form/fields-input · password | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | password | dirty | form/fields-input · password | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | password | invalid | form/fields-input · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | password | submission-lock | form/fields-input · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | password | empty | form/fields-input · password | Chromium: checks and edits the actual native password input | CdpFormField → FormItem → local form draft |
| FormField | password | populated | form/fields-input · password | Chromium: checks and edits the actual native password input | CdpFormField → FormItem → local form draft |
| FormField | password | max-length | form/fields-input · password | Chromium: checks the configured native maxlength on the real FormItem | CdpFormField → FormItem → local form draft |
| FormField | password | concealed | form/fields-input · password | Chromium: checks and edits the actual native password input | CdpFormField → FormItem → local form draft |
| FormField | number | enabled | form/fields-input · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | number | disabled | form/fields-input · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | number | readonly | form/fields-input · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | number | pristine | form/fields-input · number | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | number | dirty | form/fields-input · number | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | number | invalid | form/fields-input · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | number | submission-lock | form/fields-input · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | number | empty | form/fields-input · number | Chromium: clears the numeric FormItem and enforces its configured maximum at submit | CdpFormField → FormItem → local form draft |
| FormField | number | populated | form/fields-input · number | Chromium: clears the numeric FormItem and enforces its configured maximum at submit | CdpFormField → FormItem → local form draft |
| FormField | number | bounds | form/fields-input · number | Chromium: clears the numeric FormItem and enforces its configured maximum at submit | CdpFormField → FormItem → local form draft |
| FormField | stepper | enabled | form/fields-input · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | stepper | disabled | form/fields-input · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | stepper | readonly | form/fields-input · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | stepper | pristine | form/fields-input · stepper | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | stepper | dirty | form/fields-input · stepper | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | stepper | invalid | form/fields-input · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | stepper | submission-lock | form/fields-input · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | stepper | minimum | form/fields-input · stepper | Chromium: operates the native Form Stepper at its real limits and configured step | CdpFormField → FormItem → local form draft |
| FormField | stepper | maximum | form/fields-input · stepper | Chromium: operates the native Form Stepper at its real limits and configured step | CdpFormField → FormItem → local form draft |
| FormField | stepper | step | form/fields-input · stepper | Chromium: operates the native Form Stepper at its real limits and configured step | CdpFormField → FormItem → local form draft |
| FormField | switch | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | switch | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | switch | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | switch | pristine | form/fields-direct · switch | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | switch | dirty | form/fields-direct · switch | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | switch | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | switch | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | switch | on | form/fields-direct · switch | Chromium: switches the native FormItem and checks both accessible values | CdpFormField → FormItem → local form draft |
| FormField | switch | off | form/fields-direct · switch | Chromium: switches the native FormItem and checks both accessible values | CdpFormField → FormItem → local form draft |
| FormField | checkbox | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | checkbox | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | checkbox | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | checkbox | pristine | form/fields-direct · checkbox | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | checkbox | dirty | form/fields-direct · checkbox | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | checkbox | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | checkbox | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | checkbox | checked | form/fields-direct · checkbox | Chromium: toggles the native FormItem and checks both accessible values | CdpFormField → FormItem → local form draft |
| FormField | checkbox | unchecked | form/fields-direct · checkbox | Chromium: toggles the native FormItem and checks both accessible values | CdpFormField → FormItem → local form draft |
| FormField | radio-group | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | radio-group | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | radio-group | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | radio-group | pristine | form/fields-direct · radio-group | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | radio-group | dirty | form/fields-direct · radio-group | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | radio-group | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | radio-group | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | radio-group | empty | form/fields-direct · radio-group-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | radio-group | populated | form/fields-direct · radio-group | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | radio-group | disabled-option | form/fields-direct · radio-group | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | pristine | form/fields-direct · checkbox-group | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | dirty | form/fields-direct · checkbox-group | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | empty | form/fields-direct · checkbox-group-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | populated | form/fields-direct · checkbox-group | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | disabled-option | form/fields-direct · checkbox-group | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | checkbox-group | partial | form/fields-direct · checkbox-group | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | picker | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | picker | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | picker | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | picker | pristine | form/fields-selectors · picker | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | picker | dirty | form/fields-selectors · picker | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | picker | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | picker | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | picker | empty | form/fields-selectors · picker-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | picker | populated | form/fields-selectors · picker | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | picker | disabled-option | form/fields-selectors · picker | Chromium: operates the real disabled option without changing the selection | CdpFormField → FormItem → local form draft |
| FormField | picker | opened | form/fields-selectors · picker | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | picker | canceled | form/fields-selectors · picker | Chromium: dismisses the empty native selector and preserves the empty draft | CdpFormField → FormItem → local form draft |
| FormField | picker | multiple | form/fields-selectors · multi-picker | Chromium: opens the two-column grouped native FormItem | CdpFormField → FormItem → local form draft |
| FormField | cascader | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | cascader | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | cascader | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | cascader | pristine | form/fields-selectors · cascader | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | cascader | dirty | form/fields-selectors · cascader | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | cascader | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | cascader | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | cascader | empty | form/fields-selectors · cascader-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | cascader | populated | form/fields-selectors · cascader | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | cascader | disabled-option | form/fields-selectors · cascader | Chromium: operates the real disabled option without changing the selection | CdpFormField → FormItem → local form draft |
| FormField | cascader | opened | form/fields-selectors · cascader | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | cascader | canceled | form/fields-selectors · cascader | Chromium: dismisses the empty native selector and preserves the empty draft | CdpFormField → FormItem → local form draft |
| FormField | cascader | empty-result | form/fields-selectors · cascader-no-options | Chromium: opens a native empty choice source from this FormItem | CdpFormField → FormItem → local form draft |
| FormField | tree-select | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | tree-select | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | tree-select | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | tree-select | pristine | form/fields-selectors · tree-select | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | tree-select | dirty | form/fields-selectors · tree-select | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | tree-select | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | tree-select | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | tree-select | empty | form/fields-selectors · tree-select-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | tree-select | populated | form/fields-selectors · tree-select | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | tree-select | disabled-option | form/fields-selectors · tree-select | Chromium: operates the real disabled option without changing the selection | CdpFormField → FormItem → local form draft |
| FormField | tree-select | opened | form/fields-selectors · tree-select | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | tree-select | canceled | form/fields-selectors · tree-select | Chromium: dismisses the empty native selector and preserves the empty draft | CdpFormField → FormItem → local form draft |
| FormField | tree-select | empty-result | form/fields-selectors · tree-select-no-options | Chromium: opens a native empty choice source from this FormItem | CdpFormField → FormItem → local form draft |
| FormField | calendar | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | calendar | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | calendar | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | calendar | pristine | form/fields-selectors · calendar | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | calendar | dirty | form/fields-selectors · calendar | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | calendar | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | calendar | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | calendar | empty | form/fields-selectors · calendar-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | calendar | populated | form/fields-selectors · calendar | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | calendar | bounds | form/fields-selectors · calendar | Chromium: verifies the actual FormItem selector bounds and disabled days | CdpFormField → FormItem → local form draft |
| FormField | calendar | opened | form/fields-selectors · calendar | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | calendar | canceled | form/fields-selectors · calendar | Chromium: dismisses the empty native selector and preserves the empty draft | CdpFormField → FormItem → local form draft |
| FormField | date-range | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | date-range | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | date-range | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | date-range | pristine | form/fields-selectors · date-range | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | date-range | dirty | form/fields-selectors · date-range | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | date-range | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | date-range | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | date-range | empty | form/fields-selectors · date-range-empty | Chromium: operates the independent empty FormItem example without writing a default | CdpFormField → FormItem → local form draft |
| FormField | date-range | populated | form/fields-selectors · date-range | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | date-range | bounds | form/fields-selectors · date-range | Chromium: verifies the actual FormItem selector bounds and disabled days | CdpFormField → FormItem → local form draft |
| FormField | date-range | opened | form/fields-selectors · date-range | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | date-range | canceled | form/fields-selectors · date-range | Chromium: dismisses the empty native selector and preserves the empty draft | CdpFormField → FormItem → local form draft |
| FormField | date-range | ordered | form/fields-selectors · date-range | Chromium: confirms two ordered native endpoints on the FormItem | CdpFormField → FormItem → local form draft |
| FormField | date-picker | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | date-picker | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | date-picker | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | date-picker | pristine | form/fields-selectors · date-picker | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | date-picker | dirty | form/fields-selectors · date-picker | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | date-picker | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | date-picker | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | date-picker | populated | form/fields-selectors · date-picker | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | date-picker | bounds | form/fields-selectors · date-picker | Chromium: verifies the actual FormItem selector bounds and disabled days | CdpFormField → FormItem → local form draft |
| FormField | date-picker | opened | form/fields-selectors · date-picker | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | date-picker | canceled | form/fields-selectors · date-picker | Chromium: edits this native selector then cancels and verifies the existing value | CdpFormField → FormItem → local form draft |
| FormField | time-picker | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | time-picker | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | time-picker | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | time-picker | pristine | form/fields-selectors · time-picker | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | time-picker | dirty | form/fields-selectors · time-picker | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | time-picker | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | time-picker | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | time-picker | populated | form/fields-selectors · time-picker | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | time-picker | bounds | form/fields-selectors · time-picker | Chromium: verifies the actual FormItem selector bounds and disabled days | CdpFormField → FormItem → local form draft |
| FormField | time-picker | opened | form/fields-selectors · time-picker | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | time-picker | canceled | form/fields-selectors · time-picker | Chromium: edits this native selector then cancels and verifies the existing value | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | pristine | form/fields-selectors · datetime-picker | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | dirty | form/fields-selectors · datetime-picker | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | populated | form/fields-selectors · datetime-picker | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | bounds | form/fields-selectors · datetime-picker | Chromium: verifies the actual FormItem selector bounds and disabled days | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | opened | form/fields-selectors · datetime-picker | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | datetime-picker | canceled | form/fields-selectors · datetime-picker | Chromium: edits this native selector then cancels and verifies the existing value | CdpFormField → FormItem → local form draft |
| FormField | color-picker | enabled | form/fields-selectors · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | color-picker | disabled | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | color-picker | readonly | form/fields-selectors · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | color-picker | pristine | form/fields-selectors · color-picker | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | color-picker | dirty | form/fields-selectors · color-picker | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | color-picker | invalid | form/fields-selectors · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | color-picker | submission-lock | form/fields-selectors · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | color-picker | populated | form/fields-selectors · color-picker | Chromium: commits a changed native selection to this FormItem draft | CdpFormField → FormItem → local form draft |
| FormField | color-picker | opened | form/fields-selectors · color-picker | Chromium: opens and uses this selector from its native FormItem | CdpFormField → FormItem → local form draft |
| FormField | color-picker | canceled | form/fields-selectors · color-picker | Chromium: edits this native selector then cancels and verifies the existing value | CdpFormField → FormItem → local form draft |
| FormField | color-picker | preset | form/fields-selectors · color-picker | Chromium: selects a native swatch within the actual color FormItem | CdpFormField → FormItem → local form draft |
| FormField | slider | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | slider | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | slider | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | slider | pristine | form/fields-direct · slider | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | slider | dirty | form/fields-direct · slider | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | slider | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | slider | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | slider | minimum | form/fields-direct · slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | slider | maximum | form/fields-direct · slider | Chromium: End sets the native FormItem slider to its configured maximum | CdpFormField → FormItem → local form draft |
| FormField | slider | step | form/fields-direct · slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | slider | drag | form/fields-direct · slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | range-slider | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | range-slider | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | range-slider | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | range-slider | pristine | form/fields-direct · range-slider | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | range-slider | dirty | form/fields-direct · range-slider | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | range-slider | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | range-slider | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | range-slider | minimum | form/fields-direct · range-slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | range-slider | maximum | form/fields-direct · range-slider | Chromium: End sets the native FormItem slider to its configured maximum | CdpFormField → FormItem → local form draft |
| FormField | range-slider | step | form/fields-direct · range-slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | range-slider | ordered | form/fields-direct · range-slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | range-slider | drag | form/fields-direct · range-slider | Chromium: checks Form slider bounds and ordering, then drags each visible thumb | CdpFormField → FormItem → local form draft |
| FormField | rate | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | rate | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | rate | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | rate | pristine | form/fields-direct · rate | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | rate | dirty | form/fields-direct · rate | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | rate | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | rate | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | rate | empty | form/fields-direct · rate | Chromium: observes the native half-star value and exercises empty and full boundaries | CdpFormField → FormItem → local form draft |
| FormField | rate | populated | form/fields-direct · rate | Chromium: observes the native half-star value and exercises empty and full boundaries | CdpFormField → FormItem → local form draft |
| FormField | rate | maximum | form/fields-direct · rate | Chromium: observes the native half-star value and exercises empty and full boundaries | CdpFormField → FormItem → local form draft |
| FormField | rate | half | form/fields-direct · rate | Chromium: observes the native half-star value and exercises empty and full boundaries | CdpFormField → FormItem → local form draft |
| FormField | segmented | enabled | form/fields-direct · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | segmented | disabled | form/fields-direct · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | segmented | readonly | form/fields-direct · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | segmented | pristine | form/fields-direct · segmented | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | segmented | dirty | form/fields-direct · segmented | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | segmented | invalid | form/fields-direct · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | segmented | submission-lock | form/fields-direct · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | segmented | populated | form/fields-direct · segmented | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | segmented | disabled-option | form/fields-direct · segmented | Chromium: exercises native FormItem choices including disabled and partially checked values | CdpFormField → FormItem → local form draft |
| FormField | upload | enabled | form/fields-file · form-field-state | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | upload | disabled | form/fields-file · form-field-state | interactive-state.spec.ts: checks the resulting field-level disabled state on the native form | CdpFormField → FormItem → local form draft |
| FormField | upload | readonly | form/fields-file · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | upload | pristine | form/fields-file · upload | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | upload | dirty | form/fields-file · upload | Chromium: edits this native FormItem and successfully saves the group draft | CdpFormField → FormItem → local form draft |
| FormField | upload | invalid | form/fields-file · form-field-validation | Chromium: rejects pristine values with configured custom rules and displays an error on this native FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | submission-lock | form/fields-file · state-controlled-response | interactive-state.spec.ts: verifies pristine grouped fields and locks each item during real submission | CdpFormField → FormItem → local form draft |
| FormField | upload | empty | form/fields-file · upload | Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | populated | form/fields-file · upload | Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | multiple | form/fields-file · upload | Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | invalid-type | form/fields-file · upload | Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | invalid-size | form/fields-file · upload | Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | invalid-count | form/fields-file · upload | editor-interactions.spec.ts: associates native count rule with the Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | upload | remove | form/fields-file · upload | Chromium: checks empty, invalid, multiple and removal states in the native Upload FormItem | CdpFormField → FormItem → local form draft |
| FormField | readonly | readonly | form/fields-file · form-field-state | interactive-state.spec.ts: checks native FormItem’s readonly mode and visible read-only hint | CdpFormField → FormItem → local form draft |
| FormField | readonly | populated | form/fields-file · readonly | Chromium: verifies visible readonly content and the absence of an editable input | CdpFormField → FormItem → local form draft |

### Non-applicable states

| Scope | Kind | N/A states | Reason applicable to the listed pairs |
|---|---|---|---|
| Widget | readonly | enabled, disabled, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | readonly | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | readonly | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | readonly | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | readonly | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | readonly | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | readonly | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | readonly | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | readonly-multiline | enabled, disabled, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | readonly-multiline | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | readonly-multiline | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | readonly-multiline | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | readonly-multiline | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | readonly-multiline | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | readonly-multiline | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | readonly-multiline | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | readonly-collapse | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | readonly-collapse | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | readonly-collapse | concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | readonly-collapse | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | readonly-collapse | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | readonly-collapse | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | readonly-collapse | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | readonly-collapse | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | copy-text | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | copy-text | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | copy-text | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | copy-text | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | copy-text | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | copy-text | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | copy-text | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | secret | long, expanded, collapsed, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | secret | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | secret | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | secret | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | secret | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | secret | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | secret | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | secret | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | status | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | status | populated, long, enabled, disabled, expanded, collapsed, concealed, revealed, remount, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | status | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | status | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | status | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | status | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | status | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | status | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | status | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | tag | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | tag | populated, long, enabled, disabled, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | tag | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | tag | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | tag | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | tag | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | tag | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | tag | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | tag | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | avatar | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | avatar | populated, long, enabled, disabled, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | avatar | unavailable | The production component has no matching business capability gate in this scenario. |
| Widget | avatar | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | avatar | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | avatar | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | avatar | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | avatar | preview | The control has no matching image or preview surface. |
| Widget | avatar | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | text | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | text | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | text | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | text | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | text | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | textarea | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | textarea | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | textarea | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | textarea | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | textarea | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | password | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | password | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | password | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | password | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | password | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | number | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | number | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | number | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | number | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | number | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | stepper | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | stepper | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | stepper | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | stepper | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | stepper | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | stepper | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | stepper | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | switch | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | switch | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | switch | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | switch | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | switch | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | switch | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | checkbox | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | checkbox | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | checkbox | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | checkbox | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | checkbox | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | checkbox | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | checkbox | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | checkbox-group | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | checkbox-group | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | checkbox-group | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | checkbox-group | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | checkbox-group | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | radio-group | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | radio-group | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | radio-group | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | radio-group | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | radio-group | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | segmented | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | segmented | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | segmented | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | segmented | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | segmented | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | segmented | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | segmented | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | slider | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | slider | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, on, off, checked, unchecked, partial, disabled-option, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | slider | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | slider | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | slider | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | slider | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | slider | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | range-slider | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | range-slider | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, on, off, checked, unchecked, partial, disabled-option, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | range-slider | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | range-slider | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | range-slider | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | range-slider | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | range-slider | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | rate | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | rate | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | rate | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | rate | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | rate | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | rate | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | action-sheet | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | action-sheet | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | action-sheet | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | action-sheet | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | action-sheet | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | action-sheet | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | action-menu | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | action-menu | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | action-menu | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | action-menu | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | action-menu | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | action-menu | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | action-menu | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | picker | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | picker | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | picker | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | picker | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | picker | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | duration | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | duration | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | duration | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | duration | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | duration | disabled-option | Duration exposes primitive amounts and units with ID, label and multiplier. Its option contract has no disabled flag. |
| Widget | duration | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | cascader | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | cascader | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | cascader | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | cascader | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | cascader | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | tree-select | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | tree-select | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | tree-select | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | tree-select | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | tree-select | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | calendar | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | calendar | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | calendar | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | calendar | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | calendar | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | date-range | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, minimum, maximum, step, on, off, checked, unchecked, partial, drag, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | date-range | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | date-range | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | date-range | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | date-range | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | date-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | date-picker | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | date-picker | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | date-picker | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | date-picker | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | date-picker | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | time-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | time-picker | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | time-picker | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | time-picker | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | time-picker | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | time-picker | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | datetime-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | datetime-picker | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | datetime-picker | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | datetime-picker | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | datetime-picker | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | datetime-picker | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | color-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | color-picker | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | color-picker | pending, success, error, retry, aborted, rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | color-picker | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | color-picker | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | color-picker | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | file-picker | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | file-picker | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | file-picker | opened | There is no independent native editor or confirmation for this scenario. |
| Widget | file-picker | invalid, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | file-picker | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | file-picker | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | file-upload | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | file-upload | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | file-upload | invalid | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | file-upload | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | file-upload | invalid-count | The registered configuration only opens a single-file native chooser and exposes no configurable multi-file limit. |
| Widget | file-upload | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | image-upload | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | image-upload | image, missing-image, image-loading, image-error, fallback | The control has no matching image or preview surface. |
| Widget | image-upload | invalid | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | image-upload | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | image-upload | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | avatar-upload | long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | avatar-upload | image, missing-image, image-loading, image-error, fallback | The control has no matching image or preview surface. |
| Widget | avatar-upload | invalid | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | avatar-upload | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | avatar-upload | invalid-count | The registered configuration only opens a single-file native chooser and exposes no configurable multi-file limit. |
| Widget | avatar-upload | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | navigation | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | navigation | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | navigation | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | navigation | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | navigation | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | navigation | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | navigation | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | navigation | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | external-link | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | external-link | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | external-link | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | external-link | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | external-link | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | external-link | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | external-link | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | external-link | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | action | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | action | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | action | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | action | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | action | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | action | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | action | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | action | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | confirm-action | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | confirm-action | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | confirm-action | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | confirm-action | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | confirm-action | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | confirm-action | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | confirm-action | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | danger-action | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | danger-action | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | danger-action | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | danger-action | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | danger-action | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | danger-action | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | danger-action | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | download | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | download | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | download | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | download | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | download | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | download | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | download | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | download | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | share | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | share | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | share | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | share | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | share | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| Widget | share | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | share | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | share | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | swipe-navigation | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | swipe-navigation | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | swipe-navigation | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | swipe-navigation | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | swipe-navigation | opened | There is no independent native editor or confirmation for this scenario. |
| Widget | swipe-navigation | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | swipe-navigation | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | swipe-avatar | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | swipe-avatar | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | swipe-avatar | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | swipe-avatar | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | swipe-avatar | opened | There is no independent native editor or confirmation for this scenario. |
| Widget | swipe-avatar | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | swipe-avatar | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | swipe-status | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | swipe-status | populated, long, expanded, collapsed, concealed, revealed, remount, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | swipe-status | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | swipe-status | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | swipe-status | opened | There is no independent native editor or confirmation for this scenario. |
| Widget | swipe-status | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | swipe-status | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | swipe-action | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | swipe-action | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, pristine, dirty, readonly-fields, disabled-fields, back-guard | This state belongs to a different interaction or value capability. |
| Widget | swipe-action | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | swipe-action | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | swipe-action | opened | There is no independent native editor or confirmation for this scenario. |
| Widget | swipe-action | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | swipe-action | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | form-dialog | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | form-dialog | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove, back-guard | This state belongs to a different interaction or value capability. |
| Widget | form-dialog | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | form-dialog | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | form-dialog | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | form-dialog | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | form-dialog | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | form-page | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | form-page | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, disabled-option, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove | This state belongs to a different interaction or value capability. |
| Widget | form-page | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | form-page | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | form-page | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | form-page | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| Widget | form-page | swipe-closed, swipe-open, keyboard | The component has no separate SwipeCell action entry. General native keyboard coverage remains applicable. |
| Widget | swipe-form-page | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| Widget | swipe-form-page | populated, long, expanded, collapsed, concealed, revealed, remount, neutral, success-tone, warning, error-tone, tag-themes, single, multiple, note-placement, label-placement, max-length, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, drag, ordered, half, destructive, milliseconds, empty-result, preset, remove | This state belongs to a different interaction or value capability. |
| Widget | swipe-form-page | image, missing-image, image-loading, image-error, fallback, preview | The control has no matching image or preview surface. |
| Widget | swipe-form-page | readonly | The composition has no editable binding. Static content is inherently read-only. |
| Widget | swipe-form-page | rollback | This family scenario uses local state or owns no matching async outcome. |
| Widget | swipe-form-page | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | text | concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | text | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | text | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | textarea | concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | textarea | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | textarea | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | password | bounds, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | password | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | password | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | number | max-length, concealed, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | number | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | number | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | stepper | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | stepper | populated, max-length, concealed, bounds, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | stepper | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | stepper | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | switch | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | switch | populated, max-length, concealed, bounds, minimum, maximum, step, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | switch | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | switch | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | checkbox | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | checkbox | populated, max-length, concealed, bounds, minimum, maximum, step, on, off, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | checkbox | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | checkbox | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | radio-group | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | radio-group | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | radio-group | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | checkbox-group | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | checkbox-group | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | checkbox-group | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | picker | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | picker | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | cascader | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, multiple, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | cascader | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | tree-select | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, multiple, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | tree-select | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | calendar | max-length, concealed, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | calendar | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | date-range | max-length, concealed, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | date-range | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | date-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | date-picker | max-length, concealed, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | date-picker | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | time-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | time-picker | max-length, concealed, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | time-picker | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | datetime-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | datetime-picker | max-length, concealed, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | datetime-picker | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | color-picker | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | color-picker | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | color-picker | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | slider | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | slider | populated, max-length, concealed, bounds, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, half, remove | This state belongs to a different interaction or value capability. |
| FormField | slider | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | slider | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | range-slider | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | range-slider | populated, max-length, concealed, bounds, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, preset, half, remove | This state belongs to a different interaction or value capability. |
| FormField | range-slider | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | range-slider | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | rate | max-length, concealed, bounds, minimum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, remove | This state belongs to a different interaction or value capability. |
| FormField | rate | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | rate | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | segmented | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | segmented | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | segmented | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | segmented | invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | upload | max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, empty-result, ordered, preset, drag, half | This state belongs to a different interaction or value capability. |
| FormField | upload | opened, canceled | There is no independent native editor or confirmation for this scenario. |
| FormField | readonly | enabled, disabled, pristine, dirty, submission-lock, max-length, concealed, bounds, minimum, maximum, step, on, off, checked, unchecked, disabled-option, partial, multiple, empty-result, ordered, preset, drag, half, remove | This state belongs to a different interaction or value capability. |
| FormField | readonly | invalid, invalid-type, invalid-size, invalid-count | The corresponding rejected value or constraint lies outside the configured control capability. |
| FormField | readonly | empty | A Boolean, numeric bound, selected option, or command supplies this scenario’s meaningful initial state. |
| FormField | readonly | opened, canceled | There is no independent native editor or confirmation for this scenario. |
