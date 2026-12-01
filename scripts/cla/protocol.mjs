import { createHash } from 'node:crypto'

export const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value)
export const id = value => Number.isSafeInteger(value) && value > 0
export const hash = value => createHash('sha256').update(value).digest('hex')
export const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
export const login = value => typeof value === 'string' && /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(value)
export const utc = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().replace('.000Z', 'Z') === value

export const botId = 41898282
export const appId = 15368
export const draft = /\bDRAFT\b|NOT FOR SIGNATURE|NOT (?:YET )?EFFECTIVE|PENDING APPROVAL|UNAPPROVED|\[LEGAL NAME OF LICENSOR\]/i
export const keys = (object, allowed) => object && typeof object === 'object' && !Array.isArray(object) &&
  Object.keys(object).length === allowed.length && allowed.every(key => Object.hasOwn(object, key))

export class ClaError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

export function requireThat(condition, code = 'ERROR') {
  if (!condition) throw new ClaError(code)
}

export function statements(config, agreement) {
  const { project } = config
  const { commit } = agreement
  return {
    public: `I separately consent to the public recording of my CLA acceptance for ${project} under the CLA Privacy Notice at commit ${commit}.`,
    crossBorder: `I separately consent to the cross-border processing described in the CLA Privacy Notice for ${project} at commit ${commit}.`,
    cla: `I agree to the CLA for ${project} at commit ${commit}.`,
  }
}

export function notice(config, agreement) {
  const root = `https://github.com/${config.repository}/blob/${agreement.commit}`
  const text = statements(config, agreement)
  return [
    '### Contributor License Agreement',
    `Read the [CLA](${root}/CLA.md) and [CLA Privacy Notice](${root}/CLA-PRIVACY.md) before making a decision.`,
    'You keep your copyright and grant broad non-exclusive, transferable and sublicensable rights, including commercial, proprietary and cross-project use. Existing public licenses remain in force. Future releases may use different terms. The CLA includes a limited patent grant and authority and provenance representations.',
    'GitHub hosts the public comments. The project copies required acceptance evidence to a public branch, where others may copy it.',
    agreement.crossBorder
      ? `Read the [cross-border disclosure](${root}/CLA-PRIVACY.md#cross-border-processing) for the recipient, purpose, method and rights channels. Cross-border consent is a separate comment.`
      : 'Read the Privacy Notice for the approved cross-border arrangements and applicable rights.',
    `Contact ${config.contact} privately before posting if public recording is unacceptable or authority needs review. Keep private details out of comments.`,
    'Post each required line as a separate, new comment in the order shown. Wait for the previous comment to be visible before posting the next. If GitHub timestamps consecutive comments in the same second, repost the later statement so their order can be verified.',
    ['```text', text.public, ...(agreement.crossBorder ? [text.crossBorder] : []), text.cla, '```'].join('\n'),
  ].join('\n\n')
}

export const manual = contact => `CLA HOLD. Contact ${contact} privately if rights or privacy require review. Use new comments in the published order if evidence is missing or its order cannot be verified.`

export function human(user) {
  return id(user?.id) && user.type === 'User' && login(user.login)
}

export function trustedNotice(comment) {
  return comment?.user?.id === botId && comment.user.type === 'Bot' &&
    comment.performed_via_github_app?.id === appId && comment.performed_via_github_app.slug === 'github-actions'
}

export function before(first, second) {
  return first.createdAt < second.createdAt && first.commentId < second.commentId
}

export function snapshot(comment, canonical) {
  return { commentId: comment.id, createdAt: comment.created_at, statement: canonical }
}

export function unedited(comment) {
  return id(comment?.id) && utc(comment.created_at) && comment.updated_at === comment.created_at &&
    typeof comment.node_id === 'string' && /^[\w+/=-]{1,128}$/.test(comment.node_id)
}
