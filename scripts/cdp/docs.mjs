import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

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
        'All Cell and SwipeCell rows use native card CellGroups and the group title prop. `avatarPosition` defaults to `left` and `tagPosition` defaults to `right`.',
        '',
        'Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Open `/setting/debug/widgets?section=widget&scenario=<kind>` for a native example. The default row uses the listed fixture ID. The Preview theme row switches the entire example between light and dark, and the final block demonstrates its Skeleton.',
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
        '## Limits',
        '',
        '- Extra props and unregistered kinds are invalid. Widget configurations expose no slots, arbitrary components, renderer overrides, or native prop bags.',
        '- Disabled, pending, and cancel apply only to interactive operations. Empty fixtures are omitted for contracts that do not accept an empty value. Swipe states and keyboard equivalents apply to SwipeCell only.',
        '- Read-only kinds omit write and edit states. Validation states apply to configured text, numeric, upload, and Form validation. Group selectors demonstrate disabled options without replacing their native controls.',
        '- Confirmed editors commit one value. Form fields commit to a local draft, then Form submits the full draft. Scroll events never trigger page requests.',
        '- Picker scalar values use stable options. External links use HTTP(S). Raw passwords stay out of notes and logs. A secret becomes visible only after explicit reveal and clears when its row leaves the page.',
        '',
    ].join('\n')
    const path = 'docs/cdp/widget-catalog.md'
    if (process.argv.includes('--check')) {
        if (await readFile(path, 'utf8') !== out) throw new Error('Catalog differs from the Registry')
        console.log('CDP catalog matches the Registry')
    } else {
        await writeFile(path, out)
        console.log('Generated ' + path)
    }
} finally {
    await server.close()
}
