# Changelog: Cognify AI (`extensions/cognify-ai`)

Changes to the built-in Cognify AI extension, newest first. The extension is versioned with the product and has no separate releases. Product-wide changes are in the root [`CHANGELOG.md`](../../CHANGELOG.md).

## [Unreleased]

### Removed

- **The `@cognify` chat participant (#127):** the `chatParticipants` contribution, `roles.ts` (`createRoleHandler`, `formatTraceFooter`) and the command table in `rolePrompts.ts` are removed. `RoleLog` moves to `logging.ts`.

### Changed

- **Role commands open the Cognify AI panel (#127):** `beginnerModes.ts` builds a `NativeAssistantRequest` (mode, prompt, attached code) for Explain, Review (new, `cognify.reviewSelection`), Fix and Guide Me; `nativeAssistant.ts` keeps the attachment on the host and shows it in the page, which reports `ready`, `removeAttachment` and, on submit, `attached` and `projectFacts`. `buildDirectPrompt` takes the attached code and the project facts; `assessDirectPrivacy` runs the privacy gate over the whole request, and `DirectAssistantService.send` makes the policy local-only when it says so.

### Added

- **Tutor agent (#127):** `agents/tutor.agent.md` (**Cognify Tutor**, read-only, handoff **Make the Change** to the Coder) and the routed model `Cognify · Tutor` (`ROUTED_ROLES` in `modelProvider.ts`). Every `@cognify` role now has a custom agent, the route upstream supports in the Copilot harness. The participant's help and welcome texts name the agents.
- **Why This Provider from the Command Palette (#127):** `cognify.ai.explainRoute` without a request id explains the newest audit record (`findAuditRecord` in `audit.ts`), for agent answers, which carry no footer.
- **Start page (S7-07):** `startPage.ts` opens a webview with the actions, recent folders (from upstream's internal `_workbench.getRecentlyOpened`; none are shown if it is missing) and guides; `startPageView.ts` renders it and validates the page's messages against a fixed list of actions. `registerOnboarding` opens it before the walkthrough on the first run.
- **Chat footer (S7-08):** `formatTraceFooter` shows the role as a badge (a span with theme colours; the footer sets `supportHtml`), drops the task, and shows the outcome only when it isn't `success`. With no model to try, the failure message ends with a trusted **Check AI Setup** command link.
- **Defaults (S7-06):** `configurationDefaults` set `workbench.startupEditor` to `none`, `editor.minimap.enabled` to `false` and `files.autoSave` to `afterDelay`.

### Fixed

- **Trust for a new project (#119):** New Project notes the folder it created in global state (`cognify.newProject.created.v1`, valid for ten minutes); `onboarding.ts` asks to trust it when that folder opens untrusted, through `vscode.workspace.requestWorkspaceTrust` (the `workspaceTrust` proposal). `pickProject` asks for trust in the same way.
- **ASP.NET Core template (#116):** `global.json` rolls forward to a newer SDK (`latestMajor`), and both projects set `RollForward` to `Major`. Snapshot updated.
- **Footer:** `formatTraceFooter` adds the input size when it isn't 0.
- **Stop in a Dev Container (#118):** `ManagedEnvironment.exec` runs the command in a session of its own (`setsid`) and records its process id in a file in the container's `/tmp`; on abort a second `devcontainer exec` ends that session (TERM, then KILL after five seconds) before `exec` returns. Without `setsid` in the image, only the command's own process is ended.
- **Ready check (#117):** a template can declare `ready` (`path` and the text its body `contains`), copied to `.cognify/project.json`; `waitForHttp` waits for it after the port answers. It is a hint: a server that never passes it counts as ready at the deadline. The Flutter template uses it.
- **Late start (#117):** after a `timeout` outcome `ProjectRunner` watches the port for 15 more minutes and, when the app answers, marks it running and opens the preview.

### Added

- **MVP scenario test (S6-06):** `src/test-integration/mvp.test.ts` runs the MVP end to end with real runtimes and fake vendors: New Project (FastAPI, host), install and test, Run and preview, `/guide` and `/fix` with the project context, Stop. Opt-in with `COGNIFY_TEST_MVP=1`; on in `Cognify (dev)`, with a Python virtual environment.
- **Packaged-build checks (S6-04):** the smoke test also checks the app name when `scripts/cognify/check-package.mts --launch` starts an installed build.
- **Shipped-build check (S6-16):** `test-shipped-build.sh` (`pnpm run test-shipped-build`) builds the extension with the dev build's gulp task and with the product's packaging (`build/cognify/packageExtension.ts`), and activates each in Electron with `src/test-smoke`. It runs in `Cognify (dev)`, next to a new Windows job for the unit tests.
- **Dev servers reload on save (S5-06):** the FastAPI template's `run` adds `--reload`; ASP.NET Core's becomes `dotnet watch run --non-interactive`. READMEs, snapshot and tests updated.
- **User guide links (S5-15):** the walkthrough's Run and preview and Ask Cognify pages link to `DevDocs/Guides/RUN_AND_PREVIEW.md` and `ASK_COGNIFY.md`.
- **Onboarding (S5-11, S5-12):** `activationEvents: ["onStartupFinished"]`. `onboarding.ts`: `showFirstRunWalkthrough` opens the walkthrough once per user (global state), and `indexOnOpen` builds the project model five seconds after startup in trusted workspaces unless `cognify.projectModel.indexOnOpen` is off, then shows a one-time note in Cognify projects. Neither runs in `ExtensionMode.Test`; `CognifyAiApi` exposes both. The walkthrough gains the **Run and preview** and **Ask Cognify** steps.
- **Guide Me and Fix It (S5-07 to S5-09):** `@cognify /guide` (Tutor, `explain`) and `/fix` (Coder, `edit`) in `rolePrompts.ts`, with `usesProjectContext`; `createRoleHandler` takes a `ProjectContextProvider`, wired to `projectContextFor` (the `howToRun` and `howToTest` answers). `beginnerModes.ts`: the **Fix with Cognify** code action on errors and warnings (`cognify.fixDiagnostic`, opening Chat with the error and the surrounding lines attached), an offer to fix a failed `cognify` build, test or install task, **Explain with Cognify** (`cognify.explainSelection`, editor context menu), and **Cognify: Guide Me...** (`cognify.guideMe`).
- **Run Project (S5-04, S5-05):** `runProject.ts` `ProjectRunner` starts the `cognify: run` task (now `isBackground`), checks the port first (`environments/portProbe.ts` `isPortInUse`), waits for HTTP (`waitForHttp`), and opens the preview; it tracks each folder's state, reuses a run, and stops it by terminating the task. Commands `cognify.project.run`, `.stop` and `.openPreview`; a status-bar item and editor-title buttons with the `cognify.hasProject` and `cognify.projectRunning` context keys. `CognifyProjectFile.ports` (optional) is written by New Project and validated by `parseProjectFile`. `CognifyAiApi` gains `runProject`, `stopProject` and `projectRunState`.
- **Preview (S5-03 spike):** `preview.ts` `openPreview(url)` opens upstream's integrated browser (`workbench.action.browser.open` with `openToSide` and a `reuseUrlFilter` for the origin), else Simple Browser (`simpleBrowser.api.open`), else `env.openExternal`. An integration test opens a local HTTP server and checks that a second preview reuses the tab.
- **User guide links (S4-12):** the walkthrough's New Project and Check Environment pages link to the new guides, `DevDocs/Guides/CREATE_A_PROJECT.md` and `ENVIRONMENTS.md`.
- **Project Cognition knows Cognify projects (S4-09):** `parseCognifyProject` reads `.cognify/project.json` (through `parseProjectFile`) into `ProjectModel.cognifyProjects`; `PROJECT_MODEL_SCHEMA_VERSION` is 2. `howToTest` leads with the template's commands, their environment and their `cognify` task; the new `howToRun` operation (tool schema and model description updated) does the same for running, and falls back to run scripts and entry points. `summary` lists Cognify projects.
- **Guided remediation (S4-08):** `environments/remediation.ts` maps each tool, state and OS to a suggested command (winget, Homebrew, apt, or none), the official install page, and whether a Dev Container can stand in. `Cognify: Check Environment` gains **Re-check**, and picking a tool or template that needs something opens its remediation: Open in Terminal (`sendText` without a newline, so nothing runs), Copy Command, Open the Install Page, Use a Dev Container Instead. Choices are logged as metadata.
- **Managed local (S4-07):** `environments/managedLocal.ts` (`ManagedEnvironment`: `up` with one retry of a transient pull failure, `exec`, stop by the CLI's folder label; `parseProjectFile`). `environmentTasks.ts` provides `cognify` tasks from `.cognify/project.json` (Dev Container through the CLI in a pseudoterminal, host through the shell) and the Start, Stop, Rebuild and Run in Environment commands, in trusted workspaces only. `CognifyAiApi.projectTasks` exposes the tasks with injectable runners. The presets add `appPort`. The FastAPI template moves its test client dependency from `httpx` to `httpx2` (Starlette's deprecation) and sets `PIP_ROOT_USER_ACTION` and `PIP_DISABLE_PIP_VERSION_CHECK`.
- **`Cognify: New Project...` (S4-05):** `environments/newProject.ts` asks for the template, name, location and (when a Dev Container is available) environment through an injectable `NewProjectUi`, writes nothing until the last answer, and writes `.cognify/project.json`. The command opens the new folder. It is also in the Explorer's empty-window welcome view and in the new **Get Started with Cognify IDE** walkthrough. `CognifyAiApi.createProject` runs the flow without opening the folder. Runtime detection now reports a permission error (for example `EACCES`) as the error's detail.
- **Project templates (S4-04):** `templates/` holds FastAPI, Next.js, ASP.NET Core and Flutter (web), each with a manifest and a Dev Container preset. `environments/templates.ts` loads, validates, names, renders and writes them, and only ever writes into a new or empty folder. There's a snapshot test of the rendered output.
- **Runtime detection and `Cognify: Check Environment` (S4-06):** `environments/runtimes.ts` probes 11 tools with fixed version commands and a timeout, with requirement checks. The command shows per-template readiness, and `CognifyAiApi.checkEnvironment` exposes the same report.
- **Dev Container CLI module (S4-03):** `environments/devContainerCli.ts` resolves the bundled `@devcontainers/cli` (packaged and development locations), runs it on the extension host's runtime (`ELECTRON_RUN_AS_NODE`, no shell, streamed output), and parses `devcontainer up` results. There are unit tests, and an integration test (the `up`/`exec` part runs with `COGNIFY_TEST_DOCKER=1`, which CI sets).
- **Rebranding default (R-05):** `contributes.configurationDefaults` sets `chat.persistentProgress` to `drawMonochromeNoIcon`, so chat progress doesn't show the VS Code mark unless the user chooses Draw. An integration test checks the default.
- **Role-flow scenario test (S3-06):** an integration test runs Planner → Coder → Reviewer → Tester from the persona files, through their Cognify models and handoff prompts. It asserts one audited request per role, with the role's task and the vendor that task prefers.
- **Project model refresh (S3-08):**
  - `projectModel/indexer.ts` splits into `buildIndex`, `refreshIndex` and `assembleModel`, with a SHA-256 content hash per input and `domainOf` (`packages`, `ci` or `conventions`).
  - `ProjectModelService` watches the input globs after its first build (2 s debounce), applies changes incrementally, and exposes `onDidRefresh` (`{ changedPaths, domains, filesRead }`). Each refresh also writes a metadata-only log line.
  - Workspace-folder changes trigger a rebuild.
  - New commands: `Cognify: Show Project Model`, `Rebuild Project Model` and `Clear Project Model`.
- **Tool calls in the audit trail (S3-04):**
  - `CognifyRouteAuditRecord` gains `toolsOffered` and `toolCalls`, which hold tool names only, sanitized and capped at 50.
  - The router wraps the accepted response stream to collect the names of tool-call parts, and writes them when the stream ends, through `CognifyAuditTrail.recordToolCalls`.
  - Arguments and results are never read.
  - The route explanation shows the tool calls.
  - New `audit.withToolCalls`.
- **Personas routed through Cognify (S3-05):** each `.agent.md` sets `model: Cognify · <Role> (cognify)`, so agent-mode requests from the personas get the router's provider order, fallback, privacy gate and audit record. A unit test checks the `model:` lines.
- **Project Cognition validated on this repository (S3-10):**
  - New unit tests run the design's §7 question against this repository's real files: facts 1–5, the index finishing untruncated within budget, and redaction of a seeded key.
  - `ciFor` and `howToTest` now list the steps that mention the package first, and name the pipelines that run only on other branches, with their branch filters.
  - `recentChanges` accepts a `path`.
- **`cognify_projectModel` tool (S3-09):**
  - A language-model tool (`#projectModel`) with the operations `summary`, `package`, `howToTest`, `ciFor` and `recentChanges`. The pure queries are in `src/projectModel/queries.ts`; recent changes come from the Git extension API.
  - CI matching counts only change events and applies branch and `paths` filters, with an optional `branch` input.
  - Answers are redacted and capped at 4,000 characters. Each call writes a metadata-only log line. The tool refuses under `cognify.privacy.localOnly`.
  - The four personas list it as `vscode.cognify-ai/projectModel`.
  - The root package records `packageManager`, so commands use the workspace's manager (`pnpm`).
  - A `package.json` without a name, scripts or dependencies (such as `src/package.json`) is no longer indexed as a package.
- **Project Cognition indexer (S3-07):**
  - `src/projectModel/` holds the `ProjectModel` v1 schema, the parsers, a TOML subset reader and `buildProjectModel`. The budgets are 5,000 files, 1 MB per file and 10 s; shallow paths are read first.
  - `ProjectModelService` (`CognifyAiApi.projectModel`) builds the model lazily from the workspace, honoring `files.exclude` and `search.exclude`, and stores it as `project-model.v1.json` in workspace storage.
  - `privacy.ts` gains `redactSecrets`.
  - New dependency: `yaml`.
  - `tsconfig.json` sets `rewriteRelativeImportExtensions`, so pure modules can import each other with `.ts` paths under both `node --test` and the build.
- **Cognify role models (S3-03):**
  - New vendor `cognify` (`src/modelProvider.ts`) with the models `Cognify · Planner`, `Coder`, `Reviewer` and `Tester`. Agent-mode requests to them are routed by the role's task.
  - The router accepts `tools`, `toolMode` and `modelOptions`. It requires tool calling when tools are present, and counts a tool-call part as the first fragment.
  - The privacy gate scans tool results.
  - The router and Check AI Setup ignore the `cognify` vendor.
  - `CognifyModelResponse` gains `parts`, which carries text and tool calls.
  - The fake vendors can return tool calls and record the tools offered.
- **Role personas as custom agents (S2-14, #36):**
  - `agents/planner.agent.md`, `coder.agent.md`, `reviewer.agent.md` and `tester.agent.md` are contributed through `contributes.chatAgents` and appear in the agent picker as **Cognify Planner**, **Coder**, **Reviewer** and **Tester**.
  - Each persona's `handoffs` follow `handoffTo` in the role map (Planner → Coder → Reviewer → Tester → Reviewer). The Planner and Reviewer are read-only (`search`, `read`).
  - They are data only and run in agent mode with the picker's model, outside the Cognify router.
  - Tests: a unit test checks the files against `ROLES`, and an integration test checks that they register and that upstream's prompt validator reports no errors or warnings.

- **`@cognify /explain`, the Tutor role (S2-13, #35):**
  - It explains attached or selected code, or answers a question, and is routed with task `explain` (Copilot first).
  - It produces the same footer, "Why this provider?" link and audit record as `/review`.
  - With no question and no code, it asks for one instead of calling a model.
  - Role commands are now a table: `ROLE_COMMANDS` in `src/rolePrompts.ts`, holding the pure prompts, and `createRoleHandler` in `src/roles.ts`. Adding a role is one table entry plus a prompt.

- **Route explanation (S2-12):**
  - Every `@cognify` footer ends with a **Why this provider?** link (`cognify.ai.explainRoute`, hidden from the Command Palette). The footer's Markdown is trusted for that one command only.
  - The link opens a dialog built from that request's audit record: the reason, each attempt (vendor, model, error kind, matching rule, duration), skipped models with reasons, the privacy class and reasons, and the input size.
  - `formatRouteExplanation` and `explainRouteLink` are in `src/routeExplanation.ts`.
- **Chat panel welcome line (S2-03 follow-up):** the empty chat shows "Cognify roles: … try `@cognify /review` … needs a GitHub Copilot sign-in", with a **Check AI Setup** link. It is contributed through the new `chatParticipants[].welcomeMessage` field (a small core change).
- **Audit trail (S2-11):**
  - `CognifyRouter.audit` (`CognifyAuditTrail`) records one metadata-only `CognifyRouteAuditRecord` per routed request in workspace storage. It keeps the newest 200 and carries schema version 1.
  - New commands: `Cognify: Export AI Routing Log` (JSON) and `Cognify: Clear AI Routing Log`.
  - `CognifyRouteRequest` gains `requestId` and `role`. `CognifyRouteResponse` gains `audit`.
  - `new CognifyRouter(cooldownStore, auditStore)` takes the audit store as a second argument.
  - `createRequestId` moved to `routing.ts`.
- **Copilot sign-in prerequisite (S2-03):**
  - The `@cognify` participant description now names the requirement.
  - A one-time warning appears when `@cognify` activates without a Copilot model. It offers Sign In to Copilot, Check AI Setup, or Don't Show Again.
  - New command `Cognify: Check AI Setup` (`cognify.ai.checkSetup`), backed by `assessAiSetup` in `src/setup.ts`.
  - `CognifyAiApi.checkSetup()` returns the assessment without UI.
- **Privacy gate (S2-09):**
  - `src/privacy.ts` provides `assessPrivacy`, `detectSecrets`, `isSensitivePath`, `vendorAllowed` and `strictestPrivacy`.
  - Requests are classed `cloud`, `cloud-trusted` or `local-only` before any provider is contacted. Credentials in the context, or attached sensitive files, force `local-only`.
  - New settings: `cognify.privacy.localOnly` and `cognify.privacy.confidentialWorkspace`. Each is on if it is on at any level.
  - `CognifyRouteRequest` gains `privacy` and `contextPaths`.
  - `CognifyRouteResponse` gains `privacy` (the class, plus reasons and detector ids, never secret values).
  - `RouteResult.blocked` is `'privacy'` when no allowed model exists.
  - The privacy decision appears in the chat footer and the audit record.
- **`selectCandidates` takes `blockedVendors` (S2-09):** a map from vendor to reason, applied first and even to a pinned model.
- **Settings (S2-08):**
  - `cognify.ai.preferredVendor`, `cognify.ai.pinnedModel` and `cognify.ai.fallbackWhenPinned`.
  - `cognify.ai.disabledVendors`, `cognify.ai.trustedVendors` and `cognify.ai.maxCostTier`.
  - Settings are read on every request. A field passed on the request overrides the setting.
  - `CognifyRouteResponse.settings` reports the settings a route was computed with.
- **Static cost tiers (S2-08):** `ollama` free, `copilot` included, BYOK vendors metered.
- **Settings in candidate selection (S2-08):** `selectCandidates` takes `disabledVendors` (excluded even when pinned, and never sent a token count) and `maxCostTier`.
- **Error rules (S2-07):** `classifyError(error, vendor)` evaluates an ordered rule table and reports the matching rule (`ClassifiedError.rule`).
- **Retry hints and cooldowns (S2-07):** `parseRetryAfterMs`, `ClassifiedError.retryAfterMs`, and `cooldownFor(error, consecutiveFailures)`.
- **Persistent vendor health (S2-07):**
  - `new CognifyRouter(store)` keeps vendor health in `globalState` (`cognify.ai.cooldowns.v1`).
  - `CognifyRouter.cooldownUntil(vendor)` reports a vendor's cooldown.
- **Routing (S2-06):**
  - `selectCandidates` applies capability requirements, per-model context checks, pinning (`pinnedModelId`, `fallbackWhenPinned`) and health demotion, and returns exclusion reasons.
  - Token counts use each provider's own tokenizer (2 s per model, falling back to characters ÷ 4).
  - `deadlineMs` (default 60 s) aborts and cancels a provider that never responds.
- **Public API (S2-10):** `CognifyAiApi { router }` is returned from `activate`.
- **Test fixtures (S2-10):** `test-fixtures/fake-lm` registers fake `gemini`, `openai`, `copilot` and `ollama` vendors (test-only, not packaged).

### Changed

- **Unit tests run as ES modules (S2-15, #37):** `src/package.json` sets `"type": "module"`, so `node --test` no longer prints a `MODULE_TYPELESS_PACKAGE_JSON` reparse warning per test file. The test typecheck (`nodenext`) now treats the files as ESM too, so it matches the runtime. The extension build is unchanged: tsc emits CommonJS and esbuild bundles to `cjs`, and neither reads this file. `agentPersonas.test.ts` now finds the extension folder from `import.meta.dirname`, so it no longer depends on the working directory.
- **No duplicate notification (S2-03 follow-up):** running `Check AI Setup` cancels the pending first-use warning, so the user gets one notification instead of two.
- **`resetCooldowns()` is now async (S2-07):** it also clears the persisted state.
- **Copilot quota errors (S2-07):** `ChatQuotaExceeded` is now `quota-exhausted`, fallback-eligible.
- **Copilot throttling (S2-07):** `Blocked` with "too many requests" is now `rate-limited`, fallback-eligible.
- **Content filters (S2-07):** "Response got filtered.", content filters and SAFETY blocks are `policy-blocked` and never routed to another vendor.

### Fixed

- **Project model refreshes run in order (S6-15):** `ProjectModelService` queued each debounced refresh independently, so two could overlap and the slower one replace the newer index; a refresh overtaken by `rebuild` also replaced the rebuilt index. Refreshes are now chained, a build counter discards a stale refresh's index, and a failed refresh is logged. The S3-08 integration test records every refresh it sees and waits up to 30 s.
- **Token counts that return 0 (S6-02, #104):** `countInputTokens` in `routing.ts` uses the estimate when a provider answers 0 for non-empty input, as Copilot does. The fake Copilot vendor counts 0 too (`charsPerToken: Infinity`), and routing scenario 6 checks the estimate.
- **Template files ship unchanged (S6-16):** the product build minified every JSON file in a built-in extension, including the project templates' files, so a Next.js project created from an installed build got a one-line `package.json` and `tsconfig.json`. `minifyExtensionResources` now skips `templates/*/files/**`.
- **Activation after a clean build (B1, `DevDocs/Quality/DEV_BUILD_VERIFICATION_2026-11-05.md`):** `src/package.json` (S2-15) is removed. `build/gulpfile.extensions.ts` copies every non-TypeScript file in `src/` into `out/`, so its `"type": "module"` made Node load the CommonJS `out/extension.js` as an ES module (`exports is not defined in ES module scope`). The unit tests still run as ES modules: Node detects the syntax, and `pnpm test` passes `--disable-warning=MODULE_TYPELESS_PACKAGE_JSON`. `tsconfig.test.json` uses `esnext`/`bundler` instead of `nodenext`. New `buildOutput.test.ts` fails if a `package.json` appears under `src/`.
- **Python detection on Windows (B2):** on Windows only, the process runner in `environments/runtimes.ts` reports exit code 9009 (Windows "command not found", also returned by the Microsoft Store `python3` placeholder) as `ENOENT`; on other platforms 9009 is an ordinary exit code. `probe` moves on to the next command after any failure without a version, reporting the first error only if none answers. Previously only pip fell through.
- **CRLF on Windows checkouts (B3):** `.gitattributes` sets `eol=lf` for `templates/**` and `agents/**`. `agentPersonas.test.ts` also accepts CRLF frontmatter.
- **Build output in templates (B4):** `loadTemplates` skips `bin`, `obj`, `node_modules`, `.dart_tool`, `__pycache__`, `.venv`, `.next` and `.pytest_cache` folders, which tools can create inside a template (for example a restored ASP.NET Core project).
- **Errors while streaming (S2-10):** errors raised while streaming now fall back. Previously only a rejected `sendRequest` did.

## Sprint 1

### Added

- **`@cognify /review` participant:**
  - The six-role map.
  - Ranking, error normalization with credential redaction, and a 3-attempt fallback.
  - Trace footer and chat result metadata.
  - A metadata-only audit log (`Cognify: Show AI Routing Log`).
