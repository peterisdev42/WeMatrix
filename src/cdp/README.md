# Configuration-Driven Page System

CDP definitions describe one Navbar, one List, and registered Widgets. Application adapters own navigation, locale, browser capabilities, and business operations. Core uses those interfaces without depending on Matrix services, stores, or MCR.

Read the approved [SPEC](../../docs/cdp/CDP-Unification-SPEC.md), [generated catalog](../../docs/cdp/widget-catalog.md), and [agent rules](AGENTS.md) before changing the contract.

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

Remote blocks have a fixed row kind, a Skeleton layout, and a `DataSource` accepting a cursor, query, and AbortSignal. One native List footer per cursor-paginated block exposes load more. A data source returns its next cursor or null to mark completion.

Static, grouped, and remote rows use native cards. A group title is passed to the native CellGroup title prop. Use `avatarPosition: 'right'` on an Avatar Widget to move it from the leading image to the trailing note. Use `tagPosition: 'label'` on a Tag Widget to place it after the label. The textarea Widget opens a bottom sheet at 75% of the usable viewport. Its handle can expand it to full height.

Business bindings own the committed state. CDP owns editor drafts, prevents duplicate writes while a request is pending, and presents errors at the row or field. A failed write keeps the committed value and allows the user to correct the draft. If a request can outlive a row, its binding should respect the supplied AbortSignal. An unsuccessful page form action can return field errors by name in addition to the form error message.

For a form page, keep its `FormConfig` alongside the CDP route definition and use it in the destination's `form` block. Associate the Navbar action with its `submitActionId`. Native custom validators receive the current draft as `context.formData` and the field name as `context.name`.

## Verification

- `npm run cdp:check` checks type contracts and module dependencies.
- `npm run cdp:test -- -t 'CDP fail-closed'` runs a focused CDP unit group.
- `npm run cdp:docs` regenerates the catalog. `npm run cdp:docs:check` verifies the generated content.
- `npm run cdp:e2e -- cdp-playground.spec.ts --project=chromium --grep '<feature>'` runs a focused Playground group in headless Chromium. Use `cdp-settings.spec.ts` for the ordinary settings group.
- `npm run test:e2e -- --project=chromium --grep '<feature>'` runs a focused application regression group in headless Chromium.
- `npm run cdp:accept` runs the full acceptance sequence and writes the JSON report and command logs under `artifacts/cdp/acceptance/`.
