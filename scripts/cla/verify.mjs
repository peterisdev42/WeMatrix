import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { approval } from './approval.mjs'
import { config as production } from './config.mjs'
import { readConsent, readCreatedComment } from './consent.mjs'
import { coverage, current, hasRightsConcern } from './contributors.mjs'
import { github } from './github.mjs'
import { manual, human, id, notice, requireThat, sha, statements, trustedNotice } from './protocol.mjs'
import { persist, readRecords } from './records.mjs'

const prActions = new Set(['opened', 'synchronize', 'reopened', 'edited'])
const allowedStates = new Set(['MANUAL_REVIEW', 'NEED_PRIVACY', 'NEED_CLA'])

function identify(config, name, event, value) {
  const repository = event.repository
  if (repository?.id !== config.repositoryId || repository.full_name !== config.repository ||
      repository.owner?.id !== config.ownerId) return null
  if (name === 'pull_request_target' && prActions.has(event.action) && id(event.number) &&
      event.pull_request?.number === event.number && id(event.pull_request.id) &&
      event.pull_request.base?.ref === config.base && event.pull_request.state === 'open' &&
      sha(event.pull_request.head?.sha)) {
    return { number: event.number, head: event.pull_request.head.sha, prId: event.pull_request.id }
  }
  if (name !== 'issue_comment' || event.action !== 'created' || !event.issue?.pull_request ||
      event.issue.state !== 'open' || !id(event.issue.number) || !id(event.comment?.id) ||
      !human(event.comment.user) || event.comment.user.id !== event.sender?.id) return null
  const comment = event.comment
  const prefix = `https://api.github.com/repos/${config.repository}/issues/`
  if (comment.issue_url !== prefix + event.issue.number || event.issue.repository_url !== prefix.slice(0, -8)) return null
  const valid = sha(value) && Object.values(statements(config, { commit: value })).includes(comment.body)
  if (!valid && comment.body !== 'recheck') return null
  return { number: event.issue.number, comment }
}

export async function verify({ api, config, name, event, value, revision, now = Date.now, wait }) {
  const target = identify(config, name, event, value)
  if (!target) return 'IRRELEVANT'
  const repo = await api.repo()
  requireThat(repo.id === config.repositoryId && repo.full_name === config.repository &&
    repo.owner?.id === config.ownerId && repo.default_branch === config.base)
  const pr = await api.pull(target.number)
  if (!current(pr, config, target.number) || (target.head && (target.head !== pr.head.sha || target.prId !== pr.id))) {
    return 'IRRELEVANT'
  }

  const head = pr.head.sha
  let state
  try {
    const version = await approval(api, config, value, revision, now())
    if (!version) {
      state = 'DISABLED'
    } else {
      // Any successful status is preceded by a current pending one on the exact same head.
      await writeStatus(api, head, 'PENDING')
      const authors = await coverage(api, config, pr)
      if (target.comment && target.comment.user.id !== config.ownerId && !authors.includes(target.comment.user.id)) {
        state = 'MANUAL_REVIEW'
      } else {
        const refreshed = async () => {
          const latest = await api.pull(target.number)
          requireThat(current(latest, config, target.number) && latest.id === pr.id &&
            latest.head.sha === head && latest.head.repo.id === pr.head.repo.id && latest.user?.id === pr.user.id)
          const latestAuthors = await coverage(api, config, latest)
          requireThat(latestAuthors.join(',') === authors.join(','))
          const liveVersion = await approval(api, config, value, revision, now())
          requireThat(JSON.stringify(liveVersion) === JSON.stringify(version))
        }
        state = await verifyEvidence({
          api, config, version, authors, target, refreshed, now: now(), wait,
        })
      }
    }
  } catch (error) {
    if (error.code === 'STATUS_WRITE') throw error
    state = allowedStates.has(error.code) ? error.code : 'ERROR'
    if (state === 'MANUAL_REVIEW' && !target.comment) {
      try {
        await postOnce(api, target.number, manual(config.contact))
      } catch {
        state = 'ERROR'
      }
    }
  }
  await writeStatus(api, head, state)
  return state
}

async function verifyEvidence({ api, config, version, authors, target, refreshed, now, wait }) {
  const comments = await api.comments(target.number)
  requireThat(!comments.some(comment => human(comment.user) && authors.includes(comment.user.id) &&
    hasRightsConcern(comment.body)), 'MANUAL_REVIEW')
  const required = authors.filter(author => author !== config.ownerId)
  if (!required.length) {
    if (target.comment && !await readCreatedComment(api, target.number, target.comment, now)) return 'MANUAL_REVIEW'
    await refreshed()
    return 'VERIFIED'
  }
  const record = await readRecords(api, config, version)
  const missing = required.filter(user => !record.members.has(user))
  if (!missing.length) {
    if (target.comment && !await readCreatedComment(api, target.number, target.comment, now)) return 'MANUAL_REVIEW'
    await refreshed()
    const latest = await readRecords(api, config, version)
    requireThat(latest.head === record.head && required.every(user => latest.members.get(user) === record.members.get(user)))
    return 'VERIFIED'
  }

  const signing = target.comment?.body === 'recheck' ? null : target.comment
  const consent = await readConsent(api, config, version, target.number, comments, signing, now, authors)
  if (!consent.candidate) {
    if (consent.needsNotice) await postOnce(api, target.number, notice(config, version), comments)
    return consent.consentState ?? 'NEED_PRIVACY'
  }
  const updated = await persist(api, config, version, consent.candidate, refreshed, wait)
  if (!required.every(user => updated.members.has(user))) return 'NEED_PRIVACY'
  await refreshed()
  const final = await readRecords(api, config, version)
  requireThat(final.head === updated.head && required.every(user => final.members.get(user) === updated.members.get(user)))
  return 'VERIFIED'
}

async function postOnce(api, number, body, existing) {
  const comments = existing ?? await api.comments(number)
  if (!comments.some(comment => comment.body === body && trustedNotice(comment))) {
    await api.postNotice(number, body)
  }
}

async function writeStatus(api, head, state) {
  try {
    await api.status(head, state)
  } catch {
    const error = new Error('STATUS_WRITE')
    error.code = 'STATUS_WRITE'
    throw error
  }
}

async function main() {
  if (process.argv[2] === '--self-test') {
    const { runTests } = await import('./test-runner.mjs')
    return runTests({ emit: true })
  }
  const env = process.env
  requireThat(env.GITHUB_REPOSITORY === production.repository && env.GITHUB_REF === 'refs/heads/main' &&
    env.GITHUB_WORKFLOW_REF === `${production.repository}/.github/workflows/cla.yml@refs/heads/main` &&
    sha(env.GITHUB_WORKFLOW_SHA) && env.GITHUB_SHA === env.GITHUB_WORKFLOW_SHA &&
    /^\d+$/.test(env.GITHUB_RUN_ID ?? ''))
  const state = await verify({
    api: github(production, { token: env.GITHUB_TOKEN, runId: Number(env.GITHUB_RUN_ID) }),
    config: production, name: env.GITHUB_EVENT_NAME,
    event: JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8')),
    value: env.CLA_DOCUMENT_SHA, revision: env.GITHUB_WORKFLOW_SHA,
  })
  console.log(state)
  if (state === 'ERROR') process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.code === 'STATUS_WRITE'
      ? 'STATUS_WRITE_FAILED. Freeze external merges and review any existing license/cla statuses.'
      : 'CLA_ERROR. Review trusted workflow configuration and freeze external merges if a prior status exists.')
    process.exitCode = 1
  })
}
