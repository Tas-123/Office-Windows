# Phase 2B | Secure Office working copies and verified Save As

## Scope and implementation

Started on main at 2fb87e1 with seven modified and four untracked Phase 2A files. Preserved the prototype, fixtures, dependencies and locks. Added a copy-only workflow to test existing Office text edits without exposing an original-write path. The normal engine gate remains closed. No commit, push, installer change or hosted run.

- Main process: app/src/main/{main,server,office,office-files}.js and app/src/preload/preload.js. Native pickers, main-frame IPC, private session and publication checks. Session IDs use 24 random bytes. Source, working copy, stage and output are checked with SHA-256.
- Interface: app/src/renderer/{app.js,index.html,styles.css,office-panel.js}, renderer/viewers/office-check.html, app/src/viewers/{office,office-check}.js and app/scripts/build-viewers.mjs. The shell shows field changes before it authorizes one candidate. The isolated verifier rebuilds expected XML from the original using reviewed values and verifies the decompressed entries and deterministic archive. See [four flow diagrams](../ARCHITECTURE.md) and [limits](../SECURITY.md).
- Tests: app/tests/{helpers.mjs,15-windows.spec.mjs,17-office-workflow.spec.mjs} and .github/workflows/ci.yml. Retained the Phase 2A smoke suite. Fixed Windows zoom scrollbar sizing in app/src/viewers/image.js after a regression run.
- Updated status, changelog, architecture, migration, security, limitations and testing docs. Added this report and the [manual testing guide](../testing/PHASE_2B_MANUAL_TESTING.md).

## Local evidence

50 source files passed syntax checks. The [test commands](../TESTING.md) cover 9 Windows tests across shell, prototype and working-copy suites, and 89 regression cases across text, Markdown, image, PDF, HTML and Markdown-to-HTML. Both groups passed. Earlier runs exposed an empty workbook protection marker, an incorrect worksheet/slide MIME suffix, reuse of a non-experimental worker, delayed hidden-window scrolling and a 15-pixel fit discrepancy. Corrected validation and worker selection, ran viewer checks visibly and measured image fit without old scrollbars.

Separate desktop pass with the test flag off: opened disposable Urdu filenames with spaces through native Windows dialogs, edited English/Urdu text, reviewed changes and used native Save As for all formats. The app reported three verified copies and exited 0. A separate .NET ZIP and XML read confirmed unchanged source hashes and the following uncompressed part comparisons.

| Format | Parts before / after | Only changed part |
|---|---:|---|
| DOCX | 21 / 21 | word/document.xml |
| XLSX | 25 / 25 | xl/worksheets/sheet1.xml |
| PPTX | 53 / 53 | ppt/slides/slide1.xml |

No session folders remained after close. A Windows exclusive source lock yielded EBUSY. Automated tests reopened new files, preserved formulas and checked that formula-like input stayed text. The test harness simulated picker answers, write interruptions, disk full, permission errors and verifier failures. Tests rejected invalid archives, DTDs, encrypted flags, active parts, missing links, unauthorized changes, stale sessions and existing destinations. Stale folders and externally changed sources survived. Publication uses a local hard link. If verification fails after linking, the new file remains explicitly unverified. The broker cleans only owned temporary files.

## Limits and review point

The trial supports one open document at a time, existing text fields only and conservative package limits. It does not establish Microsoft Office or LibreOffice compatibility, formula recalculation, complete malware protection, Windows 10 behavior or crash recovery. No Linux engine, installer, cloud or live disk exhaustion tests. Hard-link support is required. Same-user filesystem interference and interruptions during publication remain risks. Review these results before approving wider fixture interoperability, recovery or any original writes.
