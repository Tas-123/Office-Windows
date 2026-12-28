# Phase 2B.1 — Independent audit and checkpoint review

## Decision and scope

Recommend an experimental Git checkpoint subject to owner approval. The copy-only workflow passed local verification. Production release, original writes and Phase 2C require separate decisions. No staging, commit, publication, installation, remote workflow or automation change.

The plan was to inventory the existing work, follow input through publication, correct confirmed defects, then repeat Windows and independent fidelity checks. Protecting existing files takes priority over saving to every filesystem. See the [architecture](../ARCHITECTURE.md), [security constraints](../SECURITY.md), [2A](PHASE_2A_REPORT.md) and [2B](PHASE_2B_REPORT.md).

## Initial state and proposed staging list

The expected Windows checkout and GitHub origin matched. Local main, origin/main and GitHub main agreed at `2fb87e1d1d71c4e8aeaf31b101c44abcdfe73142` (merged PR #4). Initial status was 18 tracked modifications, 12 untracked files and an empty index relative to HEAD. The only new path during this audit is this report. Final status is 18 modified and 13 untracked, with no deletions. The Linux reference matched all 230 baseline hashes and the file count.

The following 31 paths are the complete proposed allowlist. M means modified, U means untracked. The first 30 were already pending. Group totals initially were 14 application files, four tests, one build script, one workflow and ten documents.

```text
Application source
M app/src/main/main.js
M app/src/main/server.js
U app/src/main/office-files.js
U app/src/main/office.js
M app/src/preload/preload.js
M app/src/renderer/app.js
M app/src/renderer/index.html
M app/src/renderer/styles.css
U app/src/renderer/office-panel.js
U app/src/renderer/viewers/office.html
U app/src/renderer/viewers/office-check.html
U app/src/viewers/office.js
U app/src/viewers/office-check.js
M app/src/viewers/image.js

Tests
M app/tests/15-windows.spec.mjs
M app/tests/helpers.mjs
U app/tests/16-office-windows.spec.mjs
U app/tests/17-office-workflow.spec.mjs

Build configuration
M app/scripts/build-viewers.mjs

CI configuration
M .github/workflows/ci.yml

Documentation
M docs/ARCHITECTURE.md
M docs/CHANGELOG.md
M docs/PROJECT_STATUS.md
M docs/SECURITY.md
M docs/TESTING.md
M docs/WINDOWS_MIGRATION.md
M docs/known-limitations.md
U docs/reports/PHASE_2A_REPORT.md
U docs/reports/PHASE_2B_REPORT.md
U docs/testing/PHASE_2B_MANUAL_TESTING.md
U docs/reports/PHASE_2B_1_AUDIT_REPORT.md
```

No unrelated user changes, generated artifacts or disposable outputs in this list. The image fit adjustment is a prior viewer regression fix. Keep node_modules, vendor assets, compiled bundles, package outputs, test-out, test results, profiles, session copies, logs, caches, locks, credentials and personal documents outside the checkpoint. Existing ignore rules cover the observed outputs. No ignore change needed. Review the explicit list again before staging. Pending text inspection and whitespace checks found no newly introduced private paths or apparent credentials. This does not certify all historical material for publication.

## Architecture, isolation and integrity

- Unpackaged Windows with `LOCALSTUDIO_OFFICE_DEV=1` enables the four broker operations. Test mode can serve the fixture editor separately. Normal startup omits experimental controls. Packaged activation is disabled by source guard, verified by inspection only. Windows starts no Linux Office engine.
- The main process owns native selection, paths, bounded I/O, hashes and sessions. The restricted preload exposes actions to the shell. IPC checks the exact shell frame and URL. The editor is a script-only opaque frame with no Node bridge. The shell checks source window, opaque origin, operation state, token and known field keys. It renders review text without interpreting markup. The session ID stays in the shell.
- The broker freezes reviewed edits once. A separate sandboxed, context-isolated, Node-disabled window without preload verifies source and candidate. A dedicated in-memory partition permits only the local verifier page and script, denies permissions and downloads, and is separate from the editor. Each validation destroys its window on completion or timeout. This is a separate verifier with shared Chromium XML and fflate encoding. Keeping independent field selection and reconstruction prevents trusting editor output. Avoid combining them. No new engine or redundant dependency was needed.
- The verifier checks central/local ZIP records, expanded lengths, CRC, XML, content types, root parts, internal relationships and reachability. It replays allowed edits against the original, compares every expanded part and checks deterministic ZIP bytes. The editor only receives validated input in the broker workflow. The fixture harness alone is insufficient for untrusted input.
- The UI serializes one Office document and one operation. Separate broker sessions have independent IDs, working copies and approvals. Save As rechecks source and working identity and digest, validates before the picker, refuses existing names and wrong extensions, then writes an exclusive sibling stage in a complete-write loop, flushes, rereads and verifies it. Cancellation consumes approval but preserves edits.
- Publication uses a new hard link in the same folder. No overwrite-capable rename fallback or direct partial destination write. A writable hard-link-capable local volume is required. Unsupported links fail with guidance. The broker removes only an identified temporary link, checks the destination, repeats validation and rechecks source, working copy and output before success. A failed published copy is identified by basename and retained for review because another process could have replaced the path. Do not use it.
- Normal close removes the identified copy and empty owned directory. Unknown files, replaced folders and abandoned sessions are retained. Stale session counts cannot establish safe ownership after a crash. No automatic sweep or crash recovery. Profile permissions and same-user filesystem races remain limitations. Path checks cannot guarantee an atomic identity check plus unlink or exclude every mapped drive.

## Findings and disposition

Severity describes the original finding. Paths below are relative to the repository. No critical defect was confirmed.

| ID and severity | Affected file and evidence | Impact | Recommended and applied action | Verification and remaining risk |
|---|---|---|---|---|
| F01 HIGH | `app/src/main/server.js`, `app/src/main/main.js`. Raw route denial preceded decoding and normalization. The shell IPC check did not require the exact shell URL. | A viewer alias could receive shell response policy. This was a routing defect, with no demonstrated code execution. | Enforce the viewer boundary on resolved paths and require the live shell main frame and URL. Both applied. | Suite 16 denied encoded aliases in ordinary and fixture modes. Shell and Office suites passed. No exhaustive Windows alias or packaged test. |
| F02 MEDIUM | `app/src/main/office-files.js`, `app/src/main/office.js`. A final cleanup exception could mask a publication failure. Link errors and clipped filenames could obscure the outcome. | Users could mistake an unverified file for a usable copy or lack recovery guidance. | Separate link, stage cleanup and final verification. Retain and name unverified output, distinguish collisions and unsupported links. Applied without fallback. | Suite 17 passed injected link refusal, collision, final failure and replacement. Native publication succeeded. Physical unsupported volumes and simultaneous cleanup faults remain untested. |
| F03 MEDIUM | `app/src/main/office-files.js`. Source could change during asynchronous validation. File identity alone did not establish directory ownership. | Stale session or cleanup of a replacement directory. | Recheck the source and bind root and session folders to filesystem identities. Stop and warn on uncertain cleanup. Applied. | Suite 17 preserved replaced folders, other sessions and abandoned data. Last-instant same-user changes remain possible. |
| F04 MEDIUM | `app/src/viewers/office-check.js`, `app/src/viewers/office.js`. Relationship suffix matching, incomplete body and namespace checks, and inconsistent package and text bounds. | Malformed structures or over-limit fields could enter the editor. | Match exact relationship types, check required roots and referenced parts, distinguish validation modes and align package, field and namespace checks. Applied. | Suites 16–17 accepted valid fixtures and rejected malformed relationships, body, namespace, size and edit cases. Restricted subset only. |
| F05 MEDIUM | `app/scripts/build-viewers.mjs`, `app/src/main/office.js`. The rebuild removed live bundles before compilation. A concurrent XLSX test reported script execution failure. | A fresh verifier could lose its script. Overlap is a plausible cause of that run, not proven. | Require all entries, build in memory, publish complete assets individually and detect missing verifier explicitly. Applied. | Serialized suites passed after rebuild. Publication is per asset. Simultaneous different revisions are unsupported. |
| F06 LOW | `app/src/renderer/office-panel.js`. Edit insertion order affected dirty state and the previous result fallback could imply success without a saved name. | Misleading prompts or save status. | Sort revision keys, recognize reversion and require a positive saved result. Applied. | Save, review, cancel and close passed. Every edit ordering was not separately exercised. |
| F07 LOW | `app/package-lock.json` versus ignored `app/node_modules/tar`. Installed 7.5.23 differs from locked 7.5.24. | Current local environment cannot prove exact locked reproducibility. | Use a clean locked installation in CI before publication. No dependency change or installation here. | Compared installed metadata and lockfile. Direct specifications matched. Clean build remains pending. |
| F08 INFORMATIONAL | `app/src/main/office-files.js`. Abandoned folders have no durable ownership record. | Interrupted sessions can leave private data behind. | Keep the existing count and retain uncertain data. Defer recovery design. | Stale folder survived tests. Normal native shutdown left zero sessions. |

## Limits and fidelity

Code review confirmed 8 MiB each for input and candidate, 512 entries, 4 MiB per expanded part, 16 MiB expanded total and 150:1 expansion per entry. An embedded chart workbook shares the parent validation budget. XML depth is limited to 96 with 100,000 elements and 200,000 markup tokens per package. Up to 2,000 fields, 32,767 UTF-16 code units per field and 200,000 combined approved units are enforced across verifier and broker. Validation has a 12-second timeout per invocation, separate from editor timers and user dialogs. Representative rejection tests cover these layers. Exact boundaries were not all stress-tested. Large, highly compressible, deeply nested, protected, externally linked and uncommon legitimate packages may fail. Shared-string and formula cells are outside the editor. No comprehensive hostile-document guarantee.

Using the [manual procedure](../testing/PHASE_2B_MANUAL_TESTING.md) with test mode off, native Open and Save As accepted disposable mixed-script filenames with spaces. Each first field gained ` <Audit> & اردو`. Each source SHA-256 still matched the repository fixture. An independent .NET ZipArchive and DTD-prohibited XML reader reopened all three outputs, parsed XML, relationship and VML parts and compared expanded entry hashes. Changed XML trees matched after applying the expected text and space attribute where appropriate, sorting attributes and normalizing equivalent empty tags. Word namespace declaration order and Excel empty-row syntax changed. No visual layout comparison.

| Format | Entries | Sole changed part | Independent result |
|---|---:|---|---|
| DOCX | 21 | `word/document.xml` | Table, formatting and other text preserved. Other 20 parts identical. |
| XLSX | 25 | `xl/worksheets/sheet1.xml` | A1 stayed inline text. Six sheets, 27 formulas, cell styles and numeric values preserved. Other 24 parts identical. No recalculation. |
| PPTX | 53 | `ppt/slides/slide1.xml` | Other three slides, presentation structure, media and relationships preserved. Other 52 parts identical. |

## QA and CI

[Reproduction commands](../TESTING.md) use the existing installation. Final distinct results exclude repeats and nested assertions.

| Local check | Passed | Failed | Skipped within selection |
|---|---:|---:|---:|
| Windows smoke (15), prototype (16), workflow (17) | 1 + 2 + 8 | 0 | 0 |
| Text, Markdown, images, PDF and HTML (07–11) | 88 | 0 | 0 |
| Markdown to HTML and selected image, preflight and worker conversions (12) | 14 | 0 | 0 |
| Total Playwright | 113 | 0 | 0 |

- Separate syntax checks passed for 50 files. Normal and experimental desktop sessions exited with code 0. The native workflow used real pickers. Automated workflow selections used stubbed dialogs. Fault tests injected short, zero and interrupted writes, access and space errors, verifier failures and link failures. No real drive exhaustion.
- An earlier Windows pass had one XLSX failure and ten passes. See F05. The complete rerun passed. Visible viewer runs covered the large text and image zoom regressions without removing assertions.
- Blocked locally by the absent Linux engine were engine conversions and dependent tests including PDF split and merge cases that generate inputs through Office conversion. Linux-only checks and packaged Windows testing were outside this local selection. No hosted jobs were triggered.
- External compatibility was unverified. Microsoft Office was detected but no isolated external test environment was available. LibreOffice was not found. Structural results establish no external rendering or recalculation guarantee.
- The workflow preserves Linux viewer and locked Python checks. Windows adds suites 16 and 17 to the existing smoke script. No permission expansion. Node 22 and the locked npm build are configured. Hosted desktop timing and hard-link availability still require a real run. Earlier green results on main cover the baseline only. Manifests, locks, licenses and fixtures have no pending changes.

## Proposed checkpoint

Keep 2A, 2B and their stabilization together. The broker depends on the prototype, shared shell, viewer bundles and paired verification tests. Splitting these by historical phase would require reconstructing intermediate changes. The standalone image correction can be reviewed separately as a whole file.

1. `fix(viewer): fit images without stale zoom scrollbars` for `app/src/viewers/image.js` only.
2. `feat(windows): add sandboxed Office text editing and verified Save As` for the other 30 listed paths, including tests, documentation and audit fixes.

The owner must approve staging and any later commit, push or Phase 2C work. Prioritize a clean locked run and isolated Office interoperability before broadening the development gate.

**APPROVE WITH MINOR RECOMMENDATIONS**
