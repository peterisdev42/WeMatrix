import { resolve } from 'node:path'

export const requiredIds = Object.entries({ AD: 12, CR: 10, DT: 12, UX: 10, MU: 12 }).flatMap(([type, count]) =>
    Array.from({ length: count }, (_, index) => `${type}-${String(index + 1).padStart(2, '0')}`))
export const criticalFiles = [
    'src/mcr-ui/adapter.ts',
    'src/mcr-ui/model.ts',
    'src/mcr-ui/bindings.ts',
    'src/matrix/mcr-state.ts',
    'src/matrix/mcr-execution.ts',
    'src/matrix/mcr-transaction.ts',
    'src/components/mcr/McrSurface.vue',
    'src/mcr-ui/ia/surface-controller.ts',
    'src/components/mcr/McrValueEditor.vue',
    'src/components/SettingsDialog.vue',
]
export const thresholds = { lines: 90, statements: 90, functions: 90, branches: 85 }

export function vitestCases(report) {
    if (!report || !Array.isArray(report.testResults)) return []
    return report.testResults.flatMap((suite) => (suite.assertionResults ?? []).map((item) => ({
        title: item.fullName, file: suite.name, status: item.status, duration: item.duration,
    })))
}

export function playwrightCases(report) {
    function visit(suites = []) {
        return suites.flatMap((suite) => [
            ...(suite.specs ?? []).flatMap((spec) => (spec.tests ?? []).map((test) => ({
                title: spec.title, file: spec.file, project: test.projectName, expectedStatus: test.expectedStatus, status: test.status,
                attempts: (test.results ?? []).map((result) => ({ status: result.status, duration: result.duration, attachments: result.attachments ?? [], errors: result.errors ?? [] })),
            }))),
            ...visit(suite.suites),
        ])
    }
    return visit(report?.suites)
}

export function checkBrowser(report, projects, { regression = false, listed = [] } = {}) {
    const cases = playwrightCases(report)
    const errors = []
    if (!cases.length || report?.errors?.length) errors.push('Playwright JSON has no valid executed suite, or reports a top-level error')
    const identities = new Set()
    for (const item of cases) {
        const identity = JSON.stringify([item.project, item.file, item.title])
        if (identities.has(identity)) errors.push(`Duplicate browser assertion ${identity}`)
        identities.add(identity)
        const explicitBaselineSkip = regression && item.project !== 'chromium' && item.file?.endsWith('vue.spec.ts') && item.title === 'captures images and audio and joins a MatrixRTC call with local devices' &&
            item.attempts.length === 1 && item.attempts[0].status === 'skipped' && item.expectedStatus === 'skipped'
        if (!explicitBaselineSkip && (item.status !== 'expected' || item.expectedStatus !== 'passed' || item.attempts.length !== 1 || item.attempts[0].status !== 'passed')) {
            errors.push(`Browser case did not pass ${identity}`)
        }
    }
    if (!listed.length) errors.push('Playwright discovery did not supply expected test cases')
    for (const item of listed) {
        const identity = JSON.stringify([item.project, item.file, item.title])
        if (!identities.has(identity)) errors.push(`Missing discovered browser assertion ${identity}`)
    }
    for (const project of projects) if (!cases.some((item) => item.project === project && item.attempts[0]?.status === 'passed')) errors.push(`No passed browser case for ${project}`)
    if (!regression) {
        const titles = new Set(cases.map((item) => item.title))
        for (const project of projects) for (const title of titles) if (!cases.some((item) => item.project === project && item.title === title)) errors.push(`Missing ${project} parameter ${title}`)
    }
    if (regression && cases.length < 252) errors.push(`Regression count below baseline 252 (${cases.length})`)
    return { cases, errors }
}

const counts = (values) => ({ total: values.length, covered: values.filter((count) => count > 0).length })
function summarize(raw) {
    const lines = new Map()
    for (const [id, value] of Object.entries(raw.s ?? {})) {
        const line = raw.statementMap?.[id]?.start?.line
        if (line) lines.set(line, Math.max(lines.get(line) ?? 0, value))
    }
    return { statements: counts(Object.values(raw.s ?? {})), functions: counts(Object.values(raw.f ?? {})), branches: counts(Object.values(raw.b ?? {}).flat()), lines: counts([...lines.values()]) }
}

export function checkCoverage(raw, summary, workspace) {
    const errors = []
    const files = {}
    for (const file of criticalFiles) {
        const path = resolve(workspace, file)
        const item = raw?.[path]
        if (!item || !summary?.[path]) {
            errors.push(`Missing raw and/or summary V8 report for ${file}`)
            continue
        }
        const measured = summarize(item)
        files[file] = measured
        for (const [key, threshold] of Object.entries(thresholds)) {
            const { total, covered } = measured[key]
            if (!total || summary[path][key]?.total !== total || summary[path][key]?.covered !== covered) errors.push(`Unverifiable ${key} coverage for ${file}`)
            else if (covered / total * 100 < threshold) errors.push(`${file} ${key} ${(covered / total * 100).toFixed(2)}% is below ${threshold}%`)
        }
    }
    for (const [key, threshold] of Object.entries(thresholds)) {
        const total = Object.values(files).reduce((sum, file) => sum + file[key].total, 0)
        const covered = Object.values(files).reduce((sum, file) => sum + file[key].covered, 0)
        if (!total || total !== summary?.total?.[key]?.total || covered !== summary?.total?.[key]?.covered) errors.push(`Unverifiable aggregate ${key} coverage`)
        else if (covered / total * 100 < threshold) errors.push(`Aggregate ${key} below ${threshold}%`)
    }
    return { files, errors }
}

export function checkTestIds(unit, browser, gateCases) {
    const errors = []
    const passed = new Set()
    const all = [...unit.filter(({ status }) => status === 'passed'), ...browser.filter(({ status }) => status === 'expected'), ...gateCases]
    for (const item of all) for (const id of item.title?.matchAll(/\b(?:AD|CR|DT|UX|MU)-\d{2}\b/g) ?? []) passed.add(id[0])
    for (const id of requiredIds) if (!passed.has(id)) errors.push(`Missing verified mandatory scenario ${id}`)
    for (const item of unit) if (item.status !== 'passed') errors.push(`Vitest case did not pass: ${item.title}`)
    return { passed: [...passed].sort(), errors }
}
