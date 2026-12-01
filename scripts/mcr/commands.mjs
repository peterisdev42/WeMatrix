import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import ts from 'typescript'
import { reportRoot } from './accept.mjs'
import { audit } from './audit.mjs'
import { document, json, readJson, root } from './canonical.mjs'
import { verifyBoundary } from './boundary.mjs'
import { discovery, scope } from './config.mjs'
import { baselineFile } from './locations.mjs'
import { compareBaseline, reviewedBaseline } from './diff.mjs'
import { extract } from './discover.mjs'
import { generate } from './generate.mjs'
import { pilotRequirements, projectInput, validateSupplements } from './project.mjs'

function locked(workspace) {
    const file = join(workspace, 'package-lock.json')
    if (!existsSync(file)) throw Object.assign(new Error('Missing npm lockfile'), { code: 'LOCKFILE' })
    const lock = readJson(file)
    const version = lock.packages?.['node_modules/matrix-js-sdk']?.version
    if (!version) throw Object.assign(new Error('SDK is absent from npm lockfile'), { code: 'LOCKFILE' })
    return { lock, version }
}

function preflight(workspace, options) {
    const { lock } = locked(workspace)
    const [major, minor, patch] = process.versions.node.split('.').map(Number)
    if (!((major === 22 && minor >= 18) || (major === 24 && (minor > 12 || (minor === 12 && patch >= 0))) || major > 24)) {
        throw Object.assign(new Error(`Unsupported Node ${process.version}`), { code: 'NODE_VERSION' })
    }
    const npmVersion = execFileSync('npm', ['--version'], { encoding: 'utf8', timeout: 10_000 }).trim()
    if (!/^\d+\.\d+\.\d+/.test(npmVersion)) throw Object.assign(new Error('Cannot determine npm version'), { code: 'NPM_VERSION' })
    if (lock.packages?.['node_modules/typescript']?.version !== ts.version) {
        throw Object.assign(new Error('Installed TypeScript differs from lockfile'), { code: 'MISSING_TOOL' })
    }
    for (const tool of ['eslint', 'oxlint', 'prettier', 'vite', 'vitest', 'vue-tsc']) {
        if (!existsSync(join(root, 'node_modules', '.bin', tool))) {
            throw Object.assign(new Error(`Missing ${tool}`), { code: 'MISSING_TOOL' })
        }
    }
    const { metadata } = extract(options)
    return { sdkVersion: metadata.sdkVersion, typescriptVersion: ts.version, npmVersion, roots: metadata.requiredRoots, issues: [] }
}

const known = new Set(['generate', 'check', 'diff', 'audit', 'preflight', 'boundary', 'accept', 'report', 'review-baseline'])
const local = new Set(['accept', 'report', 'boundary'])
const command = process.argv[2]

async function main() {
    if (!known.has(command)) throw Object.assign(new Error(`Unknown command ${command ?? ''}`), { code: 'CLI_ARGUMENT' })
    const { values } = parseArgs({
        args: process.argv.slice(3),
        options: {
            workspace: { type: 'string' },
            settings: { type: 'string' },
            scope: { type: 'string' },
            generated: { type: 'string' },
            baseline: { type: 'string' },
            input: { type: 'string' },
            requirements: { type: 'string' },
            reason: { type: 'string' },
            strict: { type: 'boolean' },
            'expected-version': { type: 'string' },
        },
    })
    if ((local.has(command) && Object.keys(values).length) || (values.strict && command !== 'diff') || (values.reason && command !== 'review-baseline')) throw Object.assign(new Error(`Invalid options for ${command}`), { code: 'CLI_ARGUMENT' })
    if (command === 'report') {
        const report = readJson(join(reportRoot, 'acceptance.json'))
        console.log(document(report))
        return report.result === 'PASS' ? 0 : 1
    }
    if (command === 'boundary') return output({ issues: verifyBoundary() })
    const workspace = values.workspace ? resolve(values.workspace) : root
    const settings = values.settings ? readJson(values.settings) : discovery
    const pilotScope = values.scope ? readJson(values.scope) : scope
    const options = { workspace, settings, pilotScope, expectedVersion: values['expected-version'] ?? locked(workspace).version }
    if (command === 'preflight') return output(preflight(workspace, options))
    if (command === 'generate' || command === 'check') {
        const { inventory, issues } = await generate({ ...options, mode: command, generated: values.generated })
        return output({ sdkVersion: inventory.metadata.sdkVersion, sources: inventory.base.entries.length, issues })
    }
    const path = values.baseline ?? baselineFile
    const inventory = extract(options)
    const input = values.input ? { ...readJson(values.input), sources: inventory.base.entries } : projectInput(inventory)
    const requirements = values.requirements ? readJson(values.requirements) : pilotRequirements
    const assessment = audit(inventory, input, requirements, settings, pilotScope)
    if (!values.input) assessment.issues.push(...validateSupplements(input))
    if (command === 'audit') return output(assessment)
    if (command === 'diff') {
        const baseline = readJson(path)
        const result = compareBaseline(inventory, baseline, input, settings, pilotScope, requirements)
        if (values.strict) {
            result.issues.push(...assessment.issues)
            return output(result)
        }
        console.log(json(result))
        return 0
    }
    if (!values.reason?.trim()) throw Object.assign(new Error('Explicit --reason is required'), { code: 'REVIEW_REASON' })
    if (assessment.issues.length) return output(assessment)
    const prior = existsSync(path) ? compareBaseline(inventory, readJson(path), input, settings, pilotScope, requirements) : null
    writeFileSync(path, document(reviewedBaseline(inventory, input, values.reason.trim(), settings, pilotScope, requirements)))
    return output({ issues: [], review: values.reason, changes: prior?.changes ?? [], previousIssues: prior?.issues ?? [], globalPending: assessment.globalPending.length })
}

function output(result) {
    console.log(json(result))
    return result.issues.length ? 1 : 0
}

try {
    process.exitCode = await main()
} catch (error) {
    process.exitCode = output({ issues: [{ code: error.code ?? 'EXCEPTION', id: command ?? 'cli', detail: error.message }] })
}
