# LocalStudio Windows | Project handover

**Phase 1E.1 passed local Windows checks and awaits review.** See the [remediation report](reports/PHASE_1E_1_REPORT.md).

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
- Phase 1E identified ten npm findings. Phase 1E.1 updates only cross-spawn and DOMPurify in the lockfile. Eight packaging findings remain. Hosted results for this change are pending.

## Decisions and limits

Keep the [existing architecture](ARCHITECTURE.md) as the Linux reference. Retain Electron and built-in viewers. Separate shell startup from the engine and require [Windows isolation](SECURITY.md) before Office processing. A viewer milestone is interim. Native interactive engine selection remains open.

The portable launcher starts the loopback UI without WOPI or Office on Windows. Original-file writes need backup failure handling, complete writes and revision-aware verification. Crash restart does not establish recovery. See [migration priorities](WINDOWS_MIGRATION.md), [shortcut conflicts](KEYBOARD_SHORTCUTS.md) and [known format losses](known-limitations.md).

## Next decision

Review the targeted dependency diff before authorizing publication. Require both hosted jobs on the new revision. Track the remaining packaging and Python issues separately.
