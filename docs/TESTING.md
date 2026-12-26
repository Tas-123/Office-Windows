# Verification and regression testing

## Baseline integrity

From the repository root, import docs/inventories/ORIGINAL_SHA256.csv with PowerShell Import-Csv. Resolve each relative Path against the tree being checked. Compare file Length and Get-FileHash -Algorithm SHA256. Enumerate with Get-ChildItem -Force -Recurse -File to detect extra paths. Keep .git metadata separate. Original and Linux trees must match exactly. Windows exceptions are enumerated in the [Phase 0B report](reports/PHASE_0B_REPORT.md).

Use git status --short --branch, git ls-files --stage, git check-ignore and git check-attr to review visibility and fixture protection. Never regenerate the original corpus in either reference tree.

## Windows smoke suite

From app run npm.cmd run lint and npm.cmd run test:windows. The latter rebuilds viewer bundles, launches two visible Electron sessions with Chromium sandboxing, and uses disposable Unicode paths. It checks Home, Convert, dialog filters through a stub, TXT/PNG/PDF loading, Office denial, recent files and normal window closure. The system dialog itself requires a separate manual UI check. The test checks renderer errors and main stderr. Review ../test-out/e2e-report.json relative to app for results.

Phase 1 passed 43 syntax checks and one Windows smoke test with two visible sessions. A separate npm start launch responded to a normal window close and exited 0. The full Linux and viewer suites have not been run on Windows.

## Continuous integration

Pull requests and pushes to main run two independent jobs. A branch push alone does not start this workflow. Both jobs use Node 22, locked npm installs, explicit Electron preparation, syntax checks, viewer builds and checksum-verified PDF.js. Neither downloads the office engine.

- Linux runs on Ubuntu 24.04 with locked uv dependencies, Ruff checks, tests/test_tools.py and Playwright suites 07–11. Check for all 88 tests in the current corpus. Before checkout, CI verifies the official [Electron 45.3.1](https://github.com/electron/electron/releases/tag/v45.3.1) Linux x64 ZIP against its pinned SHA-256. It extracts only chrome-sandbox without privilege, hashes the root-owned copy against a second pin, then enables mode 4755 on that copy. After installation, CI checks ownership, mode, version and byte equality before linking it beside Electron. Only a real sandboxed launch proves compatibility. When updating Electron, independently verify both pins and the version together. Keep the existing launcher guard and all suites enabled.
- Windows runs on windows-2025. The .NET interactive flag is diagnostic only. The test must actually open two visible sandboxed windows, load disposable samples, reject Office and close normally. A visible Electron window does not establish native dialog automation or desktop access for every UI tool.
- On failure, inspect the failing step first. Each job retains its Playwright JSON report for seven days when available. Windows also records an allowlisted session and file-presence summary. Startup failures may precede report creation. Avoid uploading working directories, browser profiles or environment dumps.

## Broader regression gates

1. Start and close a sandboxed Windows shell with the office engine absent. Check paths with spaces, Urdu and mixed scripts, second-instance opens, no orphan processes and no external requests.
2. Port Playwright suites 07–11 for built-in viewers. Verify fixture byte preservation including mixed EOL, BOM, Latin-1, empty logs and UTF-16. Replace Linux-only security assertions with measured Windows controls.
3. Exercise rejected backups, short writes, disk full, locking, concurrent changes, collisions and interrupted saves using disposable copies. Compare originals before and after failure.
4. Use app/tests for interactive edits and tests/ for independent verification with Python and uv. Measure formula recalculation, fidelity, recovery, shortcuts and clean-machine installation.

Playwright global setup rebuilds viewer bundles. Phase 0B did not run application tests.

## Phase 1E.1 regression checks

From app, after the locked install, lint, viewer build, PDF.js verification and Windows smoke test, run the following against disposable fixtures. The conversion suite retains a generated HTML sample under test-out.

```powershell
node node_modules/@playwright/test/cli.js test tests/08-markdown.spec.mjs tests/11-html.spec.mjs tests/12-convert.spec.mjs --grep "08-markdown|11-html|markdown . html"
```

All 12 passed locally on Windows. Check hostile preview listeners, sandbox and CSP assertions, RTL rendering, saved text and HTML conversion. Confirm the DOMPurify notice and both cross-spawn paths after each install. Hosted verification remains pending.
