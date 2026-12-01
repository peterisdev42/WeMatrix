# CLA acceptance

Use Node 24, Git, Ruby with Psych and patch. Run the same entry point used by the read-only GitHub job.

```sh
node scripts/cla/acceptance.mjs --offline --report-dir .build/cla-acceptance --peer /absolute/path/to/peer-feature-checkout
```

The report includes the complete A01–A55 matrix, six safety mutations, source and tested commit, permissions, evidence files and unresolved external gates. Run both checkouts. Exclude any source, message or personal data from production when attaching evidence.

| Gate | Verified evidence |
| --- | --- |
| macOS ARM64 Node 24.13.1 | A01–A55 passed, zero skips or todos, six safety mutations detected |
| GitHub Ubuntu x64 Node 24 | A01–A55 passed, zero skips or todos, six safety mutations detected in the [implementation run](https://github.com/peterisdev42/WeMatrix/actions/runs/46626636475). The [feature branch runs](https://github.com/peterisdev42/WeMatrix/actions?query=branch%3Acodex%2Fcla-security-privacy+workflow%3A%22CLA+offline+acceptance%22) supply the exact commit and full reports for subsequent revisions |
| Production | BLOCKED_PENDING_APPROVAL_AND_REAL_FORK |

Existing `scripts/check-licensing.mts` and all three `scripts/licensing.test.mts` tests passed. The existing licensing check now calls the draft and activation guard. The shared implementation and test vectors match byte for byte apart from the four project-specific config fields. Project-wide CAD or Matrix integration suites are outside the independent CLA evidence.

The read-only production checks agreed before and after the implementation run. Main was `44787fc0b40fb3a1cf05a8c1bb30f5f5ea062f58`. The signing branch remained at `8e67aa55e19a6ea42ad378231f0a8e201d1ee72d` and contained only README.md. Its active Ruleset blocked force updates and deletion and had an empty bypass list. The `CLA_DOCUMENT_SHA` variable and effective CLA required status were absent. Read-only Actions Policy API confirmed that active policy `18967` targets only `.github/workflows/cla.yml` and allows exactly `issue_comment` and `pull_request_target`. Live external-fork behavior is a P1 gate. The branch retains both drafts and contains no approved metadata. See [the activation guide](README.md) for owner actions and platform limitations.
