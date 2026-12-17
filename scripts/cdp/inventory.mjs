function ownership(groups, production, scope) {
    const owners = new Map()
    for (const { id, kinds } of groups) {
        for (const kind of kinds) {
            if (!Object.hasOwn(production, kind) || owners.has(kind)) throw new Error(`Invalid or duplicate ${scope} family for ${kind}`)
            owners.set(kind, id)
        }
    }
    for (const kind of Object.keys(production)) {
        if (!owners.has(kind)) throw new Error(`Missing ${scope} family for ${kind}`)
    }
    return owners
}

export function renderInventory({ widgetRegistry, formFieldCatalog, formFieldPattern, demoCatalog, formFieldGroups, getFamilyDemos, playgroundPage, evidence, demoFixtureId }) {
    const categories = demoCatalog.flatMap(({ families }) => families)
    const widgetOwners = ownership(categories, widgetRegistry, 'Widget')
    const fieldOwners = ownership(formFieldGroups, formFieldCatalog, 'FormField')
    const kindsByDemo = new Map()
    const scenariosByFamily = new Map()
    const scenarioDetails = new Map()
    const context = {
        message: (text) => () => text,
        translate: (text) => text,
        actions: {},
        lifetime: new AbortController().signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'https://example.com', read: () => '' },
    }
    for (const { id } of categories) {
        if (scenariosByFamily.has(id)) throw new Error(`Duplicate Widget family ${id}`)
        const scenarios = getFamilyDemos(id, context)
        scenariosByFamily.set(id, scenarios)
        for (const scenario of scenarios) {
            const demoId = `${id}/${scenario.id}`
            if (!evidence.has(demoId)) throw new Error(`Missing assertion ID for ${demoId}`)
            if (kindsByDemo.has(demoId)) throw new Error(`Duplicate demo ${demoId}`)
            if (!scenario.purpose() || !scenario.expected() || !scenario.widgets.length) throw new Error(`Incomplete demo ${demoId}`)
            const kinds = new Set()
            for (const { kind } of scenario.widgets) {
                if (!Object.hasOwn(widgetRegistry, kind)) throw new Error(`Unknown Widget ${kind} in ${demoId}`)
                if (widgetOwners.get(kind) === id) kinds.add(kind)
            }
            for (const kind of scenario.appliesTo ?? []) {
                if (widgetOwners.get(kind) !== id) throw new Error(`Invalid Widget target ${kind} in ${demoId}`)
                kinds.add(kind)
            }
            if (!kinds.size) throw new Error(`Demo has no primary Widget: ${demoId}`)
            kindsByDemo.set(demoId, kinds)
            scenarioDetails.set(demoId, {
                id: demoId, kinds,
                fixture: scenario.widgets.map(({ id }) => id).join(', '),
                interaction: scenario.expected(),
                reset: 'Reset example',
            })
        }
    }

    const formDemos = new Map()
    for (const { id, kinds } of formFieldGroups) {
        if (!evidence.has(`form/${id}`)) throw new Error(`Missing assertion ID for FormField group ${id}`)
        const page = playgroundPage('form', id, () => {}, { value: 0 }, { value: 'en' }, { read: () => 'light' })
        const actual = page.blocks.filter(({ kind }) => kind === 'form').flatMap(({ form }) => form.fields.map(({ kind }) => kind))
        for (const kind of kinds) {
            if (!actual.includes(kind)) throw new Error(`Missing Form-bound demo for ${kind}`)
            formDemos.set(kind, `form/${id}`)
        }
    }

    const patterns = new Set()
    const widgets = Object.entries(widgetRegistry).map(([kind, entry]) => {
        const family = widgetOwners.get(kind)
        const demos = [...kindsByDemo].filter(([, kinds]) => kinds.has(kind)).map(([id]) => id)
        if (!entry.renderer || !entry.pattern || !entry.composition || !demos.length) throw new Error(`Missing Widget composition, renderer or demo: ${kind}`)
        patterns.add(entry.pattern)
        return `| Widget | ${kind} | ${family} | ${entry.pattern} | ${entry.renderer} | ${demos.join(', ')} | ${demoFixtureId(kind)} |`
    })
    const fields = Object.keys(formFieldCatalog).map((kind) => {
        const pattern = formFieldPattern(kind)
        if (!pattern || !formDemos.has(kind)) throw new Error(`Missing FormField composition or demo: ${kind}`)
        patterns.add(pattern)
        return `| FormField | ${kind} | ${fieldOwners.get(kind)} | ${pattern} | FormItem | ${formDemos.get(kind)} | ${kind} |`
    })

    const markdown = [
        '## Production inventory and visible scenarios',
        '',
        `${widgets.length} Widgets, ${fields.length} FormFields, ${categories.length} Widget families, ${formFieldGroups.length} FormField groups and ${patterns.size} composition patterns.`,
        '',
        'Rendered example IDs come from the Playground catalog. The evidence matrix below tracks observable assertions independently. A fixture or field ID identifies the production render target.',
        '',
        '| Scope | Kind | Family | Pattern | Production renderer | Visible examples | Fixture or field ID |',
        '|---|---|---|---|---|---|---|',
        ...widgets, ...fields,
        '',
        '| Demo | Dimension | Initial fixture IDs | Interaction or expected result | Reset | Test ID |',
        '|---|---|---|---|---|---|',
        ...[...scenariosByFamily].flatMap(([family, scenarios]) => scenarios.map((scenario, index) => {
            const dimension = scenario.phase ?? (index === 0 ? 'Basic' : scenario.trigger === 'static' ? 'Variant' : 'Interaction')
            const id = `${family}/${scenario.id}`
            const fixtures = scenario.widgets.map(({ id }) => id).join(', ')
            return `| ${id} | ${dimension} | ${fixtures} | ${scenario.expected().replaceAll('|', '\\|')} | Reset example | ${evidence.get(id)} |`
        })),
        ...formFieldGroups.map(({ id, kinds }) => `| form/${id} | Basic and interaction | ${kinds.join(', ')} | Edit the Form draft and submit through the Navbar | Leave and reopen | ${evidence.get(`form/${id}`)} |`),
        `| list/search | Basic, interaction and async | search-results | Type or clear a query, load another page and retry a rejected local request | Reset example | ${evidence.get('list/search')} |`,
        `| input/password-permission | Availability | cdp-password, cdp-password-empty | Toggle permitted reveal and verify the eye is absent when prohibited | Close Dialog or Reset example | ${evidence.get('input/password-permission')} |`,
        '',
        'Search is a page primitive and uses the native List query, cursor and retry runtime.',
        '',
        'Planned items without their own kind include generic Badge, standalone Radio, Sheet, upload list, media preview and retry action. Native Badge, Radio, Sheet, previews and retry are used within the compositions that require them.',
        '',
    ].join('\n')
    return { markdown, scenarioDetails }
}
