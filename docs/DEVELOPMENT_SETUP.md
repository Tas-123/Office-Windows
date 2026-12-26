# Development setup

Use the Windows repository root as the working directory. Keep original and Linux reference copies separate. Run npm commands from app and Python checks from the root.

## Provenance

User-reported ZIP from [Uthmans-7/localstudio](https://github.com/Uthmans-7/localstudio), branch `Taimur-windows`. Previously reviewed candidate commit `8bb945975f37a99f86e8a18ad07b47f0199bad21`. The extracted tree had no Git history. Branch and commit equivalence remain unverified. The [inventory](inventories/ORIGINAL_SHA256.csv) identifies the local baseline. Preserve LICENSE and THIRD-PARTY-NOTICES.md.

## Environment

Phase 0A observed Windows 11 Pro x64, PowerShell 7.7.0, Git 2.55.0.windows.5, Node 26.15.0 and npm 11.21.3. All 212 declared Node ranges in the npm lockfile accepted that Node version in static checks. Phase 1 installed the locked npm packages using this Node version. Python 3.12+ and uv are needed later for independent tests and were unavailable on PATH.

## CI parity

Use a clean clone of the published main branch and a separate development branch. CI selects the latest Node 22 patch (Electron requires at least 22.12). Local Phase 1D verification used Node 26.15.0 and npm 11.21.3. Run the Windows smoke test from a desktop session. Hosted GUI support still requires a successful windows-2025 run.

On Linux, use a host that supports Chromium sandboxing. Ubuntu 24.04 can restrict unprivileged user namespaces. Hosted CI checks for an existing trusted, root-owned Chrome sandbox helper with mode 4755. It links the helper only inside the disposable Electron install. Do not elevate checkout files or disable system protections. If the helper is missing, review the runner image and sandbox prerequisites. See [Chromium guidance](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md).

## Windows bootstrap

From the Windows repository root, use PowerShell with the existing lockfiles.

```powershell
Set-Location app
npm.cmd ci --no-audit --no-fund
node node_modules/electron/install.js
node scripts/fetch-engine.mjs --pdfjs-only
npm.cmd run lint
npm.cmd run test:windows
npm.cmd start
```

The first setup needs network access for npm, Electron and the pinned PDF.js ZIP. Keep the PDF-only flag. The Windows build has no Office runtime. The start script builds the viewer bundles and notices before opening the window. After setup, launch from app with npm.cmd start. Use disposable documents while file-integrity work is pending.

Phase 1 used app/.cache for temporary files and npm downloads. The test uses test-out for disposable profiles. Phase 1B verified repository-local author settings. See [Git verification](reports/PHASE_1B_REPORT.md).
