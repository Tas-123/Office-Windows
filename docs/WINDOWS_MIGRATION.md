# Windows migration requirements

Phase 2B adds [experimental Save As](testing/PHASE_2B_MANUAL_TESTING.md) for limited OOXML text edits through Chromium on Windows. This isolated path uses a new file only. The legacy original-write, conversion and interactive engine gates below remain open. No installer change.

The [architecture document](ARCHITECTURE.md) describes Linux 0.2.0. The earlier [handoff](HANDOFF.md) is historical. Phase 1 separates the Windows shell from Linux-only Office services. The launcher uses decoded paths, built-in dialog filters exclude Office, and PDF.js extraction uses the existing fflate dependency in a fresh staging directory after validating the pinned hash. The renderer handles both path separators. See [Phase 1 evidence](reports/PHASE_1_REPORT.md) for tested scope. Items 5–7 below remain future gates.

| Order | Source and dependency | Required evidence |
|---|---|---|
| 1 | app/scripts/run.mjs:53 compares a URL with a path | Launch from a directory with spaces and Unicode characters |
| 2 | app/scripts/fetch-engine.mjs:45–99 uses sh, dpkg-deb and unzip | Verify pinned PDF.js checksum and extract independently of Linux packages |
| 3 | app/src/main/main.js:541–550 and server.js:111–135 start WOPI before the window | Start and close with no office proxy, Unix socket or engine. Show unavailable features explicitly |
| 4 | app/src/renderer/app.js:400,527 and convert.js:117,332 assume slash separators | Display Windows basenames and exercise Urdu paths |
| 5 | app/src/main/server.js:66–87,410–470 and convert.js:220–223 | Handle short writes, backup failures, conflicts and collisions without damaging originals |
| 6 | app/src/main/engine.js:81–207 and app/src/sandbox/init.js | Prove isolation, bounded restart and recovery before shipping interactive editing |
| 7 | app/package.json:17–19,81 onward and .github/workflows/ci.yml:18 | Verify Windows CI, signed installer, offline use and upgrades on clean machines |

## Office decision gate

Compare supported native Collabora integration, LibreOfficeKit and alternative embedded editors using real edits, independently reopened documents, formulas, presentation mode, Urdu, shortcut routing, recovery, memory and redistribution terms. A converter alone cannot provide the interactive editor. Keep WSL optional for reference testing. Do not assume the Linux engine is redistributable as a Windows SDK.
