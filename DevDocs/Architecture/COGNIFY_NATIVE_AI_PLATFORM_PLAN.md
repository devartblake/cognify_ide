# Cognify Native AI Platform — Technical Implementation Plan

**Date:** 2026-12-21  
**Status:** Approved direction; implementation proposed, not yet delivered  
**Target:** After Sprint 7 visual identity (v0.2.0), independent AI platform staged across Sprints 8–10  
**Design decisions:** Cognify-owned assistant; first-class OpenAI, Anthropic, Gemini, Ollama providers; evaluate Cline SDK **behind a Cognify-owned interface**; Copilot optional, never required.

## 1. Verified baseline and existing contracts

This plan extends—not replaces—the certified Cognify v0.1.0 implementation.

- `extensions/cognify-ai` already contributes `chatParticipants`, a Cognify language-model provider, role agent markdown, a Project Cognition tool, a router, metadata-only audit records, editor commands, and a Start Page.
- [MVP certification](../Quality/MVP_CERTIFICATION.md): v0.1.0 passed on 2026-12-21; **real provider** proof used a Copilot sign-in, while direct-provider paths were simulated in routing tests.
- [Roadmap](../Roadmap/REVISED_MVP_ROADMAP.md): Sprint 0.5–6 substantially complete; Sprint 7 is visual identity with a v0.2.0 target. Do not re-open completed Sprint 2/3 work.
- [Routing contract](../Architecture/AI_PROVIDER_ROUTING_CONTRACT.md): current model is layered on `vscode.lm` with a vendor registry and structured audit; the document's old status header is stale relative to implemented code. Update as part of CAI-03.
- [Project Cognition](../Architecture/PROJECT_COGNITION_MVP.md): manifest-driven structural model exists, but code-content search relies on `copilot_searchCodebase` / `#codebase`; remove that coupling for independence.
- [GitHub #127](https://github.com/devartblake/cognify_ide/issues/127): upstream migration UI warns that the `@cognify` chat participant needs an update. A supported Cognify-owned UI and role entry points are preferable to disabling the warning globally.
- [Upstream policy](../Governance/UPSTREAM_SYNC_AND_CUSTOMIZATION_POLICY.md): Microsoft mirror `vendor/vscode-main` → quarantined `vendor/sync-*` → `dev` → promotion to `main`. Preserve.

**Not established by this review:** production-ready direct Anthropic, OpenAI, Gemini, or Ollama transport; independently available codebase retrieval without Copilot; autonomous editing/terminal permissions; actual SDK embedding/redistribution suitability. All require tests and evidence.

## 2. Product and security invariants

1. **No-Copilot-first launch:** users can configure and use Cognify when GitHub Copilot and its account are absent. Keep optional Copilot compatibility behind an explicit legacy adapter, initially disabled.
2. **Cognify owns UX and orchestration:** model adapters, prompts, role sequencing and agent runtimes must not own the canonical user session.
3. **Fail closed on confidentiality:** local-only means **no outbound inference**, not just preferred routing; block cloud-bound tool outputs, attachments, diagnostics and retries.
4. **Explicit authority:** Chat reads; Plan recommends; Edit creates previewable diffs; Agent can invoke tools only through a permission broker.
5. **Reviewability:** no silent arbitrary shell commands, repository writes, external network operations or privilege escalation. Git operations and terminal actions are distinct permissions.
6. **Operational privacy:** keys in VS Code SecretStorage, never repository settings, audit, telemetry, PR metadata or prompts. Do not log raw prompts, tool inputs, source or provider error bodies.
7. **Upstream isolation:** prioritize `extensions/cognify-ai/**`, `scripts/cognify/**`, `DevDocs/**`, independent built-in extensions and declared contribution points. Every `src/vs/**` edit requires owner approval plus baseline registration.

## 3. Architecture

```text
Cognify Chat / Plan / Edit / Agent UI (extension-owned view)
     |  session, role selection, approvals, streaming, cancellation
Cognify AI Application Service
     |-- Context service: active selection, documents, structural project model,
     |                   on-demand search/symbols, provenance, policy, token budget
     |-- RoutePolicy v2: provider capability, user preference, local/cloud,
     |                   deadline, budget, fallback, audit
     |-- IModelProvider adapters: OpenAI | Anthropic | Gemini | Ollama
     |                         optional vscode.lm / Copilot (compatibility only)
     |-- IAgentRuntime: native minimal reference | optional Cline SDK adapter
     |-- IToolBroker: search/read, patch, terminal, tests, Git, optional MCP
     |                   explicit permission, path sandbox, logs, checkpoints
     '-- Event/audit store: metadata only, request/session/task/attempt IDs
 VS Code OSS extension APIs: filesystem, SecretStorage, workspace trust,
 language service commands, terminal/tasks, SCM, WebviewView, editor decorations
```

### Proposed interfaces (not guaranteed final code)

```ts
interface IModelProvider {
  id: 'openai' | 'anthropic' | 'gemini' | 'ollama' | string;
  discoverModels(signal: AbortSignal): Promise<ModelDescriptor[]>;
  stream(request: NormalizedModelRequest, signal: AbortSignal):
    AsyncIterable<NormalizedModelEvent>;
}
interface IAgentRuntime {
  run(plan: AgentPlan, tools: IToolBroker, signal: AbortSignal):
    AsyncIterable<AgentEvent>;
  recover(checkpointId: string): Promise<AgentCheckpoint>;
}
interface IToolBroker {
  requestApproval(intent: ToolIntent, context: ExecutionContext): Promise<Decision>;
  invoke(intent: ToolIntent, context: ExecutionContext): Promise<ToolResult>;
}
```

The canonical session and tool approval history belong to Cognify. SDK-specific event formats are translated in adapters. Never pass SDK tools around the broker or give its runtime unmediated terminal/filesystem capabilities.

### Provider details

- **OpenAI:** key-backed inference, streaming, tool calling, per-model capability descriptors and token estimates. Treat model names and quotas as discovered/verified at runtime, never hardcode availability.
- **Anthropic:** independent API key/account, Claude model selection, normalized tool-use and stop reasons.
- **Gemini:** independent Google API credentials, content/tool structure normalization and model discovery.
- **Ollama:** explicit opt-in local endpoint, default loopback binding, model capability handshake, no hidden remote fallbacks; distinguish untrusted remote Ollama URLs from true local inference.
- **Legacy `vscode.lm`:** optional compatibility path; do not advertise as guaranteed independent of Copilot or an external extension.

Model policy must distinguish text, edits, tool calling, image input, structured outputs, token limits, authentication state and residency. Unknown capability is surfaced and tested, not silently assumed.

## 4. Sprint backlog and GitHub issue mapping

| Sprint | Issue | Priority | Deliverable | Dependencies | Exit evidence |
|---|---|---|---|---|---|
| 8 | [CAI-01 #137](https://github.com/devartblake/cognify_ide/issues/137) | P0 | Native chat/plan/edit/agent shell and transition from deprecated participant | #127 | Copilot-free first launch; role entrypoints and accessibility tests |
| 8 | [CAI-02 #138](https://github.com/devartblake/cognify_ide/issues/138) | P0 | Four direct provider adapters, secure keys, model discovery | existing router | Four fake-transport suites; four real manual smoke records |
| 8 | [CAI-03 #139](https://github.com/devartblake/cognify_ide/issues/139) | P0 | Router v2 adapter boundary, provider pinning, privacy/cost policy | #138 | fallback/privacy/metadata tests |
| 9 | [CAI-04 #140](https://github.com/devartblake/cognify_ide/issues/140) | P0 | Copilot-independent retrieval for Project Cognition | #139 | code question, file/line cites, exclusions with Copilot absent |
| 9 | [CAI-05 #141](https://github.com/devartblake/cognify_ide/issues/141) | P0 | permissions, tool broker, edits and terminal controls | #137 | approvals, dry-run, rollback, workspace trust test |
| 9 | [CAI-06 #142](https://github.com/devartblake/cognify_ide/issues/142) | P0 spike | Cline SDK licensing/API/security/reuse verdict behind `IAgentRuntime` | #141 interface | written adopt/adapt/reject ADR; isolated POC |
| 10 | [CAI-07 #143](https://github.com/devartblake/cognify_ide/issues/143) | P1 | bounded agent execution, checkpoints and role UX | #141, #142 verdict | edit-test-review scenario; cancellation/resume/reject |
| 8–10 | [CAI-08 #144](https://github.com/devartblake/cognify_ide/issues/144) | P0 gate | upstream, licensing, security, CI and packaged certification | all | signed-out Copilot-free CI, upstream trial merge, owner signoff |

### Sequencing and minimal PR increments

**Sprint 8 — Decouple inference and launch UX.**
- S8-01: acceptance snapshot + `@cognify` migration design addressing #127.
- S8-02: normalized provider contracts and mock harness; no product behavior change.
- S8-03: secure key settings and direct OpenAI/Anthropic/Gemini/Ollama adapters in isolated PRs.
- S8-04: route direct providers through existing Cognify roles and audit, without modifying legacy prompts.
- S8-05: native chat view feature-flagged; supported editor command bridges; migration notices eliminated by retiring deprecated contribution, not hiding user migration globally.
- S8-06: four-provider manual smoke evidence, no-Copilot Windows package smoke. Sprint exit: **independent Chat and Explain**.

**Sprint 9 — Retrieval and safe tools.**
- S9-01: searchable retrieval interface using workspace search, text search, symbols and existing structural model; source evidence and ignore rules.
- S9-02: model context budget, prompt injection boundaries and privacy-labelled snippets.
- S9-03: `IToolBroker` with read/search, workspace patches, terminal/task, test and Git tools.
- S9-04: permission prompts, checkpoints, diff preview/revert and restricted-mode behavior.
- S9-05: isolated Cline SDK adapter spike; compare native/reference implementation; publish ADR before adopting.
- S9-06: run malicious input, file path traversal, symlink, secret leak and cancellation tests. Sprint exit: **reviewable Edit/Plan with no silent execution**.

**Sprint 10 — Agent and release gate.**
- S10-01: bounded plan→code→test→review loop with explicit role handoffs.
- S10-02: progress, tool-call traces (metadata), intervention/cancel, recovery and conflict handling.
- S10-03: integration fixture builds/tests; Windows host and Dev Container checks.
- S10-04: package, security audit, license notice verification, upstream sync trial, documentation and release candidate. Sprint exit: **one small multi-file task, from a signed-out profile, with a direct provider, user-reviewed diffs and passing tests**.

No broad multi-agent swarm, hosted billing, semantic vector service, uncontrolled unattended agent, code-signing changes or marketplace migration is part of this track.

## 5. Acceptance gates

### Gate A — Provider-independent assistant
- Fresh profile, no Copilot extension and no GitHub sign-in: Cognify starts; user selects one of the four direct providers; chat streams and cancels.
- Each provider has stable auth, permission failure, 429, 5xx, timeout and cancellation tests.
- Inference credentials are retrieved only at request time from SecretStorage; test leak scanners confirm redaction in UI, audit, crash logs and exports.
- Local-only has **zero** cloud HTTP calls under success and failure fallback tests; remote Ollama does not qualify as local implicitly.

### Gate B — Safe independent retrieval
- `#codebase`/Copilot search can be absent; Cognify finds relevant code files and produces source citations.
- Multi-root workspaces, huge repos, ignore paths, binary files, trust changes, remote filesystem and symlink boundaries are covered.
- Retrieval indexes no confidential content silently. Context projection is visible/controllable by user.
- Existing Project Cognition manifest outputs and incremental refresh remain unchanged.

### Gate C — Safe edits and agent
- Chat can never write. Plan never executes. Edit requires a diff review. Agent never bypasses the tool broker.
- Untrusted workspace denies execution and writes, and reports reason to user.
- Every command/write permission is explicit, scoped and rechecked at invocation time.
- An interrupted agent does not silently resume side effects; rollback handles staged edits; tests prove cancellation.
- Tool result prompt injection does not grant permissions.

### Gate D — Delivery
- Linux and Windows CI run unit, integration, security and packaged build smoke; Windows signed-out no-Copilot launch is mandatory.
- Manual checks of the Windows installed build include OpenAI, Anthropic, Gemini and local Ollama as credentials/hardware permit; record unverified providers explicitly.
- Accessibility: keyboard-only navigation, screen reader labels, WCAG AA contrast under Cognify Dark/Light/high-contrast; no new performance regression outside agreed budgets.
- Upstream import trial is documented before release. Any targeted workbench change has owner approval, `Cognify` markers and upstream baseline entry.
- Release requires privacy assessment, provider-data disclosure, third-party SDK license and dependency attribution, and a documented rollback path to MVP.

## 6. Upstream VS Code compatibility risk register

| Risk | Severity | Evidence and mitigation |
|---|---|---|
| **Chat Participant deprecation** | Critical | #127 and extension `chatParticipants` contribution. Build native entrypoint, migrate commands, remove deprecated dependency after parity. Do not suppress migration globally. |
| **Copilot-only chat provider availability** | Critical | Existing real-account test and user guide require Copilot; move provider discovery behind direct transports and test with Copilot uninstalled. |
| **Code search delegated to Copilot** | High | `PROJECT_COGNITION_MVP.md` delegates content retrieval. Build an internal retrieval API using supported workspace/language APIs. |
| **Proposed/private LM APIs** | High | Existing `enabledApiProposals` (`languageModelCapabilities`) and `languageModelChatProviders`. Build facade, contract tests and fallback; track removal/renaming after upstream import. |
| **Workbench UI modifications** | High | Sprint 7 has strict D4 upstream edit budget. Use extension-owned views, theme tokens and commands; avoid editing `src/vs/**` for assistant layout. |
| **Upstream import churn** | High | A frozen Code OSS 1.146 baseline plus newer upstream chat behavior. Keep weekly mirror/quarantined sync; fixture tests at current and candidate upstream heads. |
| **Cline SDK maturity/licenses** | High | Not yet approved for embedding. Verify SDK packaging, transitive licensing, runtime boundaries and security before adoption. |
| **Webview CSP and message trust** | High | Native assistant webview must have strict CSP, sanitized markdown and command URI allowlists; validate outbound message schema. |
| **Remote/Dev Container execution context** | Medium-high | Tool execution and SecretStorage must respect extension host location; test local, remote, Dev Container and untrusted workspace modes. |
| **Extension marketplace/service restrictions** | Medium-high | Do not depend on Microsoft's branded distribution or exclusive gallery services; preserve OSS attribution and validate extension licensing independently. |
| **Existing public user guide drift** | Medium | README and ASK_COGNIFY describe Copilot-only sign-in; update in same PR that lands independent provider setup. |
| **Release packaging and signing** | Medium | Keep signed builds and updates as separately approved work; do not fold product distribution changes into agent security scope. |

## 7. Proposed implementation layout (illustrative, not audited current paths)

```text
extensions/cognify-ai/
  src/
    application/                 # session, role, mode and use-case services
    providers/
      contracts/                 # normalized request/event/capabilities
      openai/ anthropic/ gemini/ ollama/
      legacyVscodeLm/           # optional, isolated compatibility
    router/                      # evolve existing router, no duplicate router
    context/                     # reuse Project Cognition + retrieval facade
    agents/
      contracts/                 # IAgentRuntime
      native/                    # reference runtime
      cline/                     # spike adapter only if proven viable
    tools/
      broker/ approvals/ patch/ terminal/ git/
    ui/
      chatView/                  # Cognify-owned WebviewView or supported surface
    security/                    # privacy labels, secret and command boundaries
    test-integration/
DevDocs/Architecture/
  COGNIFY_NATIVE_AI_PLATFORM_PLAN.md
  ADR-XXXX-CLINE-AGENT-RUNTIME.md    # after spike decision
DevDocs/Sprints/
  SPRINT_8_NATIVE_AI_INDEPENDENCE.md # optional expanded execution log
  SPRINT_9_RETRIEVAL_AND_SAFE_TOOLS.md
  SPRINT_10_AGENT_RUNTIME_AND_CERTIFICATION.md
```

Prefer refactors and moves within the existing extension rather than parallel copies of old services. Do not commit speculative directories until corresponding tasks begin.

## 8. Scope control and success metric

**The first proof of independence is not autonomous coding:** it is a Windows package in which a user with **no Copilot extension, account or token** can configure a direct provider, ask a codebase question, get file citations, and receive a suggested change using Cognify's own interface.

The second proof is a reviewed agent task that changes multiple files, runs tests with explicit tool permissions, and survives cancellation/restart safely.

Use a feature flag for native AI shell and direct routing until Gate A passes; preserve tested legacy MVP behavior for rollback. Treat all sprint dates as sequencing estimates, not release commitments.

## 9. GitHub execution record

- [#127](https://github.com/devartblake/cognify_ide/issues/127) — pre-existing upstream migration blocker.
- [#137](https://github.com/devartblake/cognify_ide/issues/137) — native shell.
- [#138](https://github.com/devartblake/cognify_ide/issues/138) — direct providers and credentials.
- [#139](https://github.com/devartblake/cognify_ide/issues/139) — routing v2.
- [#140](https://github.com/devartblake/cognify_ide/issues/140) — independent retrieval.
- [#141](https://github.com/devartblake/cognify_ide/issues/141) — safe tool broker.
- [#142](https://github.com/devartblake/cognify_ide/issues/142) — Cline spike.
- [#143](https://github.com/devartblake/cognify_ide/issues/143) — agent execution UX.
- [#144](https://github.com/devartblake/cognify_ide/issues/144) — upstream and release gates.
