# Contributing to WeMatrix

Bug reports, feedback, and discussions are welcome. You can use, modify, fork, and self-host WeMatrix under its open-source license without signing a CLA.

A CLA will be required to merge external copyrightable contributions, including code, documentation, translations, and artwork. It will let WeMatrix distribute the contribution under the AGPL and offer alternative commercial terms under a separate agreement. Contributors retain their copyright.

Signing is currently unavailable and maintainers are holding these contributions. Once the [CLA](CLA.md) is approved, follow the version-specific instructions published there. Individuals must have authority over their work. When an employer or another entity controls the rights, an authorized representative must use the approved entity process. A Git commit, pull request, or DCO sign-off does not grant the planned commercial relicensing rights.

Disclose copied, adapted, third-party, and AI-assisted material and identify any known sources, licenses, and rights limitations. Share private identity details, employment documentation, and agreements only through an approved private channel.

## CLA signing and records

External copyrightable contributions are on hold while [CLA.md](CLA.md) and the [draft privacy notice](CLA-PRIVACY.md) await approval. Do not sign a draft or post private identity or employment documents in public comments. Bug reports, suggestions, and ordinary discussion remain welcome.

The intended signing tool is the unmodified, pinned StepSecurity Contributor Assistant Action. It uses the repository GITHUB_TOKEN and stores public signature metadata in the [cla-signatures branch](https://github.com/peterisdev42/WeMatrix/tree/cla-signatures), with a separate file for each approved agreement commit. The bot's passing result is not proof of legal identity, copyright ownership, or complete authorization.

### Maintainer activation and review

1. Privately document the Project Owner's identity and GitHub ID association. Review the agreement, patent terms, privacy notice, public disclosure, cross-border processing, and retention. Approve the legal and privacy documents explicitly. If prior separate consent is required and cannot be assured before any automatic recording, keep the Action disabled and arrange a lawful private manual acceptance instead.
2. Commit approved texts to main. Only then set the repository Actions variable `CLA_DOCUMENT_SHA` to the full approved commit SHA. Keep all prior versions and records. Check that the signature branch permits ordinary Action writes without allowing force pushes or deletion. Do not pre-create the JSON file.
3. Test with a genuine, voluntary external fork PR: unsigned check, signing, record persistence, recheck, and new commits. Require the actual observed check on main only after validating that it covers the current PR head. Keep other checks; do not treat a skipped check as a signature.
4. Before merging, review the latest PR commits and all actual rights holders, including co-authors, bots, unlinked authors, and PR openers who contributed. The upstream Action reads at most the first 100 commits and does not establish full author coverage; review larger or ambiguous PRs independently or hold them. Verify each applicable signature record, original comment, account ID, approved document SHA, privacy requirements and current successful run. Review source, third-party and corporate rights. If anything is missing or disputed, do not merge.
5. Back up authorization evidence and approved agreement versions securely. Do not edit signature JSON by hand or bypass CLA checks. Handle changes, withdrawal, correction and deletion requests under applicable law.

No custom CLA validation code or modified upstream Action is deployed. The privileged workflow never checks out or executes external PR code.
