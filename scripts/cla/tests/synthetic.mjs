import assert from 'node:assert/strict'
import { github } from '../github.mjs'
import { hash, notice, statements } from '../protocol.mjs'
import { verify } from '../verify.mjs'

// A missing test transport must fail before it can use global fetch.
globalThis.fetch = () => { throw new Error('External fetch is disabled in synthetic CLA tests') }

export const S = Object.freeze({
  config: { project: 'Synthetic CLA fixture', repository: 'synthetic-owner/synthetic-repo',
    repositoryId: 900000001, ownerId: 900000002, base: 'main',
    recordsBranch: 'cla-signatures', contact: 'privacy@example.invalid', license: 'Synthetic' },
  agreement: '1'.repeat(40), revision: '2'.repeat(40), first: '3'.repeat(40), head: '4'.repeat(40),
  recordHead: '5'.repeat(40), tree: '6'.repeat(40), next: '7'.repeat(40),
  clock: Date.parse('2029-01-01T00:05:00Z'),
})
export const person = (id, login = `synthetic-user-${id}`) => ({ id, login, type: 'User' })
export const owner = person(S.config.ownerId)
export const user = person(900000003)
export const other = person(900000004)

const root = 'https://api.github.com/repos/' + S.config.repository
export const time = i => `2029-01-01T00:00:${String(i).padStart(2, '0')}Z`
export const branch = (name, sha) => ({ ref: 'refs/heads/' + name, object: { type: 'commit', sha } })

export function fixture({ crossBorder = false, authors = [user], opener = authors[0] } = {}) {
  const approvalFields = `\n**Version:** 1.0\n**Effective at (UTC):** ${time(0)}\n**Project:** ${S.config.project}\n**Repository:** https://github.com/${S.config.repository}\n**Project Owner identifier:** GitHub numeric User ID \`${S.config.ownerId}\`\n`
  const files = {
    'CLA.md': '# Contributor License Agreement\n' + approvalFields,
    'CLA-PRIVACY.md': '# CLA Privacy Notice\n' + approvalFields +
      '\n## Cross-border processing\n**Overseas recipients and contacts:** Synthetic recipient.\n**Purpose and method:** Synthetic verification.\n**Rights channels:** Synthetic rights contact.\n',
  }
  const makeup = {
    schemaVersion: 1, repositoryId: S.config.repositoryId, version: '1.0',
    effectiveAt: time(0), approved: true, privacyAssessmentComplete: true,
    crossBorderConsentRequired: crossBorder,
  }
  const data = { files, makeup, pr: makePr(1, authors, opener), filesChanged: [{ filename: 'synthetic.txt' }],
    comments: [], calls: [], unexpected: [], writes: [], statuses: [], invites: [], records: new Map(), recordRevisions: new Map(),
    head: S.recordHead, main: S.revision, trusted: true, hooks: [], edits: new Set(), clock: S.clock,
    comparison: { status: 'ahead', base_commit: { sha: S.agreement }, merge_base_commit: { sha: S.agreement } },
  }
  data.rebuild = () => {
    makeup.documentSha256 = hash(files['CLA.md'])
    makeup.privacySha256 = hash(files['CLA-PRIVACY.md'])
    files['docs/cla/approval.json'] = JSON.stringify(makeup)
    data.agreement = { commit: S.agreement, version: makeup.version, documentSha256: makeup.documentSha256,
      privacySha256: makeup.privacySha256, crossBorder: makeup.crossBorderConsentRequired }
  }
  data.rebuild()
  const serverRepo = { id: S.config.repositoryId, full_name: S.config.repository,
    owner: { id: S.config.ownerId }, default_branch: 'main' }
  data.repo = serverRepo
  data.text = statements(S.config, data.agreement)
  data.makeComment = (body, second, actor = user, number = data.pr.number) => ({
    id: 910000000 + second, user: actor, node_id: 'synthetic_' + number + '_' + second, body,
    created_at: time(second), updated_at: time(second), issue_url: root + '/issues/' + number,
  })
  data.invitation = (second = 1) => {
    const value = data.makeComment(notice(S.config, data.agreement), second,
      { id: 41898282, login: 'github-actions[bot]', type: 'Bot' })
    value.performed_via_github_app = { id: 15368, slug: 'github-actions' }
    data.comments.push(value)
    return value
  }
  data.add = (...entries) => data.comments.push(...entries)
  data.event = (comment, action = 'created') => ({ action, comment, sender: comment.user, repository: serverRepo,
    issue: { number: data.pr.number, state: 'open', repository_url: root, pull_request: {} },
  })
  data.lifecycle = (action = 'opened') => ({
    action, number: data.pr.number, pull_request: structuredClone(data.pr), repository: serverRepo,
  })
  data.run = async (options = {}) => {
    try {
      return await verify({
    api: github(S.config, { token: 'synthetic-token', runId: 900000099, transport }),
    config: S.config, name: 'pull_request_target', event: data.lifecycle(),
    value: S.agreement, revision: S.revision, now: () => data.clock, wait: async () => {},
        ...options,
      })
    } finally {
      if (data.unexpected.length) throw data.unexpected[0]
    }
  }
  data.commentRun = (comment, options) => data.run({ name: 'issue_comment', event: data.event(comment), ...options })
  data.signed = async (actor = user, offset = 0) => {
    if (!data.comments.length) data.invitation()
    const privacy = data.makeComment(data.text.public, 2 + offset, actor)
    const cross = data.makeComment(data.text.crossBorder, 3 + offset, actor)
    const cla = data.makeComment(data.text.cla, 4 + offset, actor)
    data.add(privacy, ...(crossBorder ? [cross] : []), cla)
    return data.commentRun(cla)
  }
  data.reset = () => {
    data.calls.length = 0
    data.writes.length = 0
    data.invites.length = 0
    data.statuses.length = 0
  }
  data.nextPr = (newAuthors, newOpener = newAuthors[0], number = data.pr.number + 1, head = S.next) => {
    data.pr = makePr(number, newAuthors, newOpener, head)
    data.comments = []
  }
  data.route = route
  data.recordPath = `signatures/${S.agreement}/cla.json`

  async function transport(url, request) {
    assert.ok(url.startsWith(root) || url === 'https://api.github.com/graphql')
    assert.equal(request.redirect, 'error')
    assert.equal(request.headers.Authorization, 'Bearer synthetic-token')
    const path = url.replace(root, '').replace('https://api.github.com', '')
    const body = request.body === undefined ? undefined : JSON.parse(request.body)
    const call = { path, method: request.method, body }
    data.calls.push(call)
    for (const hook of data.hooks) {
      const result = await hook(call)
      if (result) return result
    }
    try {
      const response = await route(call)
      assert.ok(response instanceof Response)
      return response
    } catch (error) {
      data.unexpected.push(error)
      throw error
    }
  }

  async function route({ path, method, body }) {
    if (path === '/graphql') {
      assert.equal(method, 'POST')
      const { query, variables } = body
      if (query.startsWith('query ClaComment(')) {
        const comment = data.comments.find(item => item.node_id === variables.node)
        if (!comment) return reply({ data: { node: null } })
        return reply({ data: { node: { id: comment.node_id, body: comment.body, createdAt: comment.created_at,
          lastEditedAt: data.edits.has(comment.id) ? comment.created_at : null, editor: null,
          isMinimized: false, createdViaEmail: false, userContentEdits: { totalCount: 0 },
          pullRequest: { number: Number(comment.issue_url.split('/').at(-1)), repository: { databaseId: S.config.repositoryId } },
        } } })
      }
      if (query.startsWith('query ClaRecord(')) {
        assert.equal(variables.path, data.recordPath)
        assert.equal(variables.owner + '/' + variables.name, S.config.repository)
        return reply({ data: { repository: { object: { oid: variables.commit,
          history: { nodes: [{ oid: variables.commit, author: { email: '41898282+github-actions[bot]@users.noreply.github.com' },
            signature: { isValid: data.trusted, wasSignedByGitHub: data.trusted } }] },
        } } } })
      }
      assert.ok(query.startsWith('mutation ClaRecordWrite('), 'unexpected GraphQL operation')
      assert.deepEqual(variables.input.branch, { repositoryNameWithOwner: S.config.repository, branchName: 'cla-signatures' })
      assert.deepEqual(Object.keys(variables.input.fileChanges), ['additions'])
      assert.equal(variables.input.message.headline, 'Record validated CLA acceptance')
      assert.equal(variables.input.fileChanges.additions.length, 1)
      const { path: written, contents } = variables.input.fileChanges.additions[0]
      assert.equal(written, data.recordPath)
      if (variables.input.expectedHeadOid !== data.head) return reply({ errors: [{ message: 'Expected branch to point to the current head' }] })
      const json = Buffer.from(contents, 'base64').toString('utf8')
      data.writes.push({ path: written, json, expectedHead: data.head })
      data.head = (1000000 + data.writes.length + data.recordRevisions.size).toString(16).padStart(40, '0')
      data.records.set(written, json)
      data.recordRevisions.set(data.head, new Map(data.records))
      return reply({ data: { createCommitOnBranch: { commit: { oid: data.head } } } })
    }
    if (method === 'POST') {
      if (path === '/issues/' + data.pr.number + '/comments') {
        assert.deepEqual(Object.keys(body), ['body'])
        data.invites.push(body)
        const comment = data.invitation()
        comment.body = body.body
        return reply(comment, 201)
      }
      assert.match(path, /^\/statuses\/[a-f0-9]{40}$/)
      assert.equal(body.context, 'license/cla')
      assert.equal(body.target_url, 'https://github.com/' + S.config.repository + '/actions/runs/900000099')
      data.statuses.push({ head: path.split('/').at(-1), ...body })
      return reply(body, 201)
    }
    assert.equal(method, 'GET')
    if (!path) return reply(data.repo)
    if (path === '/git/ref/heads/main') return reply(branch('main', data.main))
    if (path === '/git/ref/heads/cla-signatures') return reply(branch('cla-signatures', data.head))
    if (path === `/compare/${S.agreement}...${S.revision}?per_page=1`) return reply(data.comparison)
    if (path === '/pulls/' + data.pr.number) return reply(data.pr)
    if (path === '/pulls/' + data.pr.number + '/commits?per_page=100&page=1') return reply(data.pr.commitList)
    if (path === '/pulls/' + data.pr.number + '/files?per_page=100&page=1') return reply(data.filesChanged)
    if (path === '/pulls?state=open&base=main&per_page=100&page=1') return reply(data.open ?? [data.pr])
    if (path === '/issues/' + data.pr.number + '/comments?per_page=100&page=1') return reply(data.comments)
    if (path.startsWith('/issues/comments/')) {
      const comment = data.comments.find(item => item.id === Number(path.split('/').at(-1)))
      return comment ? reply(comment) : reply({}, 404)
    }
    if (path.startsWith('/git/commits/')) return reply({ sha: path.split('/').at(-1), tree: { sha: S.tree } })
    if (path === '/git/trees/' + S.tree + '?recursive=1') {
      return reply({ sha: S.tree, truncated: false, tree: [...data.records.keys()].map(path => ({ path, type: 'blob' })) })
    }
    if (path.startsWith('/commits/')) return reply({ sha: path.split('/').at(-1),
      author: { id: 41898282, type: 'Bot' }, files: [{ filename: data.recordPath, status: 'modified' }] })
    if (path.startsWith('/contents/')) {
      const [name, ref] = path.slice('/contents/'.length).split('?ref=')
      assert.match(ref, /^[a-f0-9]{40}$/)
      const contents = name === data.recordPath
        ? (ref === data.head ? data.records : data.recordRevisions.get(ref))?.get(name)
        : data.files[name]
      if (contents === undefined) return reply({}, 404)
      return reply({ path: name, type: 'file', size: Buffer.byteLength(contents), encoding: 'base64',
        content: Buffer.from(contents).toString('base64') })
    }
    assert.fail('unexpected synthetic API route: ' + path)
  }
  return data
}

export function makePr(number, authors, opener, head = S.head) {
  const commits = authors.map((author, i) => ({ sha: i === authors.length - 1 ? head : (100 + i).toString(16).padStart(40, '0'),
    author, committer: owner, commit: { message: 'Synthetic change' } }))
  return {
    id: 920000000 + number, number, state: 'open', head: { sha: head, repo: { id: 930000000 + number }, ref: 'same-name' },
    base: { ref: 'main', repo: { id: S.config.repositoryId } }, user: opener,
    commits: commits.length, commitList: commits, labels: [], title: 'Synthetic PR', body: null, changed_files: 1,
  }
}

export const reply = (payload, status = 200, headers) => new Response(JSON.stringify(payload), { status, headers })
export const mutation = call => call.body?.query?.startsWith('mutation ClaRecordWrite(')
export const noGrant = data => {
  assert.equal(data.writes.length, 0)
  assert.equal(data.calls.filter(mutation).length, 0)
  assert.equal(data.statuses.some(status => status.state === 'success'), false)
}
