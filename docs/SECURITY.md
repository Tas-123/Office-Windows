# Windows security requirements

Read the [original threat model](../SECURITY.md), [historical engine review](security-status.md) and [license notices](../THIRD-PARTY-NOTICES.md). Windows controls are pending validation.

- Keep Chromium sandboxing, context isolation, main-frame IPC checks, restricted preload, request filtering, opaque viewer frames and Content Security Policy. Pass bytes to viewers and verify sender identity.
- Require a restricted office process with brokered per-document access, no unrestricted network or home-directory access and disabled macro execution. Evaluate Windows isolation separately from process-tree cleanup. Fail closed if isolation cannot be established.
- Require complete writes, validated candidates, reliable backups, conflict checks and separate recovery records. Save As and export currently have different protections from commit() in app/src/main/server.js.
- Verify pinned downloads and review advisories and redistribution terms before release. Keep credentials, signing keys, user documents, logs and recovery data outside version control.

Before enabling Office, demonstrate denied network and unrelated-file access, clean termination, safe failure and successful recovery with disposable fixtures.

## Dependency exposure

Phase 1E.1 resolves Windows command and argument handling advisories in the packaging chain and template sanitization advisories in DOMPurify. Both packaging callers share cross-spawn 7.1.2. DOMPurify 3.5.2 ships in text and conversion bundles even though it is a development dependency. The affected template option was off. Review full audits alongside bundle contents.

One high tar finding and seven moderate entries remain in packaging (minimatch, semver and five parents). Keep inputs trusted and review fixes separately. The Python tooling Pillow advisory remains open. See the [remediation report](reports/PHASE_1E_1_REPORT.md).
