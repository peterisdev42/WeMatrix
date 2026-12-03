import { ok as assert, strictEqual } from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

const sandbox = mkdtempSync(join(tmpdir(), 'wematrix-widget-inventory-'))
try {
    mkdirSync(join(sandbox, 'node_modules'))
    for (const name of readdirSync('node_modules')) {
        if (name === 'tdesign-mobile-vue') continue
        symlinkSync(resolve('node_modules', name), join(sandbox, 'node_modules', name))
    }
    cpSync('node_modules/tdesign-mobile-vue', join(sandbox, 'node_modules/tdesign-mobile-vue'), { recursive: true })
    mkdirSync(join(sandbox, 'scripts/widgets/baseline'), { recursive: true })
    for (const file of ['package-lock.json', 'scripts/widgets/baseline/tdesign-reviewed.json', 'scripts/widgets/mapping-policy.json']) {
        cpSync(file, join(sandbox, file))
    }
    const pkg = JSON.parse(readFileSync(join(sandbox, 'node_modules/tdesign-mobile-vue/package.json'), 'utf8'))
    const declaration = join(sandbox, 'node_modules/tdesign-mobile-vue', pkg.types ?? pkg.typings)
    const original = readFileSync(declaration, 'utf8')
    function check() {
        return spawnSync(process.execPath, [resolve('scripts/widgets/inventory.mjs'), 'check'], {
            cwd: sandbox,
            encoding: 'utf8',
            env: { ...process.env, WIDGET_EVIDENCE_DIR: '' },
            maxBuffer: 32 * 1024 * 1024,
        })
    }
    const clean = check()
    strictEqual(clean.status, 0, clean.stdout + clean.stderr)
    writeFileSync(declaration, original + '\nexport declare const UnreviewedWidget: { new(): { $props: { value: string } } };\n')
    const mutated = check()
    strictEqual(mutated.status, 1, mutated.stdout + mutated.stderr)
    const diff = JSON.parse(mutated.stdout)
    assert(diff.added.includes('UnreviewedWidget') && diff.pending.includes('UnreviewedWidget'))
    console.log(JSON.stringify({ baseline: clean.status, mutation: mutated.status, pending: diff.pending }))
} finally {
    rmSync(sandbox, { force: true, recursive: true })
}
