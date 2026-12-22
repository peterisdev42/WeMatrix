# WeMatrix CDP Unified UI Composition & Playground Demo SPEC

> The current Card Cell SPEC supersedes conflicting layout and slot choices in §§2–4 and the directory rules in §5. Retain the remaining contracts and gates. [Card Cell Refactor SPEC](WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md)

-   ID: `WM-CDP-UCPD-SPEC`
-   Version: 1.0
-   Scope: production Widget composition, TDesign Mobile Vue
    integration, automatic control inventory, Playground demo design,
    state applicability, tests and documentation.
-   Repository: `peterisdev42/WeMatrix`
-   Target branch when implementation is requested: `main` directly; no
    feature branch or PR.
-   Authority: this document supersedes conflicting active CDP
    composition/demo instructions after its adoption. Preserve
    historical reports as history.
-   Baseline: inspect latest `main`; discover actual Widget/FormField
    kinds, package version, paths and scripts. Historical totals
    (including 51 Widgets, 24 FormFields, 32 families) are not
    authoritative.

## 0. Normative language and scope

MUST/MUST NOT/SHOULD/MAY are normative. This is an implementation
contract, not an invitation to invent alternatives.

This SPEC unifies two distinct systems: 1. **Production UI
Composition:** what a control is, how it is categorized, laid out,
rendered and connected to TDesign. 2. **Playground Demo Design:** how
each production control is enumerated and how its own meaningful
variants, interactions, boundaries and exceptional states are
demonstrated and tested.

They share an automatically derived production inventory but must not be
conflated. Playground-only fixtures, demo state and mock sessions MUST
NOT leak into production Widget schemas. Playground MUST use production
renderers/runtime for production behavior, not implement parallel fake
controls.

Use the exact TDesign Mobile Vue version installed in the repository.
Verify APIs, props, slots, events and styles from installed
package/types and https://tdesign.tencent.com/mobile-vue/overview. Do
not infer APIs from another TDesign platform or version.

If a requirement conflicts with an existing production config contract,
preserve compatibility unless an explicit migration is documented and
approved. This SPEC does not authorize unrelated CDP re-architecture or
MCR migration.

## 1. Architecture principles

### 1.1 Single source of truth; derived inventory

-   Discover all production Widget kinds from the actual Registry/type
    system.
-   Discover all FormField kinds from actual Form types.
-   Each kind has exactly one semantic Family and one composition
    definition, except explicitly identified shared primitives.
-   Renderer, binding and runtime capabilities link to the actual kind;
    do not duplicate them in a second catalog.
-   Generate inventory documents from source definitions.
-   Semantic facts that cannot be inferred (family, composition pattern,
    special demo scenario) are declared once in canonical typed
    metadata.
-   No manually copied master list, hardcoded historical totals, silent
    omissions or competing registries.
-   A newly added kind without required metadata, renderer, demo
    definition or tests must fail validation.

### 1.2 Responsibility boundaries

  ------------------------------------------------------------------------
  Concern                  Single owner            Must not own
  ------------------------ ----------------------- -----------------------
  Widget kind/schema       Widget Registry         Playground state

  FormField kind/schema    Form types              Demo fixtures

  Cell/SwipeCell/TDesign   Production renderer     Demo navigation
  composition

  Binding/operation        Production runtime      Playground catalog
  semantics

  Family/demo scenarios    Demo Catalog            Production config
                                                   schema

  Async demo mocks         Playground              Production services
                           adapter/session

  Assertions               Tests                   Demo presentation
                                                   definitions

  Inventory/coverage docs  Generator               Hand-maintained copies
  ------------------------------------------------------------------------

Do not create a new production Widget kind solely for a demo variant. Do
not create a renderer per demo. Do not create a universal state
controller or a universal state cross-product. Reuse only abstractions
that reduce real duplication.

## 2. CDP Page and container rules

### 2.1 Page

A CDP page consists of Navbar, optional List, and Widgets/content.

Navbar: - Left side defaults to Back. - Use Navbar's own API for title
and right-side actions. - Do not use a custom slot when Navbar API
already supports the action. - Do not place Segmented or other
page-level interactive controls inside Navbar.

### 2.2 Cell / SwipeCell are mandatory Widget foundations

-   Every CDP Widget MUST use Cell or SwipeCell as its card/row
    foundation.
-   Cell is the default for most interactive controls.
-   SwipeCell is used only when swipe actions are a real requirement.
-   Pure display content may use either; SwipeCell is optional, not
    mandatory.
-   Cell and SwipeCell align baseline height, padding, typography,
    spacing and visual treatment; their intended difference is swipe
    capability.
-   Do not introduce a third independent card/row foundation.
-   Shared primitives (Navbar, List, Toast, Dialog, Skeleton, Empty) are
    not Widgets and need not be wrapped in Cell.

### 2.3 Props before slots

-   Use Cell/SwipeCell props for ordinary title, description, note and
    text whenever supported.
-   Use slots only for genuinely structured or interactive content that
    props cannot express.
-   If there is no description, omit description prop and slot
    completely. Never pass empty string, null, whitespace or an empty
    description slot.
-   Empty description must not force multi-line layout.
-   Cell descriptions and field help omit text repeated by the Cell title
    or the surrounding group title. Keep any distinct explanation.
-   Do not rebuild native Cell spacing manually unless verified native
    API cannot meet the rule.

### 2.4 Clickability, Arrow and semantic duplication

-   Actionable Cell entry: show Arrow according to the CDP Cell
    contract.
-   Non-actionable Cell: no Arrow.
-   Arrow visibility derives from actual interaction capability, not
    whether a value exists.
-   Cell + right-side content + Arrow already expresses a tappable row;
    do not add a Button with the same action.
-   Independent right-side controls (Switch, Radio, Checkbox, Rate,
    Slider value, Tag, Badge, Copy action) are allowed when their
    action/information is distinct.
-   Do not make the whole Cell clickable if only an independent
    right-side control should act, unless both actions are explicitly
    defined without ambiguity.
-   Preserve keyboard, focus and accessibility semantics.

## 3. Production composition patterns

These are composition patterns, not instructions to create one
production kind per row. Map every real kind to one pattern.

### 3.1 PopupInput

Common entry layout for interactions opened in a popup, action panel,
picker or Sheet:

``` text
Cell
├── Title (prop)
├── Description (optional prop; omitted if absent)
└── Right
    ├── Current Value / Placeholder (text)
    └── Arrow (only if actionable)
```

Rules: - Same entry layout for all PopupInput controls. - Title and
optional description use Cell props. - Right value/placeholder is text,
not a nested Button. - Arrow only when the entry can open the
interaction. - Tapping the row opens the relevant TDesign popup
component or CDP Sheet. - Readonly/unavailable entry has no actionable
Arrow. - When used as a FormField, PopupInput binds to parent Form and
follows its value, validation and submission semantics.

Planned PopupInput controls:

  -----------------------------------------------------------------------
  Control                 Popup content           Notes
  ----------------------- ----------------------- -----------------------
  ActionSheet entry       TDesign ActionSheet     Action menu, not a data
                                                  picker, but shares the
                                                  entry composition

  Calendar                TDesign Calendar        Date/date range
                                                  according to supported
                                                  API

  Cascader                TDesign Cascader        Hierarchical path

  ColorPicker             TDesign ColorPicker or  Show chosen color/value
                          verified popup
                          composition

  DateTimePicker          TDesign DateTimePicker  Date/time

  RadioGroup              TDesign bottom Popup    One circular Radio
                          with RadioGroup         per option

  CheckboxGroup           TDesign bottom Popup    One square Checkbox
                          with CheckboxGroup      per option

  Picker                  TDesign Picker          One or multiple columns

  TreeSelect              TDesign TreeSelect      Hierarchical node

  Sheet                   CDP custom Sheet        Generic popup content,
                                                  not a native TDesign
                                                  input kind
  -----------------------------------------------------------------------

Sheet: - Reusable custom popup presentation, not Textarea-only. - May
host multiline input, custom selector, complex edit content or
explicitly approved composition. - Multiline text MUST use
`Form + FormField + Cell + PopupInput + Sheet + Textarea`. - Test
confirm/cancel, safe area, scrolling, keyboard avoidance, dismissal and
focus return. - Prefer a native TDesign popup when it already provides
the required interaction.

### 3.2 InlineControl

Controls directly displayed in Cell; no popup unless the verified
component API requires one.

  -----------------------------------------------------------------------
  Control                 Placement               Mandatory rule
  ----------------------- ----------------------- -----------------------
  Radio                   Right side              Circular visual shape;
                                                  one option per list row

  Checkbox                Right side              Square visual shape;
                                                  one option per list row

  Switch                  Right side              Direct toggle

  Stepper                 Right side              Direct
                                                  increment/decrement

  Slider                  Cell description area   Live value at Cell
                                                  right; no duplicate
                                                  number inside slider

  Range Slider            Cell description area   Both live endpoint
                                                  values at Cell right;
                                                  no duplicate numbers
                                                  inside slider

  Rate                    Cell right side         No duplicate numeric
                                                  rating during
                                                  interaction
  -----------------------------------------------------------------------

Radio MUST retain circular shape in selected/unselected/disabled states.
Checkbox MUST retain square shape in checked/unchecked/partial/disabled
states. Never swap the shapes. Prefer native TDesign controls/styles; do
not replace them with CSS/icon imitations. Verify locked-version APIs.

Slider/Range Slider layout:

``` text
Cell
├── Title
├── Description area
│   └── Slider / Range Slider
└── Right
    └── Live value / start – end values
```

-   Do not put slider in the right-side value area.
-   Do not duplicate numeric labels inside the slider.
-   If no ordinary description exists, slider may occupy the description
    area without passing an empty description prop or creating an empty
    description wrapper.
-   Use supported TDesign APIs to hide internal values if needed; no
    brittle CSS selector hacks.
-   Demo min/max, step, current value and disabled. No fake async state
    unless actual binding persists asynchronously.

Rate: - Right side of Cell. - Stars communicate the interactive rating;
do not add duplicate `4.5/5` interaction text. - A separate
business-information value is allowed only if it is genuinely distinct
content.

### 3.3 FormInput --- text input always belongs to Form

Text inputs are FormFields, not independent CDP interactive Widgets.

``` text
Form
└── FormField
    └── Cell
        ├── Label
        └── Input control (flexible remaining width)
```

All text entry MUST be Form-bound for value, dirty/pristine, validation,
errors, submit, cancel/reset and submission lifecycle.

In a Dialog, text, number, and password inputs omit the visible field
label and fill the input Cell. The configured field caption provides the
input's accessible name. Use consistent field height, text size and Cell
insets for all three input types in single-editor and compact Form
Dialogs. On standalone Form pages, each FormItem renders its own
full-width Cell with standard row padding. Put the field label and any
required marker in that Cell's title. Keep validation feedback in the
same FormItem.

  -----------------------------------------------------------------------
  FormField mode          Control                 Required composition
  ----------------------- ----------------------- -----------------------
  Text                    Input                   Form + FormField +
                                                  Cell + Input

  Password                Input password mode /   Form + FormField + Cell
                          verified password
                          control

  Number                  Exact numeric TDesign   Form + FormField + Cell
                          control available in
                          locked version

  Multiline               Textarea                Form + FormField +
                                                  Cell + PopupInput +
                                                  Sheet + Textarea

  Other text-entry mode   Verified TDesign input  Form + FormField + Cell
  -----------------------------------------------------------------------

FormInput visual/layout rules: - No independent background color. - No
independent border. - Visually merges with Cell. - Flexible width uses
remaining content space after label and gap. - Preserve label readable
width and spacing. - Prevent overlap/overflow; use appropriate flexible
sizing such as `min-width: 0` only where layout requires it. - Width is
relative to the available input region, not the entire row over the
label. - Placeholder, entered text and errors remain visible and
accessible. - No hardcoded per-field width unless an evidenced product
requirement is documented. - Use TDesign native control and supported
API.

Password eye: - Show eye/reveal control only when revealing is
permitted. - If reveal is prohibited, do not show a decorative or
disabled eye. - Visibility derives from actual
capability/configuration. - Reveal toggle does not mutate stored
password. - Accessible name/state and keyboard operation required. -
Prefer native TDesign password/reveal API; custom fallback only with
documented API limitation.

### 3.4 Searchbar --- independent page-level control

Searchbar is NOT FormInput and MUST NOT be forced into Form.

-   Use TDesign Search.
-   Not wrapped in Cell/SwipeCell.
-   Not bound to Form.
-   Normal location: immediately below Navbar and above List.
-   Query and loading belong to page/search workflow.
-   Search results requiring pagination or pull-to-refresh use TDesign
    List.

Canonical order:
`Navbar → Searchbar (optional) → List (optional) → content`.

### 3.5 Display

All display Widgets use Cell/SwipeCell.

  -----------------------------------------------------------------------
  Control                             Rules
  ----------------------------------- -----------------------------------
  Readonly text                       Empty/populated/long as applicable;
                                      no Arrow unless row navigates

  Secret display                      Mask by default; reveal only when
                                      permitted

  Copyable                            Copy icon only when copy action is
                                      available; readonly may still be
                                      copyable

  Status                              Semantic status text/indicator; no
                                      fake async lifecycle

  Tag                                 Explicit `trailing` (right) or
                                      `inline` (after label) placement

  Badge                               Explicit `trailing`, `inline`, or
                                      `avatar` placement

  Avatar                              Image/fallback behavior; Badge may
                                      be attached explicitly

  Collapse                            Collapsed/expanded read-only
                                      content

  Structured content                  Explicit structure; no arbitrary
                                      editing state
  -----------------------------------------------------------------------

Copyable: - Copy icon only if copy is available. - No decorative icon
when unavailable. - Copy action must not accidentally trigger row
navigation. - Short-lived copy feedback defaults to Toast.

Tag: - `placement: trailing | inline`. - Do not infer placement from
slot order. - Does not automatically make Cell clickable or add Arrow.

Badge: - `placement: trailing | inline | avatar`. - Do not infer
placement from slot order. - Does not automatically make Cell clickable
or add Arrow.

### 3.6 File and media

Use Cell/SwipeCell foundation. If a file/media control is a FormField,
bind to Form.

  -----------------------------------------------------------------------
  Scenario                            Composition
  ----------------------------------- -----------------------------------
  File selection                      Cell + file selection action/value

  Image upload                        Cell + TDesign Upload

  File upload                         Cell + TDesign Upload

  Avatar upload                       Cell + Avatar/Upload

  Upload list                         Cell/SwipeCell + file items;
                                      SwipeCell only if swipe actions
                                      needed

  Media preview                       Cell + preview action
  -----------------------------------------------------------------------

### 3.7 Navigation and Actions

-   Page/external/nested navigation: Cell + title + optional
    description + Arrow only when enabled/actionable.
-   Back and right-side Navbar actions use Navbar API.
-   Direct/confirm/destructive actions use Cell/SwipeCell with one
    unambiguous action.
-   Use Dialog when a user decision/confirmation is required.
-   ActionSheet may be opened from a PopupInput-style Cell entry.
-   Do not nest a Button with the same action as the Cell.
-   Download/share use real adapters; do not claim success if adapter
    fails.

### 3.8 SwipeCell

SwipeCell is a container capability, not a new kind for every use case.
Use only when swipe is useful: edit/delete, member management, room
actions, notifications, file actions. Every action needs clear label,
destructive styling where relevant, disabled/pending handling,
keyboard/accessibility alternative and close/reset behavior. Do not make
every display row swipeable.

### 3.9 Feedback policy

  -----------------------------------------------------------------------
  Situation                           Default
  ----------------------------------- -----------------------------------
  Short success/failure/information   Toast

  Selection already reflected in Cell Usually no extra Toast

  User decision/confirmation          Dialog

  Destructive confirmation            Dialog

  Persistent/important warning/error  Alert or persistent page feedback

  Real async waiting                  Visible Loading/progress tied to
                                      operation

  Predictable network content loading Skeleton

  Upload/task progress                Progress or Upload-native progress

  Empty collection                    Empty
  -----------------------------------------------------------------------

Toast is the default for most short-lived success, failure and hint
feedback. Do not use Toast for decisions or persistent critical errors.
Do not stack feedback components without a clear need.

## 4. List and VirtualList

-   Any CDP list requiring pagination or pull-to-refresh MUST use
    TDesign Mobile Vue List.
-   Do not build another pagination/refresh wheel.
-   Supported data organization modes may be mixed; do not impose an
    unnecessary single grouping model.
-   Use Skeleton when network content structure is predictable.
-   VirtualList is for Timeline, room lists and space lists where
    virtualization is needed.
-   CDP configuration-driven pages MUST NOT use VirtualList.
-   List container and Widget Cell foundation are separate concepts.

## 5. Playground Demo Design

### 5.1 Per-control design, never universal states

Every actual production control gets a feature-specific demo definition.
Do not apply Disabled/Readonly/Loading/Success/Error/Retry to all
controls.

For each control, explicitly define: - meaningful variants; -
interaction sequence; - boundaries/validation; - applicable availability
states; - applicable async lifecycle states; - explicit N/A states and
reasons.

Only demonstrate states that correspond to a real capability or
production behavior. Static Tag has no fake Pending/Retry. Local Slider
has no fake network Error. A persisted Switch may demonstrate
Pending/Error/Rollback if its production binding is async.

### 5.2 Three independent demo dimensions

-   **Variant:** materially different configuration/value mode.
-   **Interaction:** user action and expected result.
-   **Exception/boundary:** disabled, invalid, unavailable, failed or
    boundary condition.

Do not flatten these dimensions or generate their Cartesian product.

Every scenario has: - stable demo ID; - production kind(s); - family and
composition; - purpose; - initial fixture; - interaction steps; -
expected visible result; - reset behavior; - applicable
boundary/exception; - automated test ID(s).

### 5.3 Family page order

Omit inapplicable sections: 1. Basic example (one canonical normal
example). 2. Variants (material differences only). 3. Interaction. 4.
Boundaries/validation. 5. Availability (only applicable states). 6.
Async lifecycle (only real async production path). 7. Concise notes.

No empty sections and no duplicate controls under different labels.

### 5.4 Per-control demo planning matrix

This is the minimum planning baseline. During audit, map every actual
kind to a row. Add rows for real controls not listed. If a planned item
is not in the actual Registry, mark it planned/not implemented, not as
an existing Widget.

#### PopupInput

  -----------------------------------------------------------------------
  Control                 Required scenarios      Specific
                                                  boundaries/exceptions
  ----------------------- ----------------------- -----------------------
  ActionSheet             Open; ordinary action;  Disabled action;
                          destructive action if   dismiss; adapter
                          supported; cancel       failure only if action
                                                  invokes adapter

  Calendar                Empty; selected date;   Disabled dates;
                          range if supported;     min/max; invalid range;
                          confirm                 cancel; readonly entry

  Cascader                Empty; selected path;   Disabled node; empty
                          multi-level; confirm    child list;
                                                  stale/invalid path;
                                                  cancel

  ColorPicker             Initial; preset;        Invalid input only if
                          custom; selected value  editable input accepts
                                                  it; reset/cancel;
                                                  disabled

  DateTimePicker          Initial; date/time      Min/max; disabled
                          selection; confirm      units/options; invalid
                                                  boundary; cancel

  RadioGroup              Empty; selected;        Disabled option/group;
                          confirm; cancel         Form draft and submission

  CheckboxGroup           Empty; one; multiple;   Disabled option/group;
                          confirm; cancel         Form draft and submission

  Picker                  Placeholder; one        Disabled option;
                          column; multiple        dependent columns;
                          columns; selected value empty options;
                                                  confirm/cancel

  TreeSelect              Collapsed; expanded;    Disabled node; empty
                          selected node/path;     tree; parent/child
                          multiselect if          rules; cancel
                          supported

  Sheet                   Open; scroll; keyboard; Safe area; keyboard
                          confirm; cancel         overlap; long content;
                                                  nested scroll;
                                                  invalid/disabled
                                                  confirm;
                                                  dismissal/focus return
  -----------------------------------------------------------------------

All PopupInput demos use the same Cell entry layout. Form-bound examples
also prove Form binding, validation and submission.

#### InlineControl

  ------------------------------------------------------------------------------
  Control                 Required scenarios      Specific boundaries/exceptions
  ----------------------- ----------------------- ------------------------------
  Radio                   Unselected; selected;   Disabled option;
                          circular shape          keyboard

  Checkbox                Unchecked; checked;     Disabled; readonly if
                          square shape            supported; keyboard

  Switch                  Off; on; toggle         Disabled; readonly if
                                                  supported; async
                                                  pending/error/rollback/retry
                                                  only if persisted

  Stepper                 Min; ordinary; max;     Min/max; step; disabled;
                          increment/decrement     invalid config

  Slider                  Min; mid; max; step     Disabled; no fake async unless
                          snapping; live value    persisted

  Range Slider            Both endpoints; move    Bounds; step; endpoint
                          either; valid interval  crossing rules; disabled; no
                                                  fake async unless persisted

  Rate                    Empty; partial          Disabled; precision; no
                          precision if supported; duplicate numeric display
                          full; readonly
  ------------------------------------------------------------------------------

#### FormInput / Form

  -----------------------------------------------------------------------
  Field                   Required scenarios      Specific
                                                  boundaries/exceptions
  ----------------------- ----------------------- -----------------------
  Text Input              Empty; populated; edit; Max length;
                          clear if supported      required/custom
                                                  validation; disabled;
                                                  readonly; submit error
                                                  only if async adapter

  Password                Hidden;                 Format/required
                          revealable/shown;       validation;
                          reveal prohibited; edit disabled/readonly; eye
                                                  absent when reveal
                                                  prohibited

  Number                  Empty; integer/decimal  Precision; bounds;
                          modes as supported;     invalid input;
                          min/max                 disabled/readonly

  Multiline Textarea in   Empty; multiline; open  Max length; required
  Sheet                   Sheet; edit; confirm;   validation;
                          cancel                  keyboard/scroll;
                                                  invalid submit;
                                                  disabled/readonly

  Other actual text field Based on actual TDesign No invented mode
                          API
  -----------------------------------------------------------------------

Common Form lifecycle should be demonstrated once with representative
fields: pristine, dirty, valid, invalid, field error, invalid-submit
blocked, submitting (only if async), success after commit, failure/retry
if adapter exists, cancel/reset, disabled/readonly distinction. Do not
repeat the full Form lifecycle for every field. Each field still gets
its own unique behavior tests.

#### Searchbar

Empty; typed query; clear; no results; results; actual pending;
error/retry if adapter exists. Search result pagination/refresh uses
TDesign List. Searchbar remains outside Form and Cell.

#### Display

  -----------------------------------------------------------------------
  Control                 Required scenarios      Specific
                                                  boundaries/exceptions
  ----------------------- ----------------------- -----------------------
  Readonly text           Empty if allowed;       Overflow/truncation; no
                          populated; long         Arrow unless navigable

  Secret display          Concealed; revealed     Permission unavailable;
                          only if permitted       conceal on
                                                  reset/remount where
                                                  required

  Copyable                Available; success;     Icon only when
                          failure; unavailable    available; readonly may
                                                  be copyable

  Status                  Neutral; success;       Accessible semantics;
                          warning; error          no fake async

  Tag                     Trailing; inline;       Long label/wrapping; no
                          supported semantic      automatic Arrow
                          variants

  Badge                   Trailing; inline;       Overflow count; zero
                          avatar-attached;        policy; no automatic
                          supported count/status  Arrow

  Avatar                  Image;                  Loading/error fallback
                          fallback/initials;      if supported
                          missing image

  Collapse                Collapsed; expanded;    Empty; keyboard/focus;
                          long                    disabled expansion if
                                                  supported

  Structured content      Representative          Long/overflow; no fake
                          structure;              editing
                          empty/populated
  -----------------------------------------------------------------------

#### File/Media

  -----------------------------------------------------------------------
  Control                 Required scenarios      Specific
                                                  boundaries/exceptions
  ----------------------- ----------------------- -----------------------
  File selection          Empty; selected;        Unsupported type;
                          details                 size/count; cancel

  Image Upload            Empty; preview;         Invalid type/size;
                          pending; success        failure; retry; remove

  File Upload             Empty; selected;        Invalid
                          progress; success       type/size/count;
                                                  failure; retry;
                                                  cancel/remove

  Avatar Upload           Current avatar; choose; Invalid file; upload
                          preview; commit         failure; cancel;
                                                  fallback

  Upload List             One/multiple;           Remove; retry;
                          progress/status         disabled; SwipeCell
                                                  only if needed

  Media Preview           Open; navigate          Missing media; load
                          supported media         error; close
  -----------------------------------------------------------------------

#### Navigation/Actions

  --------------------------------------------------------------------------
  Control                 Required scenarios      Specific
                                                  boundaries/exceptions
  ----------------------- ----------------------- --------------------------
  Page navigation         Enabled; destination    Disabled/unavailable;
                                                  route failure only if
                                                  exposed

  External link           Enabled; open           Unavailable; browser
                                                  adapter failure

  Direct action           Enabled; result         Disabled; real
                                                  pending/error/retry only
                                                  if async

  Confirm action          Dialog open; confirm;   Destructive confirmation;
                          cancel                  pending lock; error/retry
                                                  if adapter

  Download                Start; pending; success Unavailable; failure;
                                                  retry; cancel if supported

  Share                   Invoke adapter; outcome Unsupported/unavailable;
                                                  adapter failure

  Retry action            Failure; retry;         Retry unavailable;
                          recovery                repeated failure
  --------------------------------------------------------------------------

#### SwipeCell

Demonstrate closed; supported open direction(s); multiple actions;
disabled action; destructive action; execute/close; pending lock;
error/recovery when async; keyboard/accessibility alternative. Use
production SwipeCell renderer, not a mock implementation.

### 5.5 Control-specific state applicability

Possible dimensions are: - Availability: enabled, disabled, readonly,
unavailable. - Value/content: empty, populated, invalid,
expanded/collapsed, revealed/concealed, long/truncated. - Operation:
idle, pending, success, error, retry, canceled, aborted/stale. -
Environment: light/dark, narrow viewport, keyboard/focus, long
localization.

These are not universal requirements. Every kind declares only
applicable states. Examples: Tag has semantic variants/layout only;
local Slider has values/bounds/step/disabled; Calendar has
selection/bounds/confirm/cancel; Password has reveal permission and
validation; Upload has file constraints and real upload lifecycle.

### 5.6 Async demo contract

For actual async production paths: - Success: real operation enters
pending, resolves and commits. - Failure: same path rejects, visible
error appears, value preserves/rolls back according to production
contract. - Retry: user starts a new operation and can recover. -
Duplicate action: blocked while pending where unsafe. - Cancel/abort:
prevents stale commit where supported.

Use deferred promises or deterministic utilities; no arbitrary sleeps.
Reset every scenario. Label as local Playground mock, not real Matrix
network activity. Never fake state with caption/CSS or a different
control.

## 6. Catalog, inventory and generation

### 6.1 Canonical demo definition

For each actual kind, declare only non-derivable semantic metadata:
family, composition pattern, TDesign/native component mapping, scenario
IDs, control-specific applicability, N/A reasons and links to existing
renderer/binding capability. Do not duplicate production schema or
renderer definitions.

### 6.2 Automatic inventory checks

Generator discovers all Widget kinds, FormField kinds, families,
composition patterns, demo definitions, applicable scenarios and
required tests. It reports: - missing/multiple family; - missing
renderer/composition; - FormField not Form-bound; - missing demo
definition; - demo references unknown kind; - applicable scenario
missing test; - N/A without reason; - duplicate demo ID; - unused demo
definition; - statically detectable composition violations.

### 6.3 Evidence rules

A state name, fixture label, caption, screenshot or generic test is not
sufficient. Coverage requires production renderer path, scenario
setup/interaction, observable expected result and automated assertion.

### 6.4 No cross-product

Never generate every state for every kind or compute availability ×
value × operation × environment. Scenarios are explicit and
feature-specific. Reuse a shared demo only when it exercises the same
production renderer path and proves the same contract.

## 7. Automated verification

### 7.1 Composition tests

Verify every Widget uses Cell/SwipeCell; interactive default Cell; no
empty description prop/slot; actionable Arrow has real action;
non-actionable no Arrow; no duplicate Button; PopupInput common layout;
Slider/Range Slider in description with live right value and no
duplicate labels; Rate right side without duplicate number; FormInput
Form-bound/transparent/borderless/adaptive; Password eye conditional;
Searchbar outside Form/Cell below Navbar; Copy icon conditional;
Tag/Badge explicit placement; Radio circular/Checkbox square;
paginated/refresh list uses TDesign List; feedback policy.

Use runtime/component tests where behavior matters; source grep alone is
insufficient.

### 7.2 Per-kind demos

Every actual kind has demo definition; required scenarios render;
interactions produce expected values; reset works; applicable exceptions
are tested; N/A has a reason.

### 7.3 Runtime

Where applicable: disabled cannot activate; readonly cannot commit;
unavailable does not invoke adapter; pending visible; duplicate
operation prevented; success commits; error preserves/rolls back; retry
starts new operation; stale/aborted result cannot overwrite;
unmount/rebind invalidates stale operation.

### 7.4 Form

Form owns all text input values; dirty/pristine; required/custom
validation; invalid submit blocked; field error association; pending
submit/duplicate prevention; success only after commit; error/retry only
with async adapter; cancel/reset; disabled vs readonly;
transparent/borderless layout preserves focus/error; adaptive width
works with narrow viewport and long labels/localization.

### 7.5 Accessibility

Verify roles/names, Radio/Checkbox semantics, keyboard, popup/Sheet
focus management and return, disabled/readonly distinction, busy
announcement, field error association, copy/password reveal names/state,
status not color-only.

### 7.6 Coverage report

Report separately: 1. production inventory completeness; 2. composition
verification; 3. Playground scenario/demo coverage; 4. automated
assertion coverage; 5. runtime support; 6. explicit N/A.

For each kind show family, composition, demo IDs, test IDs and N/A
reasons. Applicable scenarios without tests are failures. Report test
coverage without visible demo separately where a demo is required. Do
not claim acceptance from one percentage or compilation.

## 8. Documentation and AGENTS

Maintain one authoritative file:
`docs/cdp/CDP-UI-Composition-and-Playground-Demo-SPEC.md` (or the
repository's established canonical path; do not create competing
copies).

Update CDP `AGENTS.md` to state: - this unified SPEC is authoritative; -
all production kinds are automatically inventoried; - no manually copied
master list; - every Widget uses Cell/SwipeCell; - composition and
special layouts are mandatory; - all text FormInputs belong to Form; -
Searchbar is independent; - every control has feature-specific demo
scenarios; - no universal state cross-product; - applicable demo states
need test evidence; - async demos use deterministic mock adapters
through production paths; - no CSS-only fake states; - generated reports
are not another source of truth; - production kinds/config contracts
cannot change without approved SPEC change.

Resolve conflicting active wording in older SPECs/AGENTS. Historical
reports may remain but must be identified as historical.

## 9. Implementation gates

**R0 --- Latest-main audit:** inspect branch/status/SHA, Registry, Form
types, renderer, runtime, TDesign version, Playground, tests and actual
scripts. Deliver complete actual kind/family map. No refactor before
every kind is accounted for.

**R1 --- Canonical composition metadata:** map every kind to one
composition pattern and add static/typed validation. Gate: no
missing/duplicate mapping and compatibility reviewed.

**R2 --- Production composition:** implement verified missing behavior
for Cell/SwipeCell, Arrow, props/slots, FormInput, Slider/Range Slider,
Rate, Password, Searchbar, Copyable, Tag/Badge and List. Gate: component
tests pass; no unrelated schema changes.

**R3 --- Demo Catalog:** discover all production kinds automatically and
define feature-specific scenarios. Gate: every kind has a valid demo or
justified no-visible-demo reason.

**R4 --- Interactive demos:** implement variants, interactions,
boundaries and applicable exceptions through production
renderer/runtime. Gate: required scenarios visible, operable and
resettable.

**R5 --- Independent tests/report:** complete composition, per-control,
runtime, Form, accessibility and E2E tests; generate inventory/coverage.
Gate: no missing kind, composition, demo or test reference.

**R6 --- Docs/regression:** update AGENTS and old SPEC references; run
CDP, Settings, Playground and MCR regression suites; verify no MCR
migration. Gate: all acceptance criteria pass.

Do not skip gates. If an item is blocked by a verified TDesign
API/runtime limitation, record exact evidence and continue independent
work without claiming full acceptance.

## 10. Acceptance criteria

### Production

-   [ ] All actual Widget and FormField kinds are auto-discovered.
-   [ ] Each kind has exactly one Family/composition mapping.
-   [ ] Every Widget uses Cell or SwipeCell; Cell is default for most
    interactive controls.
-   [ ] Cell/SwipeCell visual baseline aligns.
-   [ ] Props preferred; absent description omitted completely.
-   [ ] Arrow only for actionable entries; no duplicate Button
    semantics.
-   [ ] PopupInput common entry structure and reusable Sheet.
-   [ ] Multiline input uses Form + FormField + Cell + PopupInput +
    Sheet + Textarea.
-   [ ] Every text FormInput is Form-bound, transparent, borderless and
    adaptive.
-   [ ] Password eye only when reveal permitted.
-   [ ] Searchbar independent, below Navbar and above List.
-   [ ] Radio circular; Checkbox square.
-   [ ] Slider/Range Slider in description area; live value(s) on right;
    no duplicate internal values.
-   [ ] Rate right-side; no duplicate interactive number.
-   [ ] Copy icon conditional on capability.
-   [ ] Tag placements trailing/inline; Badge trailing/inline/avatar.
-   [ ] Pagination/refresh uses TDesign List; CDP does not use
    VirtualList.
-   [ ] Toast default for short feedback; Dialog for decisions;
    persistent errors remain visible.

### Playground

-   [ ] Every actual production kind included in derived inventory.
-   [ ] Each kind has feature-specific demo definition.
-   [ ] Variant, Interaction and Exception remain distinct.
-   [ ] No universal state cross-product.
-   [ ] No irrelevant async states.
-   [ ] Production renderer/runtime used where applicable.
-   [ ] Every scenario resettable and deterministic.
-   [ ] N/A reasons explicit.
-   [ ] Demo and automated test coverage reported separately.

### Quality

-   [ ] Accessibility/keyboard requirements pass.
-   [ ] CDP, Settings and MCR regression pass.
-   [ ] No unrelated MCR migration.
-   [ ] Production contracts remain compatible or approved migration
    documented.
-   [ ] Generated reports reconcile to source.
-   [ ] AGENTS and active SPECs are consistent.
-   [ ] Acceptance report records exact base/final SHA and
    commands/results.

Acceptance token: `CDP_UI_COMPOSITION_AND_PLAYGROUND_ACCEPTANCE_PASS`.
Use only if every mandatory item passes; otherwise report exact blocked
gate and evidence.

## 11. Git and execution requirements

When implementation is requested: develop directly on `main`; no feature
branch/PR; inspect and preserve working tree; synchronize
non-destructively; never force-push; discover real scripts from
package.json; use macOS baseline and do not add Linux CI; commit
coherent gates; push only after checks; report final SHA and remote
status.

Creating this SPEC does not itself modify the repository or authorize
implementation.

## 12. Final implementation report

Include base/final main SHA; actual Widget/FormField/family/composition
counts; per-kind composition and demo scenario inventory; composition
pass/fail; demo and test coverage separately; runtime/accessibility
results; generated report reconciliation; actual commands/results;
CDP/Settings/MCR regressions; changed files/commits; blocked items;
final acceptance token or explicit blocked status.

Compilation success, a green subset of tests or one aggregate coverage
percentage MUST NOT be reported as full acceptance.
