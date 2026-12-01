import { ClaError, botId, id, requireThat, sha } from './protocol.mjs'

const commentQuery = `query ClaComment($node: ID!) {
  node(id: $node) { ... on IssueComment {
    id body createdAt lastEditedAt editor { login }
    isMinimized createdViaEmail userContentEdits(first: 1) { totalCount }
    pullRequest { number repository { databaseId } }
  } }
}`
const recordQuery = `query ClaRecord($owner: String!, $name: String!, $commit: String!, $path: String!) {
  repository(owner: $owner, name: $name) {
    object(expression: $commit) { ... on Commit {
      oid history(first: 1, path: $path) { nodes {
        oid author { email } signature { isValid wasSignedByGitHub }
      } }
    } }
  }
}`
const mutation = `mutation ClaRecordWrite($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}`
const clauses = new Set(['DISABLED', 'PENDING', 'NEED_PRIVACY', 'NEED_CLA', 'MANUAL_REVIEW', 'VERIFIED', 'ERROR'])
const documentPaths = new Set(['CLA.md', 'CLA-PRIVACY.md', 'docs/cla/approval.json'])
const recordPath = value => typeof value === 'string' && /^signatures\/[a-f0-9]{40}\/cla\.json$/.test(value)
const isEncoded = value => typeof value === 'string' && value.length < 1_300_000 &&
  /^[\w+/=\r\n]+$/.test(value) && Buffer.from(value, 'base64').toString('base64') === value.replace(/[\r\n]/g, '')

export function github(config, { token, runId, transport = globalThis.fetch }) {
  requireThat(typeof token === 'string' && token.length > 0 && id(runId) &&
    /^[a-z\d-]+\/[a-z\d-]+$/i.test(config.repository))
  const prefix = `/repos/${config.repository}`
  let remaining = 130
  let statusRemaining = 2

  async function request(path, options = {}) {
    const { method = 'GET', body, uncertain = false, readOnly = method === 'GET' } = options
    requireThat((path.startsWith(prefix + '/') || path === prefix || path === '/graphql') && (!path.includes('..') || /^\/repos\/[\w-]+\/[\w-]+\/compare\/[a-f0-9]{40}\.\.\.[a-f0-9]{40}\?per_page=1$/.test(path)))
    for (let attempt = 0; attempt < 3; attempt++) {
      requireThat(path.startsWith(prefix + '/statuses/') ? statusRemaining-- > 0 : remaining-- > 0)
      let response
      try {
        response = await transport('https://api.github.com' + path, {
          method, redirect: 'error', signal: AbortSignal.timeout(4500),
          headers: {
            Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28',
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        })
      } catch {
        if (uncertain) throw new ClaError('UNCERTAIN')
        if (readOnly && attempt < 2) continue
        throw new ClaError('ERROR')
      }
      const transient = response.status === 429 || response.status >= 500
      if (transient && uncertain) throw new ClaError('UNCERTAIN')
      if (transient && readOnly && attempt < 2) continue
      if (response.status === 409 && uncertain) throw new ClaError('CONFLICT')
      if (!response.ok) {
        const error = new ClaError('ERROR')
        error.http = response.status
        throw error
      }
      try {
        const output = await response.json()
        return { output, headers: response.headers }
      } catch {
        if (readOnly && attempt < 2) continue
        throw new ClaError(uncertain ? 'UNCERTAIN' : 'ERROR')
      }
    }
  }

  const rest = async (path = '', options) => (await request(prefix + path, options)).output
  const graph = async (query, variables, write = false) => {
    const { output } = await request('/graphql', { method: 'POST', body: { query, variables }, uncertain: write, readOnly: !write })
    if (output.errors?.length) {
      const conflict = write && output.errors.length === 1 &&
        /^(?:Expected branch to point to|The branch head does not match|Expected head OID)/i.test(output.errors[0].message)
      throw new ClaError(conflict ? 'CONFLICT' : 'ERROR')
    }
    requireThat(output.data)
    return output.data
  }
  const numberPath = (part, number, end = '') => {
    requireThat(id(number))
    return `/${part}/${number}${end}`
  }
  async function pages(path, max) {
    const items = []
    for (let page = 1; page <= max; page++) {
      const separator = path.includes('?') ? '&' : '?'
      const { output, headers } = await request(prefix + path + separator + 'per_page=100&page=' + page)
      requireThat(Array.isArray(output) && output.length <= 100)
      items.push(...output)
      if (!/;\s*rel="next"/i.test(headers.get('link') ?? '')) return items
      requireThat(output.length === 100)
    }
    throw new ClaError('MANUAL_REVIEW')
  }
  const readFile = async (path, revision) => {
    requireThat(sha(revision))
    const file = await rest(`/contents/${path}?ref=${revision}`)
    requireThat(file.path === path && file.type === 'file' && file.encoding === 'base64' &&
      Number.isSafeInteger(file.size) && isEncoded(file.content))
    const content = Buffer.from(file.content, 'base64')
    requireThat(file.size === content.length)
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content)
  }
  return Object.freeze({
    repo: () => rest(),
    async branchHead(branch) {
      requireThat(branch === config.base || branch === config.recordsBranch)
      const ref = await rest('/git/ref/heads/' + branch)
      requireThat(ref.ref === 'refs/heads/' + branch && ref.object?.type === 'commit' && sha(ref.object.sha))
      return ref.object.sha
    },
    compare(from, to) {
      requireThat(sha(from) && sha(to))
      // This is the single intentional two-dot/three-dot REST compare separator.
      return compareCommits(from, to)
    },
    file(path, revision) {
      requireThat(documentPaths.has(path))
      return readFile(path, revision)
    },
    pull: number => rest(numberPath('pulls', number)),
    prCommits: number => pages(numberPath('pulls', number, '/commits'), 1),
    prFiles: number => pages(numberPath('pulls', number, '/files'), 3),
    openMainPulls: base => {
      requireThat(base === config.base)
      return pages('/pulls?state=open&base=main', 5)
    },
    comments: number => pages(numberPath('issues', number, '/comments'), 3),
    comment: commentId => rest(numberPath('issues/comments', commentId)),
    async commentIsOriginal(comment, number) {
      const { node } = await graph(commentQuery, { node: comment.node_id })
      return node?.id === comment.node_id && node.body === comment.body &&
        node.createdAt === comment.created_at && node.lastEditedAt === null && node.editor === null &&
        node.isMinimized === false && node.createdViaEmail === false && node.userContentEdits?.totalCount === 0 &&
        node.pullRequest?.number === number && node.pullRequest.repository?.databaseId === config.repositoryId
    },
    async recordFile(path, revision) {
      requireThat(recordPath(path))
      try {
        return await readFile(path, revision)
      } catch (error) {
        if (error.http !== 404) throw error
        const commit = await rest('/git/commits/' + revision)
        requireThat(commit.sha === revision && sha(commit.tree?.sha))
        const tree = await rest('/git/trees/' + commit.tree.sha + '?recursive=1')
        requireThat(tree.sha === commit.tree.sha && tree.truncated === false && Array.isArray(tree.tree))
        const ancestorPaths = ['signatures', path.slice(0, path.lastIndexOf('/'))]
        requireThat(!tree.tree.some(entry => entry.path === path || entry.path.startsWith(path + '/') ||
          ancestorPaths.includes(entry.path) && entry.type !== 'tree'))
        return null
      }
    },
    async recordCommitTrusted(path, revision) {
      requireThat(recordPath(path) && sha(revision))
      const [owner, name] = config.repository.split('/')
      const { repository } = await graph(recordQuery, { owner, name, commit: revision, path })
      const object = repository?.object
      const last = object?.history?.nodes?.[0]
      if (object?.oid !== revision || !sha(last?.oid) || last.signature?.isValid !== true ||
          last.signature.wasSignedByGitHub !== true ||
          last.author?.email !== `${botId}+github-actions[bot]@users.noreply.github.com`) return false
      const commit = await rest('/commits/' + last.oid)
      return commit.sha === last.oid && commit.author?.id === botId && commit.author.type === 'Bot' &&
        commit.files?.length === 1 && commit.files[0].filename === path &&
        ['added', 'modified'].includes(commit.files[0].status)
    },
    async commitRecord(path, expectedHeadOid, contents) {
      requireThat(recordPath(path) && sha(expectedHeadOid) && isEncoded(contents))
      const data = await graph(mutation, { input: {
        branch: { repositoryNameWithOwner: config.repository, branchName: config.recordsBranch },
        expectedHeadOid, fileChanges: { additions: [{ path, contents }] },
        message: { headline: 'Record validated CLA acceptance' },
      } }, true)
      if (!sha(data.createCommitOnBranch?.commit?.oid)) throw new ClaError('UNCERTAIN')
    },
    postNotice(number, body) {
      return rest(numberPath('issues', number, '/comments'), { method: 'POST', body: { body } })
    },
    status(head, state) {
      requireThat(sha(head) && clauses.has(state))
      const githubState = { VERIFIED: 'success', ERROR: 'error', PENDING: 'pending' }[state] ?? 'failure'
      return rest('/statuses/' + head, { method: 'POST', body: {
        state: githubState, context: 'license/cla', description: state,
        target_url: `https://github.com/${config.repository}/actions/runs/${runId}`,
      } })
    },
  })

  async function compareCommits(from, to) {
    return rest(`/compare/${from}...${to}?per_page=1`)
  }
}
