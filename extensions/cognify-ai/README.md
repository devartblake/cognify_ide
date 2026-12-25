# Cognify AI

Built-in extension that provides Cognify's role-based AI assistance. It routes each task to a suitable language model from the providers available through `vscode.lm` (Copilot, bring-your-own-key vendors, local models) and records which provider answered and why.

Cognify owns routing **policy**, not transport. It doesn't call provider APIs itself (see [ADR-0001](../../DevDocs/Architecture/ADR-0001-AI-PROVIDER-ABSTRACTION-AND-ROUTING.md)). The behavior is specified in the [AI provider routing contract](../../DevDocs/Architecture/AI_PROVIDER_ROUTING_CONTRACT.md).

## Using it

Use one of the role commands. Each opens the **Cognify AI** panel with the request filled in and the code attached; nothing is sent until you press **Send**:

| Command | Role | Use it for |
|---|---|---|
| **Review with Cognify** (editor menu) | Reviewer | Reviewing the selection, or the whole file, for bugs, security problems and missing edge cases. Add what to focus on to the prompt. |
| **Explain with Cognify** (editor menu) | Tutor | Explaining the selection, the current line, or the error under the cursor. In the panel's **Explain** mode, a question with nothing attached. |
| **Cognify: Guide Me...** | Tutor | Small numbered steps toward a goal, using the project's own run and test commands (see [Explain, Guide Me and Fix It](#explain-guide-me-and-fix-it-sprint-5)). |
| **Fix with Cognify** (quick fix) | Coder | Explaining an error and proposing the smallest fix as a code block, which you apply or not. |

The panel sends a role command to the provider and model you chose (OpenAI, Anthropic, Google Gemini or a local Ollama), with no GitHub Copilot sign-in. It is not routed by task and has no footer; the rest of this section is about the Cognify agents in Chat, whose requests go through the router. For an agent, the task decides the provider order, a failed provider falls back to the next, and **Cognify: Why This Provider?** explains the newest request.

The `@cognify` chat participant was removed (#127): VS Code has deprecated extension chat participants.

**Cognify: Why This Provider?** explains an agent's newest request from its audit record: the reason, each attempt with its error kind, matching rule and duration, the skipped models with reasons, the privacy class, and the input size.

Every routed request is recorded in a per-workspace audit trail (the last 200 requests). The trail is metadata only: task, role, privacy class, the provider that answered, attempts with error kinds and durations, skipped models, and the reason. For agent-mode requests, it also keeps the number of tools offered and the names of the tools called. It never holds prompt, code, response or provider error text, nor tool arguments or results. The "Why this provider?" explanation shows the tool calls too.

- `Cognify: Show AI Routing Log` shows the records as live log lines.
- `Cognify: Export AI Routing Log` saves them as JSON.
- `Cognify: Clear AI Routing Log` deletes them.

### Cognify role models

The extension registers its own language models, under the vendor `cognify` (**Cognify (routed by task)** in the model picker): **Cognify · Planner**, **Cognify · Coder**, **Cognify · Reviewer** and **Cognify · Tester**.

A request to one of them doesn't go to a fixed model. Cognify routes it by the role's task:
- the privacy gate, which also scans tool results, such as file contents read by a tool;
- your provider settings;
- fallback before the first response part;
- the routing deadline;
- an audit record.

Agent mode keeps running the tool loop. Cognify forwards the tools to the chosen model, and streams its text and tool calls back. Only models that support tool calling are used when tools are present, so a `local-only` request with tools fails if your only local model can't call tools.

The models advertise a fixed 128K context. Each request is still checked against the real model's limit before it is sent.

### Project Cognition

Cognify builds a structural model of the open workspace, from manifests and configuration only:
- packages and their scripts;
- dependencies;
- entry points;
- test suites;
- CI pipelines;
- conventions;
- Cognify projects: the template, environment and commands that New Project records in `.cognify/project.json`.

It is built on first use, never at startup. After that, file watchers keep it current. A change to a manifest, workflow or convention file re-reads only that file and re-derives only its part of the model, after 2 s of quiet. Use **Cognify: Show Project Model** to see it, **Rebuild Project Model** to rebuild it, and **Clear Project Model** to delete it. It is stored in this extension's workspace storage only, and never contains file contents, secrets or environment values; CI commands are stored with credentials redacted. Indexing never runs anything. In untrusted workspaces it reads manifests and workflows only.

The **`cognify_projectModel`** tool answers questions from the model. In chat, attach it with `#projectModel`; agents reference it as `vscode.cognify-ai/projectModel`, and the four Cognify personas use it.

| Operation | Answers |
|---|---|
| `summary` | Packages, CI pipelines and conventions. |
| `package` (`path`) | Scripts, dependencies and entry points of the package containing `path`. |
| `howToTest` (`path`, `branch`) | How to build and test that package, with the workspace's package manager, and which CI runs for it. In a project Cognify created, the template's commands come first, with where they run (this machine or the Dev Container) and their `cognify` task. |
| `howToRun` (`path`) | How to run the project: a Cognify project's run command and where it runs, otherwise the package's `start`, `dev`, `serve` or `preview` script, or its entry points. |
| `ciFor` (`paths`, `branch`) | The pipelines that run on a change to `paths`. Only push, pull-request and merge-group triggers count, with their branch and `paths` filters applied. With `branch`, it also names the pipelines that run only on other branches. Steps that mention the package are listed first. |
| `recentChanges` (`path`) | Commits since the merge base with `dev` or `main`, only those touching `path` when given, plus uncommitted files mapped to packages. Uses the built-in Git extension. |

Answers cite the files they come from, mark inferred facts, are redacted, and stay prompt-sized. Each call writes a metadata-only line to the Cognify AI log: operation, packages, size, and whether anything was redacted.

While `cognify.privacy.localOnly` is on, the tool refuses. It can't tell which model will read its answer, and no local model can call tools.

See [`PROJECT_COGNITION_MVP.md`](../../DevDocs/Architecture/PROJECT_COGNITION_MVP.md).

### Environments and project templates (Sprint 4)

User guides: [Create a project](../../DevDocs/Guides/CREATE_A_PROJECT.md), [Environments](../../DevDocs/Guides/ENVIRONMENTS.md), [Run and preview](../../DevDocs/Guides/RUN_AND_PREVIEW.md) and [Ask Cognify](../../DevDocs/Guides/ASK_COGNIFY.md).

**Cognify: New Project...** creates a project from a template. It asks four questions: the template, the name, the folder to create it in, and, when Docker is running, whether to build, test and run on this machine or in a Dev Container. Nothing is written until the last answer, and never into a folder that already has files. The project gets the template's files, its Dev Container preset, and `.cognify/project.json`, which records the template, the environment and the commands. The command is also in the Explorer of an empty window and in the **Get Started with Cognify IDE** walkthrough.

**Run and preview (Sprint 5).** **Cognify: Run Project** (also **▶ Run** in the status bar and the editor title) starts the project's `run` task, waits until the app answers on its port, and opens it in the integrated browser beside the editor. The status bar then shows the port; click it to reopen the preview, or click **Stop**. If the port is already taken, or the app doesn't answer in time, Cognify says so and leaves the terminal open.

**Managed local.** A project's commands (install, build, test and run, from `.cognify/project.json`) are tasks of type `cognify`, in **Terminal > Run Task** and through **Cognify: Run in Environment...**. In a Dev Container project they run in the container: Cognify starts it if needed (`devcontainer up`), then runs the command with `devcontainer exec`. In a host project they run in the shell. **Cognify: Start Environment**, **Stop Environment** and **Rebuild Environment** manage the container. They need a trusted workspace. The presets publish the app's port on `127.0.0.1` only (`appPort`).

**Cognify: Check Environment** lists the tools found on this machine (Git, Node.js, npm, pnpm, Python, pip, uv, the .NET SDK, Flutter, Dart and Docker) with their versions, and for each project template whether it can be built here or in a Dev Container.
- **What it runs:** only fixed version commands (`node --version`, `dotnet --list-sdks`, `docker version`, …), each with a 3 s timeout, never through a shell with user input and never workspace code.
- **What it logs:** the tool names, versions and states. Nothing else.
- **Fixing a tool (D5: guide, never install):** pick a missing, outdated or stopped tool, or a template that needs one. Cognify offers **Open in Terminal** (types the install command into a new terminal and leaves it for you to check and run), **Copy Command**, **Open the Install Page**, **Use a Dev Container Instead** when Docker is running, and **Re-check**. Commands use winget on Windows, Homebrew on macOS and apt on Debian and Ubuntu; where no single command fits, Cognify links to the official instructions.

**Templates** live in `templates/<id>/`: a `template.json` (requirements, Dev Container preset, and install, build, test and run commands as argument arrays) plus the files. The four templates are:

| Template | Host needs | Dev Container image |
|---|---|---|
| FastAPI | Python 3.10+, pip | `python:3.13-slim` |
| Next.js (Next 16, React 19) | Node.js 20.9+, npm | `node:24-bookworm-slim` (Next.js telemetry off) |
| ASP.NET Core (.NET 10 minimal API, xUnit v3) | .NET 10 SDK | `mcr.microsoft.com/dotnet/sdk:10.0` (.NET telemetry off) |
| Flutter (web) | Flutter 3.24+ | Dockerfile on `debian:bookworm-slim` with the Flutter 3.47.9 SDK, checked by SHA-256 (analytics off) |

**Dev Containers** run through the Dev Container CLI that ships with the product, not Microsoft's Dev Containers extension. See [`PROJECT_LAUNCHER_AND_ENVIRONMENTS.md`](../../DevDocs/Architecture/PROJECT_LAUNCHER_AND_ENVIRONMENTS.md).

### First run and project context (Sprint 5)

- **First run:** the first time Cognify runs, it opens the **Get Started with Cognify IDE** walkthrough: New Project, Check Environment, Check AI Setup, Run and preview, and Ask Cognify. Reopen it from **Help > Welcome**.
- **Project context:** a few seconds after a trusted folder opens, Cognify builds its project model in the background, so it already knows how the project builds, runs and tests. It reads only manifests and configuration files, within the usual budgets. Turn it off with `cognify.projectModel.indexOnOpen`. In a project Cognify created, a one-time note offers **Run Project**.

### Explain, Guide Me and Fix It (Sprint 5)

Three ways to ask Cognify for help, for beginners and everyone else:
- **Explain:** **Explain with Cognify** in the editor's right-click menu (the selection, the current line, or the error under the cursor), or the panel's **Explain** mode.
- **Guide Me:** **Cognify: Guide Me...**, or the panel's **Guide Me** mode. Small numbered steps toward the goal, using this project's own run and test commands. Commands are shown for you to run; Cognify doesn't run them.
- **Fix It:** the **Fix with Cognify** quick fix on an error (it attaches the code around it), or the offer that appears when a project command fails. Cognify explains the error and proposes the smallest change as a code block; you copy it into your file, or not. Cognify never edits files or runs commands by itself.

Each opens the Cognify AI panel (`beginnerModes.ts`, `nativeAssistant.ts`); the attached code is shown there and can be removed. Guide Me and Fix It include what Project Cognition knows about running and testing the project, unless the check box under the prompt is cleared. The privacy gate applies: a credential in the request, or code attached from a sensitive file, keeps it off cloud providers (`assessDirectPrivacy` in `directAssistantService.ts`).

### Role personas (agents)

The extension also contributes five custom agents, which appear in the Chat view's agent picker in both the Local and the Copilot harness: **Cognify Planner**, **Cognify Coder**, **Cognify Reviewer**, **Cognify Tester** and **Cognify Tutor**. They are plain data files in `agents/*.agent.md`, contributed through `contributes.chatAgents`. Each sets the role's instructions and tools, and a handoff button to the next role in the role map:

| Agent | Tools | Handoff button |
|---|---|---|
| Cognify Planner | `search`, `read`, `projectModel` (read-only) | **Implement the Plan** → Cognify Coder |
| Cognify Coder | `search`, `read`, `edit`, `execute`, `projectModel` | **Review the Changes** → Cognify Reviewer |
| Cognify Reviewer | `search`, `read`, `projectModel` (read-only) | **Write Tests** → Cognify Tester |
| Cognify Tester | `search`, `read`, `edit`, `execute`, `projectModel` | **Review the Tests** → Cognify Reviewer |
| Cognify Tutor | `search`, `read`, `projectModel` (read-only) | **Make the Change** → Cognify Coder |

Each persona runs on its role's Cognify model (`model: Cognify · Coder (cognify)`, and so on). So in agent mode, every request it sends goes through the Cognify router:
- the task-based provider order;
- fallback;
- the privacy gate, which also scans tool results;
- the routing deadline;
- an audit record.

Agent mode has no Cognify footer, so open **Cognify: Show AI Routing Log** to see which provider served each request and why.

If no Cognify model is available, for example before Copilot is signed in, agent mode ignores the persona's model and uses the one chosen in the picker.

The `search` and `edit` tool sets are contributed by GitHub Copilot; without it they are ignored.

### Prerequisite: GitHub Copilot sign-in

Chat only runs the Cognify agents once GitHub Copilot is signed in, even if other language models are available (Sprint 2 decision, see [`AGENT_ROLES_AND_REUSE_MATRIX.md`](../../DevDocs/Architecture/AGENT_ROLES_AND_REUSE_MATRIX.md), finding 1). Without it, Chat reports "Language model unavailable" before Cognify can respond. The Cognify AI panel and the role commands don't need it. Cognify points this out in two places:

- **Warning at startup:** if no Copilot model is available, a warning offers **Sign In to Copilot** (Copilot's own sign-in flow), **Check AI Setup**, and **Don't Show Again**.
- **`Cognify: Check AI Setup`** reports:
  - whether Chat can run the Cognify agents;
  - each vendor with its number of models, and whether it's Copilot, local, or uses your API key;
  - disabled vendors and cooldowns;
  - the routing and privacy settings in effect.

  Cognify never reads API keys. A bring-your-own-key vendor appears only when its provider has a key configured.

## Settings

| Setting | Default | Description |
|---|---|---|
| `cognify.ai.preferredVendor` | `""` | Vendor to try first for every task (`copilot`, `openai`, `gemini`, `anthropic`, `ollama`, …). |
| `cognify.ai.pinnedModel` | `""` | Exact model id to use for every task. |
| `cognify.ai.fallbackWhenPinned` | `false` | When the pinned model fails, fall back to other models. |
| `cognify.ai.disabledVendors` | `[]` | Vendors that never receive a request. User-level only. |
| `cognify.ai.trustedVendors` | `[]` | Vendors that may receive content from confidential workspaces. User-level only. |
| `cognify.ai.maxCostTier` | `premium` | Most expensive tier allowed: `free` (local) < `included` (Copilot) < `metered` (your own API keys) < `premium`. User-level only. |

| `cognify.privacy.localOnly` | `false` | Send requests only to local models (Ollama). |
| `cognify.privacy.confidentialWorkspace` | `false` | Send this workspace's content only to local models and trusted vendors. |

Changes apply to the next request. "User-level only" settings are application-scoped, so a repository's workspace settings cannot change them. The `cognify.privacy.*` settings are on if they are on at any level, so a workspace can tighten privacy but never switch it off.

## Privacy gate

Before any provider is contacted, Cognify gives every request one of three privacy classes:

| Class | Sent to | When |
|---|---|---|
| `cloud` | any enabled vendor | Otherwise. |
| `cloud-trusted` | local models and vendors in `cognify.ai.trustedVendors` | The workspace is marked confidential. |
| `local-only` | local models only | `cognify.privacy.localOnly` is on, the request contains a credential (API keys, tokens, private keys, connection-string passwords, `.env` secrets), or a sensitive file (`.env`, `*.pem`, SSH keys, …) is attached. |

The class only ever gets stricter. If no allowed model is available, the request fails, and the footer says why. A vendor the class doesn't allow never receives the content, not even for a token count. The footer and audit log name the detector (for example `openai-key`), never the secret.

## How routing works

1. **Discover models.** Drop vendors the privacy class doesn't allow, disabled vendors, and models above the cost limit.
2. **Apply the pin**, if one is set.
3. **Filter by capability** (tool calling, image input).
4. **Check context size** with each provider's own token count.
5. **Rank.** Your preferred vendor comes first, then the task's default order. Vendors cooling down after an error go last.
6. **Try candidates in order**, up to 3 attempts within a 60 s deadline.

A response counts as accepted once its first fragment arrives. After that, a failure is reported rather than retried elsewhere.

**Error handling.** Errors are classified per vendor: quota, rate limit, auth, policy block, not found, unavailable, context too large, invalid request, or cancelled. Content-filter blocks are never routed to another vendor.

**Cooldowns.** These cooldowns are saved, so they survive a reload:

| Error | Cooldown |
|---|---|
| Rate limited | 30 s, or the provider's retry hint |
| Quota exhausted | 60 min |
| Unavailable | 60 s, doubling per repeat up to 15 min |

## Code layout

| Path | Contents |
|---|---|
| `src/privacy.ts` | Pure privacy gate: privacy classes, credential and sensitive-file detection. |
| `src/setup.ts`, `src/aiSetup.ts` | AI setup assessment (pure) and the `Check AI Setup` command and activation warning. |
| `src/audit.ts` | Pure audit records: field whitelist, bounded trail, export format and schema version. |
| `src/projectModel/` | Project Cognition (pure): the schema, the parsers (npm and pnpm, Python, Go, Cargo, GitHub workflows, conventions), a TOML subset reader, the indexer with budgets, and the tool's queries (`queries.ts`). |
| `src/projectModelTool.ts` | The `cognify_projectModel` tool, including recent changes from the Git extension. |
| `src/projectModelService.ts` | Builds, caches and stores the model for the open workspace. |
| `src/environments/` | Pure environment code: the bundled Dev Container CLI (`devContainerCli.ts`), runtime detection and requirement checks (`runtimes.ts`), template loading, naming, rendering and writing (`templates.ts`), the New Project flow (`newProject.ts`), managed local (`managedLocal.ts`), remediation guidance (`remediation.ts`), and the port probe for Run (`portProbe.ts`). |
| `src/environmentCommands.ts` | `Cognify: New Project...` and `Cognify: Check Environment`, and `createProject` and `checkEnvironment` for the API. |
| `src/onboarding.ts` | The first-run walkthrough and indexing on open (S5-11, S5-12). |
| `src/beginnerModes.ts` | Fix with Cognify (quick fix and failed tasks), Explain with Cognify, and Guide Me (S5-07 to S5-09). |
| `src/runProject.ts` | `Cognify: Run Project`, Stop and Open Preview, the running state, and the status-bar item (S5-04, S5-05). |
| `src/preview.ts` | Opening a running app: upstream's integrated browser, else Simple Browser, else the system browser (Sprint 5, D1). |
| `src/environmentTasks.ts` | The `cognify` task provider, and Start, Stop, Rebuild and Run in Environment. |
| `media/walkthrough/` | The pages of the **Get Started with Cognify IDE** walkthrough. |
| `templates/` | The project templates (data). `src/test/fixtures/templates.snapshot.json` pins their rendered output. |
| `src/modelProvider.ts` | The `cognify` vendor's role models: routes agent-mode requests, with their tools, through the router. |
| `src/rolePrompts.ts` | The role commands' prompts (pure). |
| `src/beginnerModes.ts` | Explain, Review and Fix with Cognify and Guide Me: each builds a request for the Cognify AI panel. |
| `src/nativeAssistant.ts`, `src/nativeAssistantProtocol.ts`, `src/directAssistantService.ts` | The Cognify AI panel, the messages its page may send, and the service that builds a request, applies the privacy gate and sends it to one direct provider. |
| `src/routeExplanation.ts` | **Cognify: Why This Provider?** and the explanation dialog. |
| `src/router.ts` | Pure routing logic with no `vscode` import: role map, candidate selection, error tables, cooldown policy, fallback loop. |
| `src/routing.ts` | `CognifyRouter`: `vscode.lm` discovery, token counting, settings, persistence, first-fragment acceptance. |
| `src/extension.ts` | Registration of everything above, and the audit log commands. `activate` returns `CognifyAiApi` (`router`, `projectModel`, `checkSetup`, `checkEnvironment`). |
| `agents/*.agent.md` | The role personas (data only). `src/test/agentPersonas.test.ts` keeps their handoffs in step with the role map. |
| `test-fixtures/fake-lm/` | Test-only fake `vscode.lm` vendors (not packaged). |

## Testing

```bash
cd extensions/cognify-ai
pnpm run typecheck-test && pnpm test          # unit tests (node --test)
xvfb-run -a pnpm run test-integration        # extension-host tests with fake vendors (Linux; omit xvfb-run on desktops)
```

The unit tests run as ES modules: Node detects the module syntax, and `pnpm test` turns off its per-file `MODULE_TYPELESS_PACKAGE_JSON` warning. The extension itself builds to CommonJS. Don't add a `package.json` under `src/`: the extensions build copies it into `out/`, where it changes how `out/extension.js` loads (`src/test/buildOutput.test.ts` checks this).

The integration tests need a transpiled client (`pnpm run transpile-client`) and Electron (`pnpm run electron`) at the repository root. Both suites run in the `Cognify (dev)` CI workflow.

Changes are listed in [`CHANGELOG.md`](CHANGELOG.md).
