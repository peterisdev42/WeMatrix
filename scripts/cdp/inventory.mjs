const cell = (value) => String(value).replaceAll('|', '\\|')
const row = (...values) => '| ' + values.map(cell).join(' | ') + ' |'
const text = (value) => typeof value === 'function' ? value() : value

export function renderInventory({ widgetRegistry, formFieldCatalog, demoCatalog, playgroundPage, assertPageConfig }) {
    const groups = new Map()
    const categories = new Map()
    const widgets = Object.keys(widgetRegistry)
    const fields = Object.keys(formFieldCatalog)
    for (const { id, title, families } of demoCatalog) {
        const menu = playgroundPage('category', id)
        assertPageConfig(menu)
        const kinds = menu.blocks.flatMap((block) => block.widgets.map((widget) => widget.id))
        categories.set(id, { title, kinds })
        for (const kind of kinds) {
            if (!Object.hasOwn(widgetRegistry, kind) || groups.has(kind)) throw new Error(`Duplicate or unknown Widget ${kind}`)
            const family = families.find((family) => family.kinds.includes(kind))
            if (!family) throw new Error(`Missing legacy mapping for ${kind}`)
            groups.set(kind, { id, family: family.id })
        }
    }
    if (groups.size !== widgets.length) throw new Error('Incomplete Widget catalog')
    const fieldMenu = playgroundPage('fields')
    assertPageConfig(fieldMenu)
    const fieldLinks = fieldMenu.blocks.flatMap((block) => block.widgets.map((widget) => widget.id)).sort()
    if (JSON.stringify(fieldLinks) !== JSON.stringify(fields.toSorted())) throw new Error('Incomplete FormField catalog')

    const details = new Map()
    function inventory(scope, kinds, section, composition) {
        return kinds.map((kind) => {
            const config = playgroundPage(section, kind)
            assertPageConfig(config)
            if (!config.description || !config.blocks.length) throw new Error(`Missing showcase for ${scope}/${kind}`)
            const examples = config.blocks.map((block) => {
                if (!(block.kind === (scope === 'Widget' ? 'group' : 'form')) || !text(block.title)) throw new Error(`Missing native Group Title for ${scope}/${kind}/${block.id}`)
                const controls = block.widgets ?? block.form.fields
                if (!controls.length || controls.some((control) => control.kind !== kind)) throw new Error(`Invalid controls in ${scope}/${kind}/${block.id}`)
                const rowDescriptions = block.widgets?.map((widget) => text(widget.description)).filter(Boolean).join(' · ')
                const example = { id: block.id, fixture: block.widgets?.map((widget) => widget.id).join(', ') ?? block.form.id, title: text(block.title), interaction: rowDescriptions || text(block.description ?? config.description), reset: config.navbar.right ? text(config.navbar.right.label) : 'Reopen the page' }
                if (details.has(example.id)) throw new Error(`Duplicate group ID ${example.id}`)
                details.set(example.id, { ...example, kind, scope })
                return example.title
            })
            const category = scope === 'Widget' ? groups.get(kind).id : 'Form Fields'
            return row(scope, kind, category, composition(kind), `\`?section=${section}&control=${kind}\``, examples.join(' · '))
        })
    }
    const markdown = [
        '## Production inventory and static examples',
        '',
        `${widgets.length} Widgets and ${fields.length} FormFields. Every detail route is under \`/setting/debug/widgets\`.`,
        '',
        ...[...categories].map(([id, { title }]) => `- ${title} · \`?section=category&scenario=${id}\``),
        '- Form Fields · `?section=fields`',
        '- Shared Foundations · `?section=shared`',
        '',
        '| Scope | Kind | Category | Composition | Detail query | Group Titles in render order |',
        '|---|---|---|---|---|---|',
        ...inventory('Widget', widgets, 'control', (kind) => widgetRegistry[kind].composition),
        ...inventory('FormField', fields, 'field', (kind) => 'FormItem + ' + formFieldCatalog[kind][0]),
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
