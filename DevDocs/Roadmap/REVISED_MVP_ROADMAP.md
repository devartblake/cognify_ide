# Cognify IDE Revised MVP Roadmap

## Goal

Deliver a credible Cognify IDE MVP by leveraging the current VS Code OSS platform and concentrating engineering effort on Cognify-specific differentiation rather than rebuilding upstream capabilities.

## Planning Model

Target execution window: **7 weeks**, with a **2-week management reserve** for a solo developer using AI assistance.

Planning range: **7–9 weeks** after Sprint 0.5 stabilization.

## Release Sequence

### Sprint 0.5 — Repository Stabilization (2–3 focused days)

- Reconcile Cognify-specific Sprint 0 changes after upstream sync.
- Establish upstream/downstream synchronization policy.
- Confirm Windows build/test/security baseline.
- Recover/retire prior PR, CODEOWNERS, Dependabot, AI-review, and documentation customizations.

### Sprint 1 — Product Identity + AI Foundation (1 week)

- Rebrand product/runtime identity to Cognify IDE.
- Establish safe, isolated customization points.
- Define provider-neutral AI contract.
- Prototype Cognify role-based agent behavior on current VS Code agent host.
- Define Project Cognition MVP schema.

### Sprint 2 — Cognify AI Provider Architecture (1.5 weeks)

✅ **Closed 2026-11-04.** The review and carry-overs are in [`SPRINT_2_AI_PROVIDER_ARCHITECTURE.md`](../Sprints/SPRINT_2_AI_PROVIDER_ARCHITECTURE.md#sprint-review-2026-11-04). S2-01, S2-04 and the rebranding items R-01 to R-06 move to Sprint 3.


- Implement provider adapter abstraction.
- Add basic routing for GPT, Gemini, and Copilot.
- Normalize availability/quota/errors.
- Add audit metadata for provider, role, and task handoff.
- Preserve user override for preferred provider where practical.

### Sprint 3 — Agent Orchestration + Project Cognition MVP (1.5 weeks)

✅ **Closed 2026-11-05** (promoted to `main` in #60). S3-01 and S3-02 carry over to Sprint 4. Plan and progress: [`SPRINT_3_AGENT_ORCHESTRATION_AND_PROJECT_COGNITION.md`](../Sprints/SPRINT_3_AGENT_ORCHESTRATION_AND_PROJECT_COGNITION.md). Also carries the Sprint 2 hands-on checks (S2-01, S2-04) and the rebranding items R-01 to R-06 ([`REBRANDING_PLAN.md`](../Governance/REBRANDING_PLAN.md)).

- ✅ Implement Planner/Coder/Reviewer/Tester role flow for a limited scenario (S3-05, S3-06).
- ✅ Build lightweight project semantic summary/index (S3-07, S3-09).
- ✅ Add refresh/invalidation behavior (S3-08).
- ✅ Validate repository-aware questions (S3-10). The live Git fact needs the owner's signed-in check (S3-02).
- Rebranding: R-01 to R-06 done.

### Sprint 4 — Project Launcher + Environments (1 week)

✅ **Closed 2026-11-05** at the #71 promotion (decisions D1–D5 approved; the fourth template is Flutter, web target only). Plan and progress: [`SPRINT_4_PROJECT_LAUNCHER_AND_ENVIRONMENTS.md`](../Sprints/SPRINT_4_PROJECT_LAUNCHER_AND_ENVIRONMENTS.md). It is built in `extensions/cognify-ai`, and runs managed local environments through upstream's bundled, MIT-licensed `@devcontainers/cli`. Microsoft's proprietary Dev Containers extension isn't used.

- Add guided project creation UX.
- Support a small template set: Next.js, FastAPI, ASP.NET Core, Flutter or another approved fourth template.
- Detect host runtimes.
- Add Managed Local execution using Dev Container presets.
- Provide guided remediation when required runtime tooling is missing.

### Sprint 5 — Run/Preview + Onboarding (1 week)

✅ **Closed 2026-11-05** (decisions D1–D7 approved; S5-01 and S5-02 carried into Sprint 6 as S6-01 and S6-02). Plan: [`SPRINT_5_RUN_PREVIEW_AND_ONBOARDING.md`](../Sprints/SPRINT_5_RUN_PREVIEW_AND_ONBOARDING.md). Run starts the project's `cognify: run` task and opens the app in upstream's integrated browser; Explain, Guide Me and Fix It are `@cognify` commands with editor entry points; first launch opens the Cognify walkthrough.

- Add Cognify Run/Preview workflow for supported template classes.
- Add basic beginner interaction modes: Explain / Guide Me / Fix It.
- Add first-run onboarding and project-context initialization.
- Keep persistent cloud hosting out of MVP.

### Sprint 6 — MVP Certification (1 week)

✅ **Closed 2026-12-21: go.** [`cognify-v0.1.0`](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.1.0) was published as a pre-release from `main` at `24f9f91`. Started 2026-11-05 (decisions D1–D8 approved). The CI-built Windows package installs, and the owner's Windows checks (S6-01) and signed-in session (S6-02) passed on 2026-11-07 and 2026-11-08. The [certification report](../Quality/MVP_CERTIFICATION.md) is drafted. As of 2026-12-21, C1 passed, the release candidate (`main` at `24f9f91`, #114) is packaged with checksums and installed over the previous build, and the S6-09 checks were run on it. The owner made the signed-in check on it and decided go the same day; the findings are carried as fixes (#116 to #119). Plan: [`SPRINT_6_MVP_CERTIFICATION.md`](../Sprints/SPRINT_6_MVP_CERTIFICATION.md). The owner installs a Windows package built by a new CI workflow; the evidence for each MVP capability goes into one certification report; on go, `cognify-v0.1.0` is tagged and published as a pre-release.

- Windows packaging/development-distribution validation.
- Build, smoke, targeted unit, and security gates.
- AI routing failure scenarios.
- Runtime-detection failure scenarios.
- Documentation/status reconciliation.
- MVP go/no-go review.

## Post-MVP Backlog (v1.5 candidates)

These items are proposed but outside the MVP, under the schedule control rule below. They can be scheduled after Sprint 6, or earlier as an optional spike if capacity allows.

| Item | Summary | Design | Before it can start |
|---|---|---|---|
| **Cognify visual identity** | Cognify's own look and feel instead of upstream's: a design system, Cognify Dark and Light themes, a product icon theme, default layout, a Cognify start page, and a few owner-approved workbench changes. Built in layers so upstream imports stay cheap. **Released (Sprint 7):** [`cognify-v0.2.0`](https://github.com/devartblake/cognify_ide/releases/tag/cognify-v0.2.0), published 2026-12-23. The owner's sign-off on the installed look is still open. | [`SPRINT_7_VISUAL_IDENTITY.md`](../Sprints/SPRINT_7_VISUAL_IDENTITY.md) | The MVP release; the owner's brand inputs (S7-01). |
| **Signed builds and automatic updates** | Windows signing, an update server for the built-in update service (Windows installs updates itself), `.deb`/`.rpm` packages with a signed apt/dnf repository for Linux, and release mode for the package workflow. Designed but not built; not in `cognify-v0.2.0`. | [`COGNIFY_UPDATES_AND_SIGNING_DESIGN.md`](../Architecture/COGNIFY_UPDATES_AND_SIGNING_DESIGN.md) | The MVP release; the owner's decisions U-D1 to U-D6 (signing route, server host, domain). |
| **Cognify version number** | The app reports upstream's version (1.146.0 in `cognify-v0.1.0`, 1.152.0 in `cognify-v0.2.0`) in **Help > About**, Settings > Apps and the installer's name, while releases are numbered `cognify-v0.1.0` and up. Show Cognify's version alongside the upstream one, together with signed builds and automatic updates. Found in S6-10. | To be written | Signing and update decisions (Sprint 6 D2). |
| **Cognify Knowledge** | Notes that compete with Obsidian and go past it: Obsidian-compatible markdown in the repository, links to code symbols, an AI-maintained wiki (ingest, ask, lint), notes checked against the project, and learned rules for the role agents. Phases K0 (spike) to K4. | [`COGNIFY_KNOWLEDGE_DESIGN.md`](../Architecture/COGNIFY_KNOWLEDGE_DESIGN.md) | Sprint 7: the K0 spike starts after it (owner's decision K-D1, 2026-11-08). K-D2 to K-D7 are decided by the end of the spike. |
| **Cognify pet** | Cognify's own chat companion, replacing upstream's VS Code pet (Blobby), which R-05 turned off. It is rendered with three.js (3D models) or Rive/PixiJS (2D art). Upstream's pet service and placement are reused, and only the widget is replaced, through the one factory line. **Spike:** 2–3 days. **v1:** about one sprint. | [`COGNIFY_PET_DESIGN.md`](../Architecture/COGNIFY_PET_DESIGN.md) | The owner supplies the avatar files and format, a name, and answers to the note's open questions. |

## MVP Capability Matrix

| Capability | MVP | v1.5 | v2+ |
|---|---:|---:|---:|
| Cognify product identity | Yes | Improve | Improve |
| VS Code editor/LSP/DAP/terminal/SCM | Inherit | Inherit | Inherit |
| GPT/Gemini/Copilot provider integration | Yes | Expand | Expand |
| Cognify provider router | Basic | Cost/privacy/latency-aware | Policy/enterprise aware |
| Cognify role agents | Core roles | Expanded | Multi-agent automation |
| Project Cognition | Basic semantic model | Deeper graph/history | Organization-level cognition |
| Local execution | Yes | Yes | Yes |
| Dev Container managed-local mode | Yes | Yes | Yes |
| Cloud workspace | No | Yes | Scale |
| Run/Preview | Yes | Yes | Yes |
| Persistent publish/deployment | No | Yes | Expand providers |
| Learn mode | Basic | Expand | Education/team variants |
| Real-time collaboration | No | Experimental | Yes |
| Shared terminal/debug | No | No/experimental | Yes |
| Community marketplace | No | No | Later |
| Cognify pet (chat companion) | No (optional spike) | Yes | Role-aware poses, accessories |

## Key Product Differentiators

1. **Hybrid execution** rather than cloud-only or local-only development.
2. **Provider-neutral intelligence** rather than dependency on one AI vendor.
3. **Project Cognition** rather than simple file retrieval.
4. **Role-aware agent orchestration** rather than undifferentiated chat.
5. **Professional + beginner modes** without turning the IDE into a simplified learning sandbox.

## Schedule Control Rule

New features do not enter the MVP unless they either:

- directly validate the Cognify product thesis; or
- remove a blocker to building, running, testing, or demonstrating the MVP.

All other features are deferred to v1.5+.
