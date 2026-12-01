import * as upstream from '../../.github/actions/cla-assistant/dist/persistence.mjs'
import { isAuthorized } from './consent.mjs'
import { before, hash, id, keys, login, requireThat, sha, statements, utc } from './protocol.mjs'

function metadata(config, version) {
  return {
    schemaVersion: 1, repositoryId: config.repositoryId, agreementCommit: version.commit,
    version: version.version, documentSha256: version.documentSha256, privacySha256: version.privacySha256,
  }
}
const checksum = (record, evidence) => hash(JSON.stringify([record, evidence]))
const hold = condition => requireThat(condition, 'MANUAL_REVIEW')

function validSnapshot(item, expected) {
  const fields = expected === undefined ? ['commentId', 'createdAt'] : ['commentId', 'createdAt', 'statement']
  return keys(item, fields) && id(item.commentId) && utc(item.createdAt) &&
    (expected === undefined || item.statement === expected)
}

function validatePair(config, version, signature, evidence) {
  const text = statements(config, version)
  hold(keys(signature, ['id', 'name', 'repoId', 'pullRequestNo', 'comment_id', 'created_at']) &&
    id(signature.id) && signature.id !== config.ownerId && login(signature.name) &&
    signature.repoId === config.repositoryId && id(signature.pullRequestNo))
  hold(keys(evidence, ['source', 'notice', 'public', 'crossBorder', 'cla']) &&
    evidence.source === 'issue_comment.created' && validSnapshot(evidence.notice) &&
    validSnapshot(evidence.public, text.public) && validSnapshot(evidence.cla, text.cla) &&
    signature.comment_id === evidence.cla.commentId && signature.created_at === evidence.cla.createdAt &&
    before(evidence.notice, evidence.public) && before(evidence.public, evidence.cla))
  hold(version.crossBorder
    ? validSnapshot(evidence.crossBorder, text.crossBorder) && before(evidence.public, evidence.crossBorder) &&
      before(evidence.crossBorder, evidence.cla)
    : evidence.crossBorder === null)
}

export function parseRecords(config, version, content) {
  const expected = metadata(config, version)
  const result = JSON.parse(content)
  // Canonical encoding also rejects duplicate JSON object keys.
  hold(content === JSON.stringify(result, null, 2) &&
    keys(result, [...Object.keys(expected), 'signedContributors', 'evidence']))
  for (const [field, value] of Object.entries(expected)) hold(result[field] === value)
  hold(Array.isArray(result.signedContributors) && result.evidence && typeof result.evidence === 'object' &&
    !Array.isArray(result.evidence) && Object.keys(result.evidence).length === result.signedContributors.length)
  const members = new Map()
  for (const row of result.signedContributors) {
    const proof = result.evidence[row?.id]
    hold(keys(proof, ['statements', 'sha256']) && !members.has(row?.id))
    validatePair(config, version, row, proof.statements)
    hold(proof.sha256 === checksum(row, proof.statements))
    members.set(row.id, proof.sha256)
  }
  return { result, members }
}

export async function readRecords(api, config, version) {
  requireThat(sha(version.commit))
  const path = `signatures/${version.commit}/cla.json`
  const head = await api.branchHead(config.recordsBranch)
  const existing = await upstream.getFileContent(() => api.recordFile(path, head))
  if (existing === null) {
    return { head, path, members: new Map(), result: null }
  }
  hold(await api.recordCommitTrusted(path, head))
  return { head, path, ...parseRecords(config, version, existing) }
}

export async function persist(api, config, version, candidate, preflight, wait = delay) {
  requireThat(isAuthorized(candidate))
  const { signature, evidence } = candidate
  validatePair(config, version, signature, evidence)
  for (let attempt = 0; attempt < 4; attempt++) {
    const state = await readRecords(api, config, version)
    if (state.members.has(signature.id)) return state
    await preflight()
    const proof = { statements: evidence, sha256: checksum(signature, evidence) }
    const write = (expectedHeadOid, encoded) => api.commitRecord(state.path, expectedHeadOid, encoded)
    const expectedMembers = new Map(state.members).set(signature.id, proof.sha256)
    try {
      if (state.result === null) {
        await upstream.createFile(write, state.head, {
          ...metadata(config, version), signedContributors: [signature], evidence: { [signature.id]: proof },
        })
      } else {
        await upstream.updateFile(write, state.head, state.result, { newSigned: [signature] }, record => {
          record.evidence[signature.id] = proof
        })
      }
    } catch (error) {
      if (!['CONFLICT', 'UNCERTAIN'].includes(error.code)) throw error
      const reread = await readRecords(api, config, version)
      if (reread.members.has(signature.id)) {
        for (const [user, expected] of state.members) hold(reread.members.get(user) === expected)
        return reread
      }
      if (attempt === 3) throw error
      await wait(attempt)
      continue
    }
    const reread = await readRecords(api, config, version)
    for (const [user, expected] of expectedMembers) hold(reread.members.get(user) === expected)
    return reread
  }
  requireThat(false)
}

async function delay(attempt) {
  await new Promise(resolve => setTimeout(resolve, 125 * 2 ** attempt + Math.floor(Math.random() * 100)))
}
