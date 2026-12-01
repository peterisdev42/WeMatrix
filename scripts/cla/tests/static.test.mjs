import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { config } from '../config.mjs'
import { hash } from '../protocol.mjs'

export const root = fileURLToPath(new URL('../../..', import.meta.url))
const actionDir = '.github/actions/cla-assistant'
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
const text = (path, base = root) => readFileSync(join(base, path), 'utf8')
const file = (path, base = root) => readFileSync(join(base, path))
const pin = /^(?:actions\/(?:checkout|setup-node|upload-artifact))@[a-f0-9]{40}$/
const configs = {
  'peterisdev42/WeMatrix': { project: 'WeMatrix', repositoryId: 1474034821, license: 'AGPL-3.0-only' },
  'peterisdev42/scad-ai-ide': { project: 'SCAD AI IDE', repositoryId: 1426747523, license: 'GPL-3.0-only' },
}
const expectedConfig = repository => ({
  ...configs[repository], repository, ownerId: 340498199, base: 'main',
  recordsBranch: 'cla-signatures', contact: 'peterisdev@proton.me',
})
const base = () => process.env.CLA_ACCEPTANCE_BASE || git('rev-parse', 'origin/main').trim()

function yaml(path) {
  return JSON.parse(execFileSync('ruby', ['-rpsych', '-rjson', '-e', `
    seen = lambda do |node|
      if node.is_a?(Psych::Nodes::Mapping)
        keys = node.children.each_slice(2).map { |key, _| key.value }
        abort "duplicate YAML key" unless keys.uniq == keys
      end
      node.children&.each { |child| seen.call(child) }
    end
    source = File.read(ARGV[0])
    seen.call(Psych.parse_stream(source))
    puts JSON.generate(Psych.safe_load(source, aliases: true))
  `, join(root, path)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
}

test('A48 parse workflow permissions, event, jobs, dependencies and checkout trust', () => {
  const production = yaml('.github/workflows/cla.yml')
  const testWorkflow = yaml('.github/workflows/cla-test.yml')
  assert.deepEqual(production.on, {
    pull_request_target: { branches: ['main'], types: ['opened', 'synchronize', 'reopened', 'edited'] },
    issue_comment: { types: ['created'] },
  })
  assert.deepEqual(production.permissions, {})
  assert.deepEqual(Object.keys(production.jobs), ['cla'])
  const job = production.jobs.cla
  assert.deepEqual(job.permissions, { contents: 'write', 'pull-requests': 'write', statuses: 'write' })
  assert.equal(job['timeout-minutes'], 5)
  assert.equal(job.concurrency['cancel-in-progress'], false)
  assert.equal(job.steps.length, 3)
  assert.deepEqual(job.steps[0].with, {
    ref: '${{ github.workflow_sha }}', 'persist-credentials': false,
    'sparse-checkout': 'scripts/cla\n.github/actions/cla-assistant/dist\n',
  })
  assert.deepEqual(job.steps[1].with, { 'node-version': '24', 'package-manager-cache': false })
  assert.equal(job.steps[2].run, 'node scripts/cla/verify.mjs')
  assert.deepEqual(job.steps[2].env, {
    GITHUB_TOKEN: '${{ github.token }}', CLA_DOCUMENT_SHA: '${{ vars.CLA_DOCUMENT_SHA }}',
  })
  assert.equal(job['continue-on-error'], undefined)
  assert.equal(job.steps.some(step => step['continue-on-error']), false)
  assert.deepEqual(testWorkflow.permissions, { contents: 'read' })
  assert.deepEqual(Object.keys(testWorkflow.on).sort(), ['pull_request', 'push', 'workflow_dispatch'])
  assert.deepEqual(testWorkflow.on.push.paths, testWorkflow.on.pull_request.paths)
  assert.deepEqual(Object.keys(testWorkflow.jobs), ['cla-test'])
  const testJob = testWorkflow.jobs['cla-test']
  assert.equal(testJob['runs-on'], 'ubuntu-latest')
  assert.equal(testJob.permissions, undefined)
  assert.equal(testJob.env, undefined)
  assert.ok(testJob.steps.every(step => !step.with?.token && !step.env && !step['continue-on-error']))
  assert.equal(testJob.steps.filter(step => step.run).length, 1)
  const peerCheckout = testJob.steps.find(step => step.with?.path === '.cla-peer')
  assert.equal(peerCheckout.with.repository, "${{ github.repository == 'peterisdev42/WeMatrix' && 'peterisdev42/scad-ai-ide' || 'peterisdev42/WeMatrix' }}")
  assert.equal(peerCheckout.with.ref, '${{ github.head_ref || github.ref_name }}')
  assert.equal(peerCheckout.with['sparse-checkout-cone-mode'], false)
  assert.match(testJob.steps.find(step => step.run).run, /^node scripts\/cla\/acceptance\.mjs --offline --report-dir \.build\/cla-acceptance(?: --peer \.cla-peer)?$/)
  for (const step of [...job.steps, ...testJob.steps]) {
    if (step.uses) assert.match(step.uses, pin)
    if (step.uses?.startsWith('actions/checkout')) assert.equal(step.with['persist-credentials'], false)
  }
})

test('A50 patch is reproducible with pinned source and original Apache license', () => {
  const manifest = JSON.parse(text(actionDir + '/provenance.json'))
  assert.equal(manifest.commit, 'b9bd60bf1b766fa48dae03427059187137236239')
  assert.equal(manifest.upstream, 'step-security/contributor-assistant-github-action')
  assert.equal(manifest.license, 'Apache-2.0')
  assert.equal(manifest.noticePresent, false)
  assert.deepEqual(Object.keys(manifest.hashes).sort(), [
    'LICENSE', 'cla-persistence.patch', 'dist/persistence.mjs', 'upstream/package-lock.json', 'upstream/persistence.ts',
  ])
  for (const [path, digest] of Object.entries(manifest.hashes)) assert.equal(hash(file(actionDir + '/' + path)), digest)
  assert.match(text(actionDir + '/LICENSE'), /Apache License\s+Version 2.0/)
  const temp = mkdtempSync(join(tmpdir(), 'synthetic-cla-patch-'))
  try {
    const destination = join(temp, 'persistence.ts')
    writeFileSync(destination, file(actionDir + '/upstream/persistence.ts'))
    execFileSync('patch', ['--batch', '--forward', destination, join(root, actionDir, 'cla-persistence.patch')], {
      cwd: temp, stdio: ['ignore', 'pipe', 'pipe'],
    })
    assert.deepEqual(readFileSync(destination), file(actionDir + '/dist/persistence.mjs'))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test('A53 preserve the 15 decisions and align repository/privacy declarations', () => {
  assert.deepEqual(config, expectedConfig(config.repository))
  const original = git('show', base() + ':CLA.md')
  const current = text('CLA.md')
  const notice = text('CLA-PRIVACY.md')
  const originalGuide = git('show', base() + ':CONTRIBUTING.md')
  const guide = text('CONTRIBUTING.md')
  const legalSegments = markdown => [
    markdown.slice(0, markdown.indexOf('## 11.')),
    markdown.slice(markdown.indexOf('## 12.')),
  ]
  assert.deepEqual(legalSegments(current), legalSegments(original))
  const unchangedGuide = originalGuide.split('The GitHub Actions workflow will direct')[0]
  assert.ok(guide.startsWith(unchangedGuide))
  assert.ok(current.includes('`' + config.license + '`'))
  for (const document of [current, notice, guide]) {
    assert.ok(document.includes(config.contact))
    assert.match(document, /draft|DRAFT/)
  }
  assert.match(current, /DRAFT \/ NOT FOR SIGNATURE/)
  assert.match(notice, /DRAFT \/ NOT FOR SIGNATURE/)
  assert.match(current, /Not effective/)
  assert.match(notice, /Not effective/)
  assert.ok(current.includes('[CLA Privacy Notice](CLA-PRIVACY.md)'))
  assert.ok(guide.includes('[CLA Privacy Notice](CLA-PRIVACY.md)'))
  for (const claim of ['numeric user ID', 'public username', 'Repository numeric ID', 'PR number', 'comment IDs',
    'SHA-256', 'proof digest', 'withdrawal', 'cross-border', 'legal hold', 'Cannot agree']) {
    assert.ok(notice.toLowerCase().includes(claim.toLowerCase()), claim)
  }
  if (config.project === 'WeMatrix') {
    assert.equal(text('docs/legal/CLA-DRAFT.md'), git('show', base() + ':docs/legal/CLA-DRAFT.md'))
  }
})

function list(directory, baseDirectory = root) {
  return readdirSync(join(baseDirectory, directory), { withFileTypes: true }).flatMap(entry => {
    const path = directory + '/' + entry.name
    return entry.isDirectory() ? list(path, baseDirectory) : [path]
  })
}

test('A54 compare both full implementations and test vectors', () => {
  const peer = resolve(process.env.CLA_ACCEPTANCE_PEER ||
    join(dirname(root.replace(/\/$/, '')), config.project === 'WeMatrix' ? 'scad-ai-ide' : 'WeMatrix'))
  if (relative(root, peer) === '' || !existsSync(join(peer, 'scripts/cla/config.mjs'))) {
    assert.fail('BLOCKED_PEER: matching second feature checkout unavailable')
  }
  const peerRepo = Object.keys(configs).find(repo => repo !== config.repository)
  // Treat peer config and all peer code as text. Never import it.
  const peerConfig = text('scripts/cla/config.mjs', peer)
  const expected = expectedConfig(peerRepo)
  const fields = {
    repository: config.repository, repositoryId: config.repositoryId,
    project: config.project, license: config.license,
  }
  let rendered = text('scripts/cla/config.mjs')
  for (const [field, value] of Object.entries(fields)) {
    const format = field === 'repositoryId' ? a => a : a => "'" + a + "'"
    const checked = field + ': ' + format(value) + ','
    assert.ok(rendered.includes(checked))
    rendered = rendered.replace(checked, field + ': ' + format(expected[field]) + ',')
  }
  assert.equal(peerConfig, rendered)
  const directories = ['scripts/cla', actionDir, 'docs/cla']
  const exclude = path => !['scripts/cla/config.mjs', 'docs/cla/ACCEPTANCE.md'].includes(path)
  const ownPaths = directories.flatMap(dir => list(dir)).filter(exclude).sort()
  assert.deepEqual(ownPaths, directories.flatMap(dir => list(dir, peer)).filter(exclude).sort())
  for (const path of [...ownPaths, '.github/workflows/cla.yml', '.github/workflows/cla-test.yml']) {
    assert.deepEqual(file(path), file(path, peer), path)
  }
})

test('A55 draft lock, local license and production refs survive offline tests', () => {
  assert.match(text('CLA.md'), /DRAFT \/ NOT FOR SIGNATURE/)
  assert.match(text('CLA-PRIVACY.md'), /DRAFT \/ NOT FOR SIGNATURE/)
  assert.equal(existsSync(join(root, 'docs/cla/approval.json')), false)
  assert.equal(text('LICENSE'), git('show', base() + ':LICENSE'))
  const localChanges = git('diff', '--name-only', base(), '--').trim().split('\n').filter(Boolean)
  const parityException = config.project === 'WeMatrix' ? ['scripts/check-licensing.mts'] : []
  assert.ok(localChanges.every(path => parityException.includes(path) || /^(?:\.gitignore$|CLA(?:-PRIVACY)?\.md$|CONTRIBUTING\.md$|docs\/cla\/|scripts\/cla\/|\.github\/actions\/cla-assistant\/|\.github\/workflows\/cla(?:-test)?\.yml$)/.test(path)))
})
