import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { config } from './config.mjs'
import { dynamic, mandatory } from './test-runner.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const file = 'scripts/cla/acceptance.mjs'
const upstream = JSON.parse(readFileSync(join(root, '.github/actions/cla-assistant/provenance.json'), 'utf8'))
const productionResult = 'BLOCKED_PENDING_APPROVAL_AND_REAL_FORK'
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

function cli(args) {
  const reportIndex = args.indexOf('--report-dir')
  if (!args.includes('--offline') || reportIndex === -1 || !args[reportIndex + 1] ||
      args[reportIndex + 1].startsWith('--')) throw new Error('Invalid offline acceptance arguments')
  const peerIndex = args.indexOf('--peer')
  if (peerIndex !== -1 && (!args[peerIndex + 1] || args[peerIndex + 1].startsWith('--'))) {
    throw new Error('Missing peer directory')
  }
  return { dir: resolve(args[reportIndex + 1]), peer: peerIndex === -1 ? undefined : resolve(args[peerIndex + 1]) }
}

function invoke(args, { cwd = root, peer, base } = {}) {
  const options = { cwd, encoding: 'utf8', timeout: 60_000, maxBuffer: 1_500_000,
    env: { PATH: process.env.PATH, LANG: 'C', ...(peer ? { CLA_ACCEPTANCE_PEER: peer } : {}),
      ...(base ? { CLA_ACCEPTANCE_BASE: base } : {}) } }
  const child = spawnSync(process.execPath, args, options)
  if (child.error || child.signal || child.status === null) throw new Error('Offline test command timed out or failed to start')
  return child
}

const mutations = [
  { name: 'draft', id: 'A02', edits: [
    ['approval.mjs', 'if (draft.test(document)) return null', 'if (false) return null'],
  ] },
  { name: 'prior privacy consent', id: 'A07', edits: [
    ['consent.mjs', 'const publicConsent = await recentPublic(cross ?? current)',
      'const publicConsent = (await recentPublic(cross ?? current)) ?? { commentId: source.commentId + 1, createdAt: new Date(Date.parse(source.createdAt) + 1000).toISOString().replace(".000Z", "Z"), statement: text.public }'],
  ] },
  { name: 'head revalidation', id: 'A30', edits: [
    ['verify.mjs', 'latest.head.sha === head && latest.head.repo.id', 'latest.head.repo.id'],
  ] },
  { name: 'linked author', id: 'A24', edits: [
    ['contributors.mjs', 'human(commit.author) && typeof commit.commit?.message', 'human(commit.author ?? commit.committer) && typeof commit.commit?.message'],
    ['contributors.mjs', 'authors.add(commit.author.id)', 'authors.add((commit.author ?? commit.committer).id)'],
  ] },
  { name: 'CAS/readback integrity', id: 'A39', edits: [
    ['records.mjs', 'const reread = await readRecords(api, config, version)\n    for (const [user, expected] of expectedMembers) hold(reread.members.get(user) === expected)\n    return reread',
      'return { members: expectedMembers }'],
    ['verify.mjs', 'const final = await readRecords(api, config, version)\n  requireThat(final.head === updated.head && required.every(user => final.members.get(user) === updated.members.get(user)))',
      'void updated'],
  ] },
  { name: 'final success boundary', id: 'A07', edits: [
    ['github.mjs', "VERIFIED: 'success', ERROR:", "NEED_PRIVACY: 'success', VERIFIED: 'success', ERROR:"],
  ] },
]

function kill(mutation, base) {
  const temp = mkdtempSync(join(tmpdir(), 'synthetic-cla-mutation-'))
  try {
    for (const path of ['scripts/cla', '.github/actions/cla-assistant']) {
      cpSync(join(root, path), join(temp, path), { recursive: true })
    }
    for (const [path, source, replacement] of mutation.edits) {
      const target = join(temp, 'scripts/cla', path)
      const content = readFileSync(target, 'utf8')
      if (content.split(source).length !== 2) throw new Error('Mutation target is absent or ambiguous')
      writeFileSync(target, content.replace(source, replacement))
    }
    const result = invoke([file, '--matrix', '--runtime-only'], { cwd: temp, base })
    const matrix = parseMatrix(result, dynamic)
    const killed = result.status !== 0 && matrix.rows.find(row => row.id === mutation.id).result === 'FAIL' && matrix.faults.length === 0
    return { name: mutation.name, id: mutation.id, result: killed ? 'PASS' : 'FAIL' }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

function parseMatrix(process, expected) {
  const matrix = JSON.parse(process.stdout)
  if (!Array.isArray(matrix.rows) || !Array.isArray(matrix.faults) ||
    JSON.stringify(matrix.rows.map(row => row.id)) !== JSON.stringify(expected) ||
    matrix.rows.some(row => !['PASS', 'FAIL', 'BLOCKED'].includes(row.result) || row.suite)) {
    throw new Error('Invalid, duplicate or missing mandatory test results')
  }
  const allPassed = !matrix.faults.length && matrix.rows.every(row => row.result === 'PASS')
  if ((process.status === 0) !== allPassed) throw new Error('Disagreement between test command and mandatory matrix')
  return matrix
}

function markdown(report) {
  return [
    '# CLA acceptance', '', `Repository **${report.repository}** · commit \`${report.testedCommit}\` · base \`${report.baseCommit}\``,
    '', `Offline **${report.offlineResult}** · Technical **${report.technicalResult}** · production **${report.productionResult}**`,
    '', `Node ${report.node} · ${report.os} · ${report.startedAt} to ${report.finishedAt}`,
    '', `StepSecurity \`${report.upstream.sha}\` · ${report.upstream.adaptation} · ${report.upstream.license}`,
    '', '## Mandatory matrix', '', '| ID | Result | Evidence |', '| --- | --- | --- |',
    ...report.mandatory.map(row => `| ${row.id} | ${row.result} | ${row.source ?? 'Missing'} · ${row.name} |`),
    '', '## Mutation tests', '',
    ...report.mutations.map(test => `- ${test.result} · ${test.name} · ${test.id}`),
    '', '## Checks and evidence', '',
    ...report.checks.map(check => `- ${check.result} · ${check.name}`),
    '', ...report.knownLimitations.map(item => '- ' + item), '',
  ].join('\n')
}

async function acceptance({ dir, peer }) {
  const startedAt = new Date().toISOString()
  const baseCommit = git('rev-parse', 'origin/main')
  const testedCommit = git('rev-parse', 'HEAD')
  const flags = []
  let matrix
  let mutationResults = []
  const pre = [
    git('status', '--porcelain=v1'), git('for-each-ref', '--format=%(refname) %(objectname)', '*cla-signatures'),
  ]
  mkdirSync(dir, { recursive: true })
  try {
    if (pre[0]) throw new Error('Commit all changes before generating acceptance evidence')
    if (process.versions.node.split('.')[0] !== '24') throw new Error('Node 24 required for formal acceptance')
    const actual = invoke([file, '--matrix'], { peer, base: baseCommit })
    matrix = parseMatrix(actual, mandatory)
    if (matrix.faults.length) flags.push(...matrix.faults)
    mutationResults = mutations.map(mutation => kill(mutation, baseCommit))
  } catch (error) {
    flags.push(error instanceof SyntaxError ? 'Unparseable test command output' : error.message)
  }
  const post = [
    git('status', '--porcelain=v1'), git('for-each-ref', '--format=%(refname) %(objectname)', '*cla-signatures'),
  ]
  const protection = JSON.stringify(post) === JSON.stringify(pre) &&
    git('diff', '--name-only', baseCommit, '--', 'LICENSE', 'docs/legal/CLA-DRAFT.md') === ''
  const worked = mutationResults.length === mutations.length && mutationResults.every(item => item.result === 'PASS')
  const matrixRows = matrix?.rows ?? mandatory.map(id => ({ id, name: 'Missing test execution', result: 'FAIL' }))
  const hostedUbuntu = process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' &&
    process.env.RUNNER_OS === 'Linux' && /ubuntu/i.test(process.env.ImageOS ?? '') &&
    process.env.GITHUB_SHA === testedCommit && process.env.GITHUB_REPOSITORY === config.repository
  const offlineResult = flags.length || !protection || !worked || matrixRows.some(row => row.result === 'FAIL')
    ? 'FAIL' : matrixRows.some(row => row.result === 'BLOCKED') ? 'BLOCKED' : 'PASS'
  const technicalResult = offlineResult === 'PASS' ? (hostedUbuntu ? 'TECHNICAL_ACCEPTANCE_PASS' : 'BLOCKED') : offlineResult
  const report = {
    specVersion: '1.0', repository: config.repository, testedCommit, baseCommit,
    node: process.versions.node, os: process.platform + '-' + process.arch, startedAt, finishedAt: new Date().toISOString(),
    testCommands: ['node --test scripts/cla/tests/*.test.mjs', 'node scripts/cla/verify.mjs --self-test',
      'node scripts/cla/acceptance.mjs --offline --report-dir .build/cla-acceptance --peer <peer>'],
    mandatory: matrixRows, mutations: mutationResults,
    checks: [
      { name: 'worktree and known local signing refs unchanged during tests', result: protection ? 'PASS' : 'FAIL' },
      { name: 'runner structured summary, unique required IDs, no skips/todos', result: flags.length ? 'FAIL' : 'PASS' },
      { name: 'GitHub Ubuntu Node 24 runner evidence for local execution', result: hostedUbuntu ? 'PASS' : 'BLOCKED' },
      ...flags.map(name => ({ name, result: 'FAIL' })),
    ],
    evidence: { matrix: 'matrix.json', human: 'report.md', mutation: 'mutations.json' },
    upstream: { sha: upstream.commit, license: upstream.license, adaptation: 'Patched upstream persistence with branch-head CAS',
      runtimeDependencies: [], reproducibilityCase: 'A50' },
    permissionsAudit: { runtime: { contents: 'write', 'pull-requests': 'write', statuses: 'write' },
      workflowDefault: {}, test: { contents: 'read' }, case: 'A48' },
    realWriteOperations: 0,
    diffSummary: git('diff', '--name-status', baseCommit, '--').split('\n').filter(Boolean),
    knownLimitations: [
      'All test network traffic is injected synthetic transport. Live GitHub evidence is a separate gate.',
      'Approval, Event Policy, GitHub App and signed-commit provenance, real fork behavior, branch protection and merge rules require live verification.',
      'No project-wide application suite was run by this independent CLA command.',
      'An earlier green status can outlive its PR or approval context. Freeze external merges during changes or API failures.',
      ...(matrixRows.some(row => row.result === 'BLOCKED') ? ['Matching peer checkout is required for A54.'] : []),
    ],
    offlineResult, technicalResult, productionResult,
  }
  for (const [name, data] of [['matrix.json', matrixRows], ['mutations.json', mutationResults], ['report.json', report]]) {
    writeFileSync(join(dir, name), JSON.stringify(data, null, 2) + '\n')
  }
  writeFileSync(join(dir, 'report.md'), markdown(report))
  console.log(`Offline ${offlineResult}, technical ${technicalResult}`)
  if (offlineResult !== 'PASS' || (process.env.GITHUB_ACTIONS && !hostedUbuntu)) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2)
    if (args[0] === '--matrix') {
      const { collect } = await import('./test-runner.mjs')
      const result = await collect({ runtimeOnly: args.includes('--runtime-only') })
      console.log(JSON.stringify(result))
      if (result.faults.length || result.rows.some(row => row.result !== 'PASS')) process.exitCode = 1
    } else {
      await acceptance(cli(args))
    }
  } catch {
    console.error('CLA acceptance could not create trustworthy evidence')
    process.exitCode = 1
  }
}
