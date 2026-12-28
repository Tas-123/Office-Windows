# Phase 2B.2 — Clean installation and final verification

## Summary

The experimental Windows checkpoint is ready for owner review. A clean install reproduced all 113 previous passes. Fifteen additional cases passed and one optional case skipped. Both desktop modes exited normally. All three saved Office copies reopened and passed independent structural comparison. Only documentation changed in this phase.

## Repository and environment

- Windows checkout, expected GitHub origin and upstream verified. Local `main` and the local `origin/main` ref agreed at `2fb87e1d1d71c4e8aeaf31b101c44abcdfe73142` with 0 ahead and 0 behind. No remote refresh or publication. Initial tracked diff was 18 files, 214 insertions and 14 deletions. The 13 untracked files completed the [prior audit](PHASE_2B_1_AUDIT_REPORT.md) list. No staged files or deletions.
- Windows 11 x64 build 26300, PowerShell 7.7.0, Git 2.55.0.windows.5, Node 26.15.0, npm 11.21.3, Electron 45.3.1, Playwright 1.65.0, esbuild 0.28.2 and PDF.js 6.5.438. About 35 GiB free on the project volume at entry.
- Recorded SHA-256 for all 260 tracked and nonignored untracked inputs before installation. Copied the actual working files to a new ignored directory under `test-out/` and verified all hashes. No prior node_modules, bundles, vendor tree, profiles or Git metadata copied. Both input trees still matched all 260 hashes after testing and before documentation. The [Linux baseline](../inventories/ORIGINAL_SHA256.csv) matched all 230 files before and after.
- The only npm root is `app`. Its package manifest and npm lock SHA-256 values remained `36B46BFAA565C72F018D7182A134B6432C3AE2D3869696CAE510E6DFB6966E22` and `D826675677C747DA47EF8EF88976158001C2088614FF8C783FD26A24C76735BC`. The separate engine lock and root Python manifest and uv lock also matched.

## Dependency investigation

The preserved installation contained 337 packages. Both its hidden npm lock and installed tar identified 7.5.23. Commit `f299746` advanced the tracked entry to 7.5.24. Commit `9fa5c52` removed the separate app-builder-lib semver 7.7.4 entry and scoped the 7.8.6 override. The old installation retained that extra directory. This establishes stale local dependencies relative to both changes. The exact installation date is unknown.

The direct development dependency electron-builder 26.18.0 brings app-builder-lib 26.18.0, which requests tar ^7.5.7. Its @electron/rebuild 4.2.1 dependency brings node-gyp 12.4.0, which requests ^7.5.4. Both accept one deduplicated tar. This explains why tar-only inspection succeeded even in the stale tree.

| Command in app | Existing installation | Isolated installation |
|---|---|---|
| `npm.cmd ls tar --all` and `npm.cmd explain tar` | Both exit 0, one 7.5.23 | Both exit 0, one 7.5.24 |
| `npm.cmd ls --all` | Exit 1, ELSPROBLEMS for nested semver | Exit 0, builder resolves 7.8.6 |
| `npm.cmd ci --no-audit --no-fund --fetch-retries=1` | Preserved | Exit 0, 336 packages |

The application declares no root installation hook. The electron-winstaller architecture selector and esbuild binary installer both exited 0. npm warned about older transitive packages and two hooks without explicit allowScripts entries. No policies changed. All installed versions and npm integrity metadata matched lock entries. No extra paths or missing required packages. The Windows x64 @electron-internal/extract-zip native binding loaded and esbuild transformed a sample. No manual tar pin, manifest edit or audit fix.

## Build and regression evidence

From the clean app directory, in order, following [Windows setup](../DEVELOPMENT_SETUP.md) and [testing](../TESTING.md).

| Command | Exit | Result |
|---|---:|---|
| `node node_modules/electron/install.js` | 0 | Electron executable and version present |
| `npm.cmd run lint` | 0 | 50 files passed syntax checks |
| `npm.cmd run build:viewers` | 0 | Six scripts and notices for 46 packages |
| `node scripts/fetch-engine.mjs --pdfjs-only` | 1 then 0 | First extraction hit EPERM on the staging directory rename. Same command and checksum-verified ZIP succeeded on retry. Exact cause unknown. |
| `npm.cmd run test:windows -- tests/16-office-windows.spec.mjs tests/17-office-workflow.spec.mjs` | 0 | 1 smoke, 2 prototype and 8 workflow passes |
| Visible Playwright suites 07–11 and Markdown to HTML | 0 | 88 viewer and 1 conversion passes |
| Remaining applicable suite 12 filters | 0 | 13 conversion passes |
| Additional suites 02, 06 and 14 below | 0 | 14 passes, 1 skip |
| Separate network rejection case below | 0 | 1 pass |

The two baseline viewer and conversion filters are reproduced in [TESTING.md](../TESTING.md). Additional commands in Windows CMD were

```cmd
set "LOCALSTUDIO_SHOW=1"
node_modules\.bin\playwright.cmd test tests/02-malformed.spec.mjs tests/06-security.spec.mjs tests/14-polish.spec.mjs --grep "blocked before the engine|unsupported file types|the shell page exposes|document frames cannot|PDF bytes are not served|the window and package" --timeout=90000
node_modules\.bin\playwright.cmd test tests/06-security.spec.mjs --grep "the UI cannot reach the internet" --timeout=90000
set "LOCALSTUDIO_SHOW="
```

Five JSON reports contained 129 distinct cases, 128 passed, zero failed, zero flaky and one skipped. The skipped over-expansion case requires the absent, ignored `test-files/malformed/zip_bomb.xlsx`. Suite 17 separately rejected excessive compression. A combined supplemental launch was blocked before execution by approval service availability. The two narrower runs above subsequently completed. No assertions changed. No prior run or syntax check is counted in the Playwright total.

Checked main, preload, shell, editor and verifier assets and PDF.js runtime files. All six bundles and the license notice had identical hashes across sequential rebuilds. Inspection confirmed compilation finishes before individual assets replace live files. No overlapping build stress test. The distribution commands target Linux. No Windows installer was built.

## Native desktop and document fidelity

Ran `npm.cmd start` twice with separate disposable profiles, logging enabled and test mode unset. Normal mode showed Office unavailable. Unpackaged Windows with `LOCALSTUDIO_OFFICE_DEV=1` showed the experimental picker. Both windows rendered, exited 0 and emitted no unexpected console errors. The experimental working directory had zero remaining sessions.

Followed the [manual workflow](../testing/PHASE_2B_MANUAL_TESTING.md) on copies of the complex fixtures with Urdu filenames and spaces. Appended ` <Check> & اردو` to the first supported field in each. Native Open, review, Save As and reopening verified the exact edits. Word retained unsaved edits through Keep editing and native Save As cancellation. Windows prompted on repeat Save As to the existing workbook. Replacement was declined. Broker rejection and concurrent replacement were checked separately in suite 17.

Independent .NET ZIP reads checked expanded lengths, CRC-32, entry sets and SHA-256 per decompressed part. A DTD-prohibited XML reader with external resolution disabled parsed XML, VML and relationships. Compared the edited trees to source with the expected text and Word/Excel space attribute applied, normalizing attribute order and equivalent empty tags. Every relationship, media and content-type part was unchanged. Results match the previous 21/25/53-entry baseline.

| Format | Changed / unchanged | Sole changed part | Preserved |
|---|---:|---|---|
| DOCX | 1 / 20 | `word/document.xml` | Table, styles, other runs, media and 3 relationship parts |
| XLSX | 1 / 24 | `xl/worksheets/sheet1.xml` | A1 inline type, styles, 6 sheets, 27 formulas and 5 relationship parts |
| PPTX | 1 / 52 | `ppt/slides/slide1.xml` | 4 slides, layout structure, media and 21 relationship parts |

Original SHA-256 values were identical before and after, including the corresponding repository fixtures.

```text
DOCX ED68F78D5DD18DB1E1EF847511B347919D85D76F8B948529EB703E3F8DE39DA5
XLSX BD81A9E0CDF241F141554281FFC42715422448181C024EB1CC827605438F672A
PPTX D34C9BC6D33F9B4D734AE222BB92DF31B364D9B029F40C11D72C80A5049AA135
```

## Security and CI

Runtime assertions covered Chromium sandboxing, context isolation, Node disabled, shell and frame bridge restrictions, outbound request blocking, PDF tokens, viewer routing and malformed inputs. Office tests exercised reviewed one-shot edits, package and formula tampering, source mutation, collisions, short and failed writes, final verification failures and cleanup ownership. Code review confirmed exact main-frame and shell URL checks, restricted preload actions, isolated verifier requests, exclusive writes and the unpackaged Windows gate. Packaged behavior was checked in source only.

The [workflow](../../.github/workflows/ci.yml) parsed as YAML. Reviewed both jobs, paths, commands, read-only contents permission and disabled checkout credential persistence. Windows 2025 uses npm ci, Electron preparation, lint, viewer build, PDF.js and suites 15–17. Ubuntu 24.04 keeps its sandbox setup, viewer suites 07–11 and locked Python checks. The installed packages' declared Node ranges accepted 22.22.0 and the actual host version. Local execution used Node 26. A clean copy supplied the required sources without generated assets. YAML parsing does not validate hosted runner behavior. No remote job was triggered.

## Final inventory and proposed staging list

The original 31 paths remain. Only the existing status and changelog changed during this phase, plus this new report. Final count is 18 modified (M), 14 untracked (U), zero staged and zero deleted. Reviewed tracked changes and untracked files, checked the empty index and compared Git status against this list. Whitespace and pending-file privacy checks found no issues. Exclude all ignored test workspaces, dependencies, vendor assets, binaries, caches, logs, profiles, temporary documents and working files. No unrelated changes identified.

### Commit 1

`fix(viewer): fit images without stale zoom scrollbars`

```text
M app/src/viewers/image.js
```

A second disposable snapshot of HEAD's app with this file alone passed `npm.cmd ci --offline --no-audit --no-fund` and `npm.cmd run build:viewers` (both 0). It built the four original viewers, with identical image bundle bytes to the full build. Image regressions ran on the full snapshot.

### Commit 2

`feat(windows): add sandboxed Office text editing and verified Save As`

The shared editor, verifier, broker and tests should travel together. This group builds on the first. No shared-file hunk splitting is required.

```text
Build and CI
M .github/workflows/ci.yml
M app/scripts/build-viewers.mjs

Broker, routing and preload
M app/src/main/main.js
U app/src/main/office-files.js
U app/src/main/office.js
M app/src/main/server.js
M app/src/preload/preload.js

Shell, editor and verifier
M app/src/renderer/app.js
M app/src/renderer/index.html
U app/src/renderer/office-panel.js
M app/src/renderer/styles.css
U app/src/renderer/viewers/office-check.html
U app/src/renderer/viewers/office.html
U app/src/viewers/office-check.js
U app/src/viewers/office.js

Regression coverage
M app/tests/15-windows.spec.mjs
U app/tests/16-office-windows.spec.mjs
U app/tests/17-office-workflow.spec.mjs
M app/tests/helpers.mjs

Architecture, security, status, tests and phase evidence
M docs/ARCHITECTURE.md
M docs/CHANGELOG.md
M docs/PROJECT_STATUS.md
M docs/SECURITY.md
M docs/TESTING.md
M docs/WINDOWS_MIGRATION.md
M docs/known-limitations.md
U docs/reports/PHASE_2A_REPORT.md
U docs/reports/PHASE_2B_REPORT.md
U docs/reports/PHASE_2B_1_AUDIT_REPORT.md
U docs/reports/PHASE_2B_2_FINAL_VERIFICATION_REPORT.md
U docs/testing/PHASE_2B_MANUAL_TESTING.md
```

## Corrections, risks and next decision

No application defect required a correction. The isolated install resolved the stale tree for verification. Use the locked installation for subsequent development. The original node_modules remains stale by design. Monitor the transient PDF.js rename failure. Linux engine suites, engine-backed conversions, Python tooling and hosted CI remain unverified here. No isolated external Office environment was available. Structural validation does not establish external rendering, formula recalculation or full interoperability. Hard-link support, same-user filesystem interference and interrupted-session recovery remain limitations.

Recommend owner review of the two groups. Keep the development gate and original-write restrictions in place. Phase 2C may be considered separately after checkpoint approval. No staging, commit, push or Phase 2C work occurred.
