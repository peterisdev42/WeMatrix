# WeMatrix CDP Interactive State Coverage SPEC

> Historical reference. The [unified CDP UI Composition and Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) governs current composition and Playground acceptance. The original material is retained below.


-   **ID:** WM-CDP-ISC-SPEC
-   **Version:** 1.0.1
-   **Status:** Approved implementation contract
-   **Target:** WeMatrix `main`
-   **Scope:** CDP production state rendering, interactive Playground
    demonstrations, automated state coverage
-   **Related:** Current CDP Unification SPEC, CDP Playground Refinement
    SPEC, root and CDP `AGENTS.md`
-   **Baseline:** Latest `main` at execution start; record exact SHA.

## 0. Normative rules

The terms MUST, MUST NOT, SHOULD and MAY are normative. This document is
an implementation contract, not a proposal. Follow the state
applicability matrix, behavior requirements, implementation gates and
acceptance criteria exactly.

If this SPEC conflicts with the current production CDP configuration
contract, preserve the production contract unless a specific change is
approved and documented. This SPEC does not authorize arbitrary changes
to Widget kinds, FormField kinds, schemas, service boundaries or MCR.

If a required behavior cannot be represented by the repository's locked
TDesign Mobile Vue version or current CDP runtime, record
`BLOCKED_SPEC_CHANGE_REQUIRED` with exact API/type/source evidence. Do
not silently substitute controls or weaken requirements.

## 1. Problem and goals

The Playground family/catalog refinement reduced duplicate examples, but
exceptional-state demonstrations remain incomplete. Automated tests may
exercise disabled writes, readonly writes, pending operations, rollback,
retry and abort while a developer cannot visibly inspect those states in
the Playground.

A passing test is not a Playground demo. A caption, fixture label,
screenshot or CSS class is not proof of actual behavior.

The implementation MUST: 1. Audit every current Widget kind, FormField
kind, family, renderer, runtime model, adapter, Playground demo and
test. 2. Define state applicability per family/control capability, not
one universal state list. 3. Make each applicable exceptional state
visible and operable in Playground through real CDP production
rendering/runtime paths. 4. Drive pending/loading, success, error, retry
and rollback through deterministic asynchronous mock operations where
applicable. 5. Keep Demo Catalog and automated Test Matrix independent.
6. Preserve the existing seven categories and 32 family grouping unless
latest `main` proves they changed intentionally; document any baseline
difference. 7. Preserve every existing production Widget kind and
FormField kind (expected baseline 51 and 24; verify actual counts). 8.
Preserve production configuration and binding compatibility. 9. Update
coverage reports, CDP SPEC references, AGENTS and acceptance evidence.

## 2. Non-goals

Do not re-architect CDP, repeat the original unification, redesign the
established family taxonomy, merge production kinds just because they
share a TDesign control, add production kinds solely for demos,
introduce arbitrary renderer/slot/component/custom escape hatches,
replace TDesign controls for demo convenience, integrate or migrate MCR,
alter Matrix protocol/business behavior, or reduce existing
test/coverage thresholds.

Do not apply pending/retry to static content or create artificial
network states for controls without an async production binding/action.

## 3. R0 baseline audit

Inspect latest `main`, record SHA, branch and working tree before edits.
Inspect at minimum:

-   `src/cdp/widget/registry.ts`, `types.ts`, `WidgetRenderer.vue`
-   `CdpWidgetRow.vue`, `CdpCell.vue`, `CdpDirectControl.vue`
-   `src/cdp/runtime/operation.ts`
-   `src/cdp/widget/models.ts`
-   `src/cdp/form/types.ts`, `CdpForm.vue`, `CdpFormField.vue`
-   all files under `src/cdp/pages/playground/`
-   relevant `src/cdp/__tests__/` and `e2e/cdp-playground.spec.ts`
-   `scripts/cdp/playground-coverage.mjs` and generated coverage docs
-   current CDP SPECs and AGENTS files.

If paths differ, locate current equivalents and record the mapping.

Create `docs/cdp/interactive-state-baseline.md` containing: - exact main
SHA and working tree status; - current categories, families, Widget
kinds and FormField kinds; - for each kind: family, current states,
applicable states, visible demos, tests, runtime support, missing
behavior and N/A reasons; - renderer/runtime gaps and locked TDesign API
evidence; - exact proposed files to change.

Every current Widget kind and FormField kind MUST be accounted for. Do
not start implementation before this inventory is complete.

## 4. State taxonomy

These dimensions are independent. They MUST NOT be flattened into one
generic list.

### 4.1 Availability

-   `enabled`: normal interaction available.
-   `disabled`: visibly disabled and cannot be activated or changed.
-   `readonly`: value remains perceivable; cannot be modified.
-   `unavailable`: operation unavailable due to runtime/business
    condition; communicate reason where contract provides one.

Disabled, readonly and unavailable are distinct and must not be
represented by the same semantics/treatment.

### 4.2 Value/content

-   `default`, `empty` (only if supported), `populated`, `invalid`
    (where validation exists), `long/truncated` (only if layout
    changes), `expanded/collapsed` (only expandable content),
    `revealed/concealed` (only revealable content).

### 4.3 Operation lifecycle

Only async or command-driven controls use: - `idle` - `pending`
(user-facing presentation: Loading) - `success` (operation completed and
committed result visible) - `error` (operation rejected and error
visible) - `retry` (user can initiate a new operation) - `canceled`
(draft/action canceled without unintended commit) - `aborted/stale`
(late result ignored after invalidation/unmount/rebind; primarily
automated test).

Do not create semantically duplicate `loading` and `pending` states.

### 4.4 Shared layout/environment

These are shared demos, not repeated per control: - light/dark theme; -
icon/description/long localized label; - Skeleton layout; - narrow
viewport/wrapping; - keyboard/focus-visible; - accessibility tree and
semantics.

## 5. Mandatory family applicability matrix

R0 MUST map every current kind to exactly one family below. If names
changed, map semantically and record it.

  ----------------------------------------------------------------------------------------------------------------
  Family                  Required demos/states                  Required real interaction
  ----------------------- -------------------------------------- -------------------------------------------------
  Readonly/content        empty if supported, populated, long,   copy and adapter failure
                          copy success/error if copy exists

  Secret/revealable       concealed, revealed, empty if          reveal, conceal, remount concealment, copy if
                          supported                              supported

  Status/Badge/Tag        neutral, success, warning, error;      no fake async lifecycle
                          supported variants

  Avatar                  image, fallback, missing image,        image failure fallback
                          loading/error if component supports

  Input                   empty, populated, disabled, readonly,  edit, validate, submit, lock, fail/retry, cancel
                          invalid, pending, success, error,      draft
                          retry, cancel

  Textarea                empty, populated, max length,          edit, enforce limit, submit/fail/retry, cancel
                          disabled, readonly, invalid, pending,
                          error, retry, cancel

  Switch                  on, off, disabled, readonly if         toggle, async write, block duplicate, rollback,
                          supported, pending, success, error,    retry
                          rollback, retry

  Checkbox/group          unchecked, checked, partial group      select/deselect, reject disabled option
                          selection, disabled option/control,
                          readonly if supported, async states
                          only if persisted

  Radio group             unselected, selected, disabled         select; reject disabled option
                          option/control, readonly if supported,
                          async states only if persisted

  Segmented               each meaningful selected option,       change selection; reject disabled
                          disabled option/control, overflow if
                          supported

  Stepper                 min, normal, max, disabled; async      increment/decrement, bounds, async rollback if
                          lifecycle only if persisted            applicable

  Slider                  single value, min/max, step snapping,  drag/change, bounds, step
                          disabled; range only if native family
                          supports; async only if persisted

  Range slider            both endpoints, bounds, valid          change either endpoint; preserve order/bounds
                          ordering, disabled, step; async only
                          if persisted

  Rate                    empty, partial if supported, full,     select and enforce precision
                          disabled, readonly if supported

  Picker                  placeholder, selected, disabled        open, select, confirm, cancel
                          option/control, cancel; async only if
                          persisted

  ActionSheet             open,                                  open, choose, reject disabled, cancel
                          normal/selected/disabled/destructive
                          options where supported, cancel

  Cascader/TreeSelect     unselected, selected path, empty       traverse, select, cancel
                          result, disabled node/control, cancel

  Calendar                no date, selected date, range if       choose date/range; enforce bounds
                          supported, disabled dates, min/max,
                          cancel

  Date/time picker        initial/empty, selected date/time,     open, change, confirm, cancel
                          bounds, cancel

  Color picker            initial, selected, preset, cancel if   choose and confirm/cancel
                          supported

  File picker/Upload      empty, selected, preview, multiple if  choose, reject invalid, upload mock, fail/retry,
                          allowed, type/size/count rejection,    remove/cancel
                          disabled, pending, success, error,
                          retry, cancel

  Navigation              enabled, disabled/unavailable;         activate; reject unavailable
                          pending/error only if adapter supports

  External link           enabled, disabled/unavailable, adapter invoke browser adapter and observe failure
                          failure if exposed

  Action/Confirm action   enabled, disabled, destructive         confirm/cancel, pending lock, fail/retry
                          confirmation, pending, success, error,
                          retry, cancel

  Download/Share          enabled, unavailable, pending,         invoke adapter and observe outcome
                          success, error, retry, cancel if
                          supported

  SwipeCell               closed, open direction(s), multiple    swipe/keyboard, action, pending lock, error
                          actions, disabled action, pending,     recovery
                          success, error, retry

  Collapse/readonly       collapsed, expanded, empty, populated, expand/collapse; no write lifecycle absent action
  structured              long, disabled expansion if supported

  Form Dialog             pristine, dirty, invalid, submitting,  open/edit/validate/submit/fail/retry/cancel
                          success, error, retry, canceled,
                          disabled and readonly fields

  Form Page               pristine, dirty, invalid, submitting,  navigate/edit/validate/submit/fail/retry/cancel
                          success, error, retry, canceled/back
                          guard, disabled and readonly fields
  ----------------------------------------------------------------------------------------------------------------

### Approved Calendar empty initial state

The maintainer approved the following initial values on 2026-12-16.
Single-day Calendar uses an empty string. A range Calendar uses
`{ start: '', end: '' }`. Both Calendar Widget and matching FormField
compositions use the same rule. Cancel preserves the existing value.
Confirm commits only canonical dates or an ordered range with two
canonical endpoints. The picker configuration, existing formatted
values, and time-only natural bounds remain valid.

The matrix is a minimum, not permission to add irrelevant states. A
local-only Slider MUST NOT display a fabricated network spinner. A
static Tag MUST NOT receive pending/retry. For each kind, record
applicable states, demo IDs, test IDs and explicit N/A reasons. No kind
may be omitted.

## 6. Playground family-page contract

Every family page MUST follow this order, omitting inapplicable
sections: 1. Basic usage --- one canonical normal example. 2. Variants
--- materially different configurations only. 3. Availability ---
enabled/disabled/readonly/unavailable as applicable. 4. Operation
lifecycle --- pending/loading/success/error/retry only for real async
paths. 5. Validation and boundaries --- invalid, min/max, file
constraints, etc. 6. Interaction notes.

Do not render empty sections or duplicate identical initial states under
different names.

### 6.1 State preview controller

Each family has a compact controller listing only its applicable states.
Selecting a state MUST update the real rendered control or operation
model.

It MUST NOT merely change a caption, add CSS while leaving interaction
active, set `aria-disabled` without enforcing behavior, show "Loading"
without an unresolved operation, show "Success" without a successful
result, or show "Error" without an actual rejected operation or
configured validation failure.

For independent dimensions use separate controls or deterministic
scenarios. Do not generate a Cartesian product of all states.

### 6.2 Async scenarios

For async families, provide deterministic local mock scenarios through
production CDP binding/action paths: - Success: start operation, visibly
pending, resolve and commit. - Failure: start operation, visibly
pending, reject with stable test error, show error, preserve/rollback
according to production semantics. - Retry: user starts a new operation
after failure; retry can succeed. - Duplicate action: repeated
activation while pending does not execute twice. - Cancel/abort: where
supported, invalidates/aborts operation and prevents late commit.

Use deferred promises or existing deterministic test utilities. Avoid
arbitrary sleeps. Keep demo latency short and provide reset. Label
adapters as local Playground mocks, not Matrix network operations.

## 7. Visible feedback and production behavior

Where applicable: - Pending: visible spinner/progress or TDesign-native
busy indication and accessible busy announcement. - Disabled: visibly
unavailable and not activatable. - Readonly: value remains perceivable
and behavior differs from disabled. - Invalid: field-level error/help
and invalid semantics. - Operation error: visible error and
recovery/retry affordance where supported. - Success: committed value or
concise success feedback. - Unavailable: clear non-interactive
presentation and reason where available.

`aria-busy` alone is not sufficient visual feedback. Color alone is not
sufficient status communication.

Audit and update only where necessary: - `CdpCell.vue`,
`CdpWidgetRow.vue`; - `WidgetRenderer.vue`, `CdpDirectControl.vue`; -
`runtime/operation.ts`; - `widget/models.ts`; - Form and FormItem
components; - Upload and selector components.

Requirements: 1. Pending blocks duplicate operations where unsafe. 2.
Visible loading maps to actual pending lifecycle. 3. Error does not
overwrite valid committed value with uncommitted draft. 4. Retry starts
a new operation and updates/clears prior error according to runtime
contract. 5. Stale/aborted results cannot mutate newer binding or
remounted row. 6. Disabled and readonly are enforced at UI and runtime
writer where applicable. 7. Native keyboard and accessibility behavior
is preserved. 8. Use the exact locked TDesign Mobile Vue version; verify
APIs from installed package/types/demos. 9. No fake loading/error
controls bypassing production renderer. 10. No async lifecycle added
where production path has no async binding/action.

## 8. Three independent sources of truth

### 8.1 Widget Registry

Defines production capabilities: kind, schema, renderer, binding/value
contract, runtime capability, Skeleton. Do not add presentation-only
states to production config.

### 8.2 Demo Catalog

Explicitly defines family/category, stable demo ID, title/explanation,
applicable state, setup/reset, expected visible behavior, interactivity
and associated production kind(s). It MUST NOT be generated from a
universal `widgetStateCases` cross-product.

### 8.3 Test Matrix

Independently defines exhaustive automated coverage: every Widget and
FormField kind, applicable/N/A pairs, runtime transitions,
invalid/boundary inputs, keyboard/accessibility, theme/responsive
layout, async race/abort/retry/rollback.

A demo may cover multiple tests; a test may cover behavior unsuitable
for a visible demo. Neither replaces the other.

## 9. Automated test requirements

### Applicability contract

-   Every Widget kind maps to exactly one family.
-   Every Widget and FormField kind has an explicit applicability
    record.
-   Every applicable state has an automated assertion.
-   Every N/A state has a non-empty reason.
-   No state is silently omitted.

### Availability

-   Disabled cannot activate via pointer or keyboard.
-   Readonly cannot commit changes.
-   Unavailable actions do not invoke adapters.
-   Writers reject disabled/readonly/unavailable changes where
    applicable.

### Async lifecycle

-   Pending is visible while unresolved.
-   Duplicate invocation is blocked where required.
-   Success commits expected value.
-   Failure displays error and preserves/rolls back value.
-   Retry invokes a fresh operation and can succeed.
-   Late/aborted results cannot overwrite current state.
-   Unmount/rebind invalidates stale operations.

### Form and validation

-   Required/custom validation shows field errors.
-   Invalid submission does not invoke submit adapter.
-   Submitting is visible and prevents duplicate submission.
-   Submit failure is recoverable.
-   Retry/cancel semantics are correct.
-   Disabled and readonly fields differ.

### Upload

-   Invalid type/size/count rejected visibly.
-   Pending/success/error/retry exercised.
-   Cancel/remove leaves no stale values.
-   Preview/fallback verified.

### Accessibility and regression

-   Busy announced appropriately.
-   Disabled/readonly semantics distinguishable.
-   Error associated with relevant field.
-   Keyboard/focus behavior works.
-   Status not conveyed by color alone.
-   Existing Playground, Settings, CDP and MCR isolation/regression
    tests pass.

## 10. Coverage reporting

Update the current `scripts/cdp/playground-coverage.mjs` and generated
coverage report (or latest equivalents).

Report four separate dimensions: 1. Playground demonstration coverage.
2. Automated assertion coverage. 3. Production runtime support. 4. N/A
with explicit reason.

A state is NOT covered merely because a fixture has its name, a caption
or screenshot exists, a generic test covers another family, or an N/A
entry exists.

Every applicable Widget kind/state pair MUST have a demo reference and
test reference. Shared demos can be reused only when they exercise the
same production renderer path and prove the same behavior. Uncovered
applicable states are failures, never implicit N/A.

## 11. Documentation and AGENTS

Update: - CDP-specific `AGENTS.md`; root AGENTS only for routing if
needed; - Playground Refinement SPEC to reference this SPEC and remove
conflicting state display rules; -
`docs/cdp/interactive-state-baseline.md`; - generated
`docs/cdp/playground-coverage.md`; -
`docs/cdp/interactive-state-acceptance-report.md`; - Demo Catalog
documentation if the project generates it.

AGENTS MUST say: - state applicability is family-specific; - Demo
Catalog is not a universal state cross-product; - each applicable
exceptional state requires a real demo and automated assertion; - async
demos use deterministic mock adapters through production CDP paths; - no
fake loading/error labels or CSS-only simulations; - N/A requires a
reason; - production kinds/config contracts cannot change without
approved SPEC change.

## 12. Implementation gates

### R0 --- Baseline audit

Deliver exact SHA, family/kind map, state matrix and gap report.
**Gate:** every current Widget and FormField accounted for.

### R1 --- State contract

Implement typed applicability records and explicit Demo Catalog.
**Gate:** no universal cross-product; all kinds mapped.

### R2 --- Production behavior

Fix real renderer/runtime gaps for disabled, readonly, pending/loading,
error, retry, rollback, validation and abort where applicable. **Gate:**
component tests prove real transitions.

### R3 --- Interactive Playground

Add family-specific controllers and deterministic scenarios through
production paths. **Gate:** every applicable state is visible, operable
and resettable.

### R4 --- Test Matrix

Complete unit/component/E2E/accessibility tests and reporting. **Gate:**
every applicable state has demo and test references; no false N/A.

### R5 --- Regression and docs

Run required checks, update generated docs/report, verify MCR isolation,
commit and push. **Gate:** every acceptance item passes.

Do not skip gates. A blocked item must include exact evidence; continue
independent tasks without claiming full acceptance.

## 13. Acceptance checklist

-   [ ] Latest `main` SHA and working tree baseline recorded.
-   [ ] Every current Widget kind maps to exactly one family.
-   [ ] Every current FormField kind has explicit applicability.
-   [ ] Per-family matrix implemented or evidence-backed SPEC change
    approved.
-   [ ] No universal state cross-product in Playground.
-   [ ] Disabled, readonly and unavailable are behaviorally distinct
    where applicable.
-   [ ] Pending/loading visibly tied to unresolved real operation.
-   [ ] Error triggered by rejected operation or configured validation.
-   [ ] Retry starts new operation and recovers.
-   [ ] Success reflects committed result.
-   [ ] Rollback/preservation follows production binding contract.
-   [ ] Duplicate operations prevented where required.
-   [ ] Stale/aborted results cannot overwrite newer state.
-   [ ] Forms demonstrate applicable
    pristine/dirty/invalid/submitting/success/error/retry/cancel.
-   [ ] Upload demonstrates applicable constraints and async lifecycle.
-   [ ] Keyboard and accessibility semantics pass.
-   [ ] Demo Catalog and Test Matrix independent.
-   [ ] Report separates demo/test/runtime/N/A.
-   [ ] Existing categories/families retained unless audited baseline
    change recorded.
-   [ ] Production Widget and FormField contracts remain compatible.
-   [ ] CDP, Settings and MCR regression suites pass.
-   [ ] No unrelated MCR migration included.
-   [ ] AGENTS and docs updated.
-   [ ] Acceptance report records actual commands/results.
-   [ ] Final token is `CDP_INTERACTIVE_STATE_ACCEPTANCE_PASS` only if
    all mandatory items pass.

## 14. Git and execution requirements

-   Develop directly on `main`; no feature branch and no PR.
-   Before editing, inspect `git status`, current branch and remote
    tracking.
-   Do not discard or overwrite existing user changes.
-   Synchronize with remote `main` non-destructively.
-   Make coherent commits at meaningful gates.
-   Never force-push.
-   Discover actual scripts from `package.json`; do not invent command
    names.
-   Use the project's macOS baseline; do not add Linux CI.
-   Push to remote `main` only after relevant checks pass.
-   Report final commit SHA and remote synchronization.

## 15. Final report

Include: 1. Base/final main SHA. 2. R0--R5 results. 3. Per-family
applicable-state coverage. 4. Actual Widget/FormField counts. 5. Demo
coverage, automated assertion coverage, runtime support and N/A counts
separately. 6. Production renderer/runtime changes. 7. Playground
changes. 8. Accessibility/keyboard results. 9. Actual commands and
pass/fail output. 10. Blocked items with evidence. 11. CDP/Settings/MCR
regression results. 12. Commit list and remote main status. 13.
Acceptance token or explicit blocked status.

Compilation success or a green subset of tests MUST NOT be reported as
full acceptance.
