import { human, id, requireThat, sha } from './protocol.mjs'

const sensitive = /^(?:\.github\/(?:workflows\/|actions\/|CODEOWNERS$)|(?:docs\/cla|scripts\/cla)\/|CLA(?:-PRIVACY)?\.md$|CONTRIBUTING\.md$|CODEOWNERS$|docs\/CODEOWNERS$)/i
const rightsConcern = /(?:\b(?:(?:i am|i'm|contributor is) (?:a )?minor|underage|co[- ]owned|joint copyright|corporate CLA|on behalf of|no right to|cannot grant|rights (?:are )?reserved|rights restrict(?:ed|ion)|third[- ]party (?:copyright|license|rights)|employer owns|withdraw(?:al)?|privacy request)\b)/i
const coauthor = /^[\t >-]*co[ \t_-]*authored[ \t_-]*by\b/im

export const hasRightsConcern = text => typeof text === 'string' && rightsConcern.test(text)

export function current(pr, config, number) {
  return pr?.number === number && pr.state === 'open' && pr.base?.ref === config.base &&
    pr.base?.repo?.id === config.repositoryId && sha(pr.head?.sha) && id(pr.head?.repo?.id)
}

export async function coverage(api, config, pr) {
  requireThat(human(pr.user) && Number.isSafeInteger(pr.commits) && pr.commits >= 1 && pr.commits <= 100,
    'MANUAL_REVIEW')
  requireThat(Array.isArray(pr.labels) && typeof pr.title === 'string' &&
    (pr.body === null || typeof pr.body === 'string'), 'MANUAL_REVIEW')
  requireThat(!pr.labels.some(label => /^(?:cla:manual-review|cla:hold)$/i.test(label.name)) &&
    !rightsConcern.test(pr.title + '\n' + (pr.body ?? '')), 'MANUAL_REVIEW')

  const commits = await api.prCommits(pr.number)
  requireThat(commits.length === pr.commits && commits.at(-1)?.sha === pr.head.sha &&
    new Set(commits.map(commit => commit.sha)).size === commits.length, 'MANUAL_REVIEW')
  const authors = new Set()
  for (const commit of commits) {
    requireThat(sha(commit.sha) && human(commit.author) && typeof commit.commit?.message === 'string' &&
      !coauthor.test(commit.commit.message) && !rightsConcern.test(commit.commit.message), 'MANUAL_REVIEW')
    authors.add(commit.author.id)
  }
  requireThat(pr.user.id === config.ownerId || authors.has(pr.user.id), 'MANUAL_REVIEW')

  requireThat(Number.isSafeInteger(pr.changed_files) && pr.changed_files >= 1 && pr.changed_files <= 300,
    'MANUAL_REVIEW')
  const files = await api.prFiles(pr.number, pr.changed_files)
  requireThat(files.length === pr.changed_files &&
    new Set(files.map(file => file.filename)).size === files.length &&
    files.every(file => typeof file.filename === 'string' && !sensitive.test(file.filename) &&
      !sensitive.test(file.previous_filename ?? '')), 'MANUAL_REVIEW')

  const list = await api.openMainPulls(config.base)
  const same = list.filter(other => other.head?.sha === pr.head.sha)
  requireThat(same.length === 1 && current(same[0], config, pr.number) &&
    same[0].head.repo.id === pr.head.repo.id && same[0].user?.id === pr.user.id, 'MANUAL_REVIEW')
  return [...authors].sort((a, b) => a - b)
}
