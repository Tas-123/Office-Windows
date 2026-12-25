# Verification and regression testing

## Baseline integrity

From Windows Version, import docs/inventories/ORIGINAL_SHA256.csv with PowerShell Import-Csv. Resolve each relative Path against the tree being checked. Compare file Length and Get-FileHash -Algorithm SHA256. Enumerate with Get-ChildItem -Force -Recurse -File to detect extra paths. Keep .git metadata separate. Original and Linux trees must match exactly. Windows exceptions are enumerated in the [Phase 0B report](reports/PHASE_0B_REPORT.md).

Use git status --short --branch, git ls-files --stage, git check-ignore and git check-attr to review visibility and fixture protection. Never regenerate the original corpus in either reference tree.

## Windows smoke suite

From app run npm.cmd run lint and npm.cmd run test:windows. The latter rebuilds viewer bundles, launches two visible Electron sessions with Chromium sandboxing, and uses disposable Unicode paths. It checks Home, Convert, dialog filters through a stub, TXT/PNG/PDF loading, Office denial, recent files and normal window closure. The system dialog itself requires a separate manual UI check. The test checks renderer errors and main stderr. Review ../test-out/e2e-report.json relative to app for results.

Phase 1 passed 43 syntax checks and one Windows smoke test with two visible sessions. A separate npm start launch responded to a normal window close and exited 0. The full Linux and viewer suites have not been run on Windows.

## Broader regression gates

1. Start and close a sandboxed Windows shell with the office engine absent. Check paths with spaces, Urdu and mixed scripts, second-instance opens, no orphan processes and no external requests.
2. Port Playwright suites 07–11 for built-in viewers. Verify fixture byte preservation including mixed EOL, BOM, Latin-1, empty logs and UTF-16. Replace Linux-only security assertions with measured Windows controls.
3. Exercise rejected backups, short writes, disk full, locking, concurrent changes, collisions and interrupted saves using disposable copies. Compare originals before and after failure.
4. Use app/tests for interactive edits and tests/ for independent verification with Python and uv. Measure formula recalculation, fidelity, recovery, shortcuts and clean-machine installation.

Playwright global setup rebuilds viewer bundles. Phase 0B did not run application tests.
