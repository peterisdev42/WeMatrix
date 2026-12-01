import { before, human, notice, snapshot, statements, trustedNotice, unedited } from './protocol.mjs'

const authorized = new WeakSet()
export const isAuthorized = candidate => authorized.has(candidate)

const eventWindow = 15 * 60 * 1000

export async function readConsent(api, config, agreement, number, comments, event, now, authors) {
  const text = statements(config, agreement)
  const invitation = notice(config, agreement)
  const sources = comments.filter(comment => comment.body === invitation && trustedNotice(comment) && unedited(comment))
  if (!event) return { needsNotice: sources.length === 0 }
  const kind = Object.keys(text).find(key => text[key] === event.body)
  if (!kind || (kind === 'crossBorder' && !agreement.crossBorder)) return {}
  if (!authors.includes(event.user?.id) || event.user.id === config.ownerId) return {}
  const live = await readCreatedComment(api, number, event, now)
  if (!live) return {}
  const current = snapshot(live, text[kind])
  const source = await newestOriginal(api, sources, number, invitation, current)
  if (!source) return { needsNotice: sources.length === 0 }
  if (kind === 'public') {
    return { consentState: agreement.crossBorder ? 'NEED_PRIVACY' : 'NEED_CLA' }
  }

  const contributor = comments.filter(comment => comment.user?.id === live.user.id && human(comment.user) && unedited(comment))
  const recentPublic = async limit => newestOriginal(api, contributor.filter(comment => comment.body === text.public),
    number, text.public, limit, source)
  if (kind === 'crossBorder') {
    return { consentState: await recentPublic(current) ? 'NEED_CLA' : 'NEED_PRIVACY' }
  }
  const cross = agreement.crossBorder
    ? await newestOriginal(api, contributor.filter(comment => comment.body === text.crossBorder),
      number, text.crossBorder, current, source)
    : null
  if (agreement.crossBorder && !cross) return { consentState: 'NEED_PRIVACY' }
  const publicConsent = await recentPublic(cross ?? current)
  if (!publicConsent) return { consentState: 'NEED_PRIVACY' }

  const candidate = {
      signature: {
        id: live.user.id, name: live.user.login, repoId: config.repositoryId, pullRequestNo: number,
        comment_id: live.id, created_at: live.created_at,
      },
      evidence: { source: 'issue_comment.created', notice: { commentId: source.commentId, createdAt: source.createdAt }, public: publicConsent,
        crossBorder: cross, cla: current },
  }
  for (const proof of Object.values(candidate.evidence)) {
    if (proof && typeof proof === 'object') Object.freeze(proof)
  }
  Object.freeze(candidate.evidence)
  Object.freeze(candidate.signature)
  Object.freeze(candidate)
  authorized.add(candidate)
  return { candidate }
}

export async function readCreatedComment(api, number, event, now) {
  const elapsed = now - Date.parse(event.created_at)
  if (!human(event.user) || !unedited(event) || !(elapsed >= 0 && elapsed <= eventWindow)) return null
  const live = await api.comment(event.id)
  if (!unedited(live) || live.id !== event.id || live.node_id !== event.node_id ||
      !human(live.user) || live.user.id !== event.user.id || live.body !== event.body ||
      live.created_at !== event.created_at || !await api.commentIsOriginal(live, number)) return null
  return live
}

async function newestOriginal(api, comments, number, canonical, limit, after) {
  const ordered = comments.map(comment => ({ comment, evidence: snapshot(comment, canonical) }))
    .filter(({ evidence }) => before(evidence, limit) && (!after || before(after, evidence)))
    .sort((left, right) => right.evidence.commentId - left.evidence.commentId)
  for (const { comment, evidence } of ordered) {
    if (await api.commentIsOriginal(comment, number)) return evidence
  }
  return null
}
