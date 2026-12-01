# CLA acceptance

Use Node 24, Git, Ruby with Psych and patch. Run the same entry point used by the read-only GitHub job.

```sh
node scripts/cla/acceptance.mjs --offline --report-dir .build/cla-acceptance --peer /absolute/path/to/peer-feature-checkout
```

The report includes the complete A01–A55 matrix, six safety mutations, source and tested commit, permissions, evidence files and unresolved external gates. Run both checkouts. Exclude any source, message or personal data from production when attaching evidence.

| Gate | Status at implementation commit |
| --- | --- |
| A01–A55 on macOS Node 24 | 55 assertions passed in both feature checkouts, without skips or todos |
| Full offline report and mutations | Awaiting verified execution at the committed revision |
| GitHub Ubuntu Node 24 | Awaiting hosted feature branch execution |
| Production | BLOCKED_PENDING_APPROVAL_AND_REAL_FORK |

Both signing branches were read through GitHub before implementation. Each contained only README.md, and its active Ruleset blocked force updates and deletion with no bypass list. The Actions activation variable was absent. Actual Event Policy rules remain unverified. This branch contains draft documents and no approved metadata. Refer to [the activation guide](README.md) for owner actions and platform limitations.
