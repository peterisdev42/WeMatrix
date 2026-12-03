import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const sandbox = mkdtempSync(join(tmpdir(), 'wematrix-widget-registry-'))
try {
    mkdirSync(join(sandbox, 'src/widgets'), { recursive: true })
    cpSync('src/widgets/core', join(sandbox, 'src/widgets/core'), { recursive: true })
    mkdirSync(join(sandbox, 'scripts/widgets/baseline'), { recursive: true })
    cpSync('scripts/widgets/baseline/requirements.json', join(sandbox, 'scripts/widgets/baseline/requirements.json'))
    symlinkSync(resolve('node_modules'), join(sandbox, 'node_modules'))
    writeFileSync(join(sandbox, 'package.json'), '{ "type": "module" }')
    const path = join(sandbox, 'src/widgets/core/registry.ts')
    const source = readFileSync(path, 'utf8')
    function check() {
        return spawnSync(process.execPath, [resolve('node_modules/vitest/vitest.mjs'), 'run', 'src/widgets/core/widgets.spec.ts'], {
            cwd: sandbox,
            encoding: 'utf8',
            maxBuffer: 32 * 1024 * 1024,
        })
    }
    let result = check()
    assert.equal(result.status, 0, result.stdout + result.stderr)
    for (const [id, mutate, failure] of [
        ['delete-r1', (text) => text.replace(/^    switch: def\(.*\n/m, ''), 'includes precisely all canonical widgets'],
        ['delete-tuple', (text) => text.replace('[CD, CI, EI, CS, CP, SI]', '[CD, CI, EI, CS, CP]'), 'text: declared tuples'],
        ['allow-illegal-tuple', (text) => text.replace('[CD, CI, EI, CS, CP, SI]', '[CD, CI, EI, CS, CP, SI, CN]'), 'text: declared tuples'],
    ]) {
        const modified = mutate(source)
        assert.notEqual(modified, source, id + ' mutation was not applied')
        writeFileSync(path, modified)
        result = check()
        assert.equal(result.status, 1, result.stdout + result.stderr)
        assert.ok((result.stdout + result.stderr).includes(failure), result.stdout + result.stderr)
        console.log(JSON.stringify({ id, exitCode: result.status, assertion: failure }))
    }
} finally {
    rmSync(sandbox, { force: true, recursive: true })
}
