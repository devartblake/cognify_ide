# Sprint 8 — Cognify-native AI Independence

**Status:** In progress (2026-12-21). **Base:** `dev`. **Architecture:** [Native AI Platform](../Architecture/COGNIFY_NATIVE_AI_PLATFORM_PLAN.md) (PR #145 until merged).  
**Scope:** Direct providers, Cognify-native conversation surface, privacy-safe routing, and signed-out certification. Do not change `src/vs/**` during this initial foundation PR.

## Executable task checklist

| ID | Issue | Work | Status / gate |
|---|---|---|---|
| S8-01 | [#137](https://github.com/devartblake/cognify_ide/issues/137), [#127](https://github.com/devartblake/cognify_ide/issues/127) | Audit deprecated participant and document supported Chat/Plan/Edit/Agent migration, command compatibility, native shell UX, rollback | Native read-only shell in [PR #149](https://github.com/devartblake/cognify_ide/pull/149); legacy migration/parity outstanding |
| S8-02 | [#138](https://github.com/devartblake/cognify_ide/issues/138) | Establish `CognifyModelProvider`, normalized models/messages/events, registry, policy and test harness, independent of `vscode.lm` | **Implemented on feature branch; CI pending** |
| S8-03 | [#138](https://github.com/devartblake/cognify_ide/issues/138) | Implement `SecretStorage` adapter: set/revoke keys, credential presence, secret-free migration, error sanitization | Implemented in [PR #147](https://github.com/devartblake/cognify_ide/pull/147), CI/release smoke pending |
| S8-04 | [#138](https://github.com/devartblake/cognify_ide/issues/138) | OpenAI streaming adapter, tool call decoding, model discovery, retry and cancellation | Text-only HTTP/SSE adapter + mock tests in #147; tool-call decoding and live tests outstanding |
| S8-05 | [#138](https://github.com/devartblake/cognify_ide/issues/138) | Anthropic streaming adapter and events/errors | Text-only HTTP/SSE adapter + mock tests in #147; live tests outstanding |
| S8-06 | [#138](https://github.com/devartblake/cognify_ide/issues/138) | Gemini streaming adapter and events/errors | Text-only HTTP/SSE adapter + mock tests in #147; live tests outstanding |
| S8-07 | [#138](https://github.com/devartblake/cognify_ide/issues/138) | Ollama localhost transport, discovery and strict loopback/remote residency separation | Loopback transport, model discovery and mock tests in #147; live tests outstanding |
| S8-08 | [#139](https://github.com/devartblake/cognify_ide/issues/139) | Adapt existing router to direct providers; pinning, cost/capability filters, privacy, metadata audit, provider fallback; optional legacy path | Direct routing prototype in [PR #150](https://github.com/devartblake/cognify_ide/pull/150); integration with existing router outstanding |
| S8-09 | [#137](https://github.com/devartblake/cognify_ide/issues/137) | Native assistant view, streamed messages, role/mode selection, keyboard/a11y and context attachment; transition legacy role commands | Native Chat/Plan view in #149; role migration and direct transport integration outstanding |
| S8-10 | [#137](https://github.com/devartblake/cognify_ide/issues/137), [#139](https://github.com/devartblake/cognify_ide/issues/139) | Configure provider setup from Start Page/Check AI Setup; write user guide and feature-flag rollback | Direct provider configure/revoke and standalone Ask Direct AI command in #147; Start Page/user guide/rollback outstanding |
| S8-11 | [#144](https://github.com/devartblake/cognify_ide/issues/144) | Unit/integration: auth/429/5xx/disconnect/cancel, secret leaks, local-only, no-Copilot signed-out launch | Mock transport tests added; signed-out installed evidence outstanding in [PR #151](https://github.com/devartblake/cognify_ide/pull/151) |
| S8-12 | [#144](https://github.com/devartblake/cognify_ide/issues/144) | Windows installed package smoke, optional Linux package, accessibility, upstream trial merge; owner evidence | Not verified; certification gate [PR #151](https://github.com/devartblake/cognify_ide/pull/151) green at its initial commit |

## PR strategy

1. **PR A:** S8-02 contracts + registry + tests (no live behavior change).
2. **PR B:** S8-03 credential storage + setup UX (feature-flagged).
3. **PR C–F:** S8-04 to S8-07, one provider each.
4. **PR G:** S8-08 router integration, maintain legacy fallback behind explicit compatibility.
5. **PR H:** S8-01 and S8-09 UI migration; do not silence migration prompts broadly.
6. **PR I:** S8-10 to S8-12 docs, end-to-end independent install evidence and final sprint exit.

## Definition of Done

- Fresh profile without Copilot installed or authenticated; Cognify-owned UI starts and streams from at least one configured direct provider, with all four independently smoke-verified or clearly marked blocked.
- No outbound provider or tool request under local-only except proven localhost inference.
- No credentials stored in a workspace or emitted in prompts, audit, error text or logs.
- Chat/Plan/Edit/Agent modes are explicitly distinguished; Sprint 8 Edit/Agent are read-only or disabled until Sprint 9 broker gate.
- Current baseline behaviors and role prompts remain functional; old `@cognify` entry points retire only when parity and migration checks are proven.
- GitHub `Cognify (dev)` and security workflows green; no extra upstream `src/vs/**` patch.

## Progress reconciliation (2026-12-21)

Sprint 8 is **NOT complete**. Code progress: [#149](https://github.com/devartblake/cognify_ide/pull/149) native read-only assistant (CI green at last checked head), [#147](https://github.com/devartblake/cognify_ide/pull/147) direct provider transport/credentials and smoke command (CI pending after repairs), [#150](https://github.com/devartblake/cognify_ide/pull/150) stacked direct routing prototype (no automatic CI on non-dev base), [#151](https://github.com/devartblake/cognify_ide/pull/151) certification gate (green initial checks). Remaining: merge/rebase consistency; direct transport inside native chat; proven provider API calls with real credentials; role parity; no-Copilot packaged runtime certification; token/tool policy, tests and documentation.

Parallel research branches for Sprint 9 [#153](https://github.com/devartblake/cognify_ide/pull/153), [#154](https://github.com/devartblake/cognify_ide/pull/154), [#155](https://github.com/devartblake/cognify_ide/pull/155), and Sprint 10 [#156](https://github.com/devartblake/cognify_ide/pull/156) are **foundation prototypes, not accepted sprint exits**. Do not promote to release from these branches before the stated gates pass.

## S8-F1 integration follow-up (2026-12-23)

The initial application-service implementation is proposed on `feature/s8-f1-native-direct-application-service` (pending PR/CI). Native Chat/Plan now invokes `DirectAssistantService`, which runs only through registered direct HTTP providers with explicit per-session provider/model selection and checked local-only policy. Legacy chat/role commands are preserved separately; the webview does not implicitly fall back to `vscode.lm`.

**Still unverified:** installed Windows signed-out run, four live provider API requests, provider protocol parity/tool decoding, persisted conversation history, cost/latency-aware routing, legacy migration parity, accessibility, and all A1–A12 certification records. F1's pure unit tests do not close Sprint 8. Upcoming work follows S8-F2 transport parity, F3 privacy/audit, F4 UX and migration, F5 end-to-end CI, F6 release certification.

## Sprint 8 follow-up implementation PR tracker

| Package | Pull request | Current engineering status |
|---|---|---|
| S8-F1 — Native direct AI application service | [#160](https://github.com/devartblake/cognify_ide/pull/160) | Implementation and mocked tests submitted; Windows strip-only syntax fix pushed; refreshed CI pending. |
| S8-F2 — Provider stream/error parity | [#161](https://github.com/devartblake/cognify_ide/pull/161) | SSE framing, auth and incomplete-stream hardening submitted as dependent PR; real provider tests outstanding. |
| S8-F3 — Transport privacy guards | [#162](https://github.com/devartblake/cognify_ide/pull/162) | Redirect and cancellation guards submitted as dependent PR; live network evidence outstanding. |
| S8-F4 — Native UX and migration | Not opened | Accessible model/session controls, role parity and deprecated chat participant migration. |
| S8-F5 — Integration CI | Not opened | Installed no-Copilot extension-host fixtures and provider test matrix. |
| S8-F6 — Release certification | Not opened | Execute A1–A12 with sanitized evidence and owner approval. |

**Dependency:** #161 is stacked on #160 and #162 on #161. Rebase/retarget each onto `dev` after its prerequisite merges; rerun required CI before merge. No sprint-exit claim until all mandatory gates are evidenced.
