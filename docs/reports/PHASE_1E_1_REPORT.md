# Phase 1E.1 | Priority dependency fixes

Local review on `security/priority-dependency-fixes` at main base `247e1e122463e8107e76bc396ea6fb13d1fb3358`. No commits, push or PR. The original Phase 1E audit remains unchanged and untracked.

## Dependency changes

| Package | Locked change | Resolved advisories |
|---|---|---|
| cross-spawn | 7.0.6 → 7.1.2 | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) |
| DOMPurify | 3.4.17 → 3.5.2 | [GHSA-qm7q-q8h9-jg8q](https://github.com/advisories/GHSA-qm7q-q8h9-jg8q), [GHSA-hrxw-jjj6-2g2j](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j) |

Only version, resolved URL and registry SHA-512 changed in each app/package-lock.json record. No other transitive change, override, direct dependency or manifest edit. npm ci installed 337 packages. npm ls and explain confirmed one deduplicated cross-spawn for builder-util (^7.0.6) and @malept/cross-spawn-promise (^7.0.1) via @electron/rebuild. DOMPurify satisfies ^3.4.17 and ships in preview and conversion bundles. Upstream licenses and required dependencies remain compatible.

## Evidence

- Full npm audit fell from 10 (1 critical, 2 high, 7 moderate) to 8 (0 critical, 1 high, 7 moderate). Production-only audit stayed at zero. Neither target remains in the JSON findings. High tar, moderate minimatch and semver and five inherited packaging entries remain. The Python Pillow issue remains separate.
- Local Windows checks passed for 43 syntax checks, four bundles, 46 package notices including the full updated DOMPurify license and checksum-verified PDF.js 6.5.438. Native child arguments with spaces and Unicode round-tripped and npm.cmd launched through cross-spawn.
- One Windows smoke test passed with two visible sandboxed launches, isolated contexts, Node integration off and clean exits. Disposable paths included spaces and Urdu filenames. All 12 additional tests passed (6 Markdown, 5 HTML, 1 Markdown-to-HTML). Hostile preview tests reported no listener hits. HTML isolation and CSP checks passed. Conversion retained the expected heading, table, Urdu text and link.
- No installer, native rebuild, full Linux suite or hosted CI run in this phase. Controlled listener checks do not establish system-wide offline behavior. npm warned about install-script policy coverage for esbuild and electron-winstaller. No policy changes.

## Handoff

Unstaged edits are app/package-lock.json and docs/{PROJECT_STATUS,CHANGELOG,SECURITY,TESTING}.md. This report is new. No application or workflow edits. Review before committing. After approval, verify hosted Windows smoke and all 88 Linux viewer tests, then validate packaging separately. Plan remaining advisories under separate approval.
