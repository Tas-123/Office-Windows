# Phase 1D | Clean workspace and CI repair

**Local verification passed. Both hosted jobs await execution.** The destination was absent before cloning. The fresh clone contains exactly three sanitized commits. HEAD and origin/main matched `8c2d0ac7d60ba0b23704f0444402d29ed76f2f04` when the local branch `fix/ci-windows-bootstrap` was created. Repository-local identity was verified. The previous workspace was untouched.

## Root cause

[Run 51837449307](https://github.com/Tas-123/Office-Windows/actions/runs/51837449307/job/160260169172) passed Python, npm, JavaScript, bundling and PDF setup. All 88 failures trace to app/tests/helpers.mjs:34 calling electronArgs at app/scripts/run.mjs:37 before Electron launched. The preflight found no qualifying root-owned setuid helper and read a restrictive user-namespace setting. The log omitted the setting values. [Ubuntu 24.04 AppArmor restrictions](https://documentation.ubuntu.com/release-notes/24.04/) are the likely trigger. The exact kernel switch cannot be established retrospectively.

## Changes and security

- Linux keeps Ubuntu 24.04, locked Python checks and suites 07–11. The workflow logs namespace controls, checks the preinstalled Chrome helper (regular executable, root ownership, mode 4755), links it beside Electron in the ephemeral install and runs the unchanged preflight. [Chromium documents this helper](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md) as a legacy sandbox option. The [runner image](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md) lists Chrome. Confirm helper availability and compatibility on the next run. No checkout binary gains privileges. No system policy changes or suppressed failures.
- An independent [windows-2025 job](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) runs the visible smoke test. The runner label alone does not guarantee interactive desktop behavior. Check the session diagnostic, both window assertions and clean exits on GitHub.
- Both jobs use Node 22, npm ci, Electron setup, lint, viewer bundles and verified PDF.js. Read-only contents, no persisted checkout credentials, 25/20-minute limits and targeted seven-day failure artifacts. No deployment.

## Local evidence

- Node 26.15.0, npm 11.21.3. From app, npm.cmd ci installed 337 packages. npm reported 7 moderate, 2 high and 1 critical vulnerability, including a [cross-spawn advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). Review separately. No dependency changes.
- Electron 45.3.1 prepared. npm.cmd run lint passed 43 files. npm.cmd run build:viewers produced four bundles and 46 notices. node scripts/fetch-engine.mjs --pdfjs-only verified 6.5.438 against the locked SHA-256.
- npm.cmd run test:windows passed one test in 17.6 seconds with two sandboxed launches and exit 0. Playwright discovery listed 88 tests across five suites. Linux execution and Python checks were not repeated locally.
- Parsed YAML with the locked yaml library, checked job structure and original suite selection, parsed Bash and PowerShell steps, inspected the diff and ran git diff --check.

## Git and next decision

Nine unstaged files changed: .github/workflows/ci.yml, CLAUDE.md, CONTRIBUTING.md, README.md, SECURITY.md and docs/{PROJECT_STATUS,CHANGELOG,TESTING,DEVELOPMENT_SETUP}.md. The root guides had obsolete CI and sandbox instructions. This report is new. No application, test or lockfile edits. Nothing staged, committed or pushed. No pull request created.

Proposed commit: `ci: prepare the Linux Chromium sandbox and run Windows Electron smoke tests`. After approval, verify both jobs on a pull request. A feature branch push alone will not trigger CI.
