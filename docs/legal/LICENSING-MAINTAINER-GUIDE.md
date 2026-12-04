# WeMatrix licensing maintainer guide

For the versioned StepSecurity workflow, follow the [maintainer activation and verification instructions](../../CONTRIBUTING.md#maintainer-activation-and-review).

## Hold external contributions during initial setup

The [proposed v1.0 CLA](../../CLA.md) is pending approval. The [contribution policy](../../CONTRIBUTING.md) invites feedback. Keep copyrightable external changes out of the project until intake is verified.

1. Have the owner establish who can authorize the initial code and each asset, including any employment, prior assignment, copied or AI-assisted material and third-party rights. Record evidence privately.
2. Before the initial publication, have the confirmed rights holder authorize the exact initial tree. For a new repository, a confirmed owner can bootstrap that tree under a recorded review before opening ordinary merges. During the hold, enforce a write freeze or a protected-branch ruleset requiring PRs and review by confirmed rights reviewers. Any controlled bootstrap exception needs written authority and an audit record.
3. Review the exact PR head, complete paginated commit history, author and co-author identities, rights to included content, and scope of any ownership proof. If identity, pagination, rights, or the latest head cannot be verified, withhold approval. Invalidate approvals on new commits and verify the head again before merge. Apply the same process to owners, bots, and elevated roles.
4. Protect the default branch against direct pushes, deletion, force pushes and bypass by ordinary maintainers. Require review for changes to CLA and legal docs, workflows, build gate and reviewer configuration using CODEOWNERS or the applicable ruleset once the real reviewer team is confirmed. Existing GitHub settings and protection must be verified by an authorized maintainer. Keep merge queue off until its required checks have been tested.
5. The repository CI check is named `Licensing metadata and build`. It checks text and build evidence. It provides no CLA or contributor-identity status. Confirm the check name and its GitHub Actions source in the live repository before making it required.

## Earlier signing proposal

This section records the earlier hosted-App proposal for historical reference. Follow the current StepSecurity workflow instructions above.

The candidate signing service is the [CLA Assistant GitHub App](https://github.com/apps/cla-assistant). The hosted service connects a repository to a CLA Gist and stores signing records as a third-party processor. Keep it uninstalled while the draft is pending.

1. Approve the actual recipient, individual and entity text, jurisdiction, effective version, signatory rules, privacy notice, record storage, retention and processor terms. Publish the final agreement and matching instructions.
2. Install the App for this repository only, after reviewing requested repository and OAuth scopes and the hosted data handling policy. Do not add a broad PAT or place credentials in the repository. Link the approved agreement text in a maintainer-controlled Gist and record its revision and SHA-256. Preserve a controlled private export of evidence and protect it against modification or loss. Confirm whether the hosted service meets identity, revision, export, retention and privacy requirements before collecting signatures.
3. Where coverage is confirmed, require the actual App check name with the installed App as the expected source. Discover the name on a real PR before saving branch protection rules. Keep a private, auditable reviewer record binding the GitHub identity, signature time, immutable agreement version, capacity (individual/entity), covered commits and any written exception to the exact head. Independently verify every paginated commit and co-author, any entity authority and the agreement revision. Keep this manual check required for requirements the service cannot enforce. If data is missing or unavailable, hold the merge.
4. Verify a real fork PR with an unsigned author, completed signature, multiple authors, a new unsigned co-author, a prior version, an entity with unconfirmed authority, service or credential outage, missing API pages, and a fork attempting to change signing controls. Confirm required review resets after changes. Record evidence and checks against the exact head. If using a merge queue later, verify each required check on its merge-group commit. Resume intake only after a verified gate is in place. Use the existing hold if verification fails.

No privileged workflow runs fork code. The current metadata and build workflow uses read-only `pull_request` with no deployment or signing secrets. Keep signatory evidence and approved exceptions private, with backups, access reviews and an audit trail.

## Ongoing handling

For a new CLA version, record the old and new immutable text and dates, obtain a decision on re-signing, and pause merges until the required signatures are verified. For entity contributions, verify the signatory and the authority of covered employees privately. For a copyright dispute, preserve evidence, hold affected merges and releases, and obtain a rights determination before resuming. Resolve missing historical rights through an authorized grant, removal, or lawful replacement.

Use the approved private channel for signing data access or deletion requests and follow the retention policy. Refer commercial inquiries to the authorized rights holder or representative using the [commercial licensing policy](../../LICENSE-COMMERCIAL.md). Review the exact licensing scope and third-party obligations before agreeing to commercial terms. Follow the [deployment guide](DEPLOYMENT.md) for each public distribution.
