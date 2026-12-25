# Development setup

Use the Windows repository root as the working directory. Keep original and Linux reference copies separate. Run npm commands from app and Python checks from the root.

## Provenance

User-reported ZIP from [Uthmans-7/localstudio](https://github.com/Uthmans-7/localstudio), branch `Taimur-windows`. Previously reviewed candidate commit `8bb945975f37a99f86e8a18ad07b47f0199bad21`. The extracted tree had no Git history. Branch and commit equivalence remain unverified. The [inventory](inventories/ORIGINAL_SHA256.csv) identifies the local baseline. Preserve LICENSE and THIRD-PARTY-NOTICES.md.

## Environment

Phase 0A observed Windows 11 Pro x64, PowerShell 7.7.0, Git 2.55.0.windows.5, Node 26.15.0 and npm 11.21.3. All 212 declared Node ranges in the npm lockfile accepted that Node version in static checks. Installation and runtime compatibility remain untested. Python 3.12+ and uv are needed later for independent tests and were unavailable on PATH.

Phase 0B installed nothing. After separate approval, verify tool versions, review package lifecycle scripts and use npm ci with app/package-lock.json. Keep uv.lock. Avoid the Linux engine fetch and Linux distribution scripts on Windows. Verify Git status before and after each step.
