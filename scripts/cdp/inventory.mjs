const cell = (value) => String(value).replaceAll('|', '\\|')
const row = (...values) => '| ' + values.map(cell).join(' | ') + ' |'
const text = (value) => typeof value === 'function' ? value() : value

export function renderInventory({ widgetRegistry, formFieldCatalog, directoryCategories, playgroundPage, assertPageConfig }) {
    const groups = new Map()
    const categories = new Map()
    const workflows = new Map()
    const widgets = Object.keys(widgetRegistry)
    const fields = Object.keys(formFieldCatalog)
    const menu = playgroundPage('')
    assertPageConfig(menu)
    for (const { id, title } of directoryCategories) {
        const block = menu.blocks.find((block) => block.id === id)
        categories.set(id, title)
        for (const widget of block.widgets) {
            if (widget.target.query.section === 'workflow') {
                const id = widget.target.query.scenario
                if (!id || workflows.has(id)) throw new Error('Duplicate workflow ' + id)
                workflows.set(id, { group: block.id, title: text(widget.label) })
                continue
            }
            const kind = widget.id
            if (!Object.hasOwn(widgetRegistry, kind) || groups.has(kind) || widget.target.query.control !== kind) throw new Error('Duplicate, misrouted or unknown Widget ' + kind)
            groups.set(kind, id)
        }
    }
    if (groups.size !== widgets.length) throw new Error('Incomplete Widget catalog')
    const fieldLinks = menu.blocks.find((block) => block.id === 'fields').widgets.map((widget) => widget.target.query.control).sort()
    if (JSON.stringify(fieldLinks) !== JSON.stringify(fields.filter((kind) => kind !== 'segmented').toSorted())) throw new Error('Incomplete FormField catalog')

    const details = new Map()
    function inventory(scope, kinds, section, composition) {
        return kinds.map((kind) => {
            if (kind === 'segmented') {
                const note = scope === 'FormField' ? 'Legacy bookmark. Use a scalar selector for draft values.' : 'Member status · device and guest results'
                return row(scope, kind, scope === 'Widget' ? groups.get(kind) : 'Compatibility', composition(kind), '`?section=control&control=segmented`', note)
            }
            const config = playgroundPage(section, kind)
            assertPageConfig(config)
            if (!config.description || !config.blocks.length) throw new Error(`Missing showcase for ${scope}/${kind}`)
            const examples = config.blocks.map((block) => {
                if (!(block.kind === (scope === 'Widget' ? 'group' : 'form')) || !text(block.title)) throw new Error(`Missing native Group Title for ${scope}/${kind}/${block.id}`)
                const controls = block.widgets ?? block.form.fields
                if (!controls.length || controls.some((control) => control.kind !== kind)) throw new Error(`Invalid controls in ${scope}/${kind}/${block.id}`)
                const rowDescriptions = block.widgets?.map((widget) => text(widget.description)).filter(Boolean).join(' · ')
                const example = { id: block.id, fixture: block.widgets?.map((widget) => widget.id).join(', ') ?? block.form.id, title: text(block.title), interaction: rowDescriptions || text(block.description ?? config.description), reset: config.navbar.right ? text(config.navbar.right.kind === 'icon' ? config.navbar.right.ariaLabel : config.navbar.right.label) : 'Reopen the page' }
                if (details.has(example.id)) throw new Error(`Duplicate group ID ${example.id}`)
                details.set(example.id, { ...example, kind, scope })
                return example.title
            })
            const category = scope === 'Widget' ? groups.get(kind) : 'Form Fields'
            return row(scope, kind, category, composition(kind), `\`?section=${section}&control=${kind}\``, examples.join(' · '))
        })
    }
    const markdown = [
        '## Production inventory and static examples',
        '',
        `${widgets.length} Widgets and ${fields.length} FormFields. Every detail route is under \`/setting/debug/widgets\`.`,
        '',
        'Directory sections expand in place on the Playground home page.',
        '',
        ...[...categories.values()].map((title) => '- ' + title),
        '- Form Fields',
        '- Shared Foundations',
        '',
        '| Scope | Kind | Category | Composition | Detail query | Group Titles in render order |',
        '|---|---|---|---|---|---|',
        ...inventory('Widget', widgets, 'control', (kind) => widgetRegistry[kind].composition),
        ...inventory('FormField', fields, 'field', (kind) => 'FormItem + ' + formFieldCatalog[kind][0]),
        '',
        '## Playground workflows',
        '',
        '| Workflow | Directory group | Detail query |',
        '|---|---|---|',
        ...[...workflows].map(([id, { group, title }]) => row(title, group, `\`?section=workflow&scenario=${id}\``)),
        '',
        '## Fixture inventory',
        '',
        '| Group | Title | Fixture IDs | Interaction or behavior | Reset |',
        '|---|---|---|---|---|',
        ...[...details.values()].map(({ id, title, fixture, interaction, reset }) => row(id, title, fixture, interaction, reset)),
        '',
    ].join('\n')
    return { markdown, details }
}
