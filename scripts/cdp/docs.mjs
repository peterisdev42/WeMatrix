import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { verifyScenarioEvidence } from './scenario-evidence.mjs'
import { renderInventory } from './inventory.mjs'
import { createServer } from 'vite'
import { renderCoverage, renderStateCoverage } from './playground-coverage.mjs'

const server = await createServer({ configFile: false, plugins: [vue()], resolve: { alias: { '@': resolve('src') } }, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, ws: false } })

function cell(value) {
    return String(value).replaceAll('|', '\\|')
}

try {
    const { widgetRegistry } = await server.ssrLoadModule('/src/cdp/widget/registry.ts')
    const { formFieldCatalog, formFieldPattern } = await server.ssrLoadModule('/src/cdp/form/catalog.ts')
    const { demoCatalog, directoryCategories, canonicalPlaygroundRoute } = await server.ssrLoadModule('/src/cdp/pages/playground/catalog.ts')
    const { assertPageConfig } = await server.ssrLoadModule('/src/cdp/core/validate.ts')
    const { playgroundPage } = await server.ssrLoadModule('/src/cdp/pages/playground/fixtures.ts')
    const metadata = await server.ssrLoadModule('/src/cdp/pages/playground/scenario-evidence.ts')
    const { widgetShowcaseProofs, fieldShowcaseProofs } = await server.ssrLoadModule('/src/cdp/pages/playground/showcase-evidence.ts')
    const { widgetStates, fieldStates, stateDecisions } = await server.ssrLoadModule('/src/cdp/pages/playground/state-catalog.ts')
    const regressionEvidence = await verifyScenarioEvidence(metadata)
    const renderPage = (section, scenario) => playgroundPage(section, scenario)
    const inventory = renderInventory({ widgetRegistry, formFieldCatalog, directoryCategories, playgroundPage: renderPage, assertPageConfig, canonicalPlaygroundRoute })
    const out = [
        '# CDP Widget Catalog',
        '',
        'Generated from the Widget Registry and FormField catalog. Run `npm run cdp:docs` to regenerate.',
        '',
        'Rows use the common Cell renderer or its SwipeCell wrapper. CollapsePanel provides the one native header Cell for `readonly-collapse`. Navigation with accountAvatar uses a leading Avatar and a full ID in description. Supply a target for SPA navigation or omit it for read-only display. Other navigation rows require a target.',
        'All Cell and SwipeCell rows use native card CellGroups and the group title prop. Dividers separate adjacent visible rows. The last row in a Card has no internal bottom divider. An Avatar goes on the right when a Cell has an icon. `avatarPosition` otherwise defaults to `left`. Tags default to trailing placement and support inline placement. The original `tagPosition` spelling remains supported. Trailing status shows a dot and text. Inline status shows a dot with an accessible name. Avatar shows a native count Badge only for positive counts.',
        '',
        'Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Registry groups describe production metadata. The [Card Cell Refactor SPEC](WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md) defines composition and the home directory. The [Control-Centric Static Showcase SPEC](CDP-Playground-Control-Centric-Static-Showcase-SPEC.md) defines static examples and evidence requirements. [Playground coverage](playground-coverage.md) records developer-facing state and evidence decisions outside the production Registry.',
        '',
        '## Widgets',
        '',
        '| Kind | Pattern | Native composition | Value | Commit | Skeleton | Required | Optional |',
        '|---|---|---|---|---|---|---|---|',
        ...Object.entries(widgetRegistry).map(([kind, entry]) => '| ' + [
            kind, entry.pattern, entry.composition, entry.value, entry.commit, entry.skeleton,
            entry.required.join(', '), entry.optional.join(', '),
        ].map(cell).join(' | ') + ' |'),
        '',
        '## Form fields',
        '',
        'Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `group`, `dependsOn`, `disabled`, and `readonly`. Fields render in Cell and update the form draft. A Form submits the draft through its action.',
        'Text, number, and password editors use a single visible Cell title and expose the caption as the input’s accessible name. Switches and standalone checkboxes use the native rightIcon slot.',
        '',
        '| Kind | Pattern | FormItem composition | Value | Required | Optional |',
        '|---|---|---|---|---|---|',
        ...Object.entries(formFieldCatalog).map(([kind, [control, value, required = [], optional = []]]) => '| ' + [
            kind, formFieldPattern(kind), 'FormItem + ' + control, value, required.join(', '), optional.join(', '),
        ].map(cell).join(' | ') + ' |'),
        '',
        '## Choice and input behavior',
        '',
        'The [fourth product review SPEC](WeMatrix-CDP-Product-Review-Round-4-SPEC.md) allows Segmented in the page toolbar below Search and for mode switching in ColorPicker. The row and FormField kind is retired and rejected by configuration validation. Migrate former scalar inputs to RadioGroup and preserve option and draft value types.',
        'ActionSheet executes a command or applies a scalar immediately, with no selected mark. Use RadioGroup for a visible checked state and explicit confirmation. A Radio option may supply a hex `colorSwatch`. ColorPicker shares one draft across the full palette, numeric channels and HEX. Configure `enableAlpha`, `format` and supplemental `swatchColors`.',
        'Openers with no selectable options are disabled. Empty choice drafts prompt for selection and stale saved values prompt for reselection. Disabled saved values keep their labels.',
        'Editable password fields use the single-line Card track and default to masked with a keyboard-accessible 44px button and 24px eye unless `allowReveal: false` is configured. Validation waits for 300 ms after a change and flushes on blur or submit.',
        '',
        'Single media fields open a system chooser. Multiple media fields stage a local Upload queue. Form upload confirmation updates the draft.',
        'Use the shared form on a page or an expandable Sheet. The original `form-dialog` kind opens the Sheet. Generic write failures use Toast, field rejections remain attached to the field, and detailed business failures open Dialog.',
        '',
        '## Calendar initial values',
        '',
        'In both Widget and FormField, an empty string means no single date has been selected. A range with two empty string endpoints means no range has been selected. Confirmation commits only a valid canonical date or a complete ordered range. `switchMode` defaults to `month`; use `year-month` for year navigation or explicitly request `none` for the native scrolling panel.',
        '',
        '## Limits',
        '',
        '- Extra props and unregistered kinds are invalid. Widget configurations expose no slots, arbitrary components, renderer overrides, or native prop bags.',
        '- Disabled, pending, and cancel apply only to interactive operations. Empty fixtures are omitted for contracts that do not accept an empty value. Swipe states and keyboard equivalents apply to SwipeCell only.',
        '- Read-only kinds omit write and edit states. Validation states apply to configured text, numeric, upload, and Form validation. Group selectors demonstrate disabled options without replacing their native controls.',
        '- Confirmed editors commit one value. Form fields commit to a local draft, then Form submits the full draft. Cursor pagination defaults to scroll, with an explicit manual mode.',
        '- Picker scalar values use stable options. External links use HTTP(S). Raw passwords stay out of notes and logs. A secret becomes visible only after explicit reveal and clears when its row leaves the page.',
        '',
    ].join('\n')
    const sources = new Map()
    async function stateCoverage(scope, profiles, entries, groups, assertions, composition) {
        return renderStateCoverage({
            scope, profiles, entries, groups, assertions, composition, stateDecisions, sources,
            extraProofs: () => [],
            retiredFixture: (kind) => scope === 'Widget' && ['navigation', 'image-upload'].includes(kind),
            findScenario(id, kind) {
                const group = inventory.details.get(id)
                if (group?.kind === kind && group.scope === scope) return group
            },
        })
    }
    const widgets = await stateCoverage('Widget', widgetStates, widgetRegistry, demoCatalog.flatMap(({ families }) => families), widgetShowcaseProofs, (kind) => widgetRegistry[kind].composition)
    const fields = await stateCoverage('FormField', fieldStates, formFieldCatalog, [{ id: 'Form Fields', kinds: Object.keys(formFieldCatalog) }], fieldShowcaseProofs, (kind) => 'FormItem + ' + formFieldCatalog[kind][0])
    const interactive = renderCoverage([...widgets, ...fields])
    const foundations = [
        '## Shared foundation examples', '',
        'Shared Foundations contains Navbar and List. Theme, locale, focus, binding, layout and feedback are verified in their existing application or control contexts.', '',
        `${regressionEvidence.size} existing regression references cover shared and production behavior, including retired multi-control fixtures. Only assertions linked to a current detail group count toward its showcase evidence.`, '',
        ...Object.entries(metadata.sharedFoundationProofs).map(([scenario, title]) => `- \`${scenario}\` · [${title}](../../e2e/cdp-playground.spec.ts)`), '',
    ].join('\n')
    const outputs = {
        'docs/cdp/widget-catalog.md': out,
        'docs/cdp/playground-coverage.md': '# CDP Playground coverage\n\n' + inventory.markdown + '\n' + foundations + '\n' + interactive.markdown,
    }
    if (process.env.CDP_STATE_PLAN_PATH) {
        await writeFile(process.env.CDP_STATE_PLAN_PATH, JSON.stringify({ linked: interactive.linked, blocked: interactive.blocked }, null, 2) + '\n')
    }
    for (const [path, contents] of Object.entries(outputs)) {
        if (process.argv.includes('--check')) {
            if (await readFile(path, 'utf8') !== contents) throw new Error('Generated documentation differs: ' + path)
            console.log('Verified ' + path)
        } else {
            await writeFile(path, contents)
            console.log('Generated ' + path)
        }
    }
    if (process.argv.includes('--require-interactive') && interactive.blocked.length) {
        throw new Error(`CDP_INTERACTIVE_STATE_ACCEPTANCE_INCOMPLETE (${interactive.blocked.length} applicable states lack verified scenario evidence)`)
    }
} finally {
    await server.close()
}
