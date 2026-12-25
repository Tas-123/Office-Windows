# Phase 0B | Workspace preservation and repository foundation

**Complete.** Both copies matched the extracted LocalStudio 0.2.0 baseline before any administrative edits. Windows application development awaits Phase 1 approval.

## Final structure and completed work

The original extraction and verified Linux snapshot were kept separately. The Windows working copy contains these repository-relative paths.

```text
./
  .github/  app/  tests/  test-files/  tools/
  docs/inventories/  docs/reports/
  AGENTS.md  .gitattributes  .gitignore  LICENSE  THIRD-PARTY-NOTICES.md
```

## Changes and documentation

- Created both copies, Windows Git metadata, AGENTS.md and .gitattributes. Extended .gitignore for artifacts, credentials, caches and temporary data.
- Created [PROJECT_STATUS.md](../PROJECT_STATUS.md) as the handover, plus WINDOWS_MIGRATION.md, DEVELOPMENT_SETUP.md, KEYBOARD_SHORTCUTS.md, TESTING.md, SECURITY.md and CHANGELOG.md under docs, the [checksum inventory](../inventories/ORIGINAL_SHA256.csv) and this report.
- Resolved the Windows case conflict by renaming docs/architecture.md to [ARCHITECTURE.md](../ARCHITECTURE.md) without changing bytes. Updated only the filename references in README.md, CLAUDE.md and docs/HANDOFF.md. All eight required documents are present.

## Verification

| Check | Result |
|---|---|
| Original and Linux reference | Each 230 files, 27 subdirectories, 6,390,161 bytes. Zero missing, extra or changed files against SHA-256 baseline |
| Windows before administration | 230/230 matched by relative path, length and SHA-256 |
| Windows final | 241 files excluding .git. Eleven additions, four edited files, one case rename. All 54 app files, fixtures, LICENSE, THIRD-PARTY-NOTICES.md and both dependency lockfiles unchanged |
| Git | Only Windows Version has .git. Unborn main, 241 untracked, zero staged, committed, ignored on disk or configured remotes |
| Fixture protection | All 127 corpus files and three hostile samples retain raw Git content hashes with attributes applied. All 14 synthetic exclusion paths matched |
| Scope | Writes targeted the two new trees only. Original and workspace root entries rechecked. No installs, downloads, runtime tests or Phase 1 work |

Inventory SHA-256 is `638B6D1D2274CE5D352A7D03A85D6B1B13C79F65057ED1CF667B0F1B223747D7`.

## Commands and issues

PowerShell used Get-ChildItem -Force -Recurse, Get-FileHash -Algorithm SHA256, Measure-Object, Copy-Item, Compare-Object, Export-Csv, Import-Csv, Get-Content, Select-String, Rename-Item, Add-Content, New-Item and .NET file I/O. Git used init --initial-branch=main, rev-parse, status, ls-files, remote (list only), check-ignore, check-attr and hash-object without -w.

PowerShell piped carriage returns affected extension probes. Passing filenames directly confirmed the exclusions. No changes to Git or OS settings were needed beyond repository initialization.

## Remaining risks and recommended Phase 1

ZIP commit equivalence is unverified. See [provenance](../DEVELOPMENT_SETUP.md). Windows runtime, native Office integration, sandbox equivalence and reliable saves remain unproven. After approval, verify locked dependencies, port the launcher and PDF.js setup, separate shell startup from Linux WOPI and smoke-test sandboxed startup and shutdown without an engine.
