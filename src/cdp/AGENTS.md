# CDP Agent Rules

These rules apply to all files under `src/cdp/` and all CDP consumers, including adapters outside this directory.

- Before changing code, read the [approved CDP SPEC](../../docs/cdp/CDP-Unification-SPEC.md), the CDP README, the generated Widget Catalog, the actual public types, and the registry. If those implementation artifacts are pending, check the current [gate results](../../docs/cdp/acceptance-report.md) before proceeding.
- Treat the approved SPEC and registry as closed contracts. Verify every widget kind, form field, prop, event, component, slot, and TDesign API against the actual declarations and implementation.
- Use TDesign Mobile Vue at the lockfile version. Verify exports, types, examples, and actual runtime behavior. Desktop Vue, React, and mini-program references do not establish compatibility.
- Use CdpPage, native Navbar API, TDesign List, and registered widgets for all standard CDP pages. The Navbar contains a title and at most one right action. Home Tabs set `back: false`. Custom Navbar slots and embedded business controls are prohibited.
- Use the native TDesign List scroll event and each remote block's footer position for automatic cursor pagination. Use native load-more for explicit manual pagination. VirtualList, TanStack Virtual, and a second widget renderer are prohibited in CDP.
- Use Cell or SwipeCell with the common Cell renderer, and the native CollapsePanel header Cell for the approved collapse case, as specified by the catalog. Arbitrary components, VNodes, HTML, props, and presentation overrides are prohibited.
- Put Cell and SwipeCell rows in native card CellGroups. Set their titles through the native `title` prop. The catalog defines the allowed Avatar and Tag positions.
- Use native Dialog input patterns for text, password, and number, and the native bottom Popup sheet for the textarea Widget. Use native selectors, native Collapse, native Skeleton, and native Form/FormItem. Use a native card CellGroup around each Form and keep FormItem directly within Form.
- Apply the [approved Playground refinement SPEC](../../docs/cdp/CDP-Playground-Refinement-SPEC.md) to demo families, scenarios, shared behavior, and the acceptance gates. Use the explicit Playground catalog for navigation and scenarios. Keep the production Registry, generated Widget Catalog, and independent test matrix as separate contracts.
- Apply the [interactive state coverage SPEC](../../docs/cdp/CDP-Interactive-State-Coverage-SPEC.md). State applicability is family-specific. The Demo Catalog explicitly selects scenarios and the independent Test Matrix records each applicable exceptional state with a real demo and automated assertion. Assign every N/A state a reason.
- Demonstrate async behavior with deterministic local mock adapters that run through production CDP bindings and actions. Loading and error feedback require an unresolved or rejected operation or a real validation failure. Captions and CSS alone provide no state evidence.
- Preserve production Widget and FormField kinds and configuration contracts unless the maintainer approves and documents a specific change.
- Use the app locale for settings and all Playground captions, options, and feedback. Apply Navbar scenarios in place. Give List examples a history entry so Back returns to the List menu. Use replace for other internal route changes.
- Keep MCR, the Matrix SDK, and concrete business stores out of CDP core. Use business bindings and adapters. MCR migration requires separate approval.
- If no registered kind fits, cite the applicable SPEC clause, record the supporting evidence, and propose the smallest explicit amendment. Obtain maintainer approval before implementing the amendment.
- Apply an approved extension to the registry, strict types, renderer, skeleton, generated documentation, Playground, independent contract tests, and E2E evidence together.
- Report actual gate results and blocked APIs, missing evidence, and regressions. Validation bypasses, weaker tests, and unverified completion claims are prohibited.
