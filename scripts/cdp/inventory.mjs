const cell = (value) => String(value).replaceAll('|', '\\|')
const row = (...values) => '| ' + values.map(cell).join(' | ') + ' |'
const text = (value) => typeof value === 'function' ? value() : value

export function renderInventory({ widgetRegistry, formFieldCatalog, directoryCategories, playgroundPage, assertPageConfig, canonicalPlaygroundRoute }) {
    const groups = new Map()
    const categories = new Map()
    const workflows = new Map()
    const widgets = Object.keys(widgetRegistry)
    const fields = Object.keys(formFieldCatalog)
    const menu = playgroundPage('')
    assertPageConfig(menu)
    const destinations = new Map()
    for (const { id, title, kinds } of directoryCategories) {
        const block = menu.blocks.find((block) => block.id === id)
        categories.set(id, title)
        for (const kind of kinds) groups.set(kind, id)
        for (const widget of block.widgets) {
            const query = widget.target.query
            if (query.section === 'workflow') {
                const id = query.scenario
                if (!id || workflows.has(id)) throw new Error('Duplicate workflow ' + id)
                workflows.set(id, { group: block.id, title: text(widget.label) })
            }
            const key = new URLSearchParams(query).toString()
            if (destinations.has(key)) throw new Error('Duplicate canonical directory destination ' + key)
            destinations.set(key, { group: title, title: text(widget.label) })
        }
    }
    const shared = menu.blocks.find((block) => block.id === 'shared')
    for (const widget of shared.widgets) {
        const key = new URLSearchParams(widget.target.query).toString()
        if (destinations.has(key)) throw new Error('Duplicate canonical directory destination ' + key)
        destinations.set(key, { group: text(shared.title), title: text(widget.label) })
    }
    if (groups.size !== widgets.length) throw new Error('Incomplete Widget catalog')
    const formQuery = 'section=control-form&control=form-page'
    const sheetQuery = 'section=control-form&control=form-sheet'
    for (const [id, key] of [['form-page', formQuery], ['form-sheet', sheetQuery]]) {
        if (!destinations.has(key)) throw new Error('Missing canonical form ' + id)
        const config = playgroundPage('control-form', id)
        assertPageConfig(config)
        const kinds = [...new Set(config.blocks.flatMap((block) => block.form?.fields.map((field) => field.kind) ?? []))].sort()
        if (JSON.stringify(kinds) !== JSON.stringify([...fields].sort())) throw new Error('Incomplete FormField coverage in ' + id)
    }

    const details = new Map()
    function inventory(scope, kinds, section, composition) {
        return kinds.map((kind) => {
            const config = playgroundPage(section, kind)
            assertPageConfig(config)
            if (!config.blocks.length) throw new Error(`Missing showcase for ${scope}/${kind}`)
            const examples = config.blocks.map((block) => {
                if (block.kind === 'remote') return text(block.group?.title)
                if (block.id === 'reload-sample') return text(block.title)
                if (!(block.kind === (scope === 'Widget' ? 'group' : 'form')) || !text(block.title)) throw new Error(`Missing native Group Title for ${scope}/${kind}/${block.id}`)
                const controls = block.widgets ?? block.form.fields
                if (!controls.length) throw new Error(`Invalid controls in ${scope}/${kind}/${block.id}`)
                if (controls.some((control) => control.kind !== kind)) return text(block.title)
                const rowDescriptions = block.widgets?.map((widget) => text(widget.description)).filter(Boolean).join(' · ')
                const example = { id: block.id, fixture: block.widgets?.map((widget) => widget.id).join(', ') ?? block.form.id, title: text(block.title), interaction: rowDescriptions || text(block.description ?? config.description ?? block.title), reset: config.navbar.right ? text(config.navbar.right.kind === 'icon' ? config.navbar.right.ariaLabel : config.navbar.right.label) : 'Reopen the page' }
                if (details.has(example.id)) throw new Error(`Duplicate group ID ${example.id}`)
                details.set(example.id, { ...example, kind, scope })
                return example.title
            })
            const category = scope === 'Widget' ? groups.get(kind) : 'Forms'
            const canonical = canonicalPlaygroundRoute(section, kind)
            const canonicalQuery = `section=${canonical.section}&control=${canonical.scenario}`
            const destination = scope === 'FormField' ? `\`?${formQuery}\` · \`?${sheetQuery}\`` : `\`?${canonicalQuery}\``
            return row(scope, kind, category, composition(kind), destination, canonicalQuery === `section=${section}&control=${kind}` ? examples.join(' · ') : 'See canonical destination; previous fixtures remain in the historical inventory.')
        })
    }
    const reads = new Map()
    const listReads = []
    for (const [query] of destinations) {
        const params = new URLSearchParams(query)
        const section = params.get('section')
        if (section !== 'control' && section !== 'list') continue
        const config = section === 'list' ? playgroundPage('list', 'remote') : playgroundPage(section, params.get('control'))
        for (const block of config.blocks.filter(({ kind }) => kind === 'remote')) {
            const { template, ...layout } = block.skeleton.layout
            const layoutNote = Object.entries(layout).filter(([, value]) => value).map(([name, value]) => value === true ? name : name + '=' + value).join(', ')
            const destination = section === 'list' ? '?section=list&scenario=remote' : '?' + query
            const example = row(block.rowKind, template + (layoutNote ? ' · ' + layoutNote : ''), `\`${destination}\``, `\`${block.id}\``, '[Chromium initial read and loaded Card](../../e2e/cdp-reference/cdp-product-review-round-5.spec.ts)')
            if (section === 'list') listReads.push(example)
            else reads.set(block.rowKind, example)
        }
    }
    const markdown = [
        '## Production inventory and static examples',
        '',
        `${widgets.length} Widgets and ${fields.length} FormFields. Every detail route is under \`/setting/debug/widgets\`.`,
        '',
        'Directory sections expand in place on the Playground home page. The Segmented destination demonstrates the page toolbar. Former Segmented FormField bookmarks resolve there via replace.',
        '',
        ...[...categories.values()].map((title) => '- ' + title),
        '- Shared Foundations',
        '',
        '| Scope | Kind | Category | Composition | Detail query | Group Titles in render order |',
        '|---|---|---|---|---|---|',
        ...inventory('Widget', widgets, 'control', (kind) => widgetRegistry[kind].composition),
        ...inventory('FormField', fields, 'field', (kind) => 'FormItem + ' + formFieldCatalog[kind][0]),
        '',
        '## Canonical directory destinations',
        '',
        '| Destination | Directory group | Query |',
        '|---|---|---|',
        ...[...destinations].map(([query, { group, title }]) => row(title, group, `\`?${query}\``)),
        '',
        '## Skeleton placement and replay',
        '',
        'Each listed remote Card uses the shared initial-read Skeleton and then renders real widgets. Reloading sample data repeats that read within the page. Local Forms use submit Loading.',
        '',
        '| Row kind | Layout | Destination | Remote block | Evidence |',
        '|---|---|---|---|---|',
        ...widgets.map((kind) => reads.get(kind) ?? row(kind, widgetRegistry[kind].skeleton, 'N/A in this showcase', 'Local draft, local chooser, synchronous command, or local options. The production Skeleton mapping remains available.', '')),
        ...listReads,
        '',
        '## Playground workflows',
        '',
        '| Workflow | Directory group | Detail query |',
        '|---|---|---|',
        ...[...workflows].map(([id, { group, title }]) => row(title, group, `\`?section=workflow&scenario=${id}\``)),
        '',
        '## Fixture inventory',
        '',
        'Includes historical fixtures retained for regression. A linked assertion records a test to run. Review the product review reports for same-run outcomes.',
        '',
        '| Group | Title | Fixture IDs | Interaction or behavior | Reset |',
        '|---|---|---|---|---|',
        ...[...details.values()].map(({ id, title, fixture, interaction, reset }) => row(id, title, fixture, interaction, reset)),
        '',
    ].join('\n')
    return { markdown, details }
}
