import { readFileSync } from 'node:fs'

function read(file) {
    try {
        return JSON.parse(readFileSync(file, 'utf8'))
    } catch (error) {
        if (error.code === 'ENOENT') return undefined
        throw error
    }
}

function browserCases(suites = []) {
    return suites.flatMap((suite) => [
        ...(suite.specs ?? []).flatMap((spec) => spec.tests.map((test) => ({
            file: spec.file,
            title: spec.title,
            passed: test.status === 'expected' && test.results.at(-1)?.status === 'passed',
        }))),
        ...browserCases(suite.suites),
    ])
}

export function summarizeStateAssertions(directory) {
    const plan = read(directory + '/state-plan.json')
    if (!plan) return { status: 'BLOCKED', reason: 'Canonical state plan was not generated', passing: [], missing: [] }
    const component = read(directory + '/cdp-unit-run.json')
    const browser = read(directory + '/cdp-playground-e2e-run.json')
    const tests = [
        ...(component?.testResults ?? []).flatMap((suite) => suite.assertionResults.map((test) => ({ file: suite.name, title: test.title, passed: test.status === 'passed' }))),
        ...browserCases(browser?.suites),
    ]
    const passing = []
    const missing = plan.blocked.map(({ id, blocked }) => ({ id, reason: blocked }))
    for (const { id, kind, assertion } of plan.linked) {
        const title = assertion.parameter === '$kind' ? assertion.title.replace('$kind', "'" + kind + "'") : assertion.title.replace('%s', assertion.parameter ?? '%s')
        const cases = tests.filter((test) =>
            (test.file === assertion.file || test.file.endsWith('/' + assertion.file) || assertion.file.endsWith('/' + test.file)) && test.title === title,
        )
        if (cases.length === 1 && cases[0].passed) passing.push({ id, test: title, file: assertion.file })
        else missing.push({ id, test: title, reason: cases.length > 1 ? 'Ambiguous executed assertion' : cases.length ? 'Assertion did not pass' : 'Assertion was not recorded in this run' })
    }
    return { status: missing.length ? 'BLOCKED' : 'PASS', required: plan.linked.length + plan.blocked.length, passing, missing }
}
