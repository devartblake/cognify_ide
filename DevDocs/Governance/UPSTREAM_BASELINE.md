# Upstream Compatibility Baseline

## Purpose

This document is the human-readable compatibility manifest for Cognify IDE as a downstream fork of Microsoft VS Code OSS. It records the exact upstream state accepted into Cognify, the downstream integration point, and the checks required before a later Microsoft update can enter `dev`.

## Current Accepted Baseline

- Baseline recorded: **2026-11-05**, through `vendor/sync-2026-11-05-2`. This is the Sprint 5 import (S5-13). It adds 22 upstream commits (419 files): terminal, tasks (the task type now reaches the provider), editor groups, memory-leak fixes, the agent host and the sessions window, the Copilot SDK 1.0.29-preview.8 dependency (`package.json`, `pnpm-lock.yaml`), and upstream's own CI test selection (`build/`, `pr.yml` and `pr-linux-test.yml`, both disabled here). It merged cleanly, adds no workflow, and changes no string that says "VS Code".
- Previous baselines:
  - 2026-11-05, `vendor/sync-2026-11-05`, the Sprint 4 import (S4-10): upstream `e934a7a`, 11 commits.
  - 2026-11-04, `vendor/sync-2026-11-04-2`, the Sprint 3 import (S3-11): upstream `e5b6876`, 119 commits.
  - 2026-11-04, `vendor/sync-2026-11-04`, the first import under the branch model: upstream `4c32afe`.
  - 2026-09-19: upstream `7aee1c3`, Code OSS 1.139.0, Node 24.18.0, npm.
- Downstream integration branch: `dev`. The import branch starts from `dev` at `bbc07ccf43a00ded99fab76e69bcda683c1a7dd3` and is merged by PR with a merge commit.
- Imported Microsoft VS Code commit: `37a810122e886264b40e69a0c505b5a92e6f3a18`. This is the `vendor/vscode-main` mirror tip after mirror run #5, 2026-11-05 08:47 UTC.
- Latest Microsoft `main` observed while recording this manifest: `37a810122e886264b40e69a0c505b5a92e6f3a18`
- Code OSS package version: **1.146.0**
- Node.js version from `.nvmrc`: **24.22.1**
- Electron: **43.8.6**
- Package manager: **pnpm 12.16.0**. Upstream migrated from npm; see `UPSTREAM_SYNC_DRY_RUN_2026-11-04.md`.

The observed Microsoft `main` commit is informational. Cognify is certified against the **imported upstream commit**, not against whatever happens to be at Microsoft `main` later.

## Upstream Import Rule

Microsoft updates must not be merged directly into `dev` during normal Cognify development.

Required flow:

```text
microsoft/vscode main
      |
      v
vendor/vscode-main            (read-only mirror; .github/workflows/cognify-upstream-mirror.yml)
      |
      v
vendor/sync-YYYY-MM-DD        (from dev; see UPSTREAM_SYNC_AND_CUSTOMIZATION_POLICY.md, "Branch Model")
      |
      +-- inspect upstream delta
      +-- resolve conflicts
      +-- run compatibility checks
      +-- run Cognify smoke gates
      +-- update this manifest
      |
      v
     dev  ── promotion PR ──►  main   (Cognify stable; never takes Microsoft commits directly)
```

The latest rehearsal of this flow is recorded in `UPSTREAM_SYNC_DRY_RUN_2026-11-04.md`. It found that upstream moved to pnpm, so the next import includes a migration.

Emergency security fixes may use an expedited sync branch, but they still require an explicit compatibility record before entering `dev`.

## Cognify Customization Zones

These areas are expected to carry Cognify-specific changes and therefore need deliberate review during every upstream sync:

1. `DevDocs/**`
2. `product.json` and Cognify product/build metadata
3. `.github/CODEOWNERS`
4. `.github/pull_request_template.md`
5. Cognify-specific `.github/workflows/**`
6. Cognify-owned built-in extensions/modules (`extensions/cognify-ai`, registered by one line each in `build/gulpfile.extensions.ts` and `build/npm/dirs.ts`)
7. supported workbench/agent contribution points used by Cognify
8. deep `src/vs/**` changes only when an extension/contribution seam is insufficient

The long-term objective is to keep the Cognify delta small and concentrated in owned seams.

## Required Post-Sync Gates

Run after every Microsoft import before merging the sync branch into `dev`:

```text
1. pnpm install --frozen-lockfile
2. pnpm run watch
3. desktop development launch
4. web development launch when in scope
5. pnpm run typecheck-client
6. pnpm run transpile-client && pnpm run test-node
7. Native Watchdog/node-gyp verification on Windows
8. Cognify identity smoke test: node scripts/cognify/check-product-identity.mts
9. Cognify AI extension tests: `cd extensions/cognify-ai && pnpm run typecheck-test && pnpm test`, then `xvfb-run -a pnpm run test-integration` (fake vendors, the participant handler, the persona files through upstream's prompt validator)
10. Project Cognition initialization smoke test once implemented
11. workflow/security configuration review
12. update upstream-baseline.json and this document
```

## Known Accepted Divergences

At this baseline, Cognify intentionally differs from Microsoft VS Code OSS in:

- downstream CODEOWNERS behavior;
- Cognify pull-request governance;
- DevDocs planning/governance structure;
- Cognify product identity (`product.json` identifiers plus narrow edits to `product.ts` web fallback, `VisualElementsManifest.xml`, `resources/server/manifest.json`, `scripts/code.sh` WSL path, and `.vscode/launch.json`; see `PRODUCT_IDENTITY_AND_BRANDING.md`);
- Cognify branding artwork (product icons and watermarks; see `resources/cognify/brand/PROVENANCE.md`);
- **chat participant welcome line** (#28). An optional `welcomeMessage` field on the `chatParticipants` contribution, honored for built-in extensions only. It is shown in its own slot in the empty-chat welcome, below the default agent's content, and not while the anonymous sign-in terms are shown. The files involved:
  - `chatParticipantContribTypes.ts`: the field;
  - `chatParticipant.contribution.ts`: the schema and the built-in-only check;
  - `chatAgents.ts`: the `IChatAgentData.welcomeMessage` field and the `getParticipantWelcomeMessages` helper;
  - `chatWidget.ts`: fills `participantMessage`;
  - `chatViewWelcomeController.ts`: renders `participantMessage` and compares it in `needsRerender`;
  - `chatViewWelcome.css`: one spacing rule.

  Every edit is additive and marked `Cognify` in a comment. On an upstream sync, keep the field and the rendering. If upstream gains a native way for participants to add welcome content, switch to it and drop this delta. The test is `ChatAgents › participant welcome messages` (`chatAgents.test.ts`);
- **NLS override layer** (R-02; `REBRANDING_PLAN.md`, phase 2). Packaged builds replace reviewed "VS Code" messages with Cognify text, by NLS key, from `build/cognify/nls-rebrand.json`. The logic is in `build/cognify/nlsRebrand.ts`. Three upstream build files call it, each with one import and a few lines marked `Cognify` in a comment:
  - `build/next/nls-plugin.ts`, in `finalizeNLS`: `nls.messages.json`/`.js`;
  - `build/lib/nls.ts`, at the end of `nls()`: the same, for the gulp pipeline;
  - `build/lib/extensions.ts`, in `minifyExtensionResources`: built-in extensions' `package.nls.json`;
  - `build/next/transpile.ts`, in `transpileFile` (R-06): development builds. It is opt-in with `COGNIFY_DEV_REBRAND=1`, and otherwise a no-op.

  On an upstream sync, keep the hooks. If upstream changed a message the table overrides, the build fails and names the key. Run `node scripts/cognify/nls-rebrand.mts` (also a CI step), fix the entries it reports, and review them. The tests are in `build/cognify/test/nlsRebrand.test.ts`;
- **"No language model is available" for chat requests** (found in the `cognify-v0.1.0` checks). `src/vs/workbench/api/common/extHostLanguageModels.ts`, in `getLanguageModelForRequest`: when no language model is known at all (for example, signed out of Copilot), a chat request fails with "No language model is available. Sign in to GitHub Copilot, or add a model from another provider, and try again." instead of upstream's "The selected model ... is not available" or "Language model unavailable". The model is resolved before a participant's handler runs, so Cognify's extension can't say this itself. Two checks and one helper, each marked `Cognify` in a comment. On an upstream sync, keep them; drop the delta if upstream gains a message that tells a signed-out user to sign in. The test is `ExtHostLanguageModels request model resolution` (`extHostLanguageModels.test.ts`);
- **Shipped-build packaging hooks** (S6-16). `build/lib/extensions.ts` has two small edits, each marked `Cognify` in a comment:
  - `fromLocal` and `minifyExtensionResources` are exported, so `build/cognify/packageExtension.ts` packages cognify-ai through the product build's own steps for the CI shipped-build check (`extensions/cognify-ai/test-shipped-build.sh`);
  - `minifyExtensionResources` skips `extensions/cognify-ai/templates/*/files/**`, so the project files New Project copies keep their formatting in the installed product. Before this, the packaged build minified them: a new Next.js project got a one-line `package.json` and `tsconfig.json`.

  - `packageCopilotExtensionStream` packages the built-in Copilot extension's `node_modules` as its VSIX does (S6-01): only the files `extensions/copilot/.vscodeignore` ships (`@github/copilot`, filtered, and the TypeScript server plugin), selected by `build/cognify/copilotPackage.ts`. Upstream's product builds use a prebuilt Copilot VSIX; the open-source path copied every production dependency (about 190 packages, with nested copies), so the Windows user setup failed to install with paths longer than MAX_PATH ("MoveFile failed; code 3"), and the extension was 578 MB. `prepareBuiltInCopilotRipgrepShim` still finds `@github/copilot/sdk`.

  On an upstream sync, keep these edits. If upstream renames or restructures these functions, update `packageExtension.ts` to match; the shipped-build check fails if the packaged layout changes or a template file is altered;
- **Windows publisher** (Sprint 6). `build/cognify/publisher.ts` names the publisher, "Theoretical Minds Technology", its copyright line and the Cognify repository link. Upstream hard-codes Microsoft's values in four build files, which now read these instead, each edit marked `Cognify`:
  - `build/win32/code.iss`: the installer's `AppPublisher`, its publisher, support and updates links (`{#Publisher}`, `{#PublisherURL}`, passed by `build/gulpfile.vscode.win32.ts`), and the user installer's administrator warning;
  - `build/lib/electron.ts`: `companyName` and `copyright` in `Cognify.exe`'s version information;
  - `build/gulpfile.vscode.ts` and `build/gulpfile.reh.ts`: `CompanyName` and `LegalCopyright` stamped on the native modules (`patchWin32DependenciesTask`).

  On an upstream sync, keep the edits. `scripts/cognify/check-product-identity.mts` fails if Microsoft is the publisher again in any of these files;
- **Model-facing product name** (R-03; `REBRANDING_PLAN.md`, phase 3). 15 one-line text edits, in 13 upstream source files, replace "VS Code" with "Cognify IDE" in text sent to the language model. The agent can then tell users which app it runs in.
  - **The edits:**
    - `platform/agentHost/node/copilot/prompts/systemMessage.ts`: the identity prompt;
    - `sessions/contrib/automations/browser/automationTools.ts`;
    - `sessions/contrib/chat/browser/chatBackgroundTool.ts`: 3 edits, including "built-in icons" for the codicon pattern (decision D2);
    - `sessions/contrib/sessions/browser/sessionsListTools.ts`;
    - `workbench/contrib/chat/browser/agentSessions/agentHost/agentHostLocalCustomizations.ts`;
    - `workbench/contrib/chat/browser/aiCustomization/customizationMigrationResultTool.ts`: 2 edits;
    - `workbench/contrib/extensions/common/installExtensionsTool.ts`;
    - `workbench/contrib/extensions/common/searchExtensionsTool.ts`: "the extension marketplace configured for Cognify IDE";
    - `workbench/contrib/mcp/common/mcpConfigurationGeneration.ts`;
    - `workbench/contrib/terminalContrib/chatAgentTools/browser/tools/runInTerminalTool.ts`;
    - `workbench/contrib/terminalContrib/chatAgentTools/browser/tools/task/createAndRunTaskTool.ts`;
    - `workbench/contrib/terminalContrib/chatAgentTools/browser/tools/task/runTaskTool.ts`;
    - `workbench/contrib/testing/common/testingChatAgentTool.ts`: 2 occurrences in one string.
  - **Matching test updates:** `copilotAgent.test.ts`, `testingChatAgentTool.test.ts`, `chatBackgroundTool.test.ts` and 12 `createSandboxLines_*.snap` snapshots.
  - **On an upstream sync:** a conflict on these lines keeps upstream's new text with "Cognify IDE" in place of "VS Code". `node scripts/cognify/vscode-strings.mts` (CI) fails if one comes back as a new "VS Code" string;
- **User-visible product name in literals** (R-04; `REBRANDING_PLAN.md`, phase 3). 33 text edits, in 18 upstream source files, replace "VS Code" with "Cognify IDE" in strings that never go through NLS.
  - **The edits:**
    - **Agent host:**
      - client titles (`agentHostClientInfo.ts`);
      - the internal Git identity name, while the email `vscode@localhost` stays (`agentHostGitService.ts`);
      - the Agent Merge reply note (`agentMergeTools.ts`);
      - window and client messages (`clientArtifactIntegrationEndpoint.ts`, `artifactIntegrationStatus.ts`, `sessionWorkspaceConversionService.ts`);
      - Codex client and proxy names (`codexAgent.ts`, `codexLaunchConfig.ts`, `codexSavedThreadReader.ts`).
    - **MCP gateway:** the server name (`mcpGatewaySession.ts`).
    - **Policy diagnostics:** `developerActions.ts` (7) and `policyDiagnosticsMarkdown.ts`.
    - **Synced customization descriptions:** `syncedCustomizationBundler.ts`. The two plugin-name constants stay; see `VS_CODE_STRING_INVENTORY.md`.
    - **Extensions:** the extension-pack setting text (`extensions.contribution.ts`), the built-in extension notice (`extensionsWorkbenchService.ts`) and the `extensions.json` template comment (`extensionsFileTemplate.ts`).
    - **Trusted domains:** the file comments (`trustedDomainsFileSystemProvider.ts`).
    - **Walkthroughs:** image alt text (`gettingStartedContent.ts`, 5).
  - **Matching test updates:** 8 test files.
  - **On an upstream sync:** resolve these like the R-03 lines;
- **Rewords** (R-05; `REBRANDING_PLAN.md`, "Decisions"). Each edit is narrow and marked `Cognify` where it adds logic:
  - **The chat pet can't be turned on:**
    - `chatPetService.ts` adds `CHAT_PET_AVAILABLE = false` and `ChatPetContextKeys.available`.
    - These check it: `chatSlashCommands.ts` (`/vscode-pet`, `/blobby`), `chatPetAchievements.contribution.ts` (Customize Blobby and two developer commands), `newChatWidget.ts` (the "Pet" menu item), and the accessibility help in `chatAccessibilityHelp.ts` and `sessionsChatAccessibilityHelp.ts`.
    - The service itself is unchanged.
    - `chatPetColors.test.ts` expects the Cognify behavior when the constant is false.
  - **Literals:**
    - `issueReporterModel.ts` and `issueReporterOverlay.ts` (3): the version fields;
    - `extensionsSlowActions.ts`: the version line in the performance-issue template;
    - `server.cli.ts` (2);
    - `extensionsWorkbenchService.ts`: the built-in extension changelog notice now links Cognify's `CHANGELOG.md`, and the unused release-notes import is removed.
  - **Tests updated:** `testReporterModel.test.ts` and `issueReporterOverlay.test.ts`.
  - **On an upstream sync:** keep the pet gate on any new pet entry point. The R-01 check flags new pet strings as reword, and the R-02 check then requires a decision.
- **`.eslint-ignore`** (S4-04): one line, `**/extensions/cognify-ai/templates/**`. Project templates are files for users' new projects, not Cognify source, so they don't carry the repository's copyright header or lint rules. On an upstream sync, keep the line;
- **`.gitattributes`** (B3, `DevDocs/Quality/DEV_BUILD_VERIFICATION_2026-11-05.md`): a comment and two lines setting `text=auto eol=lf` for `extensions/cognify-ai/templates/**` and `extensions/cognify-ai/agents/**`. Templates are copied byte for byte into new projects that may build in a Linux Dev Container, and tests hash and parse those files. Without the rule, Windows checkouts get CRLF. On an upstream sync, keep the block;
- **`launch` skill cleanup helper** (`.agents/skills/launch/scripts/cleanup/cleanup.ps1`, and one line of its `SKILL.md`): the helper stops processes named `<nameShort>.exe` from `product.json` (`Cognify.exe`) instead of the hard-coded `Code - OSS.exe`, which left Cognify instances running. It falls back to upstream's name when `product.json` has no `nameShort`. On an upstream sync, keep the lookup;
- future AI-provider routing, agent orchestration, Project Cognition, and environment UX.

Upstream security, build, and platform behavior should otherwise be preserved wherever practical.

## Sprint 1 Requirement

Sprint 1 must treat this baseline as a compatibility contract.

Any change to `product.json`, application identifiers, built-in extensions, workbench contributions, agent-host integration, or build metadata must:

- identify whether the file is upstream-owned or Cognify-owned;
- record the smallest downstream delta;
- add or update a focused smoke check;
- update the manifest if compatibility assumptions change.

## Automation

The machine-readable companion is:

`DevDocs/Governance/upstream-baseline.json`

The local guard script is:

`node scripts/cognify/check-upstream-baseline.mts`

The guard verifies that the accepted upstream commit remains in history and that key runtime versions still match the recorded baseline.

The identity guard is:

`node scripts/cognify/check-product-identity.mts`

It verifies the Cognify identity recorded in `DevDocs/Governance/product-identity.json` and fails if an upstream sync reintroduces a Code - OSS identifier. Both guards run in the `Cognify (dev)` CI workflow.
