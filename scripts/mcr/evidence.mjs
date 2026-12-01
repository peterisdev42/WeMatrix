import { join } from 'node:path'

export const coverageThresholds = { lines: 90, statements: 90, functions: 90, branches: 85 }
export const coverageFiles = ['src/mcr/core/registry.ts', 'src/mcr/core/runtime.ts', 'scripts/mcr/diff.mjs', 'scripts/mcr/audit.mjs']

export const requiredTestIds = Object.entries({ EX: 12, RG: 14, RT: 14, MUT: 14 }).flatMap(([prefix, count]) =>
    Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`),
)

export const independentTestIds = ['IA-01', 'IA-02', 'IA-03', 'IA-04', 'IA-05', 'IA-06', 'IA-07', 'IA-08']

const mutationVariants = {
    'MUT-07': ['allow-reason', 'deny-reason', 'conflict', 'i18n'],
    'MUT-09': ['spawn-exception', 'timeout', 'missing-sdk'],
    'MUT-12': ['wildcard', 'scope'],
}
const mutationsRequired = requiredTestIds.filter((id) => id.startsWith('MUT-')).flatMap((id) => mutationVariants[id]?.map((name) => `${id}/${name}`) ?? id)
const outcome = (id) => id === 'MUT-06' || id === 'MUT-11' ? 'PASS' : id === 'MUT-09/missing-sdk' ? 'BLOCKED' : 'FAIL'

export function testResults(report) {
    if (!Array.isArray(report?.testResults) || !report.testResults.length) return null
    if (report.testResults.some((file) => !Array.isArray(file?.assertionResults))) return null
    const assertions = report.testResults.flatMap((file) => file.assertionResults)
    if (!assertions.length || assertions.some((test) => typeof test?.fullName !== 'string' || !['passed', 'failed', 'pending', 'todo', 'skipped'].includes(test.status))) return null
    const passed = assertions.filter(({ status }) => status === 'passed').length
    const failed = assertions.filter(({ status }) => status === 'failed').length
    const skipped = assertions.length - passed - failed
    if (report.success !== true || report.numTotalTests !== assertions.length || report.numPassedTests !== passed || report.numFailedTests !== failed || report.numPendingTests + report.numTodoTests !== skipped) return null
    const evidence = assertions.flatMap((test) => (test.fullName.match(/\b(?:EX|RG|RT|MUT|IA)-\d\d\b/g) ?? []).map((id) => ({ id, name: test.fullName, status: test.status })))
    return { passed, failed, skipped, evidence }
}

export function verifyTestEvidence({ tests, applicationTests, coverage, mutationTests, verification = [], workspace }) {
    const issues = []
    const add = (code, id, detail) => issues.push({ code, id, detail })
    for (const [id, report] of [['mcr', tests], ['application', applicationTests]]) {
        if (!report || report.skipped || report.failed) add('TEST_RESULTS', id, 'Missing or inconsistent test report, failed or skipped tests')
    }
    const hasTest = (id) => tests?.evidence.some((test) => test.id === id && test.status === 'passed')
    for (const id of [...requiredTestIds, ...independentTestIds]) if (!hasTest(id)) add('MISSING_TEST_EVIDENCE', id, 'Required passing assertion absent')
    for (const entry of verification) {
        if (entry.verification === 'passed' && entry.testIds.some((id) => !hasTest(id))) add('CAPABILITY_TEST_EVIDENCE', entry.id, 'Passing capability verification evidence is missing')
    }
    const rows = coverageFiles.map((file) => coverage?.[join(workspace, file)])
    for (const [key, threshold] of Object.entries(coverageThresholds)) {
        const metrics = [...rows, coverage?.total].map((row) => row?.[key])
        const valid = metrics.every((metric) => Number.isInteger(metric?.total) && metric.total >= 0 && Number.isInteger(metric.covered) && metric.covered >= 0 && metric.covered <= metric.total && Number.isFinite(metric.pct) && Math.abs(metric.pct - (metric.total ? 100 * metric.covered / metric.total : 100)) < 0.011)
        if (!valid) {
            add('COVERAGE_REPORT', key, 'Missing or inconsistent V8 coverage metric')
            continue
        }
        const total = metrics.pop()
        if (!total.total || ['total', 'covered'].some((field) => total[field] !== metrics.reduce((sum, metric) => sum + metric[field], 0))) {
            add('COVERAGE_REPORT', key, 'V8 totals do not match the required source files')
        } else if (100 * total.covered / total.total < threshold) {
            add('COVERAGE_THRESHOLD', key, `Coverage is below ${threshold}%`)
        }
    }
    for (const id of mutationsRequired) {
        const rows = mutationTests.filter((item) => item?.id === id)
        const expected = outcome(id)
        if (rows.length !== 1 || rows[0].expectation !== expected || rows[0].exitCode !== (expected === 'PASS' ? 0 : 1) || (id === 'MUT-10' && rows[0].recovered !== true)) {
            add('MUTATION_EVIDENCE', id, 'Missing or inconsistent mutation evidence')
        }
    }
    return issues
}
