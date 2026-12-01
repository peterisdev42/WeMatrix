import { draft, hash, id, keys, requireThat, sha, utc } from './protocol.mjs'

export async function approval(api, config, value, revision, now) {
  if (!value) return null
  requireThat(sha(value) && sha(revision))
  const currentMain = await api.branchHead(config.base)
  requireThat(currentMain === revision)
  if (value !== currentMain) {
    const compare = await api.compare(value, currentMain)
    requireThat(compare.status === 'ahead' && compare.base_commit?.sha === value &&
      compare.merge_base_commit?.sha === value)
  }

  const document = await api.file('CLA.md', value)
  if (draft.test(document)) return null
  const privacy = await api.file('CLA-PRIVACY.md', value)
  if (draft.test(privacy)) return null

  const raw = await api.file('docs/cla/approval.json', value)
  const approvalAtMain = await api.file('docs/cla/approval.json', currentMain)
  requireThat(raw === approvalAtMain)
  const data = JSON.parse(raw)
  requireThat(keys(data, ['schemaVersion', 'repositoryId', 'version', 'documentSha256', 'privacySha256',
    'effectiveAt', 'approved', 'privacyAssessmentComplete', 'crossBorderConsentRequired']))
  requireThat(data.schemaVersion === 1 && id(data.repositoryId) && data.repositoryId === config.repositoryId &&
    data.approved === true && data.privacyAssessmentComplete === true &&
    typeof data.crossBorderConsentRequired === 'boolean' && /^\d{1,3}\.\d{1,3}(?:\.\d{1,3})?$/.test(data.version) &&
    utc(data.effectiveAt) && Date.parse(data.effectiveAt) <= now &&
    hash(document) === data.documentSha256 && hash(privacy) === data.privacySha256)
  for (const [text, heading] of [[document, 'Contributor License Agreement'], [privacy, 'CLA Privacy Notice']]) {
    requireThat(text.startsWith(`# ${heading}\n`) &&
      text.includes(`**Version:** ${data.version}\n`) &&
      text.includes(`**Effective at (UTC):** ${data.effectiveAt}\n`) &&
      text.includes(`**Project:** ${config.project}\n`) &&
      text.includes(`**Repository:** https://github.com/${config.repository}\n`) &&
      text.includes(`**Project Owner identifier:** GitHub numeric User ID \`${config.ownerId}\`\n`))
  }
  if (data.crossBorderConsentRequired) {
    const section = privacy.split(/^## Cross-border processing\n/m)[1]?.split(/^## /m)[0] ?? ''
    const required = ['Overseas recipients and contacts', 'Purpose and method', 'Rights channels']
    const lines = section.split('\n')
    let previous = -1
    for (const label of required) {
      const prefix = `**${label}:** `
      const position = lines.findIndex(line => line.startsWith(prefix) && line.slice(prefix.length).trim().length > 0)
      requireThat(position > previous)
      previous = position
    }
  }
  return Object.freeze({
    commit: value,
    version: data.version,
    documentSha256: data.documentSha256,
    privacySha256: data.privacySha256,
    crossBorder: data.crossBorderConsentRequired,
  })
}
