# LocalStudio Windows | Project handover

**Phase 1D local checks passed. Hosted CI verification and commit approval are pending.** See [the CI report](reports/PHASE_1D_REPORT.md) and [setup](DEVELOPMENT_SETUP.md).

## Product goal

Deliver a standalone Windows x64 EXE installer for Windows 11 and Windows 10 where dependencies permit. After installation, support offline Word, Excel (including recalculation) and PowerPoint editing, PDF annotation and manipulation, text, Markdown, HTML, images and conversion. Include backups, crash recovery, Urdu and RTL input, Office-compatible shortcuts and secure handling of untrusted documents. End users should need no separate development tools, WSL or Docker.

## Where work stopped

- Phase 0A audited the Linux 0.2.0 source. Historical upstream tests do not establish Windows compatibility.
- Phase 0B preserved the original, verified two copies, initialized an empty main branch and established repository rules and documentation. See [Phase 0B](reports/PHASE_0B_REPORT.md) for the original administrative changes.
- All 230 original files (6,390,161 bytes) matched each copy before administrative changes. See the [SHA-256 baseline](inventories/ORIGINAL_SHA256.csv) and [verification procedure](TESTING.md). The original ZIP commit is unverified.
- Phase 1 installed 337 npm packages, Electron 45.3.1 and PDF.js 6.5.438. The regular Windows launch passed. Two sandboxed test sessions verified TXT, PNG, PDF, recent files, Office rejection and clean exit. Use npm.cmd start from app.
- Phase 1B verified the baseline (086d6b2fb14ba52fabbefa7b76519582c315f19c) and Windows implementation (2fea168e872e3349e59f2d05af75b3458ebeee20) as separate snapshots. The publication branch preserves that separation with portable documentation. See [Git verification](reports/PHASE_1B_REPORT.md).

- Phase 1C published the reviewed three-commit history. Development now uses a fresh clone of upstream main at 8c2d0ac7d60ba0b23704f0444402d29ed76f2f04.
- Phase 1D on fix/ci-windows-bootstrap retains all 88 Linux viewer tests and adds an independent Windows smoke job. The original hosted run failed before launching Electron. No replacement hosted result exists yet.

## Decisions and limits

Keep the [existing architecture](ARCHITECTURE.md) as the Linux reference. Retain Electron and built-in viewers. Separate shell startup from the engine and require [Windows isolation](SECURITY.md) before Office processing. A viewer milestone is interim. Native interactive engine selection remains open.

The portable launcher starts the loopback UI without WOPI or Office on Windows. Original-file writes need backup failure handling, complete writes and revision-aware verification. Crash restart does not establish recovery. See [migration priorities](WINDOWS_MIGRATION.md), [shortcut conflicts](KEYBOARD_SHORTCUTS.md) and [known format losses](known-limitations.md).

## Next decision

Review the CI diff and dependency advisories before authorizing a commit. After separate publication approval, verify both jobs on a pull request. Phase 2 remains separate.
