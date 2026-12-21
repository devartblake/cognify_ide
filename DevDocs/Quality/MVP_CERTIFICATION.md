# MVP Certification: Cognify IDE `cognify-v0.1.0`

- **Sprint 6, S6-11** ([`SPRINT_6_MVP_CERTIFICATION.md`](../Sprints/SPRINT_6_MVP_CERTIFICATION.md)). The evidence for each MVP capability, the gates' results, the failure catalogs, the manual checks and the known limits, and the owner's go/no-go decision (D7).
- **Status (2026-12-21):** **Certified: go.** The owner decided go on 2026-12-21 (section 6), and [`cognify-v0.1.0`](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.1.0) was published as a pre-release the same day from `main` at `24f9f91`. The S6-09 checks and their findings are in sections 4 and 4.1.
- **Certified upstream:** Code - OSS 1.146.0 at `37a8101` (frozen under D6; S6-13).
- **Installed build checked by the owner:** the user setup from package run [42148802762](https://github.com/devartblake/cognify_ide/actions/runs/42148802762) (`main` at `cbf8aa0`, 2026-11-06). [PR #110](https://github.com/devartblake/cognify_ide/pull/110) promoted the candidate to `main` at `e1ce65f`, including the token estimate fix (#104) and ordered index refreshes (#109). The earlier install covers `cbf8aa0` only.
- **Release candidate:** `main` at `24f9f91` ([PR #114](https://github.com/devartblake/cognify_ide/pull/114), which brought the checksum workflow, #112, to `main`), packaged by run [50809946962](https://github.com/devartblake/cognify_ide/actions/runs/50809946962) with `release_tag` `cognify-v0.1.0`. `main` and `dev` had the same content at that commit; since #110 only the package workflow, the release manifest script and documentation changed. Installed over the previous build on the owner's Windows 11 machine on 2026-12-21 (section 6, C2).

## 1. Capabilities

The MVP column of the roadmap's capability matrix ([`REVISED_MVP_ROADMAP.md`](../Roadmap/REVISED_MVP_ROADMAP.md)). "CI" is the `Cognify (dev)` workflow on every pull request and push to `dev`; the test files are in `extensions/cognify-ai/src/`.

| Capability | MVP target | Automated evidence | Owner's check on Windows | Result |
|---|---|---|---|---|
| Cognify product identity | Yes | `check-product-identity.mts` (CI); the package checks (identity, app name, NLS overrides, publisher) in `Cognify (package)` | S6-01: installs and launches as *Cognify IDE*, data in `%APPDATA%\Cognify`, Settings > Apps lists Theoretical Minds Technology | **Pass** (limits: GitHub's sign-in page names "Visual Studio Code"; the app reports version 1.146.0) |
| Editor, language servers, debugger, terminal, source control | Inherit | Upstream's node unit tests (`test-node`) and the typecheck in CI | Used throughout S6-01 and S6-02 | **Pass** (inherited) |
| Provider integration (GPT, Gemini, Copilot) | Yes | Integration tests against fake `openai`, `gemini`, `copilot` and `ollama` vendors (`test-integration/routing.test.ts`) | S6-02: real Copilot sign-in; answers through Copilot's models, for example Claude Haiku 5.5 | **Pass.** Only Copilot was checked with a real account; the other vendors are checked through the same `vscode.lm` interface with fakes. |
| Cognify provider router | Basic | Router unit tests (`test/router.test.ts`) and 53 routing integration tests: capabilities, context size, pinning, privacy gate, deadline, vendor errors, cooldowns, settings, the audit trail | S6-02: **Why this provider?** shows the provider and attempts; the footer's input size is fixed in #104 | **Pass** |
| Cognify role agents | Core roles | Persona and prompt unit tests; the Planner → Coder → Reviewer → Tester role flow (`routing.test.ts`, S3-06) | S6-02: `/explain` (Tutor), `/guide` (Tutor), `/review` (Reviewer, handoff to Tester), `@cognify /fix` (Coder, proposes without editing) | **Pass** |
| Project Cognition | Basic semantic model | Project model unit tests (`test/projectModel.test.ts`, every template); the MVP scenario's `/guide` and `/fix` with project context (`test-integration/mvp.test.ts`) | S6-02: `/guide` used the project's `cognify: test` task and pytest | **Pass** (live `recentChanges` covered by unit tests only) |
| Local execution | Yes | The MVP scenario in CI: New Project (FastAPI, host), install, test and Run with real pip, pytest and uvicorn | S6-01: FastAPI project runs on the host | **Pass** |
| Dev Container managed-local mode | Yes | The Dev Container CLI integration test with Docker (`COGNIFY_TEST_DOCKER`, `environments.test.ts`); the CLI's location checked in the package | S6-01: uvicorn in `/workspaces/demo`, preview shows `{"message":"Hello from Demo"}` (Docker Desktop 4.96.3) | **Pass** |
| Run/Preview | Yes | `test-integration/run.test.ts`, `preview.test.ts` and the MVP scenario (port in use, never answers, crash, reuse of the preview tab) | S6-01: Run and preview on the host and in the Dev Container | **Pass** (limit: the preview doesn't reload by itself) |
| Learn mode (Explain, Guide Me, Fix It) | Basic | `test-integration/beginnerModes.test.ts` (including **Fix with Cognify**) and the MVP scenario | S6-02: all four commands | **Pass** (the lightbulb quick fix not tried by hand) |
| Onboarding (first-run walkthrough) | Part of Run/Preview + onboarding (Sprint 5) | `test-integration/onboarding.test.ts` | Seen after install (S6-01); a fresh first launch is in S6-09 | **Pass**, S6-09 pending |
| Cloud workspace, persistent publish, collaboration, marketplace | No | n/a | n/a | Out of scope, listed in [`KNOWN_LIMITATIONS.md`](../../KNOWN_LIMITATIONS.md) |

## 2. Gates

| Gate | Evidence | Result |
|---|---|---|
| `Cognify (dev)` on `dev` | Run [42506893783](https://github.com/devartblake/cognify_ide/actions/runs/42506893783) (`6ed0fca`): typecheck, upstream node tests, eslint, cognify-ai unit tests (116, also on Windows), the shipped-build check (S6-16), integration tests (fake vendors, Docker, the MVP scenario), identity, upstream baseline, string inventory and NLS checks, build tests. No push to `dev` since 2026-11-05 has failed (three runs were cancelled when a newer push replaced them). | **Green** |
| `Cognify (security)` | Run [42506893736](https://github.com/devartblake/cognify_ide/actions/runs/42506893736): CodeQL on Cognify-owned code (fails on high or critical) and `pnpm audit` of cognify-ai's production dependencies. | **Green**, no open high or critical finding |
| Inherited dependency advisories | 1 critical and 10 high, all in upstream's dependencies, triaged in [`DEPENDENCY_ADVISORIES.md`](DEPENDENCY_ADVISORIES.md); not blocking under D7; mirror run #6 brought no fixes for them. | **Documented** |
| Secret scanning and push protection | Turned on by the owner on 2026-11-08 (Settings → Advanced Security: Secret Protection enabled, push protection on). | **On** (C1 met) |
| Open code-scanning alerts | 93 alerts were open, all from two stale CodeQL configurations (`/language:javascript-typescript`, `/language:rust`) left by upstream's own CodeQL workflow, which Cognify disabled with the other inherited workflows; their last scan was of an upstream commit (`a0a429cd`). The owner deleted both configurations on 2026-11-08 and the count dropped to **0**. Cognify's own configuration is `/cognify`. | **0 open** |
| `Cognify (package)` | Run [42148802762](https://github.com/devartblake/cognify_ide/actions/runs/42148802762) (`main` at `cbf8aa0`): Windows user setup (259 MB) and zip; Linux archive. All package checks pass, including the 150-character path limit (longest 117), and on Linux the launch check activates cognify-ai and Copilot. | **Green** for `cbf8aa0` |
| `Cognify (package)`, release candidate | Run [50809946962](https://github.com/devartblake/cognify_ide/actions/runs/50809946962) (`main` at `24f9f91`, `release_tag` `cognify-v0.1.0`): both jobs pass, with every package check and the Linux launch check. `CognifyUserSetup-x64-1.146.0-24f9f91.exe` (259 MB), `Cognify-win32-x64-1.146.0-24f9f91.zip` (380 MB), `cognify-linux-x64-1.146.0-24f9f91.tar.gz` (358 MB), each with its `.sha256`, `SHA256SUMS-<platform>.txt` and `update-<platform>.json`. The downloaded files match their checksums; the update records point at the `cognify-v0.1.0` release. | **Green** |
| `Cognify (dev)` and `Cognify (security)` on the candidate | Both workflows passed on #113 and on #114 before each merge (2026-12-21). | **Green** |

## 3. Failure scenarios

[`FAILURE_SCENARIOS.md`](FAILURE_SCENARIOS.md) catalogs 14 AI routing scenarios and 15 environment, New Project and Run scenarios, each with what the user sees and its test. Every one has a test in CI except an **untrusted workspace** (Restricted Mode): the integration tests run trusted, so it is covered by unit tests and the manual check in S6-09.

## 4. Manual checks (S6-09)

Run on 2026-12-21 on the owner's Windows 11 machine, against the installed release candidate (`24f9f91`). **They were run by Claude Code, not by hand:** a script drove the installed app's own UI (the Command Palette, the New Project questions, the trust dialog, ▶ Run and Stop) through its debugging port, on a new profile for each check, completing the first-run dialog before anything else, and read the window, the preview tab and the app's port. Screenshots and logs are kept by the owner. The machine has Node.js 24.22, Python 3.13, the .NET SDKs 9.0 and 11.0 (no 10.0), Flutter 3.47.7 and Docker 29.10.

| Check | What to do | Expected | Result |
|---|---|---|---|
| Templates on the host | Create a Next.js, an ASP.NET Core and a Flutter project where the runtime is installed (FastAPI passed in S6-01); Run each. | The app answers and the preview opens. | **Next.js: pass** (`npm install` through the `cognify: install` task; ▶ Run shows **:3000** in 4 s; the preview shows "Welcome to Next Demo"; Stop ends it). **Flutter: pass with a finding** (below, F2). **ASP.NET Core: not run, with a finding** (F1): the machine has no .NET 10 SDK, yet New Project said "Ready on this machine". |
| Templates in a Dev Container | The same in a Dev Container (Docker Desktop). | The same, inside the container. | **ASP.NET Core: pass** (**:5000** in 37 s; the preview shows `{"message":"Hello from Dotnet Box"}`). **Next.js: pass with a finding** (F3): the first Run passed Cognify's two-minute wait while the image downloaded and `npm install` ran; a second Run showed **:3000** in 28 s and "Welcome to Next Box". **Flutter: pass with a finding** (F2; **:8080** in 28 s). FastAPI passed in S6-01. In all three, Stop left the app answering (F4). |
| Flutter end to end | Create, test (`flutter test`) and Run a Flutter project. The first build is slow. | The web app opens in the preview. | **Pass with a finding** (F2). `cognify: install` (`flutter pub get`) and `cognify: test` ("All tests passed!") ran in the terminal; ▶ Run showed **:8080** in 4 s and opened the preview, which was blank until it was refreshed after the first build; then it showed "Flutter Demo" and "Clicked 0 times". |
| Fresh first launch | With a new user data folder (or a fresh install), start Cognify IDE twice. | The Get Started walkthrough opens on the first start only. | **Pass.** First start: upstream's first-run dialog (sign-in, then "Make It Yours"), with the walkthrough open behind it. Second start, after closing the walkthrough: the Welcome page, no dialog and no walkthrough. A walkthrough tab left open at exit is restored like any other tab. |
| Restricted Mode | Open a Cognify project and choose **Don't Trust**. | No ▶ Run in the status bar and no `cognify` tasks; Check Environment still works. | **Pass**, with a change to the steps (F5): this baseline asks no question on open; an untrusted folder opens in Restricted Mode with a banner. In that state there is no ▶ Run, **Tasks: Run Task** asks for trust instead of listing tasks, and **Cognify: Check Environment** lists the tools. **Cognify: Run Project** from the Command Palette starts nothing and says nothing (F6). |
| Fix with Cognify (optional) | On an error in the editor, open the lightbulb and choose **Fix with Cognify**. | Chat opens with the error attached; Cognify proposes a fix. | **Not run** by hand. Integration-tested. |

### 4.1 Findings from the release-candidate checks

None of these is new in the candidate: the code involved hasn't changed since the builds the owner checked in S6-01 and S6-02, which used FastAPI. Under the sprint's rule, a finding is fixed now only if it blocks an MVP capability; the owner decides that with the go/no-go.

| # | Finding | Effect | Proposed |
|---|---|---|---|
| F1 | **ASP.NET Core is reported "Ready on this machine" with a .NET SDK the template can't use.** The check accepts any SDK from 10.0 up (here 11.0.101), but the template's `global.json` pins 10.0 with `rollForward: latestFeature`, so `dotnet restore` and ▶ Run fail ("stopped before it was ready"; the terminal says to install 10.0.100). | A person with only a newer .NET SDK can't run a new ASP.NET Core project on the host. It works in the Dev Container. | Fix in the template (`rollForward: latestMajor`) or in the check (require 10.0.x). Until then, a known limitation. |
| F2 | **The Flutter preview is blank on the first Run.** `flutter run` answers on the port within seconds, before the first web build is done, so the preview opens on an empty page and doesn't load the app when the build finishes. Refreshing the preview shows the app. Host and Dev Container. | The first impression of a Flutter project is a white page. | Document "refresh after the first build" now; later, wait for the build or reload once. |
| F3 | **The status bar stays on "Starting..." after the wait times out.** When the app answers after the "didn't answer on port ... yet" warning, the status bar doesn't change to the port, and **Open Preview Anyway** is the only way to the preview. Seen on the first Run of Next.js in a Dev Container. | Confusing on a slow first Run; a second Run is normal. | Keep watching the port after the warning. |
| F4 | **In a Dev Container, Stop doesn't stop the app.** The status bar returns to ▶ Run, but the app still answers on its port a minute later; **Cognify: Stop Environment** stops it. Seen with Next.js, ASP.NET Core and Flutter. On the host, Stop ends the app. | The guide says Stop ends the app. | Fix after the MVP; document now. |
| F5 | **A new project opens in Restricted Mode.** This upstream baseline no longer asks "Do you trust the authors" when a folder opens; it shows a banner. A project that New Project has just created has no ▶ Run until the person chooses **Manage** in the banner, or runs a task and chooses **Trust Folder & Continue**. | A beginner's first project doesn't show ▶ Run. The guide's troubleshooting table covers it, but New Project doesn't say so. | Trust the folder New Project creates, or say so when it opens. |
| F6 | **Run Project from the Command Palette is silent in Restricted Mode.** Nothing starts, and no message says why. | Minor. | Show the "Trust this workspace" message. |
| F7 | **Signed out, `@cognify /explain` answered "The selected model 'copilot/claude-haiku-4.5' is not available"** instead of saying that a sign-in is needed. The message comes from upstream's extension host, which rejects the model remembered in the chat's model picker before Cognify's handler runs. After the owner signed in, the same question was answered. | The message doesn't say that signing in is the fix. | Fix after the MVP. |

### 4.2 Checks after the release, on the 1.152 build (2026-12-21)

These checks are not part of the `cognify-v0.1.0` certification, which stands on the build above. They were run after two changes reached `main`: the fixes for F2, F3 and F4 (#123), and the upstream import to Code - OSS 1.152.0 (#124; see [`UPSTREAM_BASELINE.md`](../Governance/UPSTREAM_BASELINE.md)).

- **Build:** `main` at `84b5591`, packaged by `Cognify (package)` [run 50860420293](https://github.com/devartblake/cognify_ide/actions/runs/50860420293) as a test build (no release tag). Both jobs passed, including the Linux launch check. Nothing was published.
- **Install:** `CognifyUserSetup-x64-1.152.0-84b5591.exe`, checksum verified against `SHA256SUMS-win32-x64-user.txt`, installed silently over `cognify-v0.1.0` (exit code 0). The installed app reports 1.152.0 and commit `84b5591`.
- **Method:** by script, on Windows 11, each check in a new profile with the first-run dialog completed first, as in section 4.

| Check | Result |
|---|---|
| New project, trust (F5) | **Pass**, four times. Each new project's window asked "Trust Folder & Continue" once and then showed ▶ Run; none opened in Restricted Mode. |
| Flutter on this machine (F2) | **Pass.** ▶ Run showed **:8080** after 28 s, once the first web build was done, and the preview showed "Flutter Demo" and "Clicked 0 times" without a refresh. Stop ended the app. |
| Flutter in a Dev Container (F2, F4) | **Pass.** **:8080** after 46 s; the preview showed the app without a refresh. After Stop the port stopped answering and the status bar showed ▶ Run. |
| Next.js in a Dev Container (F4) | **Pass.** **:3000** after 82 s on the first Run; the preview showed the page. After Stop the port stopped answering. |
| ASP.NET Core in a Dev Container (F4) | **Pass.** **:5000** after 28 s; `{"message":"Hello from Dotnet Box"}`. After Stop the port stopped answering. |

What these checks did not cover:

- **F3 in the app.** No Run outlasted its wait, so the "didn't answer on port ... yet" path wasn't seen. It is covered by an integration test (`an app that answers after Run stopped waiting still becomes running`).
- **F1, F6 and F7**, FastAPI, the host runs of Next.js and ASP.NET Core, the signed-in chat flows and **Fix with Cognify**: not run again on this build.

One new observation, **F8: the chat view says "1 customization needs an update to keep working"**, with a **Review Migrations** link, in a new profile and in new projects.

- **What it is.** The customization is Cognify's own chat participant. The Migrations page lists `@cognify` (Cognify AI) under "Chat Participants (Extensions)" and says it "cannot be migrated automatically". Upstream counts every chat participant that an extension other than Copilot Chat contributes, and its guidance reads "Chat participants are deprecated and are not supported by the Copilot harness", which new chats use by default.
- **What still works.** In a new profile, signed out, `@cognify /explain` in a default chat still reached Cognify: the answer was Cognify's own "No language model is available for this task" with its footer (role Tutor, task explain). The same happened with `chat.defaultToCopilotHarness` off. A signed-in answer wasn't tried on this build.
- **What it means.** Nothing is broken today, but a new user is told on first launch that something needs an update, and it is the product's own feature. Upstream is moving away from chat participants, so `@cognify` is on a path that may stop working in a later import.
- **Options.** Short term: hide the notice for Cognify's participant, with a narrow marked edit where upstream exempts the Copilot Chat extension (`isChatExtensionItem`), or turn the migration hints off by default (`chat.customizations.migration.enabled`), which also hides them for a user's own customizations. Long term: offer the Cognify roles through what upstream supports (custom agents, which Cognify already ships, and extension tools) and retire the participant. This needs an owner decision.

## 5. Known limits

Every limit found is in [`KNOWN_LIMITATIONS.md`](../../KNOWN_LIMITATIONS.md) (reconciled in S6-10): an unsigned installer, no automatic updates, upstream's version number, Windows x64 only certified, the GitHub sign-in page's app name, AI only through a Copilot sign-in, typing `@cognify` before `/fix`, the "Review Migrations" notice, Flutter for the web only, no preview auto-reload, Restricted Mode, no cloud, English only, upstream's look, and the inherited advisories.

## 6. Go/no-go

The criteria are D7's: go when every P0 item is done, S6-01 and S6-02 pass, CI and the security gates are green with no open high or critical finding, and every known limitation is documented.

| Criterion | State |
|---|---|
| Every P0 item done | S6-01, S6-02, S6-03, S6-04, S6-05, S6-06, S6-07, S6-08, S6-10, S6-16 done; S6-11 is this report; S6-12 follows a go. |
| S6-01 and S6-02 pass | Passed (2026-11-07 and 2026-11-08). |
| CI and security gates green, no open high or critical finding | Green; no open code-scanning alert; inherited advisories documented (D7). |
| Known limitations documented | Done (S6-10). |

**Conditions before the release (S6-12):**

- **C1 (met 2026-11-08):** secret scanning and push protection are on, and no code-scanning alert is open.
- **C2 (met 2026-12-21):**
  - **Promotion:** #110, then #114 for the checksum and update record workflow (#112). The final commit is `main` at `24f9f91`.
  - **Package:** run [50809946962](https://github.com/devartblake/cognify_ide/actions/runs/50809946962) passed. `CognifyUserSetup-x64-1.146.0-24f9f91.exe` has SHA-256 `7ec9b2fa71d51602d801bfa1e485bd60423edc9df3b83514bae9242c00bf39cd`; `Cognify-win32-x64-1.146.0-24f9f91.zip` has `88171e67c94f3f46864d3b36f718bdb28ba626ff4d31e29cd52c75f5a63405aa`; `cognify-linux-x64-1.146.0-24f9f91.tar.gz` has `49d4af2db7e4dba52154dc7843633b396f7df8cb109e18e709caa145ecb01f20`. The downloaded files match.
  - **Install over the current one:** the user setup was run silently (`/VERYSILENT`) over the installed build, which was `e1ce65f`; it finished with exit code 0, and the installed app reports commit `24f9f91`, *Cognify IDE (User)* 1.146.0 by Theoretical Minds Technology. It launches on the owner's profile and on new ones. The installer's own pages and the SmartScreen warning weren't exercised by a silent install; they were in S6-01.
  - **Signed-in check (owner, 2026-12-21):** signed in to Copilot in the installed candidate, `@cognify /explain` answered as the Tutor through Claude Haiku 5.5 (Copilot) with outcome `success`, and **Why this provider?** showed a non-zero input size (#104). The input size is in that explanation, not in the footer line itself; adding it to the footer is a follow-up.
- **C3 (done 2026-12-21):** the S6-09 checks are recorded in section 4. They are P1, so they don't block go under D7. Restricted Mode and the fresh first launch pass. The templates run, with findings F1 to F6 (section 4.1); ASP.NET Core on the host wasn't run because the machine has no .NET 10 SDK (F1). **Fix with Cognify** wasn't tried by hand; it has an integration test.

**Recommendation: go**, with F1, F2, F4 and F5 in [`KNOWN_LIMITATIONS.md`](../../KNOWN_LIMITATIONS.md) and every finding carried as a fix after the MVP. None of the findings stops the MVP scenario (FastAPI on the host and in a Dev Container, S6-01 and S6-06), and each has a way around it.

### Decision

| Date | Decision | By | Notes |
|---|---|---|---|
| 2026-12-21 | **Go** | Owner | For the release candidate, `main` at `24f9f91`, after the signed-in check on it. Findings F1 to F7 are accepted for the MVP as known limitations and carried as fixes after it (#116 to #119). Tagged `cognify-v0.1.0` and `release-baseline-2026-11` and [published](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.1.0) as a pre-release on 2026-12-21. |
