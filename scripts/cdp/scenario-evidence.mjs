import { readFile } from 'node:fs/promises'

export async function verifyScenarioEvidence({ browserFile, actionsFile, editorsFile, scenarioBrowserCases, scenarioActionCases, scenarioEditorCases, scenarioActionTitle }) {
    const [browserSource, actionsSource, editorSource] = await Promise.all([browserFile, actionsFile, editorsFile].map((file) => readFile(file, 'utf8')))
    const evidence = new Map()
    for (const [demo, title] of Object.entries(scenarioBrowserCases)) {
        const start = browserSource.indexOf(`test('${title}',`)
        if (start < 0) throw new Error(`Missing Chromium test for ${demo}: ${title}`)
        const line = browserSource.slice(0, start).split('\n').length
        evidence.set(demo, `[${title}](../../${browserFile}#L${line})`)
    }
    const actionCase = scenarioActionTitle
    for (const [demo, kinds] of Object.entries(scenarioActionCases)) {
        if (!actionsSource.includes(actionCase) || kinds.some((kind) => !actionsSource.includes(`['${kind}',`))) throw new Error(`Missing runtime action test for ${demo}`)
        evidence.set(demo, `[${kinds.map((kind) => actionCase.replace('%s', kind)).join(' / ')}](../../${actionsFile})`)
    }
    for (const [demo, title] of scenarioEditorCases) {
        if (!editorSource.includes(title)) throw new Error(`Missing editor case for ${demo}: ${title}`)
        const related = evidence.get(demo)
        evidence.set(demo, [`[${title}](../../${editorsFile})`, related].filter(Boolean).join(' · '))
    }
    return evidence
}
