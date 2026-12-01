// Modified from StepSecurity contributor-assistant-github-action, Apache-2.0.
// Source: b9bd60bf1b766fa48dae03427059187137236239, src/persistence/persistence.ts.
// Dependencies, routing, templates and blind initialization were removed.
export async function getFileContent(read) {
  return read()
}

function encode(claFileContent) {
  const contentString = JSON.stringify(claFileContent, null, 2)
  return Buffer.from(contentString).toString('base64')
}

export async function createFile(write, expectedHeadOid, claFileContent) {
  return write(expectedHeadOid, encode(claFileContent))
}

export async function updateFile(write, expectedHeadOid, claFileContent, reactedCommitters, updateEvidence) {
  claFileContent.signedContributors.push(...reactedCommitters.newSigned)
  updateEvidence(claFileContent)
  return write(expectedHeadOid, encode(claFileContent))
}
