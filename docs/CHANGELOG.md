# Windows development changelog

## Phase 1E.1 — Priority dependency fixes

Updated locked cross-spawn from 7.0.6 to 7.1.2 and DOMPurify from 3.4.17 to 3.5.2 within existing ranges. Five advisories cleared across two package entries. The Windows smoke test and 12 focused viewer and conversion tests passed locally.

## Phase 1D.2 — Linux sandbox provisioning

Windows passed hosted verification in Phase 1D.1. Linux rejected the writable Chrome helper on the runner. CI now verifies a separately downloaded, version-matched Electron helper before checkout and checks it against the installed runtime. Windows and the test suites are unchanged.

## Phase 1D — Initial CI repair

Prepared a Linux sandbox prerequisite check using the hosted image’s Chrome helper. Added a Windows smoke job and limited failure artifacts. Local Windows checks passed. [Report](reports/PHASE_1D_REPORT.md).

## Phase 1B — Local Git history

Verified repository-local attribution and separated the baseline (086d6b2fb14ba52fabbefa7b76519582c315f19c) from the tested implementation (2fea168e872e3349e59f2d05af75b3458ebeee20). Publication copies use portable documentation. [Report](reports/PHASE_1B_REPORT.md).

## Phase 1 — Windows development bootstrap

Added the portable launcher, PDF.js extraction, syntax checker and sandboxed Windows smoke suite. Windows starts with Office disabled and filters unavailable actions. Verified the standard launch and two automated sessions. Baseline commit pending Git identity. [Evidence](reports/PHASE_1_REPORT.md).

## Phase 0B — Repository foundation

Preserved two verified source copies. Initialized Git on main in Windows Version, added fixture and exclusion rules, development instructions and handover documents. Standardized the architecture filename and references. No application changes. [Verification report](reports/PHASE_0B_REPORT.md).

## Phase 0A — Read-only audit

Reviewed Linux dependencies, application lifecycle, integrity risks, shortcuts and Windows feasibility. No files changed.
