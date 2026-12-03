import { readFileSync } from 'node:fs'
import { createPilotRegistry } from '../../src/mcr/index.ts'
import { verifyBoundary } from '../mcr/boundary.mjs'
import minimum from '../mcr/baseline/pilot-requirements.json' with { type: 'json' }
import matrix from './spec-matrix.json' with { type: 'json' }

const surfaces = ['room.create', 'room.detail', 'space.create', 'space.detail']
const expected = { A: 'advanced', E: 'advanced', H: 'hidden', R: 'visible', D: 'visible', V: 'visible' }

export function buildAudit(registry = createPilotRegistry(), oracle = matrix) {
    const issues = [...registry.validateRegistry()]
    const placements = []
    const operations = []
    const languages = ['zh-CN', 'en-US'].map((locale) => JSON.parse(readFileSync(new URL(`../../src/mcr/domains/${locale}.json`, import.meta.url))))
    const keys = new Set()
    if (Object.keys(oracle).length !== 33) issues.push({ id: 'oracle', code: 'MATRIX_SIZE' })
    for (const [index, id] of surfaces.entries()) {
        const surface = registry.getSurface(id)
        if (!surface || surface.entries.length !== 33) issues.push({ id, code: 'SURFACE_SIZE' })
        if (!surface) continue
        const context = { target: surface.target, mode: surface.mode, environment: 'mock', encryption: 'unknown', permissions: {}, serverFeatures: {}, roomFeatures: {}, ...(surface.mode === 'detail' ? { roomId: '!audit:matrix.example' } : {}) }
        for (const [capabilityId, columns] of Object.entries(oracle)) {
            const slot = columns[index]
            const matches = surface.entries.filter((entry) => entry.capabilityId === capabilityId)
            const result = registry.evaluateCapability(capabilityId, context, id)
            const descriptor = result.descriptor
            const operation = descriptor?.operationContractId && registry.getOperation(descriptor.operationContractId)
            const contract = descriptor && registry.getValue(descriptor.valueContractId)
            const pass = matches.length === 1 && expected[slot] === result.presentation &&
                (slot !== 'R' || result.mode === 'readonly') &&
                (!['D', 'E'].includes(slot) || operation?.implementation === 'unimplemented')
            if (!pass) issues.push({ id, capabilityId, code: 'MATRIX_PLACEMENT' })
            placements.push({ surfaceId: id, capabilityId, slot, presentation: result.presentation, mode: result.mode, descriptorId: descriptor?.id, testId: 'AD-01', pass })
            if (result.presentation === 'hidden') continue
            if (!descriptor || !contract) {
                issues.push({ id, capabilityId, code: 'BINDING_MISSING' })
                continue
            }
            for (const key of [descriptor.labelKey, descriptor.descriptionKey, ...descriptor.options.map((option) => option.labelKey)].filter(Boolean)) keys.add(key)
            if (operation) operations.push({ surfaceId: id, capabilityId, operationId: operation.id, shape: contract.shape.kind, phase: operation.phase, scope: operation.scope, deferred: operation.implementation === 'unimplemented' })
        }
    }
    const translations = [...keys].sort().map((key) => ({ key, zhCN: languages[0][key], enUS: languages[1][key] }))
    for (const key of translations) if (!key.zhCN || !key.enUS) issues.push({ id: key.key, code: 'TRANSLATION_MISSING' })
    const minimumIds = Object.keys(minimum.requirements)
    if (minimumIds.length !== 32 || minimumIds.some((id) => !registry.getCapability(id) || !Object.hasOwn(oracle, id))) issues.push({ id: 'minimum', code: 'MISSING_BASELINE_CAPABILITY' })
    if (registry.policy('room.rawStateEditor') !== 'excluded') issues.push({ id: 'room.rawStateEditor', code: 'RAW_STATE_POLICY' })
    return { placements, operations, translations, minimumIds, issues }
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
    const result = buildAudit()
    result.issues.push(...verifyBoundary())
    console.log(JSON.stringify(result, null, 2))
    if (result.issues.length) process.exitCode = 1
}
