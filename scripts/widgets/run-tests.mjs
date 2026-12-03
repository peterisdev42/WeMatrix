import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const directory = resolve(process.env.WIDGET_EVIDENCE_DIR ?? 'artifacts/widgets/unit')
mkdirSync(directory, { recursive: true })
const child = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.widgets.config.ts', '--coverage', '--reporter=default', '--reporter=json', '--outputFile=' + resolve(directory, 'unit-results.json')], { stdio: 'inherit', env: { ...process.env, WIDGET_EVIDENCE_DIR: directory } })
if (child.error) console.error(child.error.message)
process.exitCode = child.status ?? 1
