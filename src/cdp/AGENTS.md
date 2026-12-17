# CDP Agent Rules

These rules apply to all files under `src/cdp/` and all CDP consumers, including adapters outside this directory.

- Before changing code, read the [authoritative CDP UI Composition and Playground Demo SPEC](../../docs/cdp/CDP-UI-Composition-and-Playground-Demo-SPEC.md), the CDP README, generated Widget Catalog, public types, and registry. Earlier composition and Playground specifications are historical.
- Treat the approved SPEC and registry as closed contracts. Verify every widget kind, form field, prop, event, component, slot, and TDesign API against the actual declarations and implementation.
- Use TDesign Mobile Vue at the lockfile version. Verify exports, types, examples, and actual runtime behavior. Desktop Vue, React, and mini-program references do not establish compatibility.
- Use CdpPage, native Navbar API, TDesign List, and registered widgets for all standard CDP pages. The Navbar contains a title and at most one right action. Home Tabs set `back: false`. Custom Navbar slots and embedded business controls are prohibited.
- Keep Search independent of Form and Cell, immediately below Navbar and above List. Render Slider and Range Slider in the Cell description area with live values on the right. Use native circular Radio and square Checkbox, and keep Rate on the right without a second score.
- Use the native TDesign List scroll event and each remote block's footer position for automatic cursor pagination. Use native load-more for explicit manual pagination. VirtualList, TanStack Virtual, and a second widget renderer are prohibited in CDP.
- Use Cell or SwipeCell with the common Cell renderer, and the native CollapsePanel header Cell for the approved collapse case, as specified by the catalog. Arbitrary components, VNodes, HTML, props, and presentation overrides are prohibited.
- Put Cell and SwipeCell rows in native card CellGroups. Set their titles through the native `title` prop. The catalog defines the allowed Avatar and Tag positions.
- Bind text, password, number and multiline editors to Form. Use a borderless, flexible Cell composition for text and a reusable bottom Sheet for multiline input. A password eye requires explicit reveal capability. Use native selectors, Collapse, Skeleton, Form and FormItem.
- Inventory every production kind from the Widget Registry and FormField definitions. Declare one family and composition per kind. Generate reports from those definitions and the actual demo catalog. Generated reports are derived evidence. Never maintain a second production kind list.
- Define feature-specific demo variants, interactions, validation boundaries and availability. State applicability is control-specific. Applicable scenarios require visible production behavior and independent automated assertions. Give every N/A state a reason and avoid universal state cross-products.
- Demonstrate async behavior with deterministic local mock adapters that run through production CDP bindings and actions. Loading and error feedback require an unresolved or rejected operation or a real validation failure. Captions and CSS alone provide no state evidence.
- Preserve production Widget and FormField kinds and configuration contracts unless the maintainer approves and documents a specific change.
- Use the app locale for settings and all Playground captions, options, and feedback. Apply Navbar scenarios in place. Give List examples a history entry so Back returns to the List menu. Use replace for other internal route changes.
- Keep MCR, the Matrix SDK, and concrete business stores out of CDP core. Use business bindings and adapters. MCR migration requires separate approval.
- If no registered kind fits, cite the applicable SPEC clause, record the supporting evidence, and propose the smallest explicit amendment. Obtain maintainer approval before implementing the amendment.
- Apply an approved extension to the registry, strict types, renderer, skeleton, generated documentation, Playground, independent contract tests, and E2E evidence together.
- Report actual gate results and blocked APIs, missing evidence, and regressions. Validation bypasses, weaker tests, and unverified completion claims are prohibited.
