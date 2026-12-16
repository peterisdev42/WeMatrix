# CDP Playground coverage inventory

Generated from the independent Playground, Widget state and FormField SPEC oracles. Command results and evidence are recorded in the [acceptance report](playground-refinement-acceptance-report.md). An assertion reference describes the verification path. See the report for the actual run outcome and any open gaps.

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
| `readonly` | `default` | Applicable | Family / automated | `read-only` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
| `readonly` | `icon` | Applicable | Shared / automated | `read-only` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `readonly` | `description` | Applicable | Shared / automated | `read-only` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `readonly` | `long-text` | Applicable | Shared / automated | `read-only` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `readonly` | `light` | Applicable | Shared / automated | `read-only` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly` | `dark` | Applicable | Shared / automated | `read-only` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly` | `skeleton` | Applicable | Shared / automated | `read-only` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `readonly` | `value` | Applicable | Family / automated | `read-only` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `readonly-multiline` | `default` | Applicable | Family / automated | `read-only` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
| `readonly-multiline` | `icon` | Applicable | Shared / automated | `read-only` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `readonly-multiline` | `description` | Applicable | Shared / automated | `read-only` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `readonly-multiline` | `long-text` | Applicable | Shared / automated | `read-only` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `readonly-multiline` | `light` | Applicable | Shared / automated | `read-only` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-multiline` | `dark` | Applicable | Shared / automated | `read-only` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-multiline` | `skeleton` | Applicable | Shared / automated | `read-only` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `readonly-multiline` | `value` | Applicable | Family / automated | `read-only` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `readonly-collapse` | `default` | Applicable | Family / automated | `read-only` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
| `readonly-collapse` | `icon` | Applicable | Shared / automated | `read-only` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `readonly-collapse` | `description` | Applicable | Shared / automated | `read-only` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `readonly-collapse` | `long-text` | Applicable | Shared / automated | `read-only` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `readonly-collapse` | `light` | Applicable | Shared / automated | `read-only` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-collapse` | `dark` | Applicable | Shared / automated | `read-only` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `readonly-collapse` | `skeleton` | Applicable | Shared / automated | `read-only` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `readonly-collapse` | `value` | Applicable | Family / automated | `read-only` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `readonly-collapse` | `collapsed` | Applicable | Family / automated | `read-only` · Toggle the single native Collapse header Cell | page.spec.ts: opens a structured readonly Collapse |
| `readonly-collapse` | `expanded` | Applicable | Family / automated | `read-only` · Toggle the single native Collapse header Cell | page.spec.ts: opens a structured readonly Collapse |
| `copy-text` | `default` | Applicable | Family / automated | `copy-text` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `secret` | `default` | Applicable | Family / automated | `secret` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `status` | `default` | Applicable | Family / automated | `status` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
| `status` | `icon` | Applicable | Shared / automated | `status` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `status` | `description` | Applicable | Shared / automated | `status` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `status` | `long-text` | Applicable | Shared / automated | `status` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `status` | `light` | Applicable | Shared / automated | `status` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `status` | `dark` | Applicable | Shared / automated | `status` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `status` | `skeleton` | Applicable | Shared / automated | `status` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `status` | `value` | Applicable | Family / automated | `status` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `tag` | `default` | Applicable | Family / automated | `tag` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
| `tag` | `icon` | Applicable | Shared / automated | `tag` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `tag` | `description` | Applicable | Shared / automated | `tag` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `tag` | `long-text` | Applicable | Shared / automated | `tag` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `tag` | `light` | Applicable | Shared / automated | `tag` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `tag` | `dark` | Applicable | Shared / automated | `tag` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `tag` | `skeleton` | Applicable | Shared / automated | `tag` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `tag` | `value` | Applicable | Family / automated | `tag` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `avatar` | `default` | Applicable | Family / automated | `avatar` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
| `avatar` | `icon` | Applicable | Shared / automated | `avatar` · Native Cell left icon | matrix-display.spec.ts: renders each production Widget |
| `avatar` | `description` | Applicable | Shared / automated | `avatar` · Description text in the native Cell | matrix-display.spec.ts: renders each production Widget |
| `avatar` | `long-text` | Applicable | Shared / automated | `avatar` · Long caption in a native card | matrix-display.spec.ts / e2e: localized long content |
| `avatar` | `light` | Applicable | Shared / automated | `avatar` · Light theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `avatar` | `dark` | Applicable | Shared / automated | `avatar` · Dark theme context with mounted native Cell | matrix-display.spec.ts / e2e: localized long content |
| `avatar` | `skeleton` | Applicable | Shared / automated | `avatar` · Busy native placeholders with no focus stops | matrix-display.spec.ts / e2e: six native Skeleton layouts |
| `avatar` | `value` | Applicable | Family / automated | `avatar` · Observe native committed value or verify configured empty value | page.spec.ts / editor-interactions.spec.ts / e2e family tests |
| `text` | `default` | Applicable | Family / automated | `input` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `textarea` | `default` | Applicable | Family / automated | `textarea` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `password` | `default` | Applicable | Family / automated | `input` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `number` | `default` | Applicable | Family / automated | `input` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `stepper` | `default` | Applicable | Family / automated | `stepper` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `switch` | `default` | Applicable | Family / automated | `switch` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `checkbox` | `default` | Applicable | Family / automated | `checkbox` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `radio-group` | `default` | Applicable | Family / automated | `radio` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `checkbox-group` | `default` | Applicable | Family / automated | `checkbox` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `action-sheet` | `default` | Applicable | Family / automated | `action-sheet` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `picker` | `default` | Applicable | Family / automated | `picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `cascader` | `default` | Applicable | Family / automated | `cascader` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `tree-select` | `default` | Applicable | Family / automated | `tree-select` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `segmented` | `default` | Applicable | Family / automated | `segmented` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `slider` | `default` | Applicable | Family / automated | `slider` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `range-slider` | `default` | Applicable | Family / automated | `slider` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `rate` | `default` | Applicable | Family / automated | `rate` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `color-picker` | `default` | Applicable | Family / automated | `color-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `calendar` | `default` | Applicable | Family / automated | `calendar` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `date-range` | `default` | Applicable | Family / automated | `calendar` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `date-picker` | `default` | Applicable | Family / automated | `datetime-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `time-picker` | `default` | Applicable | Family / automated | `datetime-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `datetime-picker` | `default` | Applicable | Family / automated | `datetime-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `duration` | `default` | Applicable | Family / automated | `picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `file-picker` | `default` | Applicable | Family / automated | `file-picker` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `file-upload` | `default` | Applicable | Family / automated | `upload` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `image-upload` | `default` | Applicable | Family / automated | `upload` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `avatar-upload` | `default` | Applicable | Family / automated | `upload` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `navigation` | `default` | Applicable | Family / automated | `navigation` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `external-link` | `default` | Applicable | Family / automated | `external-link` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `action` | `default` | Applicable | Family / automated | `action` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `action-menu` | `default` | Applicable | Family / automated | `action-sheet` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `confirm-action` | `default` | Applicable | Family / automated | `confirm-action` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `danger-action` | `default` | Applicable | Family / automated | `confirm-action` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `download` | `default` | Applicable | Family / automated | `download` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `share` | `default` | Applicable | Family / automated | `share` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `swipe-navigation` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `swipe-avatar` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `swipe-status` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `swipe-action` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `form-dialog` | `default` | Applicable | Family / automated | `form-entry` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `form-page` | `default` | Applicable | Family / automated | `form-entry` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| `swipe-form-page` | `default` | Applicable | Family / automated | `swipe-cell` · Open the primary family and mount the registered Cell | playground.spec.ts / page.spec.ts: mounts all 51 widgets |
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
| Input | `text` | Input | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `password` | Input(type=password) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `number` | Input(type=number) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `textarea` | Textarea | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Input | `stepper` | Stepper | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `switch` | Switch | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `checkbox` | Checkbox | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `radio-group` | RadioGroup + Radio | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `checkbox-group` | CheckboxGroup + Checkbox | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `segmented` | Segmented | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `slider` | Slider | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `range-slider` | Slider(range) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Direct controls | `rate` | Rate | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `picker` | Arrow → Popup(bottom) + Picker | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `cascader` | Arrow → Cascader | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `tree-select` | Arrow → Popup + TreeSelect + Buttons | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `calendar` | Arrow → Calendar(single) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `date-range` | Arrow → Calendar(range) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `date-picker` | Arrow → Popup(bottom) + DateTimePicker(date) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `time-picker` | Arrow → Popup(bottom) + DateTimePicker(time) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `datetime-picker` | Arrow → Popup(bottom) + DateTimePicker(datetime) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| Selectors | `color-picker` | Arrow → Popup + ColorPicker + Buttons | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| File and read-only | `upload` | Upload(autoUpload=false) | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |
| File and read-only | `readonly` | Plain text | Applicable | Field Catalog. playground.spec.ts validates grouped FormConfig. page.spec.ts mounts all native FormItems. Chromium exercises real grouped editors. |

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
