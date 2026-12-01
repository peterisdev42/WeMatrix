import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')

export function readJson<T>(path: string): T {
    return JSON.parse(readFileSync(path, 'utf8')) as T
}

type PackageEntry = {
    name?: string
    version?: string
    resolved?: string
    integrity?: string
    license?: string
    dev?: boolean
    optional?: boolean
    peer?: boolean
    devOptional?: boolean
    link?: boolean
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
    peerDependencies?: Record<string, string>
    optionalDependencies?: Record<string, string>
}

type Status = 'PASS' | 'REVIEW' | 'BLOCKED'
type Finding = { publicAgpl: Status; commercial: Status; issue: string | null }

export function classifyLicense(license: string | null, hasLicenseFile: boolean): Finding {
    if (!license || /^(?:UNLICENSED|NONE|NOASSERTION)$/i.test(license)) {
        return { publicAgpl: 'BLOCKED', commercial: 'BLOCKED', issue: 'No usable license declaration.' }
    }
    if (!hasLicenseFile) {
        return { publicAgpl: 'REVIEW', commercial: 'REVIEW', issue: 'License text requires verification.' }
    }
    if (/^(MIT|BSD-[23]-Clause|ISC|Apache-2\.0|0BSD|BlueOak-1\.0\.0|CC0-1\.0|Unlicense)$/.test(license)) {
        return { publicAgpl: 'PASS', commercial: 'PASS', issue: null }
    }
    return { publicAgpl: 'REVIEW', commercial: 'REVIEW', issue: 'Review exact terms, SPDX alternatives/exceptions and distribution or combination obligations.' }
}

const legalName = /^(?:(?:licen[cs]es?|copying|notices?|copyright|attribution|third[-_ ]?party(?:[-_ ]?notices?)?)(?:[. _-]|$)|thirdpartynotice)/i

function legalFiles(path: string): string[] {
    if (!existsSync(path)) return []
    return readdirSync(path, { withFileTypes: true })
        .flatMap((entry) => {
            if (!legalName.test(entry.name)) return []
            if (entry.isFile()) return [entry.name]
            if (!entry.isDirectory()) return []
            return readdirSync(join(path, entry.name), { recursive: true, withFileTypes: true })
                .filter((child) => child.isFile())
                .map((child) => relative(path, join(child.parentPath, child.name)))
        })
        .sort()
}

export function packagePathForModule(id: string): string | undefined {
    const path = id.split('?')[0]?.split(sep).join('/') ?? ''
    const index = path.lastIndexOf('/node_modules/')
    if (index < 0) return
    const location = path.slice(index + 1).match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]
    if (location)
        return relative(root, path.slice(0, index + 1) + location)
            .split(sep)
            .join('/')
}

export function inventory(bundled: string[]) {
    const { packages } = readJson<{ packages: Record<string, PackageEntry> }>(join(root, 'package-lock.json'))
    const project = packages['']!
    const direct = { ...project.devDependencies, ...project.dependencies, ...project.optionalDependencies, ...project.peerDependencies }
    // Workbox builds its own bundle outside Vite's module graph. Include its runtime
    // inputs conservatively, including idb (used by workbox-core/background-sync).
    const serviceWorkerInputs = /(?:^|\/)node_modules\/(?:workbox-(?!build$|sw$)[^/]+|idb)$/
    const locations = [...new Set([...Object.keys(packages).filter(Boolean), ...bundled])].sort()
    return locations.map((location) => {
        const entry = packages[location] ?? {}
        const path = join(root, location)
        const manifestPath = join(path, 'package.json')
        const installed = existsSync(manifestPath) ? readJson<PackageEntry>(manifestPath) : null
        const name = installed?.name ?? entry.name ?? location.split('node_modules/').at(-1)!
        const license = installed?.license ?? entry.license ?? null
        const files = legalFiles(path)
        const workboxInput = serviceWorkerInputs.test(location)
        const inBundle = bundled.includes(location)
        const classification = classifyLicense(
            license,
            files.some((file) => /^(license|licence|copying)/i.test(file)),
        )
        const unresolved = []
        if (installed && (entry.version !== installed.version || (entry.license && entry.license !== installed.license))) {
            unresolved.push('Installed version or license differs from the lockfile.')
        }
        if (inBundle && !installed) unresolved.push('Bundled package cannot be matched to an installed manifest.')
        if (name === '@matrix-org/matrix-sdk-crypto-wasm') {
            unresolved.push('Exact Rust crate inventory, applicable notices, and binary source/build inputs are unverified.')
        }
        const finding = unresolved.length ? { publicAgpl: 'BLOCKED', commercial: 'BLOCKED', issue: unresolved.join(' ') } : classification
        return {
            name,
            location,
            version: installed?.version ?? entry.version ?? null,
            lockedVersion: entry.version ?? null,
            source: entry.resolved ?? null,
            integrity: entry.integrity ?? null,
            license,
            lockedLicense: entry.license ?? null,
            installed: Boolean(installed),
            direct: location === `node_modules/${name}` && Object.hasOwn(direct, name),
            development: Boolean(entry.dev),
            optional: Boolean(entry.optional || entry.devOptional),
            peer: Boolean(entry.peer),
            peerDependencies: Object.keys(installed?.peerDependencies ?? entry.peerDependencies ?? {}),
            workspace: Boolean(entry.link),
            distribution: inBundle ? 'vite-output' : workboxInput ? 'possible-service-worker-input' : 'not-observed',
            noticeObligations: 'Preserve applicable upstream copyright, license and notice files and verify component-specific requirements.',
            evidence: ['package-lock.json', ...(installed ? [`${location}/package.json`, ...files.map((file) => `${location}/${file}`)] : [])],
            noticeFiles: files.map((file) => ({ file, sha256: sha256(readFileSync(join(path, file))) })),
            ...finding,
        }
    })
}

export function distributedAssets() {
    const reset = 'src/custom-css-reset.css'
    const upstreamReset = 'https://www.joshwcomeau.com/css/custom-css-reset/'
    const staticAssets = readdirSync(join(root, 'public'), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => {
            const path = join(entry.parentPath, entry.name)
            const location = relative(root, path).split(sep).join('/')
            return {
                name: entry.name,
                location,
                version: sha256(readFileSync(path)),
                source: location,
                license: null,
                distribution: 'public-static-asset',
                noticeObligations: 'Identify rights holder and retain applicable attribution and terms.',
                evidence: [location],
                publicAgpl: 'BLOCKED',
                commercial: 'BLOCKED',
                issue: 'Confirm authorship, origin, license and permission for this exact file.',
            }
        })
        .sort((a, b) => a.location.localeCompare(b.location))
    return [
        ...staticAssets,
        {
            name: 'Custom CSS reset',
            location: reset,
            version: sha256(readFileSync(join(root, reset))),
            source: upstreamReset,
            license: null,
            distribution: 'vendored-source-in-css-output',
            noticeObligations: 'Retain upstream attribution and verify applicable redistribution and modification terms.',
            evidence: [reset, upstreamReset],
            publicAgpl: 'BLOCKED',
            commercial: 'BLOCKED',
            issue: 'Substantial match to the published example. Confirm redistribution under the intended terms.',
        },
    ]
}

export function renderNotices(packages: ReturnType<typeof inventory>) {
    const projectNotice = readFileSync(join(root, 'THIRD-PARTY-NOTICES.md'), 'utf8')
    const notices = packages
        .filter(({ distribution }) => distribution !== 'not-observed')
        .map(({ name, version, license, location, noticeFiles }) => {
            const files = noticeFiles.map(({ file }) => `--- ${file} ---\n${readFileSync(join(root, location, file), 'utf8')}`)
            return [`=== ${name}@${version ?? 'unknown'} (${license ?? 'unverified'}) ===`, ...files].join('\n\n')
        })
    return [projectNotice, ...notices].join('\n\n')
}
