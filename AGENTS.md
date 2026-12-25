# Working on LocalStudio Windows

- Work only in the Windows repository. Preserve both sibling reference trees, the extracted original and Linux Version. Never build, install, or generate fixtures there.
- Start with docs/PROJECT_STATUS.md. Inspect relevant source, existing documentation, CLAUDE.md, SECURITY.md and the latest phase report before changes.
- Work one approved phase at a time. Record the plan, rationale, changes, tests, regressions, limitations and next approval point. Stop at the phase boundary.
- Maintain documentation alongside implementation. Update PROJECT_STATUS.md and CHANGELOG.md and produce one concise Markdown report per phase in docs/reports/PHASE_<ID>_REPORT.md. Keep large inventories separate.
- Distinguish observations, historical claims, proposals and runtime evidence. Never claim unverified functionality.
- Preserve licenses, attribution, fixture bytes and lockfiles. Keep credentials, user documents, generated dependencies and build output out of Git.
- Preserve security and file integrity. Never weaken sandboxing or run an unrestricted office engine as a fallback. Keep document access brokered. Protect originals, verify backups and test failure paths before enabling writes.
- Do not commit or push without explicit approval for each action. Respect phase-specific restrictions on staging, remotes, installations and changes.
