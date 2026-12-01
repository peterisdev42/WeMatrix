import { run } from 'node:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const tests = fileURLToPath(new URL('./tests/', import.meta.url))
export const mandatory = Array.from({ length: 55 }, (_, index) => `A${String(index + 1).padStart(2, '0')}`)

export const dynamic = mandatory.filter(id => !['A48', 'A50', 'A53', 'A54', 'A55'].includes(id))

export async function collect({ runtimeOnly = false, directory = tests } = {}) {
  const files = readdirSync(directory).filter(file => file.endsWith('.test.mjs') && (!runtimeOnly || file !== 'static.test.mjs')).sort().map(file => join(directory, file))
  const rows = new Map()
  const faults = new Set()
  let summary
  const stream = run({ files, timeout: 30_000, concurrency: 1 })
  for await (const event of stream) {
    const data = event.data
    if (event.type === 'test:summary' && !data.file) summary = data
    if (!['test:pass', 'test:fail'].includes(event.type)) continue
    const id = /^A\d\d(?= )/.exec(data.name)?.[0]
    if (!id) {
      if (event.type === 'test:fail') faults.add('A test file or lifecycle hook failed')
      continue
    }
    if (data.nesting !== 0 || !mandatory.includes(id) || rows.has(id)) {
      faults.add('Nested, unexpected or duplicate mandatory ID')
      continue
    }
    const failure = data.details?.error
    const peer = typeof failure?.cause?.message === 'string' && failure.cause.message.startsWith('BLOCKED_PEER:')
    rows.set(id, {
      id, name: data.name, source: 'scripts/cla/tests/' + data.file.split(/[\\/]/).at(-1),
      result: Object.hasOwn(data, 'skip') || Object.hasOwn(data, 'todo') ? 'FAIL'
        : event.type === 'test:pass' ? 'PASS' : peer ? 'BLOCKED' : 'FAIL',
      ...(data.details?.type === 'suite' ? { suite: true } : {}),
    })
  }
  const relevant = runtimeOnly ? dynamic : mandatory
  if (!summary || summary.counts.skipped || summary.counts.todo || summary.counts.cancelled ||
    summary.counts.tests !== rows.size || JSON.stringify([...rows.keys()].sort()) !== JSON.stringify(relevant)) {
    faults.add('Missing or inconsistent test result summary')
  }
  for (const id of relevant) {
    if (!rows.has(id)) rows.set(id, { id, result: 'FAIL', name: 'Missing mandatory test' })
  }
  return { rows: [...rows.values()].sort((a, b) => a.id.localeCompare(b.id)), faults: [...faults] }
}

export async function runTests({ emit } = {}) {
  const results = await collect()
  if (emit) console.log(JSON.stringify(results, null, 2))
  if (results.faults.length || results.rows.some(row => row.result !== 'PASS')) process.exitCode = 1
}
