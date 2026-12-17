import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { renderCoverage, renderInteractiveCoverage } from './playground-coverage.mjs'

const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, ws: false } })

function cell(value) {
    return String(value).replaceAll('|', '\\|')
}

try {
    const { widgetRegistry } = await server.ssrLoadModule('/src/cdp/widget/registry.ts')
    const { formFieldCatalog } = await server.ssrLoadModule('/src/cdp/form/catalog.ts')
    const out = [
        '# CDP Widget Catalog',
        '',
        'Generated from the Widget Registry and FormField catalog. Run `npm run cdp:docs` to regenerate.',
        '',
        'Rows use the common Cell renderer or its SwipeCell wrapper. CollapsePanel provides the one native header Cell for `readonly-collapse`. Home account navigation alone can retain its Avatar.',
        'All Cell and SwipeCell rows use native card CellGroups and the group title prop. An Avatar goes on the right when a Cell has an icon. `avatarPosition` otherwise defaults to `left`. `tagPosition` defaults to `right`, and both Tag placements support wrapping multiple values.',
        '',
        'Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Registry groups describe production metadata. The [Playground refinement SPEC](CDP-Playground-Refinement-SPEC.md) defines demo families, shared theme and Skeleton examples, and independent state coverage. The listed fixture IDs identify reusable Registry fixtures.',
        '',
        '## Widgets',
        '',
        '| Kind | Native composition | Value | Commit | Skeleton | Required | Optional | States | Fixture ID |',
        '|---|---|---|---|---|---|---|---|---|',
        ...Object.entries(widgetRegistry).map(([kind, entry]) => '| ' + [
            kind, entry.composition, entry.value, entry.commit, entry.skeleton,
            entry.required.join(', '), entry.optional.join(', '), entry.states.join(', '), entry.testId,
        ].map(cell).join(' | ') + ' |'),
        '',
        '## Form fields',
        '',
        'Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `disabled`, and `readonly`. Selectors only update the form draft.',
        '',
        '| Kind | FormItem composition | Value | Required | Optional |',
        '|---|---|---|---|---|',
        ...Object.entries(formFieldCatalog).map(([kind, [control, value, required = [], optional = []]]) => '| ' + [
            kind, 'FormItem + ' + control, value, required.join(', '), optional.join(', '),
        ].map(cell).join(' | ') + ' |'),
        '',
        '## Calendar initial values',
        '',
        'In both Widget and FormField, an empty string means no single date has been selected. A range with two empty string endpoints means no range has been selected. Confirmation commits only a valid canonical date or a complete ordered range.',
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
    const { specPlaygroundFamilies, specPlaygroundFieldGroups, specPlaygroundSharedPages } = await server.ssrLoadModule('/src/cdp/__tests__/playground-oracle.ts')
    const { widgetStateCases } = await server.ssrLoadModule('/src/cdp/__tests__/state-oracle.ts')
    const { specFields } = await server.ssrLoadModule('/src/cdp/__tests__/spec-oracle.ts')
    const { interactiveWidgetOracle, interactiveFieldOracle } = await server.ssrLoadModule('/src/cdp/__tests__/interactive-state-oracle.ts')
    const { familyStateDemos } = await server.ssrLoadModule('/src/cdp/pages/playground/state-catalog.ts')
    const interactive = renderInteractiveCoverage({
        families: specPlaygroundFamilies,
        fieldGroups: specPlaygroundFieldGroups,
        widgetStates: interactiveWidgetOracle,
        fieldStates: interactiveFieldOracle,
        registry: widgetRegistry,
        demoDefinitions: familyStateDemos,
    })
    const outputs = {
        'docs/cdp/widget-catalog.md': out,
        'docs/cdp/playground-coverage.md': renderCoverage({
            families: specPlaygroundFamilies,
            fieldGroups: specPlaygroundFieldGroups,
            sharedPages: specPlaygroundSharedPages,
            widgetStates: widgetStateCases,
            fields: specFields,
        }) + '\n' + interactive.markdown,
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
    if (process.argv.includes('--require-interactive') && (interactive.missingDemoReferences || interactive.missingAssertionReferences)) {
        throw new Error(`CDP_INTERACTIVE_STATE_ACCEPTANCE_INCOMPLETE (${interactive.missingDemoReferences} missing demo references, ${interactive.missingAssertionReferences} missing assertion references)`)
    }
} finally {
    await server.close()
}
