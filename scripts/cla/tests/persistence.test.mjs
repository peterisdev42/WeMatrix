import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRecords, persist } from '../records.mjs'
import { github } from '../github.mjs'
import { S, fixture, mutation, noGrant, other, owner, reply, user } from './synthetic.mjs'

function signing(h, actor = user, offset = 0) {
  if (!h.comments.length) h.invitation()
  const cla = h.makeComment(h.text.cla, 5 + offset, actor)
  h.add(h.makeComment(h.text.public, 2 + offset, actor), cla)
  return cla
}
const memberIds = h => JSON.parse(h.records.get(h.recordPath)).signedContributors.map(row => row.id).sort()
const successCount = h => h.statuses.filter(s => s.state === 'success').length
const hold = async (h, expected) => {
  assert.equal(await h.run(), expected)
  noGrant(h)
}

function twoWriterBarrier(h, firstId) {
  let releaseBoth
  let releaseFirst
  const both = new Promise(resolve => { releaseBoth = resolve })
  const first = new Promise(resolve => { releaseFirst = resolve })
  let arrivals = 0
  h.hooks.push(async call => {
    if (!mutation(call) || ++arrivals > 2) return null
    const payload = JSON.parse(Buffer.from(call.body.variables.input.fileChanges.additions[0].contents, 'base64'))
    if (arrivals === 2) releaseBoth()
    await both
    if (payload.signedContributors[0].id !== firstId) await first
    const response = await h.route(call)
    releaseFirst()
    return response
  })
}

test('A33 concurrent repeat signatures for the same user remain unique', async () => {
  const h = fixture()
  const same = signing(h)
  const duplicate = signing(h, user, 5)
  twoWriterBarrier(h, user.id)
  await Promise.all([h.commentRun(same), h.commentRun(duplicate)])
  assert.equal(h.writes.length, 1)
  assert.deepEqual(memberIds(h), [user.id])
  assert.equal(h.calls.filter(mutation).length, 2)
  const row = JSON.parse(h.records.get(h.recordPath)).signedContributors[0]
  assert.ok([same.id, duplicate.id].includes(row.comment_id))
})

test('A34 CAS barriers preserve independent users across 20 seeded rounds', async () => {
  let seed = 20261201
  for (let round = 0; round < 20; round++) {
    seed = (1664525 * seed + 1013904223) >>> 0
    const h = fixture({ authors: [user, other] })
    const first = signing(h)
    const second = signing(h, other, 5)
    twoWriterBarrier(h, seed & 1 ? user.id : other.id)
    const events = seed & 2 ? [first, second] : [second, first]
    const outcomes = await Promise.all(events.map(comment => h.commentRun(comment)))
    assert.ok(outcomes.includes('NEED_PRIVACY'))
    assert.equal(h.writes.length, 2)
    assert.equal(h.calls.filter(mutation).length, 3)
    assert.notEqual(h.writes[0].expectedHead, h.writes[1].expectedHead)
    assert.deepEqual(memberIds(h), [user.id, other.id])
    assert.ok(h.statuses.filter(s => s.state === 'success').every(s => s.head === S.head))
    assert.equal(await h.run(), 'VERIFIED')
  }
})

test('A35 bounded conflicts and non-retryable permission or schema denial', async () => {
  for (const [failure, attempts] of [[replyTemplate(409), 4], [replyTemplate(403), 1], [replyTemplate(422), 1]]) {
    const h = fixture()
    h.hooks.push(call => mutation(call) ? failure() : null)
    assert.equal(await h.commentRun(signing(h)), 'ERROR')
    assert.equal(h.calls.filter(mutation).length, attempts)
    assert.equal(h.writes.length, 0)
    assert.equal(successCount(h), 0)
  }
})

const replyTemplate = status => () => reply({}, status)

test('A36 transient reads and uncertain writes are bounded with confirm-before-retry', async () => {
  for (const status of [429, 503]) {
    const h = fixture()
    let requests = 0
    h.hooks.push(call => call.path === '/pulls/1' && ++requests <= 2 ? reply({}, status) : null)
    assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
    assert.ok(requests >= 3)
  }
  for (const shouldCommit of [true, false]) {
    const h = fixture()
    let requested = 0
    h.hooks.push(async call => {
      if (!mutation(call) || ++requested > 1) return null
      if (shouldCommit) await h.route(call)
      throw new DOMException('synthetic timeout', 'TimeoutError')
    })
    assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
    assert.equal(requested, shouldCommit ? 1 : 2)
    assert.equal(h.writes.length, 1)
    const firstMutation = h.calls.findIndex(mutation)
    assert.equal(h.calls[firstMutation + 1].path, '/git/ref/heads/cla-signatures')
  }
})

test('A37 distinguish confirmed file absence from unexpected 404', async () => {
  const h = fixture()
  await hold(h, 'NEED_PRIVACY')
  assert.equal(h.records.size, 0)
  assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
  assert.equal(h.writes.length, 1)
  for (const fail of ['/git/ref/heads/cla-signatures', '/git/trees/']) {
    const unknown = fixture()
    unknown.hooks.push(call => call.path.startsWith(fail) ? reply({}, 404) : null)
    assert.equal(await unknown.commentRun(signing(unknown)), 'ERROR')
    noGrant(unknown)
  }
  const proof = fixture()
  await proof.commentRun(signing(proof))
  proof.reset()
  proof.hooks.push(call => call.path.startsWith('/contents/signatures/') ? reply({}, 404) : null)
  await hold(proof, 'ERROR')
})

test('A38 malformed, wrong-version, duplicate, incomplete and untrusted records cannot pass', async () => {
  for (const kind of ['bad-json', 'version', 'duplicate', 'bare', 'no proof', 'forged record', 'duplicate JSON key']) {
    const h = fixture()
    assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
    h.reset()
    const data = JSON.parse(h.records.get(h.recordPath))
    if (kind === 'version') data.version = '2.0'
    if (kind === 'duplicate') data.signedContributors.push(data.signedContributors[0])
    if (kind === 'bare') delete data.evidence
    if (kind === 'no proof') delete data.evidence[user.id]
    if (kind === 'forged record') h.trusted = false
    let content = kind === 'bad-json' ? '{' : JSON.stringify(data, null, 2)
    if (kind === 'duplicate JSON key') content = content.replace('"version":', '"version": "1.0", "version":')
    h.records.set(h.recordPath, content)
    await hold(h, kind === 'bad-json' ? 'ERROR' : 'MANUAL_REVIEW')
  }
})

test('A39 partial write or readback failure never returns success', async () => {
  for (const corrupt of [true, false]) {
    const h = fixture()
    h.hooks.push(call => {
      if (!h.writes.length || !call.path.startsWith('/contents/signatures/')) return null
      if (!corrupt) return reply({}, 503)
      const parsed = JSON.parse(h.records.get(h.recordPath))
      delete parsed.evidence
      h.records.set(h.recordPath, JSON.stringify(parsed, null, 2))
    })
    assert.equal(await h.commentRun(signing(h)), corrupt ? 'MANUAL_REVIEW' : 'ERROR')
    assert.equal(h.writes.length, 1)
    assert.equal(successCount(h), 0)
  }
})

test('A40 upstream results cannot grant missing evidence', async () => {
  for (const upstreamConclusion of ['success', 'skipped', 'neutral']) {
    const h = fixture()
    await hold(h, 'NEED_PRIVACY', { upstreamConclusion })
    assert.equal(h.statuses.at(-1).description, 'NEED_PRIVACY')
  }
})

test('A41 write only license/cla with the current head and fixed run page', async () => {
  const h = fixture({ authors: [owner] })
  assert.equal(await h.run(), 'VERIFIED')
  assert.deepEqual(h.statuses.map(({ state, head }) => [state, head]), [['pending', S.head], ['success', S.head]])
  for (const status of h.statuses) {
    assert.equal(status.context, 'license/cla')
    assert.equal(status.target_url, 'https://github.com/synthetic-owner/synthetic-repo/actions/runs/900000099')
  }
})

test('A42 rejection of status writes propagates the freeze condition', async () => {
  const h = fixture({ authors: [owner] })
  assert.equal(await h.run(), 'VERIFIED')
  h.hooks.push(call => call.path.startsWith('/statuses/') ? reply({}, 403) : null)
  await assert.rejects(h.run(), error => error.code === 'STATUS_WRITE')
  assert.equal(h.statuses.at(-1).state, 'success')
  assert.equal(successCount(h), 1)
  const finalDenied = fixture({ authors: [owner] })
  finalDenied.hooks.push(call => call.body?.state === 'success' ? reply({}, 403) : null)
  await assert.rejects(finalDenied.run(), error => error.code === 'STATUS_WRITE')
  assert.equal(finalDenied.statuses.at(-1).state, 'pending')
  assert.equal(successCount(finalDenied), 0)
})

test('A43 changed approved version or main invalidates old decisions and publishes error', async () => {
  const h = fixture({ authors: [owner] })
  assert.equal(await h.run(), 'VERIFIED')
  h.hooks.push(call => call.path.endsWith('/approval.json?ref=' + S.revision) ? reply({
    path: 'docs/cla/approval.json', type: 'file', encoding: 'base64', size: 2, content: 'e30=',
  }) : null)
  assert.equal(await h.run(), 'ERROR')
  assert.equal(successCount(h), 1)
  assert.equal(h.statuses.at(-1).state, 'error')
})

test('A44 retain captured evidence after comment changes, hold reported disputes', async () => {
  const h = fixture()
  assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
  const original = h.records.get(h.recordPath)
  h.comments.length = 0
  assert.equal(await h.run(), 'VERIFIED')
  h.pr.labels = [{ name: 'cla:hold' }]
  assert.equal(await h.run(), 'MANUAL_REVIEW')
  assert.equal(h.records.get(h.recordPath), original)
  assert.equal(h.writes.length, 1)
})

test('A45 private and unrelated fields stay outside durable records and bot replies', async () => {
  const h = fixture()
  const secret = 'synthetic-unrelated-private-value'
  const cla = signing(h)
  cla.user = { ...cla.user, email: secret, name: secret, location: secret }
  h.add(h.makeComment(secret, 6))
  h.pr.body = secret
  h.pr.commitList[0].commit.author = { email: secret }
  assert.equal(await h.commentRun(cla), 'VERIFIED')
  assert.equal(h.writes[0].json.includes(secret), false)
  assert.equal(JSON.stringify(h.statuses).includes(secret), false)
  assert.equal(JSON.stringify(h.invites).includes(secret), false)
})

test('A46 records cannot be reused across repository identities', async () => {
  const h = fixture()
  assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
  assert.throws(() => parseRecords({ ...S.config, repositoryId: S.config.repositoryId + 1 }, h.agreement,
    h.records.get(h.recordPath)), /MANUAL_REVIEW/)
})

test('A47 tests inject transport and record API cannot address other paths', async () => {
  const api = github(S.config, { token: 'synthetic-token', runId: 3,
    transport: () => assert.fail('disallowed path reached the transport') })
  for (const path of ['other.json', '../cla.json', 'https://example.invalid', 'CLA.md']) {
    await assert.rejects(api.commitRecord(path, S.recordHead, 'e30='), /ERROR/)
    await assert.rejects(api.recordFile(path, S.recordHead), /ERROR/)
  }
  assert.throws(() => api.file('https://example.invalid', S.agreement), /ERROR/)
  await assert.rejects(api.branchHead('main/../signed'), /ERROR/)
  const accidental = github(S.config, { token: 'synthetic-token', runId: 3 })
  await assert.rejects(accidental.repo(), /ERROR/)
})

test('A49 derived storage API rejects forged candidates and comments inserted during writes', async () => {
  await assert.rejects(persist({}, S.config, {}, { signature: user }), /ERROR/)
  const h = fixture({ authors: [user, other] })
  const cla = signing(h)
  h.hooks.push(call => {
    if (mutation(call)) h.add(h.makeComment(h.text.cla, 12, other))
  })
  assert.equal(await h.commentRun(cla), 'NEED_PRIVACY')
  assert.deepEqual(memberIds(h), [user.id])
  assert.equal(successCount(h), 0)
})

test('A51 branch protection compatible CAS only, without delete or force requests', async () => {
  const h = fixture()
  assert.equal(await h.commentRun(signing(h)), 'VERIFIED')
  assert.ok(h.calls.every(call => ['GET', 'POST'].includes(call.method)))
  const [operation] = h.calls.filter(mutation)
  assert.deepEqual(Object.keys(operation.body.variables.input).sort(),
    ['branch', 'expectedHeadOid', 'fileChanges', 'message'])
  assert.equal(operation.body.variables.input.expectedHeadOid, S.recordHead)
})

test('A52 missed, outdated, edited and replayed events never create signatures by scan', async () => {
  const h = fixture()
  const cla = signing(h)
  assert.equal(await h.run(), 'NEED_PRIVACY')
  assert.equal(await h.commentRun(h.makeComment('recheck', 9)), 'NEED_PRIVACY')
  assert.equal(await h.commentRun(cla, { event: h.event(cla, 'edited') }), 'IRRELEVANT')
  h.clock += 60 * 60 * 1000
  assert.equal(await h.commentRun(cla), 'NEED_PRIVACY')
  noGrant(h)
  h.clock = S.clock
  const fresh = h.makeComment(h.text.cla, 15)
  h.add(fresh)
  assert.equal(await h.commentRun(fresh), 'VERIFIED')
  assert.equal(h.writes.length, 1)
})
