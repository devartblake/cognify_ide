# Sprint 9 — Safe Edit Foundation (P1)

**Status:** Implementation started, **NOT certified and NOT enabled in the editor.**

## Initial increment: review-only edit proposals

`extensions/cognify-ai/src/safeEditPreview.ts` adds a pure, no-write entry point for reviewing a proposed replacement of one text file. It rejects untrusted workspaces, malformed or sensitive paths (including Windows alternate-data-stream colons), stale SHA-256 snapshots, cancellation and oversized content. It generates old/new content and hashes for a future trusted diff viewer. Its content must not be written to audit logs.

**Pre-push validation:** Seven local Node unit tests passed with TypeScript strip-mode enabled, and the initial implementation typechecked with `tsc --noEmit` against a local test harness. This is a focused preflight, not the complete upstream Cognify build. GitHub development/security CI must be green before merging.

## Guardrails

- This code **does not** register a VS Code command, write a file, invoke shell commands or automatically apply a model's output.
- The subsequent executor must verify the workspace root with canonical filesystem paths and reject symlinks/junction escapes; pure lexical validation alone cannot enforce sandboxing.
- The executor must reread and hash the target **after** approval and immediately before writing, reject concurrent modifications, and provide a reversible backup.
- User approval must identify the exact file, before/after digest and displayed diff; approval cannot be reused after a new revision.
- Only reviewed patch operations may invoke the existing `ToolPermissionBroker`. Deny by default in Restricted Mode and on cancellation.
- Secrets, private files, model output and original source must never enter the metadata-only audit trail.

## Remaining Sprint 9 deliverables

1. Trusted workspace file snapshot and canonical-path symlink validation.
2. Native human-readable preview using VS Code diff editor; no unsanitized command URIs.
3. Approval UI and a bound, single-use broker intent.
4. Atomic safe apply with hash recheck and cancellation/error semantics.
5. Undo/rollback and concurrency tests, including Windows junctions and replacement after approval.
6. Wire Edit mode only after full integration and installed-build security certification.
7. Finish SDK adopt/adapt/reject evidence and no-Copilot workflow regression checks.

Sprint 10 remains a follow-on: the bounded runtime prototype is not a production agent and must not execute unreviewed edits.
