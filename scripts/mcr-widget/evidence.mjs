import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { consumerIssues } from '../mcr/boundary.mjs'
import { acceptanceProjects } from '../mcr-ui/acceptance-targets.mjs'
import { playwrightCases } from '../mcr-ui/evidence.mjs'

export function digest(data) {
    return createHash('sha256').update(data).digest('hex')
}

export function freshJson(path, start) {
    if (!existsSync(path) || !statSync(path).size || statSync(path).mtimeMs < start) throw new Error(`Missing, empty or stale JSON: ${path}`)
    return JSON.parse(readFileSync(path, 'utf8'))
}

export function requireEvidence(condition, message) {
    if (!condition) throw new Error(message)
}

export function verifyRun(report, expected, path) {
    requireEvidence(report?.commit === expected.commit && report.before === report.after && report.before === expected.input, 'Child report fingerprint differs from the accepted work tree')
    requireEvidence(report.result === 'UI_INTEGRATION_PASS' && Object.keys(report.stages).length === 10, 'Original MCR UI gates did not all pass')
    for (const stage of Object.values(report.stages)) {
        requireEvidence(stage.status === 'PASS', 'Unexpected non-passing MCR UI gate')
        for (const command of stage.commands) {
            requireEvidence(command.exitCode === 0 && command.durationMs >= 0 && existsSync(resolve(path, command.name + '.log')), `Missing command result or raw log for ${command.name}`)
        }
    }
}

export function verifyCore(report, path) {
    requireEvidence(report?.result === 'PASS' && report.gates?.length === 14 && new Set(report.gates.map(({ id }) => id)).size === 14, 'Expected 14 original core gates')
    for (const gate of report.gates) requireEvidence(gate.status === 'PASS' && gate.exitCode === 0 && (gate.log ? existsSync(resolve(path, gate.log)) : ['test-evidence', 'file-integrity'].includes(gate.id)), `Missing or failed core check: ${gate.id}`)
    requireEvidence(report.mutationTests?.length === 20 && new Set(report.mutationTests.map(({ id }) => id)).size === 20, 'Expected 20 independent core mutation results')
    for (const result of report.mutationTests) {
        const control = ['MUT-06', 'MUT-11'].includes(result.id)
        requireEvidence(control ? result.expectation === 'PASS' && result.exitCode === 0 : ['FAIL', 'BLOCKED'].includes(result.expectation) && result.exitCode !== 0 && result.diagnostics?.length, `Missing core mutation evidence: ${result.id}`)
    }
}

const forbidden = /(?:mcr\/generated\/(?!pilot-sources\.json)|scripts\/mcr(?:-ui)?\/|node_modules\/typescript\/|node_modules\/matrix-js-sdk\/lib\/(?:matrix|client)\.js)/
const widgetForbidden = /^(?:src\/(?:mcr(?:-ui)?|matrix|stores|pages|router)\/|src\/widgets\/gallery\.ts$|.*node_modules\/matrix-js-sdk\/)/

export function verifyWidgetGraph(graph, root) {
    requireEvidence(Array.isArray(graph) && graph.length > 0, 'Missing production module graph')
    const modules = new Map(graph.map((module) => [module.id, module]))
    const sources = (file) => resolve(root, 'src', file)
    function reachable(start) {
        const visited = new Set()
        const remaining = [start]
        while (remaining.length) {
            const id = remaining.pop()
            if (visited.has(id)) continue
            visited.add(id)
            const module = modules.get(id)
            remaining.push(...(module?.importedIds ?? []), ...(module?.dynamicallyImportedIds ?? []))
        }
        return visited
    }
    const consumer = reachable(sources('components/mcr/McrSurface.vue'))
    for (const name of ['mcr-ui/widget-adapter.ts', 'mcr-ui/widget-codecs.ts', 'widgets/CellWidget.vue', 'widgets/CellWidgetEditor.vue']) {
        requireEvidence(consumer.has(sources(name)) && modules.get(sources(name))?.isIncluded, `Production McrSurface cannot reach ${name}`)
    }
    const widgetTree = new Set([...reachable(sources('widgets/CellWidget.vue')), ...reachable(sources('widgets/CellWidgetEditor.vue')), ...reachable(sources('widgets/SegmentedControl.vue')), ...reachable(sources('widgets/SwipeRow.vue'))])
    for (const id of widgetTree) requireEvidence(!widgetForbidden.test(relative(root, id)), `Forbidden reachable Widget dependency: ${id}`)
    for (const { id } of graph) requireEvidence(!forbidden.test(id), `Forbidden production module: ${id}`)
    return { modules: graph.length, widgetDependencies: [...widgetTree] }
}

export function verifyRenderer(path) {
    const surface = readFileSync(resolve(path, 'src/components/mcr/McrSurface.vue'), 'utf8')
    const composite = readFileSync(resolve(path, 'src/components/mcr/McrValueEditor.vue'), 'utf8')
    requireEvidence(/<CellWidget\s[^>]*:widget="projectWidget\(/.test(surface) && /<CellWidgetEditor\s/.test(surface) && /<CellWidget\s[^>]*:widget="child"/.test(composite), 'Production MCR fields must render through the Widget projection')
    for (const source of [surface, composite]) requireEvidence(!/<(?:t-(?!button\b)[\w-]+|SettingsRow|SettingsChoice|SettingsTextEditor)\b/.test(source), 'Found a parallel ordinary control in an MCR renderer')
    for (const file of ['widgets/CellWidget.vue', 'widgets/CellWidgetEditor.vue', 'mcr-ui/widget-adapter.ts', 'mcr-ui/widget-codecs.ts']) {
        const issues = consumerIssues(file, readFileSync(resolve(path, 'src', file), 'utf8'))
        requireEvidence(!issues.length, JSON.stringify(issues))
    }
}

function readAttachment(test, name) {
    const items = test.attempts[0]?.attachments.filter((attachment) => attachment.name === name)
    requireEvidence(items?.length === 1, `Expected exactly one ${name} attachment for ${test.title}`)
    const attachment = items[0]
    return JSON.parse(attachment.body ? Buffer.from(attachment.body, 'base64').toString('utf8') : readFileSync(attachment.path, 'utf8'))
}

export function verifyBrowser(report, audit, oracle) {
    const cases = playwrightCases(report)
    const operations = audit.operations.filter(({ deferred }) => !deferred)
    requireEvidence(audit.placements.length === 132 && audit.minimumIds.length === 32 && Object.keys(oracle).length === 33 && !audit.issues.length && audit.placements.every(({ pass }) => pass), 'Independent 33/132/32 requirement failed')
    const ledger = []
    for (const project of acceptanceProjects) {
        const wv = cases.filter((item) => item.project === project && item.title.startsWith('WV-'))
        requireEvidence(
            wv.every((item) => item.status === 'expected' && item.expectedStatus === 'passed' && item.attempts.length === 1 && item.attempts[0].status === 'passed'),
            `Failed or fabricated Widget browser result: ${project}`,
        )
        for (const title of ['WV-03 WV-10', 'WV-03 WV-11', 'WV-05 WV-09']) {
            requireEvidence(wv.filter((item) => item.title.startsWith(title + ' ')).length === 1, `Missing or duplicate required browser scenario: ${project} ${title}`)
        }
        for (const [index, surface] of ['room.create', 'room.detail', 'space.create', 'space.detail'].entries()) {
            const views = wv.filter((item) => item.title.startsWith(`WV-04 WV-06 ${surface} `))
            requireEvidence(views.length === 1, `Missing or duplicate Widget placement case: ${project} ${surface}`)
            const observed = readAttachment(views[0], 'widget-placements.json')
            const expected = Object.entries(oracle).map(([id, placements]) => ({ surface, id, placement: placements[index] }))
            requireEvidence(isDeepStrictEqual(observed, expected), `DOM placements differ from the independent oracle: ${project} ${surface}`)
            requireEvidence(
                views[0].attempts[0].attachments.some(({ name, path, body }) => name === 'surface' && (body?.length || (path && statSync(path).size))),
                'Missing representative browser screenshot',
            )
        }
        for (const { operationId } of operations) {
            const rows = wv.filter((item) => item.title.startsWith(`WV-08 ${operationId} `))
            requireEvidence(rows.length === 1, `Missing or duplicate operation case: ${project} ${operationId}`)
            const row = readAttachment(rows[0], 'widget-wire.json')
            requireEvidence(row.operationId === operationId && operationId === `${row.surfaceId}/${row.capabilityId}` && row.testId === 'WV-08' && row.interaction?.length && Object.hasOwn(row, 'input') && row.wireType && row.wireField && Object.hasOwn(row, 'observed') && isDeepStrictEqual(row.observed, row.expected) && row.subscription?.roomId && Number.isSafeInteger(row.subscription.revision), `Incomplete raw wire or readback: ${operationId}`)
            ledger.push({ project, ...row })
        }
    }
    return ledger
}
