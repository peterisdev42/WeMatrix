import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

export function worktreePaths(workspace) {
    const listing = execFileSync('git', ['ls-files', '-coz', '--exclude-standard'], { cwd: workspace, encoding: 'utf8' })
    return [...new Set(listing.split('\0').filter((path) => path && !path.startsWith('artifacts/')))].sort()
}

export function worktreeFingerprint(workspace, commit) {
    if (!/^[a-f0-9]{40,64}$/.test(commit)) throw new Error('Expected a normalized Git commit ID')
    const hash = createHash('sha256')
    for (const item of worktreePaths(workspace)) {
        const path = join(workspace, item)
        if (existsSync(path) && statSync(path).isFile()) hash.update(item).update('\0').update(readFileSync(path)).update('\0')
    }
    return hash.update(commit).digest('hex')
}
