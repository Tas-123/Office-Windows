# Phase 1B | Local history and remote verification

**Ready for push review.** No push or visibility change. Phase 2 has not started.

## Ownership and identity

The checkout and native Git process had different owners. Both were verified before using command-scoped trust for this checkout alone. No permissions or global settings changed. Approved author and committer details were verified in Git metadata.

## Publication snapshots

- Baseline 086d6b2fb14ba52fabbefa7b76519582c315f19c — 241 files from the existing index. Verified staged blob hashes against the 230-file inventory, allowing the architecture case rename, four documented edits and eleven additions. Root tree matched the pre-commit tree. All 20 Windows changes remained outside it.
- Phase 1 2fea168e872e3349e59f2d05af75b3458ebeee20 — 20 files. app/package.json, three scripts (check-syntax, fetch-engine, run), four main modules (convert, engine, main, server), three renderer files (app.js, convert.js, index.html), tests/helpers.mjs and tests/15-windows.spec.mjs, six guides (architecture, changelog, setup, status, testing, migration) and the Phase 1 report. Lockfiles unchanged. Path and credential checks found no unexpected private files, credentials, profiles, dependency folders or generated binaries.
- Documentation follow-up — PROJECT_STATUS.md, CHANGELOG.md, DEVELOPMENT_SETUP.md, AGENTS.md and this report. Generated output stays ignored.

## Checks and remote

From app, npm.cmd run lint passed 43 files. npm.cmd run test:windows passed twice, including after removing a trailing blank line. Final run took 10.9 seconds. Two visible sandboxed launches exited 0. TXT, PNG, PDF, Office rejection and reopening passed. Git diff --cached --check passed before the feature commit.

Verified the configured origin with git remote get-url and git ls-remote. Exit 0 with no advertised refs indicated an empty remote at check time. Read access verified. Write permission untested. Recheck remote state before any approved first push.
