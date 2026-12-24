# Sprint 10 #143 — Bounded agent runtime prototype

**Status:** In review; **not** production-ready and **not** certified for autonomous changes.
**Depends on:** Sprint 9 tool permission broker PR #154 merging into `dev`.

This branch contains a bounded, SDK-independent reference runtime with explicit
human approval for tool intents, cancellation, in-memory progress checkpoints
and replay refusal. It does not wire model-generated tools into the editor.
No unattended shell, patch, git or network actions are enabled by this PR.

## Acceptance gates still open

- [ ] PR #154 merged and its broker's permission/cancellation behavior validated.
- [ ] New CI green on this branch after targeting `dev`, including Windows tests.
- [ ] Review diff after squash merge of #154 to avoid duplicate broker commits.
- [ ] Durable checkpoint persistence, crash-window certification and reviewed recovery.
- [ ] Symlink-safe path resolution, diff preview/revert and complete audit metadata.
- [ ] Signed-out native direct-model end-to-end validation; no Copilot dependency.
- [ ] Windows installed-build evidence and release certification #144.

No release/sprint exit may be inferred solely from this prototype's CI.
