# Known Limitations

What Cognify IDE doesn't do yet, or does differently from what you might expect, as of `cognify-v0.2.1` (Cognify's own look and a preview of its own AI panel, on Code - OSS 1.152.0). Each item says why and what's planned. What the first release, `cognify-v0.1.0`, did differently is listed at the end. The list was first reconciled with the installed Windows build and the owner's checks in Sprint 6 (S6-10, [`DevDocs/Sprints/SPRINT_6_MVP_CERTIFICATION.md`](DevDocs/Sprints/SPRINT_6_MVP_CERTIFICATION.md)) and updated in Sprint 7; report anything missing in the [issue tracker](https://github.com/devartblake/cognify_ide/issues).

## Installing

- **The Windows installer isn't code-signed.** Windows SmartScreen warns when you run it; choose **More info → Run anyway**. Signing and automatic updates are planned for a later release (Sprint 6 decision D2).
- **The app's version is upstream's.** **Help > About**, Settings > Apps and the installer's name say 1.152.0, the Code - OSS version Cognify is built on; the release itself is `cognify-v0.2.1`. Showing Cognify's own version number is in the post-MVP backlog ([roadmap](DevDocs/Roadmap/REVISED_MVP_ROADMAP.md#post-mvp-backlog-v15-candidates)).
- **No automatic updates.** To update, download and run the newer installer; it keeps your settings and extensions. Each download has a `.sha256` file to check it against. Signed builds and automatic updates are designed but not built; they are not in `cognify-v0.2.1` ([design](DevDocs/Architecture/COGNIFY_UPDATES_AND_SIGNING_DESIGN.md)).
- **Windows x64 is the only certified platform.** A Linux x64 archive is built and checked in CI. macOS isn't built yet: it needs signing and notarization to be usable (D3).

## Signing in and AI

- **The GitHub sign-in page says "Authorize Visual Studio Code", not Cognify IDE.** Cognify's GitHub sign-in uses the same GitHub OAuth app as VS Code, so GitHub shows that app's name. It stays that way for the MVP because GitHub Copilot, which Cognify's AI features use, accepts sign-ins only from apps GitHub has approved, and a Cognify-registered app very likely wouldn't be. After the MVP: register a "Cognify IDE" OAuth app and test whether Copilot accepts it; then either apply to GitHub for Copilot access or offer AI through Cognify's other model providers (OpenAI, Gemini, Anthropic, Ollama) with a Cognify sign-in. The owner chose this on 2026-11-06 (option A).
- **Chat needs a GitHub Copilot sign-in; the Cognify AI panel doesn't.** The Cognify agents in Chat (Tutor, Coder, Reviewer, Planner, Tester) use Chat, which needs Copilot. Until you sign in through Chat, a new profile keeps the built-in Copilot extension turned off (upstream's behavior), and **Cognify: Check AI Setup** says what's missing. The Copilot chat panel shows Copilot's own name and look. Cognify's role commands (Explain, Guide Me, Fix, Review) open the Cognify AI panel, on a provider you configure.
- **`@cognify` in Chat is gone.** Cognify no longer adds a chat participant, which VS Code has deprecated. Use **Explain with Cognify**, **Review with Cognify**, **Fix with Cognify** and **Cognify: Guide Me...**, which open the Cognify AI panel, or a Cognify agent in Chat's agent picker. In Chat, a bare `/fix` or `/explain` is GitHub Copilot's own command; `/fix` changes the file directly.
- **The role commands answer on one provider, without the router.** A role command in the Cognify AI panel goes to the provider and model you chose. It isn't routed by task, has no fallback to another provider, isn't written to the AI routing log, and has no **Why this provider?**; those apply to the Cognify agents in Chat. An agent's answer has no footer; run **Cognify: Why This Provider?** to see how its last request was routed. In a Copilot chat the agent doesn't switch the model for you: choose its `Cognify · …` model in the model picker. The panel shows an answer as plain text, with no **Apply** button: copy a proposed fix into your file yourself.
- **Cognify's own AI panel and direct providers are experimental.** **Cognify: Open Cognify AI** has read-only Chat and Plan modes and Cognify's four roles; Edit and Agent aren't available, and it keeps no conversation: each request stands alone. It sends the text you type, the code shown as attached and, for Guide Me and Fix, the project's run and test commands; **Cognify: Ask Direct AI (No Copilot)** sends only the text you type. Both send to the provider you choose: OpenAI, Anthropic or Google Gemini with a key you stored, or Ollama at its default address on this machine. An answer from a direct provider wasn't checked for `cognify-v0.2.1`, and the certification of this Copilot-independent path (Sprint 8) hasn't been run. Keys are kept in the editor's secret storage, not in settings.

## Projects, Run and Preview

- **Flutter projects target the web only.** The Flutter template builds and runs a Flutter web app; mobile and desktop targets aren't set up.
- **The preview doesn't reload by itself.** After you save, FastAPI and ASP.NET Core restart or hot-reload the app and Next.js reloads its page, but the preview tab needs a refresh (**Ctrl+R**). Flutter's web server needs a restart. See [Run and preview](DevDocs/Guides/RUN_AND_PREVIEW.md).
- **In Restricted Mode** (a folder you haven't trusted), Cognify doesn't offer Run or the project's tasks, and Project Cognition reads only manifests and workflows. Trust the folder to use them.
- **No cloud workspaces or deployment.** Projects run on your machine or in a local Dev Container (Docker Desktop). Cloud workspaces and publishing are v1.5 candidates.

## Product

- **English only.** Cognify's own text is in English; translations aren't shipped.
- **The layout is VS Code's.** Cognify has its own themes (Cognify Dark and Light), icons for the activity bar, a start page and beginner defaults ([design](DevDocs/Design/COGNIFY_VISUAL_IDENTITY.md)); the workbench layout, the other icons and the settings are upstream's. There are no Cognify high contrast themes; upstream's are used. The optional Cognify Aurora themes and the start page's backgrounds aren't covered by the automated contrast check.
- **Some dependencies inherited from VS Code have published security advisories** (1 critical, 10 high, counted at the upstream commit certified for `cognify-v0.1.0`; not counted again after the import of Code - OSS 1.152.0). Each is triaged, with where it's used and Cognify's assessment of the exposure, in [`DevDocs/Quality/DEPENDENCY_ADVISORIES.md`](DevDocs/Quality/DEPENDENCY_ADVISORIES.md). They're fixed by taking upstream's updates (decision D7).

## What `cognify-v0.1.0` did differently

If you still run the first release, these apply to it and are fixed in `cognify-v0.2.0`:

- **It looks like VS Code:** upstream's default theme, icons and Welcome page.
- **A new project can open in Restricted Mode**, without **▶ Run**, until you trust the folder from the banner (#119).
- **ASP.NET Core projects need the .NET 10 SDK on this machine;** a newer SDK alone is reported as ready but Run stops. The Dev Container works (#116).
- **The Flutter preview is blank the first time;** refresh it (**Ctrl+R**) after the terminal lists Flutter's key commands (#117).
- **In a Dev Container, Stop leaves the app running;** use **Cognify: Stop Environment** (#118).
- The app reports version 1.146.0.
