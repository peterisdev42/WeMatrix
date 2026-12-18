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
    const { demoCatalog } = await server.ssrLoadModule('/src/cdp/pages/playground/catalog.ts')
    const { formFieldGroups } = await server.ssrLoadModule('/src/cdp/pages/playground/forms.ts')
    const { getFamilyDemos } = await server.ssrLoadModule('/src/cdp/pages/playground/family-demos.ts')
    const { playgroundPage } = await server.ssrLoadModule('/src/cdp/pages/playground/fixtures.ts')
    const metadata = await server.ssrLoadModule('/src/cdp/pages/playground/scenario-evidence.ts')
    const { widgetFixtureId } = await server.ssrLoadModule('/src/cdp/pages/playground/widget-fixtures.ts')
    const { widgetStates, fieldStates, stateDecisions } = await server.ssrLoadModule('/src/cdp/pages/playground/state-catalog.ts')
    const evidence = await verifyScenarioEvidence(metadata)
    const inventory = renderInventory({ evidence, widgetRegistry, formFieldCatalog, formFieldPattern, demoCatalog, formFieldGroups, getFamilyDemos, playgroundPage, demoFixtureId: widgetFixtureId })
    const out = [
        '# CDP Widget Catalog',
        '',
        'Generated from the Widget Registry and FormField catalog. Run `npm run cdp:docs` to regenerate.',
        '',
        'Rows use the common Cell renderer or its SwipeCell wrapper. CollapsePanel provides the one native header Cell for `readonly-collapse`. Home account navigation alone can retain its Avatar.',
        'All Cell and SwipeCell rows use native card CellGroups and the group title prop. An Avatar goes on the right when a Cell has an icon. `avatarPosition` otherwise defaults to `left`. Tags default to trailing placement and support inline placement. The original `tagPosition` spelling remains supported. Status Badge uses trailing or inline placement, and Avatar supports an attached native Badge.',
        '',
        'Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Registry groups describe production metadata. The [unified SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) defines production composition. The [Control-Centric Static Showcase SPEC](CDP-Playground-Control-Centric-Static-Showcase-SPEC.md) defines direct per-control navigation and static Group Title examples. [Playground coverage](playground-coverage.md) records developer-facing state and evidence decisions outside the production Registry.',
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
        'Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `disabled`, and `readonly`. Fields render in Cell and update the form draft. A Form submits the draft through its action.',
        '',
        '| Kind | Pattern | FormItem composition | Value | Required | Optional |',
        '|---|---|---|---|---|---|',
        ...Object.entries(formFieldCatalog).map(([kind, [control, value, required = [], optional = []]]) => '| ' + [
            kind, formFieldPattern(kind), 'FormItem + ' + control, value, required.join(', '), optional.join(', '),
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
    const pages = new Map()
    function page(section, scenario) {
        const key = section + '/' + scenario
        if (!pages.has(key)) pages.set(key, playgroundPage(section, scenario, () => {}, { value: 0 }, { value: 'en' }, { read: () => 'light' }))
        return pages.get(key)
    }
    const sources = new Map()
    const findWidgetScenario = (id, kind) => {
        const staticScenario = inventory.scenarioDetails.get(id)
        if (staticScenario?.kinds.has(kind)) return staticScenario
        if (id === 'input/password-permission' && kind === 'password') return {
            id, fixture: 'cdp-password, cdp-password-empty', interaction: 'Reveal with Space and select disabled/readonly from Preview availability', reset: 'Cancel and Reset example',
        }
        const [family, block] = id.split('/')
        const rendered = page('family', family).blocks.find(({ id: candidate }) => candidate === block)
        const availability = block === 'state-availability'
        if (!rendered?.widgets || (!availability && block !== 'state-operations')) return
        const primary = page('family', family).blocks.some(({ widgets }) => widgets?.some((widget) => widget.id === widgetFixtureId(kind) && widget.kind === kind))
        if (!primary) return
        return {
            id,
            fixture: widgetFixtureId(kind) + ' · ' + rendered.widgets.map(({ id }) => id).join(', '),
            interaction: availability ? 'Choose the availability in the native ActionSheet, then attempt activation' : 'Hold the local operation, attempt the original control, then release or reject the active operation',
            reset: 'Reset example',
        }
    }
    const findFieldScenario = (id, kind) => {
        const [section, name] = id.split('/')
        if (section !== 'form' || !name) return
        const fields = page(section, name).blocks.flatMap((block) => block.kind === 'form' ? block.form.fields : []).filter((field) => field.kind === kind)
        if (!fields.length) return
        return {
            id, fixture: fields.map(({ name }) => name).join(', '),
            interaction: name === 'password-permission' ? 'Reveal via keyboard, change the draft, switch availability, then discard' : 'Operate the named native FormItem and use Save or cancel to exercise the draft',
            reset: 'Return to Field Catalog and reopen the group',
        }
    }
    const widgets = await renderStateCoverage({
        scope: 'Widget', profiles: widgetStates, entries: widgetRegistry, groups: demoCatalog.flatMap(({ families }) => families),
        composition: (kind) => widgetRegistry[kind].composition, assertions: metadata.widgetProofs, stateDecisions, sources,
        findScenario: findWidgetScenario, extraProofs: metadata.widgetAdditionalProofs,
    })
    const fields = await renderStateCoverage({
        scope: 'FormField', profiles: fieldStates, entries: formFieldCatalog, groups: formFieldGroups,
        composition: (kind) => 'FormItem + ' + formFieldCatalog[kind][0], assertions: metadata.fieldProofs, stateDecisions, sources,
        findScenario: findFieldScenario, extraProofs: metadata.fieldAdditionalProofs,
    })
    const interactive = renderCoverage([...widgets, ...fields])
    const foundations = [
        '## Shared foundation examples', '',
        'Theme, localized layout and Skeleton checks are shared examples. Their assertions do not count as per-kind state evidence.', '',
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
