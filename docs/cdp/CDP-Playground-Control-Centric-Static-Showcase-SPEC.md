# CDP Playground Control-Centric Static Showcase SPEC

> The current Card Cell SPEC supersedes §§1.1–1.3, §3, and conflicting navigation acceptance criteria in §10. The static showcase, isolation and evidence requirements still apply. [Card Cell Refactor SPEC](WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md)

- ID: WM-CDP-PLAYGROUND-CCSS-SPEC
- Version: 1.0
- Repository: peterisdev42/WeMatrix
- Target branch: main directly
- Authority: supplements the unified CDP UI Composition & Playground Demo SPEC and the Playground State Model & Evidence Repair SPEC. This document is authoritative for Playground information architecture and presentation.
- Scope: Playground navigation, per-control showcase pages, static state enumeration, TDesign Cell Group Title presentation, fixtures and E2E acceptance.
- Non-goals: production Widget/FormField schema or renderer redesign, Matrix SDK, business pages, MCR migration.

## 0. Core decision

The Playground is a control-centric interactive showcase, not a state explorer.

Users MUST NOT be asked to select a state using Tabs, Segmented, Select, ActionSheet, buttons, chips, dropdowns, query parameters or any other state-switching UI.

When a user opens a control, the page MUST directly render all meaningful examples for that control, grouped by TDesign Cell Group Title. The group title names the behavior/state being demonstrated. Each example is a real production Widget/FormField instance with its own independent fixture.

Canonical Switch page: directly display Default, Disabled and Readonly groups. Each group contains its own Switch Cell examples. There is no state selector.

## 1. User-facing information architecture

### 1.1 Root
Playground root presents three distinct entry points:
1. Widgets — standalone CDP Widget kinds.
2. Form Fields — controls participating in Form/FormItem lifecycle.
3. Shared Foundations — Navbar, List, Cell layout, Theme/Locale, Skeleton and feedback.

No user-facing navigation item or page title may expose Family or Scenario terminology.

### 1.2 Widget catalog
Widgets are grouped by discoverable semantic categories. Categories list individual production Widget kinds directly; they MUST NOT require an intermediate Family page.

Suggested categories, adjusted to actual Registry without omissions or duplicates:
- Information
- Input & Direct Controls
- Selectors
- File & Media
- Navigation & Actions
- SwipeCell

Every Widget Registry kind appears exactly once in the catalog and links directly to its own detail page.

### 1.3 Form Field catalog
FormFields have their own catalog and detail pages. Do not merge FormField entries into standalone Widget pages merely because they share a native TDesign component.

FormField examples MUST use the real Form/FormItem lifecycle, including draft, validation and submit behavior where applicable. Shared low-level renderers are permitted; production contracts remain distinct.

### 1.4 Control detail page
A detail page contains:
1. Navbar: Back and concise control title.
2. One short purpose/composition description.
3. Ordered Group Title sections, one per meaningful demonstration group.
4. Optional concise interaction guidance. Use the Widget's `description` for guidance specific to one Cell.
5. Reset action only when fixtures contain mutable interaction or async operations.

Do not show applicability matrices, N/A lists, test IDs or implementation-only terms to ordinary Playground users.

## 2. Static enumeration and Group Title

- Every meaningful state/variant is directly rendered when the page opens.
- Each state/variant is represented by a separate production control instance.
- Group Title uses the TDesign Cell Group Title position/API.
- Group Title text describes the visible behavior, e.g. Default, Disabled, Readonly, Empty, Selected, Boundary values, Validation, Pending, Failed, Retry.
- Group titles and quantities are specific to each control.
- No global state list is applied to every control.
- No empty groups.
- No N/A groups or placeholders.
- No interaction is required to reveal another state group.
- Initial page load exposes the complete required example set.

### 2.1 Multiple examples in one group
A group may contain multiple Cell rows when the same state has meaningful values:
- Switch / Default: ON and OFF.
- Switch / Disabled: ON and OFF.
- Checkbox / Default: checked and unchecked.
- Radio / Default: selected and unselected options when supported.
- Slider / Boundary values: minimum and maximum.
- Upload / Validation: separate invalid type, size or count only when each is a real production constraint.

Do not create multiple rows merely to inflate counts. Every row must demonstrate a materially distinct behavior or value.

### 2.2 Interactive examples
Static enumeration does not mean frozen screenshots. Production controls remain operable when the real control is operable:
- Default Switch can be toggled independently.
- Disabled Switch is visibly disabled and cannot change.
- Readonly Switch displays its value but cannot change, only if production supports readonly.
- Selectors open native popup and support confirm/cancel.
- Slider examples can be dragged independently.
- Upload uses deterministic local fixtures/adapters, never real Matrix/network upload.

Interaction in one example MUST NOT mutate sibling examples. Each row/group has an isolated binding and deterministic fixture.

### 2.3 Group ordering
Use per-control order: default/ordinary behavior, value/selection variants, boundaries/validation, availability constraints, then genuine async lifecycle. Omit group types that do not correspond to real production behavior.

## 3. Mandatory Switch showcase

Switch detail page MUST contain:

### Default
- ON, enabled and interactive.
- OFF, enabled and interactive.

### Disabled
- ON, disabled.
- OFF, disabled.
- Both reject interaction and preserve their values.

### Readonly
- ON, readonly.
- OFF, readonly only if production Switch contract exposes true readonly mode. If not, omit these rows and record the limitation in developer metadata; do not simulate readonly by styling.

If Switch binding has a genuine asynchronous persistence path, an additional Async Update group MAY show Pending, Failed/Rollback and Retry. If the selected production path is synchronous, these async groups MUST NOT appear.

The page MUST NOT show state-selection buttons, segmented state pickers, dropdowns, a generic Enabled/Unavailable/Pending/Error matrix, or a single Switch whose state is changed to preview all examples.

## 4. Per-control definitions

Each production Widget kind and FormField kind has one typed showcase definition in the existing Playground layer:
- production kind;
- catalog category and display title;
- short description;
- ordered group definitions;
- each group title;
- isolated fixture/control configurations;
- optional concise guidance;
- optional reset/cleanup hook;
- test references for developer validation.

Inventory is derived/validated against Widget Registry and FormField types. Every production kind appears exactly once.

Example groups and fixtures are explicitly authored per control. Do not derive groups by taking a universal state list and filtering Applicable/N/A. Do not derive visible group titles from state identifiers or test metadata.

Reuse useful fixtures from existing family-demos.ts selectively, migrating them into per-control definitions. Family controllers MUST NOT remain the runtime owner of a control detail page.

## 5. Family is internal only

Family metadata MAY remain as code organization or compatibility metadata. It MUST NOT:
- appear in visible catalog navigation;
- determine a universal state selector;
- inject state controls;
- combine unrelated controls into one demo page;
- own fixtures for unrelated production kinds when those fixtures can be declared per control.

Legacy deep links may redirect to the corresponding control detail page. They must not preserve the legacy family UI.

## 6. Control-specific showcase planning guide

This table is a planning guide, not a universal mandatory state set. Actual production APIs determine which examples exist. Omit unsupported modes.

| Control | Suggested Group Titles and examples |
|---|---|
| Switch | Default (ON/OFF); Disabled (ON/OFF); Readonly only if supported; Async Update only if genuinely persisted |
| Checkbox | Default (checked/unchecked); Disabled |
| CheckboxGroup | Cell opens a bottom Popup with one Checkbox per option; Empty, partial or multiple selections; Disabled options; Confirm/Cancel |
| RadioGroup | Cell opens a bottom Popup with one Radio per option; Selected and unselected; Disabled options and group; Confirm/Cancel |
| Slider | Default; Boundary values (min/max); Step; Disabled; Range Slider has its own detail page and ordered endpoints |
| Rate | Default; Empty; Half-step if supported; Maximum; Disabled; no duplicate numeric value |
| Stepper | Default; Minimum; Maximum; Step; Disabled |
| Text Input | Empty; Populated; optional description; Validation; Disabled; Readonly only if supported; Dialog confirm/cancel |
| Password | Concealed; Reveal permitted; Reveal prohibited; Disabled; Readonly; Validation; async states only if production write is async |
| Textarea | Empty; Populated; Max length; Sheet open/edit/confirm/cancel; Disabled/Readonly only if supported |
| Picker | Empty; Selected; Multiple columns if supported; Disabled option; Bounds; Confirm/Cancel |
| Calendar | Empty; Selected date; Range if supported; Disabled dates; Min/Max; Confirm/Cancel |
| Cascader/TreeSelect | Empty; Selected path; Multi-level; Disabled nodes; Empty options; Confirm/Cancel |
| ColorPicker | Default; Presets; Custom selection; Disabled; Confirm/Cancel |
| Copyable | Empty; Available value; Copy feedback; unavailable only if capability can be revoked |
| Tag | Trailing; Inline; semantic variants; no fabricated disabled/async groups |
| Badge | Trailing; Inline; Avatar-attached; overflow/zero rules |
| Avatar | Image; fallback; missing/broken image; loading only if observable |
| Collapse | Collapsed; Expanded; empty/long content only when meaningful |
| Upload | Empty; selected/preview; multiple; type/size/count validation; pending/success/failure/retry/remove only through deterministic upload adapter |
| Navigation/External Link | Enabled; Disabled/Unavailable; mock open result or adapter failure only if real action path exists |
| Action/Confirm/Download/Share | Available; disabled/unavailable; confirmation; async lifecycle only if action adapter is asynchronous |
| SwipeCell | Closed; Open; each real action tone; disabled action; cancel/close; keyboard alternative |

This guide does not authorize unsupported states. Every visible group must correspond to a real production capability.

## 7. Shared Foundations

Shared foundations are separate Playground entries, not copied into every Widget detail page:
- Navbar API examples.
- TDesign List: static, grouped, paginated, refresh, skeleton, empty and request error where applicable.
- Cell/SwipeCell geometry and Group Title.
- Theme and locale.
- Skeleton templates.
- Feedback: Toast, Dialog, Loading and Empty.
- Common focus, keyboard and accessibility contracts.

Do not use a Widget detail page to demonstrate global theme, generic skeleton templates or generic viewport stress tests unless the control has a specific behavior affected by the foundation.

## 8. Technical architecture

- Widget Registry remains source for production Widget kind/schema/composition.
- FormField types remain source for FormField kind/schema.
- Playground Catalog owns user-facing categories and links.
- One Control Showcase Catalog owns per-control groups and fixtures.
- Reuse production CdpPage, Widget renderer and Form renderer.
- No Playground-only duplicate control renderer.
- Each showcase fixture owns an isolated binding and lifecycle.
- Each group renders as TDesign Cell Group Title followed by control rows.
- A control detail page MUST NOT instantiate fixtures for unrelated controls.
- Do not instantiate all controls on one giant page.
- Reset and abort behavior is scoped to the current detail page.
- Route URLs identify a control, never a selected state.
- If current CdpPage group model can represent Group Title, use it. Otherwise add the smallest reusable presentation-layer extension; do not replace TDesign List/Cell.

## 9. Migration sequence

1. Inspect latest main, routes, Playground catalog, family demos, state controller/catalog, FormField catalog, production renderers and E2E tests.
2. Create this SPEC before code changes.
3. Build complete Widget/FormField inventory from production types.
4. Create direct category-to-control navigation.
5. Create per-control showcase definitions and static Group Title sections.
6. Reuse only relevant fixtures; remove unrelated controls and family-level cross-control controllers from a control detail page.
7. Remove user-facing state selectors and family-level state injection.
8. Preserve legacy deep links only as redirects to relevant control detail pages.
9. Keep Shared Foundations as separate pages.
10. Update i18n, routes, generated catalog, AGENTS and E2E tests.
11. Run CDP, Settings and MCR regressions. Do not alter MCR.
12. Report actual results and unsupported capabilities. Do not claim acceptance without evidence.

## 10. Acceptance criteria

### Information architecture
- [ ] Root separates Widgets, Form Fields and Shared Foundations.
- [ ] Widget categories list individual controls directly.
- [ ] No user-facing Family or Scenario navigation.
- [ ] Every Widget Registry kind appears exactly once.
- [ ] Every FormField kind appears exactly once.
- [ ] Each catalog item opens its own detail page.
- [ ] Legacy links redirect without exposing family UI.

### Static Group Title showcase
- [ ] No state selector of any kind.
- [ ] All required examples are visible on initial page load.
- [ ] Each meaningful state/variant is its own production control instance.
- [ ] TDesign Cell Group Title names each group.
- [ ] No empty groups, N/A rows or universal groups.
- [ ] Group order is specific to each control.
- [ ] Sibling examples have isolated bindings.
- [ ] Interactions work and reset independently.
- [ ] Switch includes Default ON/OFF and Disabled ON/OFF; Readonly only if supported.

### Production integrity
- [ ] Production Widget/FormField schemas unchanged unless separately approved.
- [ ] Production renderers and bindings are used.
- [ ] CDP Cell/SwipeCell/TDesign composition remains intact.
- [ ] FormFields retain Form/FormItem lifecycle.
- [ ] Async behavior appears only for real async production paths.
- [ ] No unrelated MCR or Matrix SDK changes.

### Quality
- [ ] Widget/FormField inventory exhaustiveness tests pass.
- [ ] Group Title and no-state-selector E2E tests pass.
- [ ] Per-control behavior and isolation tests pass.
- [ ] Reset/unmount/abort tests pass.
- [ ] i18n/accessibility tests pass.
- [ ] CDP, Settings and MCR regressions pass.
- [ ] Build/type-check/generated documentation checks pass.

Acceptance token: CDP_PLAYGROUND_CONTROL_CENTRIC_STATIC_SHOWCASE_PASS. Use only if every mandatory item passes. Otherwise report BLOCKED with exact gates and evidence.

## 11. Final report

Include base/final main SHAs; actual Widget/FormField counts; category and per-control routes; all group titles per control; removed state selectors/family UI; reused/new fixtures; production compatibility; test commands/results; CDP/Settings/MCR regression; browser evidence; blocked/unsupported states; acceptance token or explicit BLOCKED status.
