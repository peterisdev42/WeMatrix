# Configuration-Driven Page System

CDP definitions describe one Navbar, one List, and registered Widgets. Application adapters own navigation, locale, browser capabilities, and business operations. Core uses those interfaces without depending on Matrix services, stores, or MCR.

Read the approved [Card Cell Refactor SPEC](../../docs/cdp/WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md), [generated catalog](../../docs/cdp/widget-catalog.md), and [agent rules](AGENTS.md) before changing the contract.

## Playground

Open Playground from Settings → Debug → Widget Gallery at `/setting/debug/widgets`. The [integration phase specification](../../docs/cdp/WeMatrix-CDP-Reference-Playground-Integration-SPEC.md) defines the product review scope and compatibility routes. Widget categories, Form Fields, and Shared Foundations expand in the home directory. Their rows open individual detail routes. Shared Foundations hosts Navbar, List, Cell layout, theme and locale, Skeleton, keyboard, and feedback examples. Older bookmarks redirect to the relevant detail or catalog.

[Control showcases](pages/playground/control-showcases.ts) own the ordered examples. Each group uses a native Cell Group title, and each example creates its own binding or draft. FormField examples expose independent field drafts. Settings workflows demonstrate the corresponding draft, popup and Navbar interactions through the same route. Edit nickname and Edit room description bookmarks open the canonical text and textarea Widget pages. Registration details is in Forms. The former Segmented field bookmark opens the member-status view. Reset remounts the current detail and aborts its pending operations. The [generated coverage report](../../docs/cdp/playground-coverage.md) records the routes, group titles, fixture IDs, and verified assertion references.

## Public configuration

Import CDP types and configuration validation from `@/cdp`. Page definitions use `PageConfig`, `NavbarConfig`, and an ordered list of `ListBlock` entries. Each `WidgetConfig` is a discriminated union. Form field kinds form a distinct union.

```ts
import { assertPageConfig, type PageConfig } from '@/cdp'

export const about: PageConfig = {
    id: 'about',
    navbar: { title: 'About' },
    blocks: [
        {
            id: 'application',
            kind: 'group',
            title: 'Application',
            widgets: [
                {
                    id: 'application-name',
                    kind: 'readonly',
                    label: 'Name',
                    binding: { read: () => 'WeMatrix' },
                },
            ],
        },
    ],
}

assertPageConfig(about)
```

Pass a getter for a reactive value such as a translated Navbar title. Use `labelKey` for translation through the page adapter. A writable binding returns `{ ok: true }` or `{ ok: false, error }` and receives an AbortSignal. Ordinary page actions and Form submissions use the same action registry. Forms use `FormConfig` with a local `initial` object or a `read` getter and a registered form submission action.

Remote blocks have a fixed row kind, a Skeleton layout, and a `DataSource` accepting a cursor, query, and AbortSignal. Use `layout.icon` and `layout.avatar` for leading icons and known Avatar placement. Cursor pagination uses the native List scroll event as the block footer approaches the viewport. If the content cannot scroll and the footer is visible, it loads the next page to fill the viewport. Set `paginationTrigger: 'manual'` to expose the native load-more control. A data source returns its next cursor or null to mark completion. Initial failure uses native Empty props. Pagination failure preserves loaded rows and exposes a text retry button in the List footer.

Set `pullToRefresh: true` on a page to enable native PullDownRefresh. Releasing past the pull threshold reloads every remote block from its first cursor. Set `navbar.back: false` for a Home Tab without a back button.

Adjacent static blocks share an untitled native card. Explicit groups and each remote block retain separate cards. A group title is passed to the native CellGroup title prop. Use `avatarPosition: 'right'` on an Avatar Widget to move it from the leading image to the trailing note. A leading icon also moves the Avatar to the trailing note. In a row without a description, the Avatar and label share the same vertical center in either placement. Use `placement: 'inline'` on a Tag Widget to place it after the label. Its binding can return a single Tag or an array. Both placements show the tags that fit and provide access to the complete list through the overflow count. Set `allowPreview: true` or supply a reactive authorization getter to permit Avatar preview. The textarea Widget opens a bottom sheet at 75% of the usable viewport. Its handle can expand it to full height.

Business bindings own the committed state. CDP owns editor drafts and prevents duplicate writes while a request is pending. Text Dialogs render an editor Cell inside a native card. The Dialog title identifies the editor and its optional description holds field help. The Cell note contains the input. The Cell title appears when its label differs from the Dialog title. Native FormItem feedback displays field validation and single-field save errors. Switch and Checkbox use the native rightIcon slot. Textarea sheets and Cell operations use Toast for feedback. A failed write preserves the draft. Set a positive `editor.maxLength` on a textarea Widget to enable the character count. A value of 0 leaves it unrestricted. The Cell shows the first nonempty line. ColorPicker always opens the complete native palette. The optional `swatchColors` array controls supplemental presets. Use RadioGroup with `Option.colorSwatch` for a fixed color list, or a text field with a format validator for manual color entry. Use ActionSheet for commands and immediate single-choice writes. Use RadioGroup when the user needs an explicit selected state and confirm action. CDP disables pickers without any selectable value, including empty columns and inaccessible tree leaves. Date displays use slashes and save the existing canonical date format. Calendar and DateRange use native month navigation by default and share the optional `switchMode` setting.

All forms use a native card CellGroup with native FormItem rows. Text and selector fields use Cell inside FormItem. Multiline fields open a Sheet and apply the text to the Form draft on confirmation. Set `allowReveal: true` on a password FormField or Widget editor to allow password visibility. Use `search: { label }` on the page to render native Search above List. Remote blocks receive the page query by default and can provide their own query. For a form page, keep its `FormConfig` alongside the CDP route definition and use it in the destination's `form` block. Associate the Navbar action with its `submitActionId`. Native custom validators receive the current draft as `context.formData` and the field name as `context.name`.

## Verification

- `npm run cdp:check` checks type contracts and module dependencies.
- `npm run cdp:test -- -t 'CDP fail-closed'` runs a focused CDP unit group.
- `npm run cdp:docs` regenerates the catalog. `npm run cdp:docs:check` verifies the generated content.
- `npm run cdp:e2e -- cdp-playground.spec.ts --project=chromium --grep '<feature>'` runs a focused Playground group in headless Chromium. Use `cdp-settings.spec.ts` for the ordinary settings group.
- `npm run test:e2e -- --project=chromium --grep '<feature>'` runs a focused application regression group in headless Chromium.
- `npm run cdp:e2e -- cdp-reference --workers=4` runs the migrated workflow and layout suites. Native comparisons load only through test interception on the CDP test server.
- `npm run cdp:accept` runs the full acceptance sequence and writes the JSON report and command logs under `artifacts/cdp/acceptance/`.

Use the scoped Git evidence bundle described in the [acceptance report](../../docs/cdp/ui-composition-acceptance-report.md) to review completed runs. The existing MCR gate checks for changes to workflows and the lockfile. The original Widget geometry comparison requires its retained, verified baseline.
