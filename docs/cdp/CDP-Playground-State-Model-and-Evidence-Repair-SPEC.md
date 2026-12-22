# CDP Playground State Model and Acceptance Evidence Repair SPEC

> The current Card Cell SPEC governs composition and routing. This SPEC continues to govern state ownership and evidence. [Card Cell Refactor SPEC](WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md)

- ID: `WM-CDP-PSME-SPEC`
- Version: 1.0
- Status: Implementation specification
- Repository: `peterisdev42/WeMatrix`
- Target branch: `main` directly, following the repository's current CDP workflow
- Authority: corrective supplement to [CDP Unified UI Composition & Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md). The unified SPEC remains authoritative for production composition and overall Playground behavior. This document narrows the repair scope to state ownership/applicability, inventory consistency, and independently reviewable acceptance evidence.
- Baseline to inspect at implementation time: latest `main`; do not assume historical counts or paths are still current.

## 0. Normative language and goals

MUST, MUST NOT, SHOULD and MAY are normative.

This is a corrective implementation contract, not a redesign proposal. The goal is to remove the universal Playground state model, make each demo scenario traceable to a real production capability, preserve existing production contracts, and make acceptance evidence retrievable after the local run.

This SPEC does not authorize:
- adding or removing production Widget or FormField kinds merely to simplify Playground;
- changing approved Cell, SwipeCell, Navbar, List, Form, FormItem, Sheet or TDesign compositions unrelated to the identified defects;
- introducing a second production renderer or a second inventory;
- MCR migration, Matrix SDK changes, business-store changes or unrelated page redesign;
- changing application behavior solely to make a demo state appear.

## 1. Findings and required correction

### 1.1 Universal Widget state injection

The current Registry contains a shared `display` state array and merges it into every Widget's `states` during registration. This makes states such as `icon`, `long-text`, `light`, `dark` and `skeleton` appear universally applicable, regardless of whether the production control exposes or meaningfully demonstrates that capability.

This conflicts with the unified SPEC's per-control applicability rule and its prohibition on universal state cross-products.

**Required:** remove universal Playground state injection from production Widget registration. Production Widget Registry metadata MUST describe production kind, composition, binding/commit behavior, required/optional configuration, renderer and other production facts only. It MUST NOT synthesize Playground applicability by merging a shared list into every kind.

### 1.2 State ownership

The unified SPEC assigns production schemas to the production Registry/types and demo scenarios to the Demo Catalog. The repair MUST enforce that boundary:

| Concern | Canonical owner | Prohibited duplication |
|---|---|---|
| Widget kind and production configuration | Widget Registry and Widget types | Playground state matrix |
| FormField kind and field configuration | FormField types/catalog | Widget state matrix |
| Demo family/scenario/state applicability | One canonical typed Demo Catalog | A second hand-maintained list |
| Rendered behavior | Production renderer/runtime | Playground-only imitation renderer |
| Test assertions | Automated tests | Captions or CSS presented as test evidence |
| Coverage/catalog/report | Generator | Hand-maintained copies or hardcoded totals |

The Demo Catalog MUST be the sole source for demo-specific facts that cannot be derived from production types, including family, scenarios, applicability, N/A rationale, fixture reference, interaction sequence, visible expected result, reset behavior and test/assertion references.

The catalog MUST be typed against the actual production WidgetKind and FormFieldKind unions. Exhaustiveness MUST be checked at compile time or by a deterministic contract test. Adding a production kind without its required demo decision MUST fail the relevant validation gate.

Do not introduce a second catalog if a suitable canonical Demo Catalog already exists. Inspect and extend the existing source.

### 1.3 Applicability is per control and per state

Every production Widget and every FormField MUST receive an explicit applicability decision for the state dimensions defined by the unified SPEC.

For each kind/state pair, use exactly one of:
- **Applicable:** a meaningful production capability exists and a demo scenario is required.
- **Not applicable:** the capability does not exist or the state is semantically meaningless for that control; a concise, control-specific reason is mandatory.

Do not infer applicability from a shared family default unless the family members truly share the same capability and the generated per-kind decisions remain explicit and independently auditable.

Do not apply a generic set such as `default/icon/description/long-text/light/dark/skeleton` to all kinds. Shared visual context (for example theme or skeleton layout) MAY be demonstrated by a family-level or dedicated shared-foundation scenario where it is genuinely meaningful. It MUST NOT be counted as an independently demonstrated capability of every production kind merely because the control happens to be mounted inside that context.

A generic `value` state MUST NOT be used as a catch-all for default, empty, selected, committed or displayed values. Name meaningful states precisely where needed and explain their expected observable result.

### 1.4 Applicable state requires real evidence

Every Applicable pair MUST map to at least one deterministic scenario with:
1. stable scenario ID;
2. production kind(s) covered;
3. family and approved composition;
4. purpose and initial fixture;
5. user interaction steps, where interaction is relevant;
6. expected visible production result;
7. reset/cleanup behavior;
8. automated assertion/test ID;
9. the production renderer/runtime path exercised.

The scenario MUST run through the production CDP renderer, binding and action path. A Playground-only mock component, static caption, CSS class, screenshot without a behavioral assertion, or test that merely mounts the page is not sufficient evidence for an interactive or exceptional state.

A shared scenario MAY cover multiple kinds only when the same capability and same assertion genuinely apply to every listed kind. The generated report MUST list every covered kind explicitly; do not imply coverage from a family title.

For async states, use deterministic local mock adapters through production bindings/actions. Pending MUST be observed while an operation is unresolved. Error MUST be caused by a rejected operation or actual validation failure. Success MUST follow a resolved operation. Retry/rollback/cancel MUST verify the real resulting state. Never fake an async lifecycle for a local synchronous control.

### 1.5 N/A decisions

Every N/A pair MUST have a non-empty reason tied to the specific kind/capability. Generic reasons such as `not supported`, `not relevant`, or `same as other controls` are insufficient.

N/A MUST NOT be used to hide missing implementation, missing fixture, missing test, unverified behavior or a difficult-to-automate scenario. Such cases are blocked/missing evidence, not N/A.

The report MUST separate:
- Applicable scenarios required;
- Applicable scenarios with passing assertions;
- Applicable scenarios blocked or missing evidence;
- N/A decisions with reasons.

A single aggregate coverage percentage MUST NOT conceal these categories.

## 2. Widget and FormField boundary; compatibility

### 2.1 Preserve the two production contracts

Widget configuration and FormField configuration serve distinct production contexts:
- A Widget is a standalone CDP row/control with its own Cell/SwipeCell composition, binding and commit semantics.
- A FormField is a field inside a Form/FormItem draft and submission lifecycle.

Some control concepts (text, textarea, password, number, selection, date/time, etc.) may legitimately exist in both contracts because they are usable in both contexts. Their semantic similarity alone does not prove that one production kind is redundant.

**Do not delete, rename, merge or reclassify existing Widget kinds or FormField kinds as part of this repair.** Do not change public configuration shape, binding semantics, commit timing, validation or routes without a separately documented and approved migration.

### 2.2 Shared implementation is allowed, schema conflation is not

Where Widget editors reuse Form/FormItem or lower-level field input components, keep the production behavior consistent and avoid unnecessary duplicated rendering logic. Shared internal primitives/adapters MAY be used when their contracts are genuinely compatible.

However:
- Widget schema MUST remain owned by Widget types/Registry.
- FormField schema MUST remain owned by FormField types/catalog.
- Widget standalone editor lifecycle MUST remain distinct from Form submission lifecycle.
- A shared component MUST NOT force both public schemas into one broad union or weaken either type.
- Playground-only state and fixtures MUST NOT leak into either production schema.

Document the mapping between a Widget editor and a FormField implementation when one is reused. This mapping is implementation metadata, not permission to collapse the two public contracts.

### 2.3 Password reveal parity

Preserve explicit reveal capability. A password reveal control MUST appear only when the corresponding production configuration explicitly permits it (for example `allowReveal: true`), and MUST be unavailable when disabled or readonly. Verify both standalone Widget and FormField paths if both expose reveal capability. Keyboard and accessible-name behavior MUST be tested.

## 3. Generated inventory and report

Update the existing generator and generated documentation; do not create parallel reports.

The generator MUST derive:
- current Widget kinds from the production Registry/types;
- current FormField kinds from FormField types;
- family/composition assignments from the canonical metadata;
- demo scenarios and applicability from the canonical Demo Catalog;
- N/A counts and reasons from explicit decisions;
- assertion references from scenario definitions and test metadata.

The generated report MUST:
- include each production kind exactly once in its relevant inventory;
- include each state decision exactly once per kind/state;
- expose the specific reason for every N/A;
- list each applicable scenario and its assertion reference;
- identify missing/blocked evidence separately;
- report counts calculated from source data at generation time;
- avoid fixed historical totals (including 51 Widgets, 24 FormFields, 810 applicable pairs or 3348 N/A pairs) in implementation logic or acceptance assertions.

Generated documentation MUST be reproducible: running the generator twice without source changes MUST produce no diff. A check command MUST fail when checked-in generated docs are stale.

The existing Widget Catalog and Playground coverage report SHOULD remain the user-facing generated artifacts unless repository inspection establishes a better existing convention.

## 4. Automated validation requirements

Add or update focused tests. Test names and assertions must describe actual behavior rather than merely snapshot the metadata.

### 4.1 Registry contract tests
- Assert that Widget Registry entries contain no automatically injected universal Playground state list.
- Assert that production Registry metadata has no demo-only fixtures/scenarios/state applicability.
- Assert exact correspondence between registered Widget kinds and Demo Catalog Widget decisions.
- Assert exact correspondence between FormField kinds and Demo Catalog FormField decisions.
- Fail on unknown, missing, duplicate or orphaned kind definitions.
- Verify that existing public Widget and FormField configuration contracts remain compatible.

### 4.2 State applicability contract tests
- Verify every kind/state pair has exactly one Applicable or N/A decision.
- Verify every N/A has a specific non-empty reason.
- Verify every Applicable pair references at least one existing scenario and test/assertion.
- Verify no Applicable pair is satisfied only by a generic page mount, caption, CSS class or non-production renderer.
- Verify no untracked state or scenario is silently omitted from generated output.
- Verify family-level/shared scenarios enumerate every kind they actually cover.

### 4.3 Behavior tests
Add/adjust production-path tests for representative and edge behavior from every affected family. At minimum, cover:
- a display-only control with no fabricated edit/async states;
- a synchronous inline control without fabricated pending/error states;
- a Form-bound field with draft, validation, submit and reset semantics;
- a standalone Widget editor with its own confirm/cancel/commit semantics;
- a selector with draft/confirm/cancel behavior;
- a real async action with pending, rejection, recovery and duplicate-action protection;
- a SwipeCell scenario with close/reset and keyboard/accessibility alternative;
- password reveal permitted, not permitted, disabled and readonly cases;
- theme/skeleton shared examples without falsely attributing those capabilities to every kind.

Tests MUST assert visible outcomes and state transitions, not only internal metadata.

### 4.4 Regression
Run the repository's actual scripts discovered from `package.json`. At minimum:
- CDP architecture/contract checks;
- generated documentation check;
- CDP unit/component tests;
- CDP Playground Chromium E2E;
- Settings regression;
- MCR unit/UI/E2E regression without changing MCR implementation;
- type-check and production build;
- broader unit/E2E suites when required by the existing acceptance workflow.

Use the macOS baseline. Do not add Linux CI. Do not weaken assertions, skip existing tests, lower coverage thresholds or bypass validation to obtain a pass.

## 5. Acceptance evidence must be independently retrievable

A local path referenced by a Markdown report is not, by itself, durable or independently reviewable evidence.

The acceptance workflow MUST preserve the evidence needed to verify its claims after the local workspace is gone.

At minimum:
1. Record exact base SHA, tested source SHA, final SHA, environment, Node version and installed TDesign Mobile Vue version.
2. Record exact commands, exit codes, test counts and coverage values.
3. Produce a machine-readable summary (JSON) from the same run; do not hand-edit results.
4. Preserve raw logs, Playwright JSON/results and relevant attachments as a GitHub Actions workflow artifact, or commit a deliberately scoped evidence bundle when no suitable workflow artifact can be produced.
5. Include a stable run URL and artifact name in the human-readable acceptance report.
6. Ensure the artifact is actually uploaded and downloadable; a workflow step that only creates a local directory is not evidence publication.
7. Do not claim a gate passed if it did not execute, its result cannot be established, or its artifact upload failed.
8. Do not commit secrets, credentials, personal data, browser storage, full environment dumps or unrelated bulky build output.

The human-readable report MUST distinguish:
- local execution result;
- GitHub Actions execution result;
- evidence publication result;
- evidence that can be independently retrieved.

A successful unrelated workflow (for example licensing/build) MUST NOT be represented as proof that CDP-specific gates ran.

## 6. Scope and implementation sequence

Implement in this order, without broad refactoring:

1. Inspect latest `main`, current unified SPEC, CDP AGENTS, Registry/types, actual Demo Catalog, generator, tests, package scripts and workflow.
2. Map the exact current source of universal state injection and every consumer of the Registry `states` field.
3. Move demo applicability/scenario ownership to the existing canonical Demo Catalog (or create one only if none exists).
4. Remove universal state synthesis from production Registry without changing production Widget kinds or public configuration.
5. Define explicit per-kind Widget and FormField state decisions; add meaningful scenarios and specific N/A reasons.
6. Update focused tests and generated reports.
7. Add or repair durable acceptance artifact publication.
8. Run all required gates and regressions.
9. Update the acceptance report with actual results and evidence links.

Do not start step 3 until the source-of-truth and consumer audit in step 2 is complete. Do not change production contracts merely to make the migration easier.

## 7. Acceptance checklist

### State model
- [ ] No universal state array is merged into every Widget Registry entry.
- [ ] Demo state applicability is owned by one canonical typed Demo Catalog.
- [ ] Every Widget kind has explicit state decisions.
- [ ] Every FormField kind has explicit state decisions.
- [ ] Every N/A has a specific rationale.
- [ ] No missing/blocked scenario is mislabeled N/A.
- [ ] No universal state cross-product is generated.

### Scenarios and behavior
- [ ] Every Applicable pair maps to a visible deterministic scenario.
- [ ] Every scenario uses the production renderer/runtime path.
- [ ] Every scenario has an independent automated assertion.
- [ ] Async states are driven by real deterministic operations.
- [ ] Shared scenarios list all covered production kinds.
- [ ] Every scenario is resettable and deterministic.

### Compatibility
- [ ] Existing Widget kinds/configuration contracts are preserved.
- [ ] Existing FormField kinds/configuration contracts are preserved.
- [ ] Widget editor lifecycle remains distinct from Form lifecycle.
- [ ] Password reveal rules and accessibility pass.
- [ ] No unrelated production composition or MCR changes.

### Generated documentation and evidence
- [ ] Inventory and coverage reports are generated from canonical sources.
- [ ] Generation is deterministic and stale-doc check passes.
- [ ] Historical counts are not hardcoded as acceptance criteria.
- [ ] Machine-readable run summary is generated.
- [ ] Raw logs/results are uploaded or committed and retrievable.
- [ ] Human report links to the exact run and evidence artifact.
- [ ] Local, CI and publication results are reported separately.

### Quality gates
- [ ] Architecture/contract checks pass.
- [ ] Type-check and build pass.
- [ ] CDP unit/component tests pass.
- [ ] Playground Chromium E2E passes.
- [ ] Settings regression passes.
- [ ] MCR regression passes without MCR migration.
- [ ] Broader required regression passes.
- [ ] No tests skipped, weakened or bypassed.

Acceptance token: `CDP_PLAYGROUND_STATE_MODEL_AND_EVIDENCE_REPAIR_PASS`.

Use this token only when every mandatory checklist item passes and the corresponding evidence is retrievable. Otherwise report `BLOCKED` with exact failing gates, missing evidence and remaining work.

## 8. Final implementation report

Include:
- base, tested and final `main` SHAs;
- actual Widget and FormField counts at implementation time;
- canonical Demo Catalog path and source ownership;
- proof that universal state injection was removed;
- per-kind state applicability totals, N/A reasons and blocked evidence;
- scenario-to-assertion mapping;
- compatibility results for Widget and FormField public contracts;
- exact commands, exit codes, test counts and coverage;
- Settings and MCR regression results;
- GitHub Actions run URL, artifact name and verified retrieval status;
- changed files and commits;
- acceptance token or explicit blocked status.

Compilation success, generated documentation success, an aggregate coverage percentage, or a green unrelated workflow MUST NOT be reported as full acceptance.
