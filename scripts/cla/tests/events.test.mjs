import assert from 'node:assert/strict'
import { test } from 'node:test'
import { S, fixture, makePr, mutation, noGrant, other, owner, person, reply, time, user } from './synthetic.mjs'

const hold = async (h, state = 'NEED_PRIVACY', options) => {
  assert.equal(await h.run(options), state)
  noGrant(h)
}
const commentHold = async (h, comment, state = 'NEED_PRIVACY') => {
  assert.equal(await h.commentRun(comment), state)
  noGrant(h)
}
const last = h => h.statuses.at(-1)
const record = h => JSON.parse(h.records.get(h.recordPath))

test('A01 malformed or unset activation fails closed', async () => {
  for (const value of [undefined, '', ' ', '1'.repeat(39), '1'.repeat(41), 'G'.repeat(40), 'A'.repeat(40)]) {
    const h = fixture()
    await hold(h, !value ? 'DISABLED' : 'ERROR', { value })
    assert.equal(h.invites.length, 0)
    assert.equal(h.calls.some(call => call.path.startsWith('/contents/')), false)
  }
})

test('A02 drafts cannot solicit or persist signatures', async () => {
  for (const path of ['CLA.md', 'CLA-PRIVACY.md']) {
    const h = fixture()
    h.files[path] += '\nDRAFT / NOT FOR SIGNATURE\n'
    h.rebuild()
    await hold(h, 'DISABLED')
    assert.equal(h.invites.length, 0)
  }
})

test('A03 reject wrong hashes, approval flags, time and approval metadata', async () => {
  for (const fields of [
    { documentSha256: '0'.repeat(64) }, { privacySha256: '0'.repeat(64) },
    { approved: false }, { privacyAssessmentComplete: false }, { repositoryId: 1234 },
    { effectiveAt: '2030-01-01T00:00:00Z' }, { arbitrary: true }, { version: '1.00' },
  ]) {
    const h = fixture()
    h.files['docs/cla/approval.json'] = JSON.stringify({ ...h.makeup, ...fields })
    await hold(h, 'ERROR')
    assert.equal(h.invites.length, 0)
  }
  const changedBytes = fixture()
  changedBytes.files['CLA.md'] = '\uFEFF' + changedBytes.files['CLA.md']
  await hold(changedBytes, 'ERROR')
})

test('A04 prove trusted ancestry and repository before reading documents', async () => {
  for (const compare of [{ status: 'behind' }, { status: 'diverged' },
    { status: 'ahead', base_commit: { sha: S.agreement }, merge_base_commit: { sha: S.first } }]) {
    const h = fixture()
    h.comparison = compare
    await hold(h, 'ERROR')
    assert.equal(h.calls.some(call => call.path.startsWith('/contents/')), false)
  }
  const invalidCommit = fixture()
  invalidCommit.hooks.push(call => call.path.startsWith('/compare/') ? reply({}, 404) : null)
  await hold(invalidCommit, 'ERROR')
  const wrongRepo = fixture()
  wrongRepo.hooks.push(call => call.path === '' ? reply({ ...wrongRepo.repo, id: 1234 }) : null)
  await assert.rejects(wrongRepo.run(), /ERROR/)
  noGrant(wrongRepo)
})

test('A05 approved fixture uses two immutable documents and posts a versioned invitation', async () => {
  const h = fixture()
  await hold(h)
  assert.deepEqual(h.calls.filter(c => /\/contents\/CLA/.test(c.path)).map(c => c.path), [
    '/contents/CLA.md?ref=' + S.agreement, '/contents/CLA-PRIVACY.md?ref=' + S.agreement,
  ])
  assert.equal(h.invites.length, 1)
  assert.match(h.invites[0].body, new RegExp('/blob/' + S.agreement + '/CLA-PRIVACY.md'))
  assert.ok(h.invites[0].body.includes(h.text.public) && h.invites[0].body.includes(h.text.cla))
})

test('A06 public consent alone needs CLA and is not persisted', async () => {
  const h = fixture()
  h.invitation()
  const privacy = h.makeComment(h.text.public, 2)
  h.add(privacy)
  await commentHold(h, privacy, 'NEED_CLA')
  assert.equal(h.records.size, 0)
})

test('A07 CLA alone cannot grant authorization', async () => {
  const h = fixture()
  h.invitation()
  const cla = h.makeComment(h.text.cla, 3)
  h.add(cla)
  await commentHold(h, cla)
})

test('A08 reverse consent order does not finalize on the later privacy event', async () => {
  const h = fixture()
  const n = h.invitation()
  const cla = h.makeComment(h.text.cla, 2)
  const privacy = h.makeComment(h.text.public, 3)
  h.add(cla, privacy)
  await commentHold(h, cla)
  await commentHold(h, privacy, 'NEED_CLA')
  assert.match(n.body, /repost the later statement/)
  const corrected = h.makeComment(h.text.cla, 4)
  h.add(corrected)
  assert.equal(await h.commentRun(corrected), 'VERIFIED')
})

test('A09 ordered accepted comments are saved atomically before final authorization', async () => {
  const h = fixture()
  assert.equal(await h.signed(), 'VERIFIED')
  assert.equal(h.writes.length, 1)
  const commit = h.calls.findIndex(mutation)
  assert.ok(commit > h.calls.findIndex(c => c.path.includes('/issues/comments/')))
  assert.ok(h.calls.slice(commit + 1, -1).some(c => c.path.startsWith('/contents/signatures/')))
  const { signedContributors, evidence } = record(h)
  assert.deepEqual(signedContributors.map(row => row.id), [user.id])
  assert.equal(evidence[user.id].statements.cla.statement, h.text.cla)
  assert.equal(evidence[user.id].statements.public.statement, h.text.public)
  assert.equal(last(h).state, 'success')
})

test('A10 required cross-border consent cannot be omitted', async () => {
  const h = fixture({ crossBorder: true })
  h.invitation()
  const cla = h.makeComment(h.text.cla, 4)
  h.add(h.makeComment(h.text.public, 2), cla)
  await commentHold(h, cla)
})

test('A11 separately recorded cross-border consent is bound to the same version', async () => {
  const h = fixture({ crossBorder: true })
  assert.equal(await h.signed(), 'VERIFIED')
  assert.equal(record(h).evidence[user.id].statements.crossBorder.statement, h.text.crossBorder)
  assert.equal(h.writes.length, 1)
})

test('A12 consent and signature are exact statements from the same account and PR', async () => {
  const h = fixture()
  h.invitation()
  const cla = h.makeComment(h.text.cla, 4)
  h.add(h.makeComment(h.text.public, 2, other), h.makeComment(h.text.public, 3, user, 2), cla)
  await commentHold(h, cla)
  for (const body of ['> ' + h.text.cla, h.text.cla + '\n', 'OK ' + h.text.cla, h.text.cla.toLowerCase()]) {
    const altered = h.makeComment(body, 5)
    h.add(altered)
    await commentHold(h, altered, 'IRRELEVANT')
  }
})

test('A13 wrong project, version and mismatched privacy notice cannot be found as evidence', async () => {
  const h = fixture()
  const n = h.invitation()
  n.body = n.body.replace('CLA-PRIVACY.md', 'CLA.md')
  const cla = h.makeComment(h.text.cla, 4)
  h.add(h.makeComment(h.text.public, 2), cla)
  await commentHold(h, cla)
  for (const body of [h.text.cla.replace(S.agreement, S.first), h.text.cla.replace(S.config.project, 'Wrong project')]) {
    await commentHold(h, h.makeComment(body, 5), 'IRRELEVANT')
  }
})

test('A14 API and created-event mismatch, edit history and same-second order are refused', async () => {
  for (const mode of ['event changed', 'consent edited', 'cla edited', 'wrong user', 'same second']) {
    const h = fixture()
    h.invitation()
    const privacy = h.makeComment(h.text.public, 2)
    const cla = h.makeComment(h.text.cla, 4)
    h.add(privacy, cla)
    const event = structuredClone(h.event(cla))
    if (mode === 'event changed') cla.body = 'ordinary comment'
    if (mode === 'consent edited') h.edits.add(privacy.id)
    if (mode === 'cla edited') h.edits.add(cla.id)
    if (mode === 'wrong user') cla.user = other
    if (mode === 'same second') privacy.created_at = privacy.updated_at = cla.created_at
    assert.equal(await h.commentRun(cla, { event }), 'NEED_PRIVACY')
    noGrant(h)
  }
})

test('A15 replay and recheck preserve the first immutable evidence', async () => {
  const h = fixture()
  await h.signed()
  const first = h.records.get(h.recordPath)
  await h.commentRun(h.comments.at(-1))
  const recheck = h.makeComment('recheck', 8)
  h.add(recheck)
  assert.equal(await h.commentRun(recheck), 'VERIFIED')
  assert.equal(h.writes.length, 1)
  assert.equal(h.records.get(h.recordPath), first)
})

test('A16 reuse by numeric identity on another PR despite username change', async () => {
  const h = fixture()
  await h.signed()
  h.reset()
  const renamed = person(user.id, 'renamed-synthetic')
  h.nextPr([renamed])
  assert.equal(await h.run(), 'VERIFIED')
  assert.equal(h.writes.length, 0)
  assert.ok(h.calls.some(c => c.path === '/pulls/2/commits?per_page=100&page=1'))
  assert.equal(last(h).head, S.next)
})

test('A17 usernames do not transfer authorization or owner exemption', async () => {
  const h = fixture()
  await h.signed()
  h.reset()
  h.nextPr([person(other.id, user.login)])
  await hold(h)
  h.nextPr([person(other.id, owner.login)])
  await hold(h)
})

test('A18 ignore ordinary issues, discussions, other comments and closed/non-main PRs', async () => {
  const h = fixture()
  const ordinary = h.makeComment('ordinary feedback', 5)
  await commentHold(h, ordinary, 'IRRELEVANT')
  const event = h.event(h.makeComment(h.text.cla, 6))
  delete event.issue.pull_request
  await hold(h, 'IRRELEVANT', { name: 'issue_comment', event })
  await hold(h, 'IRRELEVANT', { name: 'discussion', event })
  h.pr.state = 'closed'
  await hold(h, 'IRRELEVANT')
  h.pr.state = 'open'
  h.pr.base.ref = 'feature'
  await hold(h, 'IRRELEVANT')
  assert.equal(h.calls.length, 0)
})

test('A19 exempt only confirmed owner authorship', async () => {
  const h = fixture({ authors: [person(owner.id, 'renamed-owner')] })
  assert.equal(await h.run(), 'VERIFIED')
  assert.equal(h.writes.length, 0)
  assert.equal(h.calls.some(mutation), false)
  assert.equal(last(h).state, 'success')
})

test('A20 owner opener cannot exempt external authors', async () => {
  const h = fixture({ authors: [owner, user], opener: owner })
  await hold(h)
})

test('A21 partial signatures authorize storage of the consenting author only', async () => {
  const h = fixture({ authors: [user, other] })
  assert.equal(await h.signed(), 'NEED_PRIVACY')
  assert.deepEqual(record(h).signedContributors.map(row => row.id), [user.id])
  assert.equal(h.statuses.some(s => s.state === 'success'), false)
})

test('A22 all authors sign then new author blocks the new head', async () => {
  const h = fixture({ authors: [user, other] })
  await h.signed()
  assert.equal(await h.signed(other, 5), 'VERIFIED')
  h.reset()
  h.nextPr([user, other, person(900000007)], user, 1)
  await hold(h)
  assert.equal(last(h).head, S.next)
})

test('A23 accept complete 100 and block 101, truncated, duplicate or wrong head', async () => {
  const h = fixture({ authors: Array(100).fill(owner) })
  assert.equal(await h.run(), 'VERIFIED')
  for (const variation of ['over limit', 'truncated', 'duplicate', 'page missing', 'head mismatch']) {
    const invalid = fixture({ authors: Array(100).fill(owner) })
    if (variation === 'over limit') invalid.pr.commits = 101
    if (variation === 'truncated') invalid.pr.commitList.pop()
    if (variation === 'duplicate') invalid.pr.commitList[1] = invalid.pr.commitList[0]
    if (variation === 'head mismatch') invalid.pr.commitList.at(-1).sha = S.first
    if (variation === 'page missing') invalid.hooks.push(call => call.path.includes('/commits?')
      ? reply(invalid.pr.commitList, 200, { link: '<https://example.invalid>; rel="next"' })
      : null)
    await hold(invalid, 'MANUAL_REVIEW')
  }
})

test('A24 unlinked author cannot be replaced by a linked committer', async () => {
  const h = fixture({ authors: [null], opener: owner })
  await hold(h, 'MANUAL_REVIEW')
})

test('A25 coauthors and unknown bots fail closed', async () => {
  for (const message of ['subject\r\n Co-AuThOrEd-by : SYNTHETIC', 'subject\nco-authored-by', 'co_authored_by: synthetic',
    'subject\nCo-authored-by: synthetic\nCo-authored-by: synthetic']) {
    const h = fixture({ authors: [owner] })
    h.pr.commitList[0].commit.message = message
    await hold(h, 'MANUAL_REVIEW')
  }
  for (const author of [{ ...owner, type: 'Bot' }, { ...owner, login: 'synthetic[bot]' }]) {
    const h = fixture({ authors: [author], opener: owner })
    await hold(h, 'MANUAL_REVIEW')
  }
})

test('A26 non-owner opener outside the author set is held', async () => {
  const h = fixture({ authors: [owner], opener: user })
  await hold(h, 'MANUAL_REVIEW')
})

test('A27 disclosed rights limitations enter manual review', async () => {
  for (const body of ['I submit on behalf of a company.', 'Includes third-party copyright.', 'Co-owned contribution.',
    'I cannot grant the rights.', 'I am a minor.']) {
    const h = fixture({ authors: [owner] })
    h.pr.body = body
    await hold(h, 'MANUAL_REVIEW')
    assert.match(h.invites.at(-1).body, /Contact privacy@example.invalid privately/)
    await commentHold(h, h.makeComment('approve CLA', 5, owner), 'IRRELEVANT')
  }
  const disclosed = fixture({ authors: [owner] })
  disclosed.add(disclosed.makeComment('I submit on behalf of a company.', 2, owner))
  await hold(disclosed, 'MANUAL_REVIEW')
})

test('A28 opaque user input cannot join URLs or forge notice provenance', async () => {
  const h = fixture()
  const forged = h.invitation()
  forged.user = user
  const cla = h.makeComment(h.text.cla, 4)
  h.add(h.makeComment(h.text.public, 2), cla)
  await commentHold(h, cla)
  const bad = h.makeComment('synthetic JS and shell metacharacters: ${VALUE} ../https://example.invalid', 6)
  await commentHold(h, bad, 'IRRELEVANT')
  const event = h.event(cla)
  event.issue.number = '../main'
  await commentHold(h, { ...cla, id: Number.MAX_SAFE_INTEGER + 1 }, 'IRRELEVANT')
  await hold(h, 'IRRELEVANT', { name: 'issue_comment', event })
  assert.equal(h.calls.some(c => c.path.includes('example.invalid')), false)
})

test('A29 trusted code and workflow changes are held including renames', async () => {
  for (const change of [{ filename: '.github/workflows/cla.yml' },
    { filename: 'safe-name', previous_filename: 'scripts/cla/verify.mjs' },
    { filename: '.github/actions/cla-assistant/dist/persistence.mjs' }, { filename: 'scripts/cla/tests/example.mjs' }]) {
    const h = fixture({ authors: [owner] })
    h.filesChanged = [change]
    await hold(h, 'MANUAL_REVIEW')
  }
})

test('A30 re-read head and authors before reporting success', async () => {
  const h = fixture({ authors: [owner] })
  let reads = 0
  h.hooks.push(call => {
    if (call.path === '/pulls/1' && ++reads === 2) h.pr = makePr(1, [owner], owner, S.next)
  })
  await hold(h, 'ERROR')
  assert.ok(h.statuses.every(status => status.head === S.head))
})

test('A31 same branch names and stale events cannot cross-authorize heads', async () => {
  const h = fixture({ authors: [owner] })
  const stale = h.lifecycle()
  h.nextPr([user], user, 2)
  await hold(h, 'IRRELEVANT', { event: { ...stale, number: 2, pull_request: { ...stale.pull_request, number: 2 } } })
  assert.equal(h.calls.some(c => c.path.includes('/actions/') || c.path.includes('same-name')), false)
  await hold(h)
  assert.equal(last(h).head, S.next)
})

test('A32 same SHA on two current main PRs cannot receive a transferable success', async () => {
  const h = fixture({ authors: [owner] })
  h.open = [h.pr, makePr(2, [user], user, S.head)]
  await hold(h, 'MANUAL_REVIEW')
})
