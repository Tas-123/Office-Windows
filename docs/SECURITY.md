# Windows security requirements

## Phase 2B development boundary

The copy-only experiment is off by default and excluded from packaged activation. Use disposable samples. The main process checks local path syntax, regular file identity, byte limits, session capabilities and SHA-256. It never inflates or parses Office data. Working folders inherit the local profile ACL. Random names and the broker separate sessions, without isolation from other processes running as the same user. Stale directories are counted and retained. A new name is published by hard link only, with no rename or overwrite fallback.

The shell checks frame identity, opaque origin, frame token and field keys. A user reviews edits outside the frame. The main process checks the field list against the independent source catalog and consumes it once. A fresh sandbox independently checks the returned bytes before the picker and after publication. Its separate memory session permits only the verifier page and script. The editor retains the opaque viewer sandbox and CSP. No original path or write capability enters the editor.

| Bound | Limit and rationale |
|---|---|
| Source and candidate | 8 MiB each to bound IPC, base64 and whole-file copies |
| ZIP | 512 entries, 4 MiB per expanded part, 16 MiB expanded per package including a nested workbook, 150:1 per entry. Conservative limits for small text documents |
| XML | UTF-8, 96 levels, 256 attributes per element, 65,536 characters per markup token, 200,000 markup tokens and 100,000 elements per package to bound DOM work |
| Editing | 2,000 fields, 32,767 UTF-16 units per edit and 200,000 units of approved edits to keep review and serialization bounded |
| Time | 12 seconds per verifier window including load, and 12-second UI waits for editor load and preparation. UI waits are not a process CPU limit |

ZIP central and local headers must agree. Reject unsupported ZIP features, ambiguous names, size overruns, CRC failures, unsafe declarations, macros, protected inputs, external relationships and unsupported embedded types. Stream expansion into a fixed-size buffer. Parse all XML including relationships. Recheck allowed edits against original XML and compare untouched bytes. This subset accepts limited opaque media and printer data and validates a nested PPTX chart workbook. It does not sanitize all possible Office semantics or provide a hostile-input guarantee. The profile ACL, concurrent directory replacement, hard-link support, device failures and external application behavior require further testing. Never treat saved files as safe to execute.

Read the [original threat model](../SECURITY.md), [historical engine review](security-status.md) and [license notices](../THIRD-PARTY-NOTICES.md). Windows controls are pending validation.

- Keep Chromium sandboxing, context isolation, main-frame IPC checks, restricted preload, request filtering, opaque viewer frames and Content Security Policy. Pass bytes to viewers and verify sender identity.
- Require a restricted office process with brokered per-document access, no unrestricted network or home-directory access and disabled macro execution. Evaluate Windows isolation separately from process-tree cleanup. Fail closed if isolation cannot be established.
- Require complete writes, validated candidates, reliable backups, conflict checks and separate recovery records. Save As and export currently have different protections from commit() in app/src/main/server.js.
- Verify pinned downloads and review advisories and redistribution terms before release. Keep credentials, signing keys, user documents, logs and recovery data outside version control.

Before enabling Office, demonstrate denied network and unrelated-file access, clean termination, safe failure and successful recovery with disposable fixtures.

## Dependency exposure

Phase 1E.1 resolves Windows command and argument handling advisories in the packaging chain and template sanitization advisories in DOMPurify. Both packaging callers share cross-spawn 7.1.2. DOMPurify 3.5.2 ships in text and conversion bundles even though it is a development dependency. The affected template option was off. Review full audits alongside bundle contents.

One high tar finding and seven moderate entries remain in packaging (minimatch, semver and five parents). Keep inputs trusted and review fixes separately. The Python tooling Pillow advisory remains open. See the [remediation report](reports/PHASE_1E_1_REPORT.md).
