# Changelog

Notable changes to Cognify IDE, newest first. The first tagged release is `cognify-v0.1.0` (2026-12-21). Entries are grouped by sprint and reference the pull request that merged them into `dev`. Upstream `Code - OSS` changes come in through upstream syncs and are not listed here (see [`DevDocs/Governance/UPSTREAM_BASELINE.md`](DevDocs/Governance/UPSTREAM_BASELINE.md)).

The AI extension also keeps its own log: [`extensions/cognify-ai/CHANGELOG.md`](extensions/cognify-ai/CHANGELOG.md).

## [Unreleased]

### Added

- **Cognify's roles in the Cognify AI panel (#127, #137).** The panel's mode list has **Explain**, **Guide Me**, **Fix** and **Review** next to Chat and Plan. They are the roles of the former `@cognify` commands, with the same instructions, on the provider and model you choose, so they need no GitHub Copilot sign-in and no chat participant. Fix proposes a change for you to apply.
- **Review with Cognify** in the editor's right-click menu: it opens the panel in Review mode with the selection, or the whole file, attached.

### Changed

- **The role commands open the Cognify AI panel, not Chat (#127).** **Explain with Cognify**, **Fix with Cognify** (the quick fix, and the offer after a failed project command) and **Cognify: Guide Me...** fill in the request and attach the code they are about. The panel shows the attached code, and **Remove Attachment** takes it out; nothing is sent until you press **Send**. Guide Me and Fix also send how the project is run and tested, unless you clear the check box under the prompt. Guide Me no longer asks for the goal in a box first: type it in the panel.
- **The panel applies the privacy gate.** A request that contains a credential, or code attached from a sensitive file such as `.env`, is not sent to a cloud provider; the panel says nothing was sent and names the reason.
- **Cognify: Check AI Setup** and the startup notice say that the Cognify agents in Chat need a GitHub Copilot sign-in and that the Cognify AI panel doesn't.

### Fixed

- **The Cognify AI panel says why a request failed.** Every failure used to read "Check provider credentials and connection". The panel now tells a rejected key from a refused request (too many requests, or no credit or quota left), a model the key cannot use, a request the model rejects, and a provider that cannot be reached. It shows the kind of failure only, never the provider's own error text.

### Removed

- **`@cognify` in Chat (#127).** Cognify no longer contributes a chat participant, which VS Code has deprecated and reported under **Customizations → Migrations**. With it go its line in the empty Chat view, the answer footer of the role commands, and two sets of upstream edits: the participant welcome line (#28) and the exemption that hid the migration notice for `@cognify`. A role command now goes to the one provider you choose: it is not routed by task, has no fallback, and is not in the AI routing log; that remains for the Cognify agents in Chat.

## [cognify-v0.2.1] - 2026-12-24

A follow-up to `cognify-v0.2.0`, a [pre-release](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.2.1) built from `main` at `baf4598`: Cognify's own AI panel now works without GitHub Copilot, as a preview, and two fixes. Like 0.2.0 it is a pre-release for Windows x64 on Code - OSS 1.152.0, and it is not code-signed. The Copilot-independent AI work (Sprint 8) is not finished: its certification gates have not been run, and no answer from a real provider was checked for this release.

> **Cognify IDE 0.2.1 (pre-release).** Cognify's own AI panel without GitHub Copilot, as a preview, and two fixes.
>
> - **Cognify AI without Copilot (preview):** **Ask Cognify** on the start page, or **Cognify: Open Cognify AI**, opens a panel with Chat and Plan. Your first request asks for a provider (OpenAI, Anthropic, Google Gemini or a local Ollama) and a model; the panel shows which one is in use. Only the text you type is sent. Neither mode changes files; Edit and Agent are not available yet. Store a key with **Configure Provider**. With local-only or confidential-workspace privacy set, only Ollama is allowed.
> - **Fixed:** Cognify's picture of your project is refreshed while an install is running; before, a long `npm install` held it back.
> - **Fixed:** the Cognify AI panel says when nothing was sent, and names the providers the same way everywhere.

### Added

- **Cognify AI panel on direct providers (Sprint 8 F1 to F4: #160, #161, #162, #167).** Chat and Plan in **Cognify: Open Cognify AI** go to the provider and model you choose, with no fallback to the editor's language models or to another provider. Provider streams are read by complete frames and fail closed on a truncated or failed stream; redirects are refused, so a local endpoint cannot pass a prompt on. The panel shows the provider and model, sends on Ctrl+Enter, and has **Configure Provider** and **Change Model**. Guide: [`COGNIFY_NATIVE_AI_GUIDE.md`](DevDocs/Guides/COGNIFY_NATIVE_AI_GUIDE.md). On the installed build with a new profile, signed out and with no key, the panel, the provider list and the messages for a missing key and for Ollama not running were checked; an answer from a provider was not.
- **Foundations that nothing uses yet (#153, #154, #155, #156, #169).** A source search for evidence without Copilot, a deny-by-default tool permission broker, a bounded agent runtime prototype, and a gate script that checks a Sprint 8 certification record. They are in the build; no command or panel reaches them.

### Changed

- **Plain wording in the Cognify AI panel and provider setup (#164).** The panel no longer names sprints, and the setup messages say what you can do next.

### Fixed

- **The Cognify AI panel says when nothing was sent (#173).** After a request that ended without a provider and model, the panel stayed on "Routing request…". The provider lists now use one set of names: OpenAI, Anthropic, Google Gemini, Ollama (local).
- **The project model keeps up during an install.** Cognify refreshes what it knows about a project after two seconds without file changes. Files written under `node_modules` counted as changes, so a long `npm install` kept postponing the refresh, and a workflow or manifest edited meanwhile was not picked up until the install ended. Changes under `node_modules` and `.git` no longer count, and a refresh now runs at the latest ten seconds after the first change, however busy the workspace is.

## [cognify-v0.2.0] - 2026-12-23

The second Cognify IDE release, a [pre-release](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.2.0) published at the end of Sprint 7 (S7-12) and built from `main` at `3439f37`: Cognify's own look, the import of Code - OSS 1.152.0, and fixes for what the checks of `cognify-v0.1.0` found ([`MVP_CERTIFICATION.md`](DevDocs/Quality/MVP_CERTIFICATION.md), section 4.1). Like 0.1.0 it is a pre-release for Windows x64, and it is not code-signed.

> **Cognify IDE 0.2.0 (pre-release).** Cognify gets its own look, a newer base, and fixes for the first release's known issues.
>
> - **Its own look:** the Cognify Dark and Cognify Light themes are the defaults, with navy surfaces, cyan as the accent and violet for AI. The activity bar has Cognify's icons. Two optional themes, Cognify Aurora Dark and Light, are in the theme picker.
> - **Start page:** New Project, Open Folder, Run Project, Ask Cognify, recent folders and the guides, on first launch, in an empty window and from **Help > Welcome**.
> - **Start page backgrounds:** Aurora (the default), Neural, Glass, a solid colour, a colour mixer or your own image, chosen at the foot of the start page. **Full workspace** shows the background faintly behind the whole window.
> - **Early, direct AI (experimental):** **Cognify: Open Cognify AI** opens a read-only Chat and Plan panel, and **Cognify: Configure Direct AI Provider** stores an OpenAI, Anthropic or Gemini key so that **Cognify: Ask Direct AI (No Copilot)** can ask a provider without a Copilot sign-in. This is the start of the Cognify-native AI work and is not finished.
> - **Easier defaults:** files save automatically and the minimap is off, unless you set otherwise.
> - **Chat:** a `@cognify` answer ends with the role as a badge, the model that served it and the input size. The Cognify roles are also agents in the agent picker (Tutor, Coder, Reviewer, Planner, Tester), and **Cognify: Why This Provider?** explains the last routed request.
> - **Built on Code - OSS 1.152.0** (was 1.146.0).
> - **Fixed from 0.1.0:** a new project asks once to be trusted and is ready to run (#119); ASP.NET Core projects build with a newer .NET SDK (#116); the Flutter preview shows the app the first time (#117); **Stop** ends the app in a Dev Container (#118).

### Added

- **Sprint 7 design directions.** [`COGNIFY_VISUAL_IDENTITY.md`](DevDocs/Design/COGNIFY_VISUAL_IDENTITY.md) records the brand inputs and decisions D2 to D6, and three colour directions (Deep Navy, Graphite Violet, Soft Slate) with screenshots of the workbench, start page and chat. The owner chose Deep Navy.
- **Cognify Dark and Cognify Light themes (S7-03, S7-04).** A new built-in extension, `theme-cognify`, with navy surfaces, the logo's cyan as the accent, violet on AI surfaces, and Cognify's syntax colours. Cognify Dark is the default theme for anyone who hasn't chosen one, and both themes lead the first-run theme step. The themes are generated from upstream's 2026 themes by `scripts/cognify/cognify-themes.mts`, which CI also uses to check them and their text contrast.

- **Cognify icons (S7-05).** A product icon theme, the default, with Cognify's own icons for the activity bar (Explorer, Search, Source Control, Run, Extensions, Accounts, Manage) and the status bar's remote indicator. Other icons are unchanged.
- **Start page (S7-07).** **Cognify: Start Page** shows New Project, Open Folder, Run Project, Ask Cognify, recent folders and the guides. It opens when a window starts with no editor, in place of upstream's Welcome page, and from **Help > Welcome**; `cognify.startPage.showOnStartup` turns it off.
- **Start page backgrounds and Aurora themes (#134).** `cognify.startPage.background` chooses the start page's background: `aurora` (the default), `neural`, `glass` or `solid`; high contrast themes always use solid colours. Two optional colour themes, Cognify Aurora Dark and Cognify Aurora Light, are in the Color Theme picker. The plan behind them is [`Cognify_Appearance_Implementation_Plan.md`](DevDocs/Design/Cognify_Appearance_Implementation_Plan.md) (#133).
- **Start page wallpapers, colour mixer and workspace layer.** The start page's backgrounds are bundled images; `mix` blends two to four colours and `custom` imports a PNG, JPEG or WebP from this machine. **Full workspace** draws the background at low opacity behind the whole window, through one Cognify contribution in the workbench (see [`UPSTREAM_BASELINE.md`](DevDocs/Governance/UPSTREAM_BASELINE.md), "Wallpaper contribution"); it is hidden in high contrast themes. Reset followed by Apply removes it.
- **Cognify-native AI, first parts (Sprint 8: #147, #149, #150, #151).** **Cognify: Open Cognify AI** opens Cognify's own panel with read-only Chat and Plan modes; Edit and Agent are listed as not yet available. **Cognify: Configure Direct AI Provider**, **Remove Direct AI Provider Key** and **Show Direct AI Provider Status** manage keys for OpenAI, Anthropic and Gemini in the editor's secret storage, and **Cognify: Ask Direct AI (No Copilot)** sends a question to the chosen provider. Plan: [`COGNIFY_NATIVE_AI_PLATFORM_PLAN.md`](DevDocs/Architecture/COGNIFY_NATIVE_AI_PLATFORM_PLAN.md). On the release build with a new profile these were checked without a key and signed out: the commands are listed, the panel opens and reports that no model is available. An answer from a direct provider was not checked.
- **Chat footer (S7-08).** A `@cognify` answer now ends with the role as a violet badge, the model that served it and the input size. The task and a successful outcome moved into **Why this provider?**. When no model is available, the message links to **Check AI Setup**.
- **Cognify Tutor agent (#127).** The Tutor role, which explains and guides, is in Chat's agent picker next to the Coder, Reviewer, Planner and Tester, so every Cognify role can be used where `@cognify` isn't offered (the Copilot harness). **Cognify: Why This Provider?** in the Command Palette explains the last routed request. `@cognify` keeps working.
- **Brand and UI guide (S7-11).** [`COGNIFY_BRAND_AND_UI_GUIDE.md`](DevDocs/Design/COGNIFY_BRAND_AND_UI_GUIDE.md): the rules of the look, where each part lives, and how to add a themed page, a colour or an icon.

### Changed

- **Defaults for beginners (S7-06).** The minimap is off and files save automatically after a short delay, unless you set otherwise. Run and the preview use the saved file, so an unsaved edit no longer looks like a change that didn't work.
- **First-run theme step.** On a first launch the step now highlights the theme that is applied (Cognify Dark), not Dark 2026. It follows the active theme while it is shown.
- **Selection in Cognify Dark.** Selected text now reaches 4.5:1 contrast.
- **Upstream import.** Cognify IDE is now based on Code - OSS 1.152.0 (microsoft/vscode `7c72ad7`), up from 1.146.0, with Electron 45.8.2. See [`UPSTREAM_BASELINE.md`](DevDocs/Governance/UPSTREAM_BASELINE.md) for what the import changed. `cognify-v0.1.0` stays certified against the earlier baseline.

### Fixed

- **No "needs an update" notice for `@cognify` (#127).** After the upstream import, the chat view told new users that "1 customization needs an update to keep working"; the customization was Cognify's own `@cognify`. It is no longer listed. The notice still appears for a user's own customizations.
- **A new project is ready to run (#119).** The window that opens a project New Project has just created asks once whether to trust the folder; before, it opened in Restricted Mode with only a banner and no **▶ Run**. **Cognify: Run Project** and the other project commands now ask for trust too, instead of showing a message that passes.
- **ASP.NET Core projects work with a newer .NET SDK (#116).** New projects still target .NET 10, and now build with a newer SDK and run on a newer .NET when 10 isn't installed, which is what New Project's "Ready on this machine" already said. Projects created before this keep their `global.json`; change `rollForward` to `latestMajor` there.
- **The answer's footer shows the input size.** `@cognify` answers end with, for example, "input 412 tokens"; before, the size was only behind **Why this provider?**.
- **In a Dev Container, Stop ends the app (#118).** Stop used to end only the command on the host, and the app kept answering in the container. The app and everything it started are now ended in the container before the status bar goes back to **▶ Run**.
- **The Flutter preview shows the app the first time (#117).** Run now waits for Flutter's first web build, and no longer opens the preview on the page the dev server serves while it compiles. Projects created before this still open early: add `"ready": { "path": "/main_module.bootstrap.js", "contains": ".dart.lib.js" }` to `.cognify/project.json`.
- **A slow first Run still ends in the preview (#117).** When the app answers after the "didn't answer on port ... yet" warning, the status bar changes to the port and the preview opens; before, it stayed on "Starting...".
- **Signed out, chat says what is missing.** A chat request made with no language model at all now answers "No language model is available. Sign in to GitHub Copilot, or add a model from another provider, and try again." instead of naming a model remembered from an earlier session.

## [cognify-v0.1.0] - 2026-12-21

The first Cognify IDE release, a [pre-release](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.1.0) for Windows x64, published after the owner's go at the end of Sprint 6 (S6-11, S6-12). It is built from `main` at `24f9f91`; the changes below, from Sprint 6 back to Sprint 0.5, are in it.

> **Cognify IDE 0.1.0 (MVP pre-release).** An AI-native editor built on Code - OSS, for building small web apps and APIs with help that explains itself.
>
> - **Create a project** from a template: FastAPI, Next.js, ASP.NET Core, or Flutter for the web. Each has a test, a README and a Dev Container.
> - **Build and run on your machine or in a Dev Container** (Docker Desktop). **Cognify: Check Environment** shows which tools you have and how to install a missing one; Cognify never installs anything itself.
> - **Run and preview:** **▶ Run** starts the app and opens it beside your code.
> - **Ask Cognify** (needs a GitHub Copilot sign-in): `@cognify /explain`, `/guide`, `/fix` and `/review`, plus **Explain with Cognify** and **Fix with Cognify** in the editor. Cognify knows how your project builds, runs and tests, routes each request to a suitable model within your privacy settings, and shows which model answered and why. It proposes changes; you apply them.
> - **Get started:** the first launch opens a walkthrough. Guides: [`DevDocs/Guides/`](DevDocs/Guides/README.md).
>
> **Install:** run `CognifyUserSetup-x64-1.146.0-24f9f91.exe` (a per-user install, no administrator rights). The app reports version 1.146.0, the Code - OSS version it's built on; `0.1.0` is Cognify's release number. It isn't code-signed yet, so choose **More info → Run anyway** when SmartScreen warns. **Before you start, read [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md).** Based on Code - OSS 1.146.0 (upstream `37a8101`).

### Sprint 6: MVP certification (closed 2026-12-21)

Plan: [`DevDocs/Sprints/SPRINT_6_MVP_CERTIFICATION.md`](DevDocs/Sprints/SPRINT_6_MVP_CERTIFICATION.md). The owner approved decisions D1–D8 on 2026-11-05.

#### Added

- **Installable packages (S6-03, S6-04).** The `Cognify (package)` workflow builds an unsigned Windows x64 per-user setup and zip and a Linux x64 archive, and checks each package: the Cognify identity and names, the built-in Cognify AI extension and its templates, and, on Linux, that the installed app starts and activates Cognify AI.
- **Checksums with every package (S6-12).** Each installer and archive comes with its SHA-256 checksum (`.sha256` and `SHA256SUMS-<platform>.txt`) to verify a download, and an update record for the automatic updates planned in [`COGNIFY_UPDATES_AND_SIGNING_DESIGN.md`](DevDocs/Architecture/COGNIFY_UPDATES_AND_SIGNING_DESIGN.md).
- **User documentation reconciled with the installed build (S6-10).** The README now says what Cognify does, how to install it and where to start; [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md) lists what the MVP doesn't do yet; the user guides have an index ([`DevDocs/Guides/`](DevDocs/Guides/README.md)), and Ask Cognify covers `/review` and warns that a bare `/fix` is Copilot's.
- **The MVP scenario runs in CI (S6-06, #93).** New Project, install and test, Run and preview, `/guide` and `/fix` with the project's context, then Stop, with real Python tools.
- **Failure catalogs (S6-07, S6-08, #92).** [`FAILURE_SCENARIOS.md`](DevDocs/Quality/FAILURE_SCENARIOS.md) lists what can go wrong with AI routing and with environments, what the user sees, and the test that covers each.
- **Security checks (S6-05, #89).** The `Cognify (security)` workflow runs CodeQL on Cognify's code and audits Cognify AI's dependencies, failing on high or critical findings. Advisories in dependencies inherited from upstream are triaged in [`DEPENDENCY_ADVISORIES.md`](DevDocs/Quality/DEPENDENCY_ADVISORIES.md).
- **Install paths stay short (S6-01, #99).** The package check fails if any file inside the app is more than 150 characters below `resources/app`, so the Windows installer can't hit the path-length limit again, and the launch check also starts the packaged Copilot extension.
- **Cognify Knowledge proposal.** [`COGNIFY_KNOWLEDGE_DESIGN.md`](DevDocs/Architecture/COGNIFY_KNOWLEDGE_DESIGN.md) proposes a post-MVP knowledge feature that competes with Obsidian, based on a review of 20 projects ([`KNOWLEDGE_AND_MEMORY_REFERENCES.md`](DevDocs/Research/KNOWLEDGE_AND_MEMORY_REFERENCES.md)).
- **Sprint 7 plan.** [`SPRINT_7_VISUAL_IDENTITY.md`](DevDocs/Sprints/SPRINT_7_VISUAL_IDENTITY.md) proposes Cognify's own look after the MVP.
- **CI checks the extension as it ships (S6-16, #88).** Every pull request builds Cognify AI the way the development build and the installed product do and checks that it starts, and runs its unit tests on Windows too.

#### Fixed

- **The Cognify footer shows the input size with Copilot (S6-02, #104).** Copilot's models count 0 tokens for any input, so the footer said "Input size: 0 tokens"; Cognify now uses its own estimate when a provider counts nothing.
- **The Windows installer installs (S6-01).** The first installer stopped with "MoveFile failed; code 3": the built-in Copilot extension shipped every one of its dependencies, and some nested paths were longer than Windows allows. It now ships what Copilot's own package does, the longest path inside the app is 117 characters, and the Linux package went from 1.8 GB to 1.4 GB.
- **Windows names Cognify's publisher.** The installer, Settings > Apps, and the file properties of `Cognify.exe` and its native modules show Theoretical Minds Technology as the publisher, instead of Microsoft Corporation; the installer's links go to the Cognify repository.
- **New projects keep their formatting in the installed app (S6-16, #88).** The product build minified the templates' JSON files, so a Next.js project created from an installed build got a one-line `package.json` and `tsconfig.json`.
- **Tools are found reliably on every platform (#86).** Exit code 9009 now means "command not found" only on Windows, so on Linux and macOS a tool that happens to exit with it is still detected.

### Sprint 5: Run/Preview and onboarding (closed 2026-11-05)

Plan: [`DevDocs/Sprints/SPRINT_5_RUN_PREVIEW_AND_ONBOARDING.md`](DevDocs/Sprints/SPRINT_5_RUN_PREVIEW_AND_ONBOARDING.md). The owner approved decisions D1–D7 on 2026-11-05.

#### Added

- **Sprint 6 plan.** `DevDocs/Sprints/SPRINT_6_MVP_CERTIFICATION.md` plans MVP certification: a Windows package built in CI, packaged-build and security gates, failure-scenario catalogs, the owner's Windows and signed-in checks, a certification report, and on go the `cognify-v0.1.0` pre-release. It waits on decisions D1–D8.
- **Upstream import (S5-13, #79).** Cognify now includes Microsoft's VS Code changes up to `37a8101` (2026-11-05), 22 commits: terminal and task fixes, memory-leak fixes, and agent-host and Agents-window updates. The merge was clean, with no new "VS Code" text.
- **See your changes without restarting (S5-06).** New FastAPI and ASP.NET Core projects reload when you save; refresh the preview to see the change.
- **User guide (S5-15).** [Run and preview](DevDocs/Guides/RUN_AND_PREVIEW.md) and [Ask Cognify](DevDocs/Guides/ASK_COGNIFY.md), linked from the Get Started walkthrough.
- **A first run that starts in the right place (S5-11, S5-12).** The first time Cognify IDE runs, it opens the Get Started walkthrough, which now also covers running a project and asking Cognify for help. When a trusted folder opens, Cognify learns how it builds, runs and tests in the background, so the first question is answered quickly. Turn that off with `cognify.projectModel.indexOnOpen`.
- **Explain, Guide Me and Fix It (S5-07 to S5-09).** Ask `@cognify /guide` for step-by-step help toward a goal, using the project's own commands, or `@cognify /fix` to have an error explained and a fix proposed. **Fix with Cognify** appears on errors in the editor and when a project command fails, and **Explain with Cognify** in the editor's right-click menu. Fixes are proposed for you to apply; Cognify never edits or runs anything by itself.
- **Run a project and see it (S5-04, S5-05).** **Cognify: Run Project**, or **▶ Run** in the status bar, starts the app, waits until it answers, and opens it beside the code. The status bar shows that it's running and on which port, with **Stop**. If the port is taken or the app doesn't start, Cognify says so.
- **Previews open inside the editor (S5-03 spike).** Cognify can open a running app in VS Code's integrated browser, beside the code, and reuses the same tab when the app is opened again. Where the integrated browser isn't available (the web build), it uses Simple Browser or the system browser.

#### Fixed

Found by the Windows dev-build verification ([`DevDocs/Quality/DEV_BUILD_VERIFICATION_2026-11-05.md`](DevDocs/Quality/DEV_BUILD_VERIFICATION_2026-11-05.md)):

- **Cognify AI starts again after a clean build (B1).** The extensions build copied the unit tests' ES-module marker (`src/package.json`) next to the compiled extension, so Cognify AI failed to load and every Cognify command, including **New Project**, was missing. The marker is gone, and a test keeps it from coming back.
- **Python is found on Windows (B2).** When `python3` was the Microsoft Store placeholder, Cognify reported Python as missing even with Python installed, so FastAPI showed "Needs Python 3.10+". Detection now goes on to `python` and `py`.
- **Windows checkouts behave like CI (B3).** Project templates and agent files keep LF line endings on Windows (`.gitattributes`), so new projects don't get CRLF files and the unit tests pass on Windows.
- **New projects contain only the template (B4).** Build output that tools create inside a template's folder (such as a restored `obj/`) is no longer copied into new projects.
- **The Cognify icon reads on dark taskbars.** At 16–32 px, the icon sits on a pale plate, so the navy "C" no longer disappears on dark taskbars and title bars.
- **The Agents window has a Cognify icon.** It replaces Microsoft's Agents artwork with a pale "C" on a navy plate, so the Agents window is easy to tell apart from the editor in the taskbar.
- **The launch skill's cleanup stops Cognify windows.** It looked only for `Code - OSS.exe`; it now uses the product's executable name (`Cognify.exe`).

### Sprint 4: Project launcher and environments (closed 2026-11-05)

Plan: [`DevDocs/Sprints/SPRINT_4_PROJECT_LAUNCHER_AND_ENVIRONMENTS.md`](DevDocs/Sprints/SPRINT_4_PROJECT_LAUNCHER_AND_ENVIRONMENTS.md).

#### Added

- **Sprint 5 plan.** `DevDocs/Sprints/SPRINT_5_RUN_PREVIEW_AND_ONBOARDING.md` plans Run/Preview (the project's run task, then the app in upstream's integrated browser), the beginner modes Explain, Guide Me and Fix It, first-run onboarding, and indexing a project when it opens. It waits on decisions D1–D7.
- **Upstream import (S4-10, #69).** Cognify now includes Microsoft's VS Code changes up to `e934a7a` (2026-11-05), 11 commits to chat, the agent host and the Agents window. The merge was clean, with no new "VS Code" text.
- **User guide (S4-12).** Two new pages, [Create a project](DevDocs/Guides/CREATE_A_PROJECT.md) and [Environments](DevDocs/Guides/ENVIRONMENTS.md), cover the templates, New Project, Check Environment, Dev Containers and troubleshooting. The Get Started walkthrough links to them.
- **Cognify's AI knows how your new project builds and runs (S4-09).** For a project made with New Project, the `cognify_projectModel` tool answers how to test it, and now how to run it, with the template's own commands and whether they run on this machine or in the Dev Container. This covers the ASP.NET Core and Flutter templates too.
- **Help installing missing tools (S4-08).** In **Cognify: Check Environment**, pick a missing or outdated tool to get the install command for your system, typed into a terminal for you to run, copied, or as the official install page, or to use a Dev Container instead. Cognify never installs anything itself.
- **Build, test and run in a Dev Container (S4-07).** A Cognify project's install, build, test and run commands are tasks, and run in the project's Dev Container when it has one: Cognify starts the container, runs the command, and shows the output in the terminal. **Cognify: Start Environment**, **Stop Environment**, **Rebuild Environment** and **Run in Environment...**. Checked by hand: a new FastAPI project's tests pass in its container.
- **Cognify: New Project... (S4-05).** Pick a template, a name and a folder, then choose to build and run on this machine or in a Dev Container. Cognify creates the project and opens it, and never writes into a folder that already has files. Also in the Explorer of an empty window and in the new **Get Started with Cognify IDE** walkthrough.
- **Project templates (S4-04).** Four starter projects: FastAPI, Next.js, ASP.NET Core and Flutter (web). Each has pinned, current versions and a ready-to-use Dev Container. All four were built and tested inside their containers.
- **Cognify: Check Environment (S4-06).** Shows which development tools are installed, with versions, and which templates this machine can build, or run in a Dev Container when Docker is running. It runs only the tools' version commands.
- **Managed local environments are feasible (S4-03 spike).** Cognify can drive the Dev Container CLI that ships with the product, from its AI extension, with no dependency on Microsoft's proprietary Dev Containers extension. A Python preset starts in 2.5 s and runs a command in 0.7 s once its image is pulled. Presets will use slim official images. Findings: `DevDocs/Architecture/PROJECT_LAUNCHER_AND_ENVIRONMENTS.md`.

### Sprint 3: Agent orchestration and Project Cognition (closed 2026-11-05)

Plan: [`DevDocs/Sprints/SPRINT_3_AGENT_ORCHESTRATION_AND_PROJECT_COGNITION.md`](DevDocs/Sprints/SPRINT_3_AGENT_ORCHESTRATION_AND_PROJECT_COGNITION.md).

#### Added

- **Upstream import (S3-11, #58).** Cognify now includes Microsoft's VS Code changes up to `e5b6876` (2026-11-04), 119 commits. The new "VS Code" text in the Agents window's Extensions section reads "Cognify IDE" in packaged builds.
- **Sprint 4 plan.** `DevDocs/Sprints/SPRINT_4_PROJECT_LAUNCHER_AND_ENVIRONMENTS.md` plans the project launcher and environments: four templates, runtime detection, managed local Dev Containers through the bundled open-source CLI, and guided remediation. It waits on decisions D1–D5.
- **Cognify pet design note (proposed).** `DevDocs/Architecture/COGNIFY_PET_DESIGN.md` plans Cognify's own chat companion, to replace upstream's VS Code pet: a three.js or Rive/PixiJS widget plugged into upstream's pet plumbing through one factory line. It is listed as a post-MVP (v1.5) item in the roadmap, and needs the owner's avatars and a name before it can start.
- **Preview the rebranded UI in development builds (R-06).** Run `COGNIFY_DEV_REBRAND=1 pnpm run transpile-client`, then `./scripts/code.sh`. Dev builds otherwise keep upstream's English, so tests are unaffected. Built-in extensions show the rebranded text in packaged builds only. Rebranding is English-only for now: Microsoft's language packs still say "VS Code" in their language (owner's decision, to revisit after the MVP).
- **The rest of the "VS Code" text is resolved (R-05).**
  - **Chat pet:** the VS Code pet (Blobby) can no longer be turned on.
  - **Progress animation:** chat's progress animation defaults to the style without the VS Code mark.
  - **Issue reporter:** it says "Cognify IDE" and "Cognify IDE version".
  - **Welcome text:** the Git welcome views, the remote-connection settings and the web walkthrough name Cognify IDE. Accurate links to VS Code docs and Microsoft services stay.
  - **Strings left as they are:** the newsletter, Remote Tunnels and Insiders switching are inactive in Cognify, so their text stays. The inventory records why each one is kept.
- **More of the UI says Cognify IDE (R-04).** Hard-coded text outside the translation system now names Cognify IDE: agent-host window and client names, Agent Merge replies, policy diagnostics, the built-in extension notice, the `extensions.json` and trusted-domains templates, Codex and MCP gateway names, and walkthrough image descriptions. Every rename-class "VS Code" string is now handled, either by these source edits or by the R-02 override table.
- **The AI says it runs in Cognify IDE (R-03).** The agent's system prompt, and the tool descriptions sent to the model (tasks, tests, terminal sandbox, extensions, MCP configuration, automations, sessions and the chat background), now name Cognify IDE instead of VS Code. Asked what it is, the agent answers "an AI assistant using Copilot SDK in Cognify IDE". These are narrow source edits, recorded in `UPSTREAM_BASELINE.md`.
- **Packaged builds stop calling the app "VS Code" (R-02).** Messages and setting descriptions that refer to the running app now say Cognify IDE, for example "Please restart Cognify IDE before reinstalling…". This covers 256 messages in the workbench and in built-in extensions. They are replaced by key at build time from a reviewed table (`build/cognify/nls-rebrand.json`), so upstream source stays untouched. If upstream changes one of those messages, the build fails and names it. Development builds (`code.sh`) still show the original text until R-06.
- **CI guards against new "VS Code" strings (R-01).** `scripts/cognify/vscode-strings.mts` keeps the S2-17 string inventory current. CI fails when a change, including an upstream import, adds a user-visible "VS Code" string that hasn't been reviewed. Run it with `--write` to add reviewed strings to the inventory.
- **The role flow is tested end to end (S3-06).** A scripted run takes a small task from Planner to Coder to Reviewer to Tester, using the real persona files and their handoffs. Each step is routed to the provider its role prefers and recorded in the audit log.
- **The project model stays current (S3-08).** Editing a manifest, CI workflow or convention file updates Cognify's project model within a few seconds, re-reading only that file. New commands: **Show**, **Rebuild** and **Clear Project Model**.
- **Tool use in the routing log (S3-04).** For agent-mode requests, the audit trail and "Why this provider?" now show how many tools were offered and which tools the model called, by name only. Tool arguments and results are never recorded.
- **Personas now use Cognify's routing (S3-05).** Cognify Planner, Coder, Reviewer and Tester run on Cognify's own models, so their requests in agent mode get task-based provider choice, fallback, the privacy check and an audit record, the same as `@cognify` commands. See which provider served each request with **Cognify: Show AI Routing Log**.
- **Project Cognition validated (S3-10).** Asked how to build and test `extensions/cognify-ai/src/router.ts` and which CI runs for a change to `dev`, the tool now answers correctly from this repository. It names the package, the `pnpm` build and test commands, and the `Cognify (dev)` job and test step. It also explains why Microsoft's `pr.yml` doesn't run: it only runs on `main` and `release/*`.
- **Ask the project model (S3-09).** Cognify's personas, and any agent, can now ask how this workspace is built and tested, and which CI runs for a change, through the `cognify_projectModel` tool (`#projectModel`). Answers cite their sources and never include file contents or secrets.
- **Project Cognition indexer (S3-07).** Cognify can now build a structural model of a workspace: packages, scripts, dependencies, entry points, tests, CI pipelines and conventions. It uses manifests and configuration only, and never contains file contents or secrets. It indexes this repository in under a second. Roles will query it in a later Sprint 3 item.
- **Cognify role models (S3-03).** The model picker now offers `Cognify · Planner`, `Coder`, `Reviewer` and `Tester`. Agent-mode requests to them go through Cognify's router, with their tools: privacy gate, fallback and audit record. The privacy gate also scans tool results, such as file contents read by a tool.

#### Documentation

- **Sprint 3 plan.**
  - The role personas would run through the Cognify router via a Cognify model provider (vendor `cognify`, one model per role), so agent mode keeps the tool loop and Cognify keeps routing, privacy and audit.
  - It adds router support for tool calls.
  - It implements the Project Cognition MVP and validates it on this repository.
  - It includes rebranding R-01 to R-06 and the Sprint 2 carry-overs S2-01 and S2-04.
  - It starts after the owner decisions D1–D3.

### Sprint 2: AI provider architecture (closed 2026-11-04)

Plan and status: [`DevDocs/Sprints/SPRINT_2_AI_PROVIDER_ARCHITECTURE.md`](DevDocs/Sprints/SPRINT_2_AI_PROVIDER_ARCHITECTURE.md).

#### Changed

- **Upstream import: microsoft/vscode `4c32afe` (2026-11-04), via `vendor/sync-2026-11-04`.**
  - Code OSS 1.139.0 → **1.146.0**, Node 24.18.0 → **24.22.1**, Electron 43.6.0 → **43.8.6**.
  - **npm → pnpm 12.16.0**: install with `pnpm install` (`corepack enable` provides the pinned version). Run scripts with `pnpm run …`.
  - `extensions/cognify-ai` is now a pnpm workspace member.
  - Cognify's `preLaunch.ts` change is retired, because upstream's `shouldDownloadElectron()` does the same check.
- **`cognify-ai` unit tests run as ES modules (S2-15, #37).** This removes Node's module-type reparse warnings from the CI log. The extension build is unchanged.

#### Added

- **Cognify role personas in the agent picker (S2-14, #36).** Cognify Planner, Coder, Reviewer and Tester are custom agents (`.agent.md` files), with handoff buttons that follow the role map. They are data only; they use the picker's model and don't go through the Cognify router or privacy gate yet (Sprint 3).
- **`@cognify /explain`, the Tutor role (S2-13, #35).** It explains code or answers programming questions. It's routed like `/review`, preferring Copilot, with the same footer and audit trail. Role commands now come from one table, so further roles are small additions.
- **Upstream branch model and mirror (S2-16, #30).** Microsoft's code now reaches Cognify only through `vendor/vscode-main`, a read-only mirror updated weekly by `.github/workflows/cognify-upstream-mirror.yml`, and reviewed `vendor/sync-YYYY-MM-DD` branches into `dev`.
  - The workflow also trial-merges upstream into `dev` and reports conflicts, without pushing.
  - `main` becomes Cognify's stable branch, fed only by promotion PRs from `dev`.
  - `Cognify (dev)` CI now also runs for `main`.
  - The S2-16 dry run found 3 conflicts and upstream's move to pnpm; the import was not made.
- **Second promotion of `dev` into `main` (#34, 2026-11-04).** `main` now has the upstream import (Code OSS 1.146.0, pnpm), S2-13 and the branch-model follow-ups. The `main` ruleset now requires the `Typecheck, Unit Tests & Baseline` check; before, it required a `CI` check that no workflow reports.
- **First promotion of `dev` into `main` (#31, 2026-11-04).** `main` now holds Cognify's code. Until then it was a plain Microsoft commit kept current by the fork's sync.
  - The first mirror run created `vendor/vscode-main`.
  - The inherited Microsoft workflows are disabled.
  - A request to detach the repository from the microsoft/vscode fork network is open with GitHub Support; the self-service option isn't available for forks over 1 GB.
- **"Why this provider?" (S2-12, #29):** every `@cognify` response footer links to an explanation of how the provider was chosen: the reason, every attempt with its error type and duration, the models skipped and why, and the privacy class. The explanation is built from metadata only.
- **Cognify line in the chat panel (#28):** the empty Chat view now shows a short Cognify line ("try `@cognify /review`; needs a GitHub Copilot sign-in") with a **Check AI Setup** link. It sits below Copilot's content and never replaces the chat input or the sign-in prompt.
  - It is enabled by a small core change: built-in chat participants can contribute `welcomeMessage`.
  - The change is recorded in `UPSTREAM_BASELINE.md`.
- **AI routing audit trail (S2-11, #27):** every Cognify AI request is recorded in a per-workspace audit trail of the last 200 requests.
  - Each record holds the provider, attempts, error kinds, durations, privacy class and reason. It never holds prompts, code, responses, or provider error text.
  - `Cognify: Export AI Routing Log` saves the trail as JSON; `Cognify: Clear AI Routing Log` clears it.
- **Copilot sign-in prerequisite (S2-03, #26):** Cognify now explains that chat roles need a GitHub Copilot sign-in before a user gets stuck on "Language model unavailable".
  - The `@cognify` description names the requirement.
  - A one-time warning offers Copilot's sign-in.
  - A new `Cognify: Check AI Setup` command reports readiness, vendors and settings, and never shows key values.
- **Privacy gate (S2-09, #24):** before any provider is contacted, every Cognify AI request is classed `cloud`, `cloud-trusted` or `local-only`.
  - Credentials in the context, such as API keys, tokens, private keys or `.env` secrets, force `local-only`. So does an attached sensitive file.
  - `cognify.privacy.localOnly` and `cognify.privacy.confidentialWorkspace` set the class too. A workspace can tighten privacy but not relax it.
  - The class is never relaxed. If no allowed model exists, the request fails with zero provider calls.
- **Routing settings (S2-08, #23):**
  - `cognify.ai.preferredVendor`, `cognify.ai.pinnedModel` and `cognify.ai.fallbackWhenPinned`.
  - `cognify.ai.disabledVendors`, `cognify.ai.trustedVendors` and `cognify.ai.maxCostTier`. These are application-scoped, so workspace settings cannot widen them.
  - Changes apply to the next request without a reload.
- **Per-vendor error tables (S2-07, #22):**
  - Covers Copilot, Gemini, Anthropic, OpenAI (and OpenAI-compatible endpoints) and Ollama.
  - Provider retry hints become the cooldown.
  - Cooldowns persist in `globalState`, and repeated `unavailable` errors back off up to 15 min.
- **Full routing algorithm (S2-06, #21):**
  - Capability filters, from the `languageModelCapabilities` proposed API.
  - Context-size checks using each provider's own tokenizer.
  - Model pinning, health demotion, reasons for every skipped model, and a routing deadline that cancels the in-flight provider request.
- **Fake-provider integration harness (S2-10, #20):** extension-host tests against fake `vscode.lm` vendors, run in `Cognify (dev)` CI under Xvfb.
- **Cognify artwork (S2-02, #18, #19):**
  - Product icons replaced with Cognify artwork; a simplified flat icon is used at sizes of 32 px and below.
  - Traced SVG masters and per-theme letterpress watermarks.
  - The identity check guards 27 assets against reverting to upstream.

#### Fixed

- **Copilot errors (S2-07, #22):**
  - Copilot quota errors (`ChatQuotaExceeded`, empty `code`) were classified as `unknown`; they now fall back as `quota-exhausted`.
  - Copilot's extension throttling (`Blocked`, "too many requests") stopped routing; it is now a fallback-eligible rate limit.
  - Copilot's "Response got filtered." was retried on another vendor; content filters are now never routed around.
- **Errors while streaming (S2-10, #20):** a provider error raised while streaming no longer bypasses fallback. A response is accepted only once its first fragment arrives.

#### Documentation

- **Rebranding plan:** `DevDocs/Governance/REBRANDING_PLAN.md` turns the S2-17 inventory into five phases:
  - tooling with a CI drift check;
  - an NLS override layer for the 266 localized renames;
  - narrow source edits, starting with the 16 strings sent to the AI model;
  - the rewords, after owner decisions;
  - dev-build parity and a decision on languages.

  It proposes a default for each reword area and Sprint 3 items R-01 to R-06.
- **"VS Code" string inventory (S2-17, #38):** `DevDocs/Governance/VS_CODE_STRING_INVENTORY.md`, with every string as a row in `vs-code-string-inventory.csv`. It covers 634 places where the product calls itself "VS Code", in `src/vs` and the built-in extensions' `package.nls.json`.
  - 318 to rename, 104 to reword (Microsoft services, the chat pet and logo artwork, the issue reporter, Copilot's VS Code help, CLI names) and 212 to keep (identifiers, telemetry, the extension platform).
  - It recommends an NLS override layer for the renames instead of editing upstream files.
  - No code changes.
- **Docs brought up to date after the pnpm import and the promotions (#37):**
  - The Windows build guide now calls for Node 24.22.1 and pnpm (via `corepack enable`).
  - The post-sync gates and the Project Cognition validation answer use `pnpm` commands.
  - S2-01's instructions say `pnpm install`.
  - The branch-model setup records that "Automatically delete head branches" deleted `dev` after both promotions, even with the deletion ruleset active, and recommends turning it off. It adds the recovery steps: recreate `dev` from `main`, and switch PRs that GitHub retargeted to `main` back to `dev`.
  - The Sprint 2 table is current.
- **ADR-0001 is Accepted (S2-05, #29),** with amendments A1–A9 recording what implementation changed: one additive core seam, `customendpoint` counted as cloud, the Copilot sign-in prerequisite, error rules keyed on names and message text, first-fragment acceptance, static cost tiers, persistent cooldowns, privacy settings, and the audit trail.
- Sprint 2 plan (#17), with item status.
- Routing contract updates:
  - error-normalization tables (§4);
  - settings and implementation notes (§6).

### Sprint 1: Product identity and AI foundation

#### Added

- **Cognify product identity (#12, part of #6):**
  - Names, `cognify` app and protocol, `.cognify` data folders.
  - Platform identifiers under `com.theoreticalmindstech.cognify`, and new installer GUIDs.
  - An identity smoke check in CI.
- **`extensions/cognify-ai` with the `@cognify /review` Reviewer role (#14, part of #8):**
  - A `vscode`-independent router.
  - Trace footer, chat result metadata, and a metadata-only audit log (`Cognify: Show AI Routing Log`).

#### Changed

- ESLint accepts the Cognify file header, and CI lints Cognify-owned code (#16).
- Cognify scripts are `.mts`.

#### Documentation

- ADR-0001 and the AI provider routing contract (#13, closes #7).
- Project Cognition MVP model (#15, closes #9).
- Agent roles and reuse matrix (#14).

### Sprint 0.5: Stabilization

- **`Cognify (dev)` CI workflow (#11):** typecheck, node unit tests, and the upstream baseline check on GitHub-hosted runners for pull requests into `dev`.
- **Downstream baseline stabilized after the upstream sync (#10):** reconciliation log, upstream baseline manifest, sync and customization policy, and the Windows build guide.
