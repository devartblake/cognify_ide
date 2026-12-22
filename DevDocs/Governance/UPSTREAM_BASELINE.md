# Upstream Compatibility Baseline

## Purpose

This document is the human-readable compatibility manifest for Cognify IDE as a downstream fork of Microsoft VS Code OSS. It records the exact upstream state accepted into Cognify, the downstream integration point, and the checks required before a later Microsoft update can enter `dev`.

## Current Accepted Baseline

- Baseline recorded: **2026-12-21**, through `vendor/sync-2026-12-21`. This is the first import after `cognify-v0.1.0`. It adds 3,756 upstream commits (about 10,000 files) and moves Code - OSS from 1.146.0 to 1.152.0, Electron from 43.8.6 to 45.8.2, Node.js from 24.22.1 to 24.23.0 and pnpm from 12.16.0 to 12.26.0. What it changed for Cognify:
  - **Conflicts (10 files).** `.github/CODEOWNERS` keeps Cognify's ownership. Three files were deleted upstream (`mcpGatewaySession.ts`, its test, and the sessions `newChatWidget.ts`); Cognify's edits there were name literals. In `sessionWorkspaceConversionService.ts`, `chatBackgroundTool.ts` and `automationTools.ts` upstream's text is kept with the Cognify IDE name reapplied (R-03, R-04). In `chatAccessibilityHelp.ts` and `sessionsChatAccessibilityHelp.ts` upstream's shorter pet help is kept behind `CHAT_PET_AVAILABLE` (R-05). `build/lib/extensions.ts` is described under "Shipped-build packaging hooks" below.
  - **Lint.** Upstream replaced ESLint with oxlint, which runs the rules of `eslint.config.js` (`pnpm run oxlint <paths>`); the Cognify header rule there merged unchanged. `Cognify (dev)` lints with it.
  - **CI caches.** Upstream removed the `restore-node-modules` and `save-node-modules` actions; `Cognify (dev)` uses `restore-pnpm-store` and `save-pnpm-store` instead and always runs the install.
  - **Strings.** 219 strings that say "VS Code" were added and 56 removed; the inventory and the NLS table were regenerated, and 43 entries were worded by hand.
  - **Workflows added upstream**, to disable in the Actions settings: `component-fixtures-publish.yml`, `issue-triage.lock.yml`, `pr-pnpm-store.yml` (replaces `pr-node-modules.yml`), `pr-workspace-images.yml`, `pr-workspace-images-release.yml`, `rulesets.yml`.
  - **Windows build machines.** Node.js 24.23.0 or newer is required. With more than one Visual Studio installed, node-gyp can pick one without the Spectre-mitigated libraries (`MSB8040`); set `npm_config_msvs_version=2022` for the install.
- Previous baselines:
  - 2026-11-05, `vendor/sync-2026-11-05-2`, the Sprint 5 import (S5-13): upstream `37a8101`, 22 commits, Code - OSS 1.146.0.
  - 2026-11-05, `vendor/sync-2026-11-05`, the Sprint 4 import (S4-10): upstream `e934a7a`, 11 commits.
  - 2026-11-04, `vendor/sync-2026-11-04-2`, the Sprint 3 import (S3-11): upstream `e5b6876`, 119 commits.
  - 2026-11-04, `vendor/sync-2026-11-04`, the first import under the branch model: upstream `4c32afe`.
  - 2026-09-19: upstream `7aee1c3`, Code OSS 1.139.0, Node 24.18.0, npm.
- Downstream integration branch: `dev`. The import branch starts from `dev` at `f526112f858e51d421b2a097b4f8e5c47c405f7c` and is merged by PR with a merge commit.
- Imported Microsoft VS Code commit: `7c72ad73f2ddda8ff3036e6e7ec7d6e1e5e7295e`. This is the `vendor/vscode-main` mirror tip after the scheduled mirror run of 2026-12-21.
- Latest Microsoft `main` observed while recording this manifest: `7c72ad73f2ddda8ff3036e6e7ec7d6e1e5e7295e`
- Code OSS package version: **1.152.0**
- Node.js version from `.nvmrc`: **24.23.0**
- Electron: **45.8.2**
- Package manager: **pnpm 12.26.0**. Upstream migrated from npm; see `UPSTREAM_SYNC_DRY_RUN_2026-11-04.md`.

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
- **`@cognify` is not reported as needing an update** (#127). `src/vs/workbench/contrib/chat/browser/aiCustomization/customizationMigrationServiceImpl.ts`: upstream's customization migration lists every chat participant that an extension other than Copilot Chat contributes as something that "needs an update to keep working", and a new user saw that notice for Cognify's own `@cognify`. One constant and one condition, marked `Cognify`, leave the `vscode.cognify-ai` extension out, next to upstream's own exemption for the Copilot Chat extension. A user's other customizations are still reported. On an upstream sync, keep the condition while `@cognify` is a chat participant; drop it when the Cognify roles move to what the Copilot harness supports. The test is `discovers only third-party participants and explicit user and extension tool sets` (`customizationMigrationServiceImpl.test.ts`);
- **Shipped-build packaging hooks** (S6-16). `build/lib/extensions.ts` has two small edits, each marked `Cognify` in a comment:
  - `fromLocal` and `minifyExtensionResources` are exported, so `build/cognify/packageExtension.ts` packages cognify-ai through the product build's own steps for the CI shipped-build check (`extensions/cognify-ai/test-shipped-build.sh`);
  - `minifyExtensionResources` skips `extensions/cognify-ai/templates/*/files/**`, so the project files New Project copies keep their formatting in the installed product. Before this, the packaged build minified them: a new Next.js project got a one-line `package.json` and `tsconfig.json`.

  Until the 2026-12-21 import a third edit packaged Copilot's `node_modules` as its VSIX does (S6-01). Upstream's `packageCopilotExtensionStream` now ships only what `extensions/copilot/.vscodeignore` selects, so that edit and `build/cognify/copilotPackage.ts` were removed.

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
- **Cognify themes in the first-run theme step** (S7-04): two new files beside upstream's, `theme-preview-cognify-dark.svg` and `theme-preview-cognify-light.svg` in `src/vs/workbench/contrib/welcomeOnboarding/browser/media/`, and `onboardingThemes` in `product.json` (Cognify Dark and Cognify Light added, Solarized removed from the step). No upstream file is edited. The default theme is set by `extensions/theme-cognify` through `configurationDefaults`. On an upstream sync: if the step's preview file naming changes, rename the two files; then run `node scripts/cognify/cognify-themes.mts --write` so the themes cover new colour keys;
- **Help > Welcome opens the Cognify start page** (S7-09, the first of the three workbench changes of Sprint 7's D4; approved by the owner on 2026-12-21): in `src/vs/workbench/contrib/welcomeGettingStarted/browser/gettingStarted.contribution.ts`, `workbench.action.openWalkthrough` without a walkthrough id runs `cognify.startPage` and opens upstream's Welcome page only if that fails. One constant and one branch, marked `Cognify`. On an upstream sync: keep the branch; expected cost is low, as the action's `else` branch rarely changes;
- **First-run theme step follows the active theme** (S7-09, the second of the three workbench changes of Sprint 7's D4; approved by the owner on 2026-12-21): in `src/vs/workbench/contrib/welcomeOnboarding/browser/onboardingVariationA.ts`, the Personalize step sets `selectedThemeId` from the active theme before it creates the theme cards, and updates the selected card on `onDidColorThemeChange` while the step is shown. Upstream reads the theme once in the constructor; in a packaged build the default from `extensions/theme-cognify` is applied after the step is drawn, so the step highlighted Dark 2026. Two blocks marked `Cognify`, and one test marked `Cognify` in `onboardingVariationA.test.ts` (its theme service stub gains `onDidColorThemeChange`). On an upstream sync: keep both blocks beside the `onboardingThemes` lookup in that step;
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

## Wallpaper contribution

Keep the single Cognify wallpaper import alongside the theme contribution in `workbench.common.main.ts`. The isolated command in `contrib/themes/browser/cognifyWallpaper.ts` uses the layout and theme services. On upstream import, verify registration, layer ordering, high contrast and pointer pass-through. Test an installed build with the extension running locally before promoting.
