# Verification and regression testing

## Baseline integrity

From Windows Version, import docs/inventories/ORIGINAL_SHA256.csv with PowerShell Import-Csv. Resolve each relative Path against the tree being checked. Compare file Length and Get-FileHash -Algorithm SHA256. Enumerate with Get-ChildItem -Force -Recurse -File to detect extra paths. Keep .git metadata separate. Original and Linux trees must match exactly. Windows exceptions are enumerated in the [Phase 0B report](reports/PHASE_0B_REPORT.md).

Use git status --short --branch, git ls-files --stage, git check-ignore and git check-attr to review visibility and fixture protection. Never regenerate the original corpus in either reference tree.

## Runtime gates after approval

1. Start and close a sandboxed Windows shell with the office engine absent. Check paths with spaces, Urdu and mixed scripts, second-instance opens, no orphan processes and no external requests.
2. Port Playwright suites 07–11 for built-in viewers. Verify fixture byte preservation including mixed EOL, BOM, Latin-1, empty logs and UTF-16. Replace Linux-only security assertions with measured Windows controls.
3. Exercise rejected backups, short writes, disk full, locking, concurrent changes, collisions and interrupted saves using disposable copies. Compare originals before and after failure.
4. Use app/tests for interactive edits and tests/ for independent verification with Python and uv. Measure formula recalculation, fidelity, recovery, shortcuts and clean-machine installation.

Playwright global setup rebuilds viewer bundles. Phase 0B did not run application tests.
