# LocalStudio Windows | Project handover

**Phase 2B.2 is ready for checkpoint review.** The [clean verification and proposed commit groups](reports/PHASE_2B_2_FINAL_VERIFICATION_REPORT.md) cover all 113 previous cases and 15 additional passes. One optional generated fixture was absent. The isolated installation matched the lockfile. The previous installation remains stale. The [experimental Windows Office workflow](reports/PHASE_2B_REPORT.md) edits existing DOCX/PPTX runs and XLSX inline strings, then verifies a new copy. [Try disposable files](testing/PHASE_2B_MANUAL_TESTING.md). Normal launches keep Office disabled.

## Product goal

Deliver a standalone Windows x64 EXE installer for Windows 11 and Windows 10 where dependencies permit. After installation, support offline Word, Excel (including recalculation) and PowerPoint editing, PDF annotation and manipulation, text, Markdown, HTML, images and conversion. Include backups, crash recovery, Urdu and RTL input, Office-compatible shortcuts and secure handling of untrusted documents. End users should need no separate development tools, WSL or Docker.

## Where work stopped

- Phase 0A audited the Linux 0.2.0 source. Historical upstream tests do not establish Windows compatibility.
- Phase 0B preserved the original, verified two copies, initialized an empty main branch and established repository rules and documentation. See [Phase 0B](reports/PHASE_0B_REPORT.md) for the original administrative changes.
- All 230 original files (6,390,161 bytes) matched each copy before administrative changes. See the [SHA-256 baseline](inventories/ORIGINAL_SHA256.csv) and [verification procedure](TESTING.md). The original ZIP commit is unverified.
- Phase 1 installed 337 npm packages, Electron 45.3.1 and PDF.js 6.5.438. The regular Windows launch passed. Two sandboxed test sessions verified TXT, PNG, PDF, recent files, Office rejection and clean exit. Use npm.cmd start from app.
- Phase 1B verified the baseline (086d6b2fb14ba52fabbefa7b76519582c315f19c) and Windows implementation (2fea168e872e3349e59f2d05af75b3458ebeee20) as separate snapshots. The publication branch preserves that separation with portable documentation. See [Git verification](reports/PHASE_1B_REPORT.md).

- Phase 1C published the reviewed three-commit history. Development now uses a fresh clone of upstream main at 8c2d0ac7d60ba0b23704f0444402d29ed76f2f04.
- Phase 1D on fix/ci-windows-bootstrap retains all 88 Linux viewer tests and adds an independent Windows smoke job. In [run 51893312526](https://github.com/Tas-123/Office-Windows/actions/runs/51893312526), Windows passed both launches. Linux rejected the writable Chrome helper before testing. Phase 1D.2 provisions the matching Electron helper before checkout. See [testing](TESTING.md).

- Phase 1D.3 merged PR #1. Both jobs passed on [main](https://github.com/Tas-123/Office-Windows/actions/runs/51897279037).
- Merged [#2](https://github.com/Tas-123/Office-Windows/pull/2) updated cross-spawn and DOMPurify, [#3](https://github.com/Tas-123/Office-Windows/pull/3) partially patched tar and [#4](https://github.com/Tas-123/Office-Windows/pull/4) scoped the semver override to app-builder-lib. Both Windows native smoke and Linux viewers and Python checks passed on [main 2fb87e1](https://github.com/Tas-123/Office-Windows/actions/runs/51935806407). Earlier audit counts are historical.

## Decisions and limits

Keep the [existing architecture](ARCHITECTURE.md) as the Linux reference. Retain Electron and built-in viewers. Separate shell startup from the engine and require [Windows isolation](SECURITY.md) before Office processing. A viewer milestone is interim. Native interactive engine selection remains open.

The portable launcher starts the loopback UI without WOPI or Office on Windows. Original-file writes need backup failure handling, complete writes and revision-aware verification. Crash restart does not establish recovery. See [migration priorities](WINDOWS_MIGRATION.md), [shortcut conflicts](KEYBOARD_SHORTCUTS.md) and [known format losses](known-limitations.md).

## Next decision

Review the two unstaged commit groups. Hosted checks remain pending until authorized publication. Phase 2C requires separate approval. Prioritize isolated interoperability testing and recovery of interrupted edits. Keep original writes disabled pending separate validation of backups and conflicts.
