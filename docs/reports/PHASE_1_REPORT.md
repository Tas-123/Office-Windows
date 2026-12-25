# Phase 1 | Windows development bootstrap

**Native launch passed. Baseline commit pending.** LocalStudio starts on Windows x64 without a Linux runtime or Office engine. The standalone interactive Office product remains the goal. This development build is for disposable files.

## Environment and Git

Windows 11 x64, Node 26.15.0, npm 11.21.3, Git 2.55.0.windows.5. No declared Node range conflicts, including Electron 45.3.1, electron-builder 26.18.0, esbuild 0.28.2 and Playwright 1.65.0. Python and uv deferred.

The Windows repository matched Phase 0B. The original SHA-256 comparison showed only the four expected edited files, with architecture filename casing and eleven additions accounted for. Path review and credential-pattern checks found no unexpected items. The 241 baseline files were staged before implementation. No commit SHA exists. Git lacked identity in both accounts and the Windows user reported sandbox ownership of the repository. No settings changed. Confirm ownership and actual author details before committing only the reviewed index with the requested message:

`chore: preserve original LocalStudio source and initialize Windows development workspace`

Branch main remains unborn, with no remotes or pushes. Phase 1 changes remain outside the index. Build output, profiles, dependencies and caches are ignored.

## Implementation and file inventory

- **app/package.json**, **app/scripts/{run,fetch-engine,check-syntax}.mjs** — decoded launcher paths, sandbox preflight, portable syntax checks and PDF-only setup. Existing fflate extracts the verified ZIP into fresh staging with path and required-file checks.
- **app/src/main/{main,server,engine,convert}.js** — on Windows the UI server and inspector start independently. No engine instance, WOPI socket, chmod, proxy or retry loop. Linux adapter retained. Office opens and conversions return controlled errors.
- **app/src/renderer/{app.js,convert.js,index.html}** — availability message, built-in formats and conversions, Windows filename display and hidden Office export.
- **app/tests/{helpers,15-windows.spec}.mjs** — explicit sandboxing, disposable Windows profiles and visible smoke test.
- **docs/** — PROJECT_STATUS, DEVELOPMENT_SETUP, WINDOWS_MIGRATION, ARCHITECTURE, TESTING, CHANGELOG and this report. Lockfiles unchanged.

## Commands and verification

From the Windows root used PowerShell inventory, Get-FileHash, Select-String, git status, rev-parse, var, ls-files, remote, add -- . (baseline only) and diff --check. From app:

| Command or check | Observed result |
|---|---|
| npm.cmd ci --no-audit --no-fund --fetch-retries=1 | 337 locked packages installed. Deprecation and install-script warnings. No upgrades or vulnerability audit |
| node node_modules/electron/install.js | Windows x64 runtime 45.3.1 |
| node scripts/fetch-engine.mjs --pdfjs-only | PDF.js 6.5.438 matched the full engine.lock.json SHA-256. No Office packages fetched |
| npm.cmd run build:viewers | Text, image, PDF host and conversion bundles plus notices for 46 packages |
| npm.cmd run lint | 43 files passed after replacing incompatible shell wildcards |
| npm.cmd run test:windows | 1 passed in 19.5 s. Two visible sessions exited 0. Sandbox and context isolation on, Node integration off. No observed renderer errors, unhandled rejection or engine/socket errors |
| npm start via npm CLI | Separate normal launch showed responsive LocalStudio window. Normal close and exit 0 |

Disposable Urdu-named TXT, PNG and PDF loaded in 727, 278 and 1,653 ms respectively. Verified Home, tabs, Convert, Markdown-to-HTML filtering, DOCX rejection, blocked engine IPC and recent files after restart. Dialog filters were tested with a stub. Independent Node checks confirmed missing-token 403, authorized 200, sandbox CSP, absent WOPI listener and rejection of seven unsafe or incomplete synthetic ZIPs. The command sandbox denied network and localhost requests initially. Authorized retries used the native Windows account without relaxing application security.

## Limits and next review

No native Office editing, installer, Windows 10 validation, full viewer regression or write-integrity certification. Existing backup, short-write and recovery risks remain. Phase 2 should verify native dialogs, drag and drop, mixed-script paths and built-in viewer suites 07–11 using disposable copies. Keep Office integration and shortcut parity as later gates. Await approval.
