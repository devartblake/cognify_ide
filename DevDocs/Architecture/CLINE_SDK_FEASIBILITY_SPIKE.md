# CAI-06: Cline SDK feasibility / Cognify-owned agent runtime boundary

**Status:** Spike in progress — SDK NOT adopted and no package dependency added.  
**Issue:** [#142](https://github.com/devartblake/cognify_ide/issues/142)  
**Sprint:** 9. **Approval:** architectural option only; shipping dependency requires a separate explicit review.

## Evidence as of 2026-12-21

- The official [Cline SDK docs](https://github.com/cline/cline/blob/main/docs/sdk/overview.mdx) describe an `@cline/sdk` TypeScript package, with `@cline/core` (Node harness), `@cline/agents` (stateless loop), `@cline/llms` (gateway), and `@cline/shared`. Documented minimum Node runtime is 22.
- An SDK `Agent` example supplies providerId, modelId, apiKey and runs a prompt. This is a candidate architecture, NOT proof of compatibility with Cognify's extension host, provider setup or permissions.
- SDK feature claims include checkpoints, built-in tools, MCP and subagents. **Never expose its native tools to the workspace until the Cognify broker intercepts every action.**
- Third-party package license, transitive dependencies, optional native modules, bundle size, startup overhead, schema versions, release stability, sandbox escape risks, and secure credential behavior still require a pinned-version audit. Do not treat the repository's license as proof about every bundled asset and dependency.

## Mandatory Cognify interface (not SDK types)

```ts
interface IAgentRuntime {
  run(plan: AgentPlan, tools: IToolBroker, signal: AbortSignal): AsyncIterable<AgentEvent>;
  recover(checkpointId: string): Promise<AgentCheckpoint>;
}
```

Cognify alone owns: prompts, provenance, session IDs, cancellation, model access and SecretStorage, workspace-trust state, per-call tool approval, immutable checkpoints and metadata-only audit. The Cline adapter must translate SDK events to Cognify events; no UI imports from `@cline/sdk`.

## Evaluation checklist

- [ ] Pin SDK version and inspect publish artifact; run SBOM, license review, CodeQL and vulnerability audit.
- [ ] Prove extension-host packaging and Node compatibility on Cognify's actual Code OSS baseline, Windows installer and Linux build.
- [ ] Prove SDK uses Cognify-supplied model credentials and transport without extra telemetry/remote relays.
- [ ] Prove custom tools go exclusively through Cognify `IToolBroker`; external MCP, shell, browser and filesystem tools disabled by default.
- [ ] Cancellation removes all active permission requests and child processes; no unattended resumption after a crash.
- [ ] Checkpoint data stays in approved workspace storage, encrypted where required; test crash window/replay.
- [ ] Compare identical sandbox fixture with a Cognify minimal runtime on tool-call count, token use, context size, memory, latency and result correctness.
- [ ] Demonstrate compatibility with `vendor/sync-*` import without touching upstream `src/vs/**`.
- [ ] Publish adopt / adapt / reject decision, exact SDK version and test evidence in a follow-up ADR.

## Working decision

**Hold/adapter-first:** do not add `@cline/sdk` as a production dependency yet. Maintain a small Cognify `IAgentRuntime` reference loop for sprint 10; prototype the SDK only in an isolated opt-in branch after tool broker enforcement is demonstrated.

This is an engineering safety gate, not a rejection of Cline. No claim of completed SDK runtime benchmarking or live SDK embedding is made in this document.
