# Configuration-Driven Page System

CDP definitions describe one Navbar, one List, and registered Widgets. Application adapters own navigation, locale, browser capabilities, and business operations. Core uses those interfaces without depending on Matrix services, stores, or MCR.

Read the approved [Card Cell Refactor SPEC](../../docs/cdp/WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md), [generated catalog](../../docs/cdp/widget-catalog.md), and [agent rules](AGENTS.md) before changing the contract.

## Playground

Open Playground from Settings → Debug → Widget Gallery at `/setting/debug/widgets`. The [third product review SPEC](../../docs/cdp/WeMatrix-CDP-Product-Review-Round-3-SPEC.md) governs the current directory and compatibility routes. Its categories contain the individual Widget details, one navigation and command destination, one files and images destination, and two complete Form demonstrations. Shared Foundations hosts Navbar, List, Cell layout, theme and locale, Skeleton, keyboard, and feedback. Retired bookmarks normalize to canonical destinations with replace.

[Control showcases](pages/playground/control-showcases.ts) own the ordered examples. Individual examples keep isolated bindings and use native Cell Group titles. Both Form demonstrations use the same schema, including each registered FormField. Reset cancels the fixture's outstanding work, restores its input values and clears the current search while keeping the page instance. [Generated coverage](../../docs/cdp/playground-coverage.md) records the routes, fixture IDs, and assertion references.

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

Remote blocks have a fixed row kind, a Skeleton layout, and a `DataSource` accepting a cursor, query, and AbortSignal. Use `layout.icon` and `layout.avatar` for leading icons and known Avatar placement. Cursor pagination uses the native List scroll event as the block footer approaches the viewport. If the content cannot scroll and the footer is visible, it loads the next page to fill the viewport. Set `paginationTrigger: 'manual'` to expose the native load-more control. A data source returns its next cursor or null to mark completion. Read failures preserve their operation and context. A refresh failure retains current rows and exposes a retry at the list start. A pagination failure exposes a retry at the footer and repeats the failed cursor. Query retry starts with a null cursor. Retained old-query rows are marked as previous results and suspended until the current query recovers.

Set `pullToRefresh: true` on a page to enable native PullDownRefresh. Releasing past the pull threshold reloads every remote block from its first cursor. Set `navbar.back: false` for a Home Tab without a back button.

Adjacent static blocks share an untitled native card. Explicit groups and each remote block retain separate cards. A group title is passed to the native CellGroup title prop. Use `avatarPosition: 'right'` on an Avatar Widget to move it from the leading image to the trailing note. A leading icon also moves the Avatar to the trailing note. In a row without a description, the Avatar and label share the same vertical center in either placement. Use `placement: 'inline'` on a Tag Widget to place it after the label. Its binding can return a single Tag or an array. Both placements show the tags that fit and provide access to the complete list through the overflow count. Set `allowPreview: true` or supply a reactive authorization getter to permit Avatar preview. The textarea Widget opens a bottom sheet at 75% of the usable viewport. Its handle can expand it to full height.

Business bindings own the committed state. CDP owns editor drafts and prevents duplicate writes while a request is pending. Text Dialogs render an editor Cell inside a native card. The Dialog title identifies the editor and its optional description holds field help. The Cell note contains the input. The Cell title appears when its label differs from the Dialog title. Native FormItem feedback displays format and explicit field rejections. Ordinary write failures use Toast. Use `kind: 'business'` for a failure that needs a Dialog. A form adapter may identify rejected fields with a `fields` map. Switch and Checkbox use the native rightIcon slot. Textarea sheets and Cell operations use Toast for feedback. A failed write preserves the draft. Set a positive `editor.maxLength` on a textarea Widget to enable the character count. A value of 0 leaves it unrestricted. The Cell shows the first nonempty line. ColorPicker opens the complete native palette and exposes RGB or RGBA and HEX modes in the same editor. Configure `enableAlpha` and `format` for the binding. `swatchColors` controls supplemental presets. Use RadioGroup with `Option.colorSwatch` for a fixed color list. Use ActionSheet for commands and immediate single-choice writes. Use RadioGroup when the user needs an explicit selected state and confirm action. CDP disables pickers without any selectable value, including empty columns and inaccessible tree leaves. Date displays use slashes and save the existing canonical date format. Calendar and DateRange use native month navigation by default and share the optional `switchMode` setting.

All forms use a native card CellGroup with native FormItem rows. Text and selector fields use Cell inside FormItem. Multiline fields open a Sheet and apply the text to the Form draft on confirmation. Password fields default to a masked value and a keyboard-accessible reveal button. Set `allowReveal: false` to suppress the button. An inline password uses the same Card row track as the other single-line inputs. Use `search: { label }` and optional `segmented` on the page to render Navbar, full-width Search, then the Segmented toolbar. Search shares the Navbar surface and keeps the native input background. Page Search debounces remote reads and cancels stale requests. Remote blocks receive the page query by default and can provide their own query. For a form page, keep its `FormConfig` alongside the CDP route definition and use it in the destination's `form` block. Associate the Navbar action with its `submitActionId`. Native custom validators receive the current draft as `context.formData` and the field name as `context.name`. Declare `dependsOn` to revalidate a previously submitted field when a referenced value changes. `FormConfig.groups` and a field's `group` key define native Card sections.

Use `presentation: 'sheet'` on a form block for the expandable sheet. The original `form-dialog` Widget kind opens the same Sheet. The parent draft persists across expansion and child editor operations. The child confirmation only updates the corresponding field draft.

A unit file limit opens the system chooser. A larger limit stages the selection in a native Upload Sheet. The uploader keeps the confirmed files and the staged queue separate. Form media edits apply to the draft, with persistence owned by the Form action.

An untitled remote block hides itself when locally empty. Set `empty: 'show'` together with a specific `emptyMessage` to display a compact local status. Titled blocks keep their title unless their `group.empty` or block-level `empty` is `'hide'`. Set `visible` to a boolean or reactive permission getter when a remote block must be excluded. A fully resolved, exhausted remote list with zero visible business rows has a single page Empty. Loading, failure and unconsumed cursors prevent premature page Empty.

`CdpSelectionPage` accepts a typed `SelectionPageConfig` inside `CdpPage`. Supply either local options or a remote DataSource, an initial value, a write callback and the destination's Back callback. Filtering and cursor pagination preserve the draft. A caller placing selection inside a Form can apply the result to its draft and leave persistence to the outer submit action.

The old CDP Widget and FormField `kind: 'segmented'` are rejected by `assertPageConfig`. For a former business-value field, change its kind to `radio-group` while preserving its options, scalar initial value, permissions, validation and parent commit configuration. The retired Playground row and field bookmarks both replace to the page toolbar demonstration.

The Playground's Shared Foundations group contains Navbar and List. Navbar configuration edits its sole current Navbar, using ordinary Text and ActionSheet Cells for the title and mode. Former per-mode bookmarks use one replace. Applicable remote samples use the same Skeleton and Card path as production data and offer an in-place sample reload. Dividers separate adjacent visible rows, including a Disclosure followed by another row.

## Verification

- `npm run cdp:check` checks type contracts and module dependencies.
- `npm run cdp:test -- -t 'CDP fail-closed'` runs a focused CDP unit group.
- `npm run cdp:docs` regenerates the catalog. `npm run cdp:docs:check` verifies the generated content.
- `npm run cdp:e2e -- cdp-playground.spec.ts --project=chromium --grep '<feature>'` runs a focused Playground group in headless Chromium. Use `cdp-settings.spec.ts` for the ordinary settings group.
- `npm run test:e2e -- --project=chromium --grep '<feature>'` runs a focused application regression group in headless Chromium.
- `npm run cdp:e2e -- cdp-reference --workers=4` runs the migrated workflow and layout suites. Native comparisons load only through test interception on the CDP test server.
- `npm run cdp:accept` runs the full acceptance sequence and writes the JSON report and command logs under `artifacts/cdp/acceptance/`.

Use the scoped Git evidence bundle described in the [acceptance report](../../docs/cdp/ui-composition-acceptance-report.md) to review completed runs. The existing MCR gate checks for changes to workflows and the lockfile. The original Widget geometry comparison requires its retained, verified baseline.
