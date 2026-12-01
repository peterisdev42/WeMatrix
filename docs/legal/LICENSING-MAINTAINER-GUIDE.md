# WeMatrix licensing maintainer guide

For the external contribution policy, follow [Contributing](../../CONTRIBUTING.md).

## Hold external contributions during initial setup

Keep copyrightable external changes out of the project until lawful intake is approved and verified.

1. Have the owner establish who can authorize the initial code and each asset, including any employment, prior assignment, copied or AI-assisted material and third-party rights. Record evidence privately.
2. Before the initial publication, have the confirmed rights holder authorize the exact initial tree. For a new repository, a confirmed owner can bootstrap that tree under a recorded review before opening ordinary merges. During the hold, enforce a write freeze or a protected-branch ruleset requiring PRs and review by confirmed rights reviewers. Any controlled bootstrap exception needs written authority and an audit record.
3. Review the exact PR head, complete paginated commit history, author and co-author identities, rights to included content, and scope of any ownership proof. If identity, pagination, rights, or the latest head cannot be verified, withhold approval. Invalidate approvals on new commits and verify the head again before merge. Apply the same process to owners, bots, and elevated roles.
4. Protect the default branch against direct pushes, deletion, force pushes and bypass by ordinary maintainers. Require review for changes to legal docs, workflows, build gate and reviewer configuration using CODEOWNERS or the applicable ruleset once the real reviewer team is confirmed. Existing GitHub settings and protection must be verified by an authorized maintainer. Keep merge queue off until its required checks have been tested.
5. The repository CI check is named `Licensing metadata and build`. It checks text and build evidence. It provides no contributor-identity status. Confirm the check name and its GitHub Actions source in the live repository before making it required.

No privileged workflow runs fork code. The current metadata and build workflow uses read-only `pull_request` with no deployment secrets. Keep rights evidence and approved exceptions private, with backups, access reviews and an audit trail.

## Ongoing handling

For a copyright dispute, preserve evidence, hold affected merges and releases, and obtain a rights determination before resuming. Resolve missing historical rights through an authorized grant, removal, or lawful replacement.

Refer commercial inquiries to the authorized rights holder or representative using the [commercial licensing policy](../../LICENSE-COMMERCIAL.md). Review the exact licensing scope and third-party obligations before agreeing to commercial terms. Follow the [deployment guide](DEPLOYMENT.md) for each public distribution.
