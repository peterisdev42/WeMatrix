import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { build } from 'vite'
import { inventory, distributedAssets, readJson, root, sha256 } from './license-inventory.mts'

const out = join(root, 'artifacts/licensing')
const dist = join(out, 'audit-dist')
process.env.WEMATRIX_LICENSE_AUDIT = '1'
await build({ mode: 'production', build: { outDir: dist, emptyOutDir: true } })

const report = readJson<{
    schemaVersion: number
    inventorySha256: string
    tool: string
    packages: ReturnType<typeof inventory>
    assets: ReturnType<typeof distributedAssets>
    outputAssets: string[]
}>(join(dist, 'licensing/preview/build-inventory.json'))
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dist, join(entry.parentPath, entry.name)))
    .sort()
const workerEvidence = files
    .filter((name) => /^(?:sw|workbox-.+)\.js\.map$/.test(name))
    .map((file) => ({
        file,
        sources: readJson<{ sources: string[] }>(join(dist, file)).sources.map((source) => {
            // Workbox source maps can contain local build paths. Record package-relative evidence.
            const index = source.lastIndexOf('node_modules/')
            return index < 0 ? source.split('/').at(-1) : source.slice(index)
        }),
    }))
const wasm = files.filter((name) => name.endsWith('.wasm')).map((file) => ({ file, sha256: sha256(readFileSync(join(dist, file))) }))
const cryptoCommit = 'd9d901fa9d54a25be986fbb87f6a3b749c83cff0'
const cargoLockSource = `https://raw.githubusercontent.com/matrix-org/matrix-sdk-crypto-wasm/${cryptoCommit}/Cargo.lock`
const cargoLockSha256 = '54532e62834e5c146227a274556b021e9dce3513853c9420999c44b746af766c'
const cargoLockPath = process.env.WEMATRIX_CRYPTO_CARGO_LOCK
let candidateCrates: unknown[] | null = null
if (cargoLockPath) {
    const cargoLock = readFileSync(cargoLockPath)
    if (sha256(cargoLock) !== cargoLockSha256) throw new Error('Cargo.lock differs from the reviewed Matrix WASM tag.')
    // Python 3.11+ provides a TOML parser for the optional upstream inventory.
    const parsed = execFileSync('python3', ['-c', 'import json, sys, tomllib; print(json.dumps(tomllib.load(sys.stdin.buffer)["package"]))'], {
        input: cargoLock,
        encoding: 'utf8',
    })
    candidateCrates = (JSON.parse(parsed) as { name: string; version: string; source?: string; checksum?: string }[]).map((crate) => ({
        name: crate.name,
        version: crate.version,
        source: crate.source ?? `https://github.com/matrix-org/matrix-sdk-crypto-wasm/tree/${cryptoCommit}`,
        checksum: crate.checksum ?? null,
        license: null,
        evidence: cargoLockSource,
        distribution: 'unverified-wasm-build-input',
        noticeObligations: 'Review exact crate manifest and license/notice files if included in the WASM binary.',
        publicAgpl: 'REVIEW',
        commercial: 'REVIEW',
    }))
}
const cryptoWasm = {
    upstreamVersion: '18.9.2',
    upstreamCommit: cryptoCommit,
    source: `https://github.com/matrix-org/matrix-sdk-crypto-wasm/tree/${cryptoCommit}`,
    cargoLockSource,
    cargoLockSha256,
    installedBinarySha256: report.packages.some(({ name, version, installed }) => name === '@matrix-org/matrix-sdk-crypto-wasm' && version === '18.9.2' && installed) ? sha256(readFileSync(join(root, 'node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.wasm'))) : null,
    observedInAuditBuild: wasm.length > 0,
    candidateCrates,
    publicAgpl: 'BLOCKED',
    commercial: 'BLOCKED',
    issue: 'Upstream Cargo.lock is a candidate inventory. Confirm target features and toolchain, linked crates, redistribution notices and source/build inputs for the npm binary.',
}
const deliveredPackages = report.packages.filter((entry) => entry.distribution !== 'not-observed')
const distributionFindings = [...deliveredPackages, ...report.assets].filter((entry) => entry.publicAgpl !== 'PASS' || entry.commercial !== 'PASS')
const lockOnly = report.packages.filter((entry) => !entry.installed)
mkdirSync(out, { recursive: true })
writeFileSync(
    join(out, 'dependency-license-audit.json'),
    JSON.stringify(
        {
            ...report,
            generatedAt: new Date().toISOString(),
            node: process.version,
            lockSha256: sha256(readFileSync(join(root, 'package-lock.json'))),
            scope: 'Production Vite build on the current host, npm lock entries including unreified platform variants, public static assets, Workbox source maps, and tagged WASM source evidence.',
            publicAgpl: 'BLOCKED',
            commercial: 'BLOCKED',
            workerEvidence,
            distFiles: files,
            wasm,
            cryptoWasm,
        },
        null,
        2,
    ) + '\n',
)
const issues = distributionFindings.map((entry) => `| \`${entry.location}\` | ${entry.publicAgpl} | ${entry.commercial} | ${entry.issue} |`)
writeFileSync(join(out, 'dependency-license-audit.md'), ['# WeMatrix dependency and asset licensing audit', '', 'Public AGPL distribution and commercial relicensing are **BLOCKED**. The findings below cover the production output and conservatively included Workbox runtime inputs.', '', `The npm lock contains ${report.packages.length} package locations. ${lockOnly.length} are not installed on this host. ${deliveredPackages.length} were detected in the Vite output or are candidate Workbox runtime inputs. The JSON lists every entry with its lock version, available installed license evidence and distribution classification. A package-level PASS records a permissive declared license with local text, subject to preserving notices and reviewing the combined release.`, '', '| Component or file | Public AGPL | Commercial | Finding |', '| --- | --- | --- | --- |', ...issues, '', `The Matrix SDK and WASM wrapper use Apache-2.0. This audit build ${wasm.length ? 'emits a WASM binary' : 'does not emit a WASM binary'}. The [Matrix crypto-wasm v18.9.2 source](${cryptoWasm.source}) has 324 Cargo.lock entries. These are candidate build inputs. An output that contains the WASM needs a review of the exact target, enabled features, compiler and linked crates to reconcile their licenses, notices and source availability.`, '', 'Vite records rendered JS and identifiable CSS, font and WASM inputs. Workbox has a separate build and its audit source maps are listed in the JSON. Check minifier-injected code, inline or transformed assets and package-internal vendored material independently. The audit does not infer an asset license from the repository location. Review missing optional packages for every additional build platform or variant. Matrix homeservers are accessed by HTTP APIs and are separately deployed.', '', 'Run `npm run audit:licensing` with the lockfile install and regenerate after dependency, license, asset or build-output changes. This command generates evidence and flags findings. The public release build requires the approved inventory digest.', ''].join('\n'))
console.log(`Licensing inventory written to artifacts/licensing. Distribution findings requiring review: ${distributionFindings.length}.`)
