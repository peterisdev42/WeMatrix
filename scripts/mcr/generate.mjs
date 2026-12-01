import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { document } from './canonical.mjs'
import { format, resolveConfig } from 'prettier'
import { extract } from './discover.mjs'

import { files, generatedDir } from './locations.mjs'
import { projectInput } from './project.mjs'

async function artifacts(inventory, project = false) {
    const { base, metadata, diagnostics } = inventory
    const entries = []
    if (project) {
        const input = projectInput(inventory)
        const byId = new Map(input.sources.map((entry) => [entry.id, entry]))
        const included = new Map()
        for (const id of Object.keys(input.dispositions)) {
            let entry = byId.get(id)
            while (entry && !included.has(entry.id)) {
                included.set(entry.id, entry)
                entry = byId.get(entry.parentId)
            }
        }
        for (const id of [...included.keys()].sort()) {
            const { shape: _shape, exportAliases: _aliases, ...entry } = included.get(id)
            entries.push(entry)
        }
    }
    const objects = [base, metadata, diagnostics, { schemaVersion: base.schemaVersion, entries }]
    return Promise.all(
        objects.map(async (object, index) => {
            const filepath = join(generatedDir, files[index])
            const options = await resolveConfig(filepath, { editorconfig: true })
            return format(document(object), { ...options, parser: 'json', filepath })
        }),
    )
}

export function writeArtifacts(path, contents) {
    mkdirSync(path, { recursive: true })
    files.forEach((file, index) => writeFileSync(join(path, file), contents[index]))
}

export async function generate({ mode, generated = generatedDir, ...options }) {
    const initial = extract(options)
    const project = generated === generatedDir
    const contents = await artifacts(initial, project)
    if (mode === 'generate') {
        writeArtifacts(generated, contents)
        return { inventory: initial, issues: [] }
    }
    const issues = []
    for (const [index, file] of files.entries()) {
        const path = join(generated, file)
        try {
            if (readFileSync(path, 'utf8') === contents[index]) continue
        } catch (error) {
            if (error.code !== 'ENOENT') throw error
        }
        issues.push({ code: 'STALE_GENERATED', id: file, detail: 'Run explicit mcr:generate and review the resulting diff' })
    }
    const temporary = mkdtempSync(join(tmpdir(), 'wematrix-mcr-generate-'))
    try {
        const first = join(temporary, 'first')
        const second = join(temporary, 'second')
        writeArtifacts(first, contents)
        writeArtifacts(second, await artifacts(extract(options), project))
        for (const file of files) {
            if (!readFileSync(join(first, file)).equals(readFileSync(join(second, file)))) {
                issues.push({ code: 'NONDETERMINISTIC_GENERATION', id: file, detail: 'Independent runs returned different bytes' })
            }
        }
    } finally {
        rmSync(temporary, { recursive: true, force: true })
    }
    return { inventory: initial, issues }
}
