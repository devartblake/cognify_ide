# CI and Security Baseline

## Purpose

Define the minimum continuous-integration and security posture required before Sprint 1 feature work begins.

## Principles

1. Reuse upstream VS Code OSS validation where practical.
2. Avoid duplicating expensive checks without a Cognify-specific reason.
3. Keep Cognify-specific checks isolated and clearly named.
4. Treat workflow dependencies as supply-chain dependencies.
5. Never expose provider/API secrets to untrusted pull requests.

## Existing Upstream CI Surface

The repository currently carries upstream workflows for Linux, Windows, macOS, CLI, Monaco, node-modules, telemetry, and other current VS Code validation. Cognify should preserve these unless a documented cost or compatibility decision replaces a check.

These upstream workflows only trigger for `main` / `release/*` and most run on Microsoft's self-hosted 1ES runner pools, so they do **not** validate pull requests into `dev`.

## Cognify (dev) Workflow

`.github/workflows/cognify-dev.yml` is the Cognify-owned gate for the `dev` integration branch. It runs on GitHub-hosted `ubuntu-latest` for pull requests into `dev`, pushes to `dev`, and manual dispatch. The required check is named **Typecheck, Unit Tests & Baseline**.

`.github/workflows/cognify-upstream-mirror.yml` runs weekly, on Mondays, and on demand.
- **Mirror:** it fast-forwards the read-only mirror branch `vendor/vscode-main` to microsoft/vscode `main`. That push needs the `COGNIFY_UPSTREAM_SYNC_TOKEN` secret, because the default token can't push workflow-file changes.
- **Dry run:** it trial-merges the mirror into `dev` and writes the conflicts to the job summary. It never pushes to `dev` or `main`.

`Cognify (package)` (S6-03, manual dispatch) builds the installable packages from the branch it is run on, normally `main`: the Windows x64 per-user setup and a zip (`gulp vscode-win32-x64-min`, `vscode-win32-x64-inno-updater`, `vscode-win32-x64-user-setup`), and a Linux x64 tar.gz (`gulp vscode-linux-x64-min`). They are unsigned (D2) and kept as workflow artifacts for 30 days. Both jobs run `node scripts/cognify/check-package.mts` on the build (S6-04): the product identity, the NLS overrides, cognify-ai's bundle, agents and unchanged template files, the Dev Container CLI outside the ASAR, and no path under `resources/app` longer than 150 characters (Windows' MAX_PATH; S6-01); on Linux, `--launch` also starts the packaged app, runs the shipped-build smoke test against its built-in cognify-ai, and activates the packaged Copilot extension (loaded as the development extension, since a fresh profile keeps the built-in one disabled until chat setup).

`Cognify (dev)` also runs for pull requests into, and pushes to, `main`. Those come from promotions from `dev`; see `UPSTREAM_SYNC_AND_CUSTOMIZATION_POLICY.md`, "Branch Model".

| Step | Command |
|---|---|
| Type check | `pnpm run typecheck-client` |
| Unit tests | `pnpm run transpile-client` then `pnpm run test-node` |
| Cognify AI tests | `extensions/cognify-ai`: `pnpm run typecheck-test && pnpm test` (unit), then `xvfb-run -a pnpm run test-integration` (Electron + fake vendors; uses `.github/actions/setup-electron`). With `COGNIFY_TEST_DOCKER=1` (set in CI) it also runs `devcontainer up`/`exec` on a `python:3.12-slim` preset through the bundled Dev Container CLI (S4-03); locally that test is opt-in. With `COGNIFY_TEST_MVP=1` (also set in CI, with a Python virtual environment first on `PATH`) it runs the MVP scenario end to end (S6-06, `mvp.test.ts`): New Project (FastAPI, host), the template's `pip install` and `pytest` as `cognify` tasks, Run and the preview with uvicorn answering, `/guide` and `/fix` given the project's run and test commands, and Stop. |
| Cognify AI shipped build (S6-16) | `xvfb-run -a pnpm -C extensions/cognify-ai run test-shipped-build`: builds cognify-ai with the dev build's gulp task (`compile-extension:cognify-ai`, to `out/`) and with the product's packaging (`build/cognify/packageExtension.ts`: esbuild to `dist/`, vsce's file list, minified JSON), then activates each in Electron (`src/test-smoke`). Checks that the extension activates, that every contributed command is registered, that the output has no `package.json` (B1), and that the template files are shipped unchanged. |
| Cognify AI on Windows (S6-16) | A `windows-latest` job installs with `pnpm install --frozen-lockfile --filter cognify-ai --ignore-scripts` and runs `typecheck-test` and the unit tests, catching Windows-only defects such as B2 and B3. |
| Upstream baseline | `node scripts/cognify/check-upstream-baseline.mts` |
| "VS Code" strings (R-01) | `node scripts/cognify/vscode-strings.mts`: fails on a new user-visible "VS Code" string not in `DevDocs/Governance/vs-code-string-inventory.csv`. Review the string, then update the inventory with `--write`. |
| NLS rebrand table (R-02, R-05) | `node scripts/cognify/nls-rebrand.mts`. Fails if a rename- or reword-class inventory message has no override, an override is stale or changes its placeholders, a rename override still says "VS Code", or a reword override is still the upstream text. |
| NLS rebrand build tests (R-02, R-06) | `node --test 'build/cognify/test/*.test.ts'`: the override layer, including a real table entry through the esbuild pipeline's `finalizeNLS`, and a real source file through the dev transpiler, with and without `COGNIFY_DEV_REBRAND=1`. |

Workflow rules:

- Reuse upstream install steps and the `restore-node-modules` / `save-node-modules` cache actions (cache key prefix `cognify-node_modules-dev`).
- Pin every `uses:` to the same full commit SHA as the upstream workflows; do not add third-party actions without the review in [AI PR Review Policy](#ai-pr-review-policy).
- `permissions: contents: read` and only the default `GITHUB_TOKEN`; no provider/AI secrets.
- Keep the file Cognify-namespaced (`cognify-*.yml`) so upstream syncs never conflict with it.

Coverage is intentionally narrower than upstream (no hygiene/eslint/layer checks, Electron/integration/smoke tests, or Windows/macOS matrix). Expand it once run duration and cost are measured.

## File Headers

Every source file carries a block copyright header, enforced by ESLint (`header/header` in `eslint.config.js`):

- **Upstream files** keep the Microsoft header unchanged.
- **Cognify-authored files** (`extensions/cognify-ai/**`, `scripts/cognify/**`, and future Cognify modules) use:

```
/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Cognify IDE contributors. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
```

The rule's copyright line is a regex that accepts exactly these two holders. Any other header still fails. Autofix inserts the upstream (Microsoft) line, so new Cognify files must be given the Cognify line by hand.

Cognify Node scripts are TypeScript ES modules (`.mts`, run directly with `node`), not `.js`/`.mjs`. That keeps them within the repository's "no new JavaScript files" rule.

The `Cognify (dev)` workflow lints Cognify-owned paths (`pnpm run oxlint extensions/cognify-ai scripts/cognify build/cognify`; since the 2026-12-21 import upstream lints with oxlint, which runs the rules of `eslint.config.js`). The full upstream `eslint`/`hygiene` runs are not part of `dev` CI.

## Known Environment Discrepancies

Recorded during Sprint 0.5 validation (PR #10, 2026-11-03):

- **Proxy-sensitive tests.** 11 `CopilotAgent` proxy-resolution tests in `src/vs/platform/agentHost/test/node/copilotAgent.test.ts` fail when `HTTPS_PROXY` / `https_proxy` is set and pass when it is unset. Developers behind a corporate proxy should run `pnpm run test-node` with the proxy variables unset (or accept these as known upstream test-isolation failures).
- **Memory headroom.** `pnpm run watch` runs all watch tasks in parallel; the emitting tsgo pass alone peaks around 7.5 GB RSS and was OOM-killed in a 15 GB container. Prefer ≥16 GB of free RAM, or run `pnpm run watch-client` and `pnpm run watch-extensions` separately.
- **Linux build prerequisites.** Native modules need `build-essential pkg-config libx11-dev libx11-xcb-dev libxkbfile-dev libkrb5-dev libsecret-1-dev`.
- **Restricted networks.** `pnpm install` downloads Electron node-gyp headers from `electronjs.org` and ripgrep prebuilts via `api.github.com`. Where these hosts are blocked, installation needs the workarounds recorded in PR #10; validate on an unrestricted network before treating the install gate as green.

## Sprint 0.5 Required Local Gates

Run the smallest practical validation set needed to prove the baseline is usable:

```powershell
pnpm install
pnpm run watch
pnpm run typecheck-client
pnpm run test-node
```

Where a command is prohibitively expensive or an upstream transient defect blocks completion, record the exact failure and classify it as blocking or accepted residual risk.

For focused changes, prefer the narrowest upstream-supported test command that exercises the modified area.

## Launch Smoke Gates

- Desktop development launcher starts successfully.
- Web development launcher starts when web scope is affected.
- No startup crash occurs because of native dependency or product configuration changes.

## Pull Request Gates

At minimum, Cognify PRs should require:

- clean merge base against `dev`;
- relevant compile/typecheck;
- focused tests for modified behavior;
- workflow/security review when `.github/workflows/**`, actions, dependencies, or secrets usage changes;
- updated `DevDocs` when architecture/process/setup changes.

Full upstream matrix execution on every Cognify PR may be optimized later after CI duration/cost is measured.

## Dependabot Policy

The current upstream `.github/dependabot.yml` is retained for Sprint 0.5.

Current intent:

- GitHub Actions dependency updates: weekly.
- Dev Container dependency updates: weekly.
- Upstream-maintained markdown editor package update path: retained.

Root VS Code dependencies should normally be updated through upstream synchronization, not broad independent downstream Dependabot version PRs, because independently advancing the root dependency graph can increase fork divergence.

Dependabot security alerts and security updates should be enabled in repository settings when available. Those settings complement, rather than replace, `dependabot.yml` version-update configuration.

## AI PR Review Policy

The previous external AI review workflow is not restored during Sprint 0.5.

Reason:

- third-party Actions execute inside repository CI;
- an Action that receives an OpenAI or other provider secret becomes part of the credential trust boundary;
- tags such as `@v2` or `latest` are mutable unless pinned to a reviewed commit SHA;
- pull-request event handling must avoid exposing secrets to untrusted forked PR code.

Before reintroducing an automated AI reviewer:

- [ ] verify repository/action provenance;
- [ ] review `action.yml` and runtime dependencies;
- [ ] pin `uses:` to a full commit SHA;
- [ ] grant minimum GitHub permissions;
- [ ] ensure secrets are unavailable to untrusted fork PR execution;
- [ ] test comment-only behavior on a controlled PR;
- [ ] document provider cost/quota behavior.

Until then, GPT, Gemini, and Copilot may be used interactively for review, with the developer accountable for final approval.

## CodeQL / Static Analysis

The current upstream tree includes CodeQL configuration/workflow support. Cognify should prefer retaining upstream CodeQL coverage where it executes successfully rather than layering an additional duplicate scanner.

If future Cognify-owned backend/cloud services are added outside the core VS Code tree, evaluate service-specific scanning separately (CodeQL, language-native analyzers, container scanning, and secret scanning as appropriate).

## Secret Management

- Never commit AI provider keys or tokens.
- GitHub Actions secrets must only be referenced by workflows whose trust boundary has been reviewed.
- Prefer environment-variable names in documentation and `.env.example`; never put real values in examples.
- Rotate any credential that is accidentally printed in logs or committed.

## Native Dependency Security

Native Node modules increase build and supply-chain risk. For updates affecting `@vscode/native-watchdog`, Electron-native modules, or node-gyp toolchains:

- use upstream-pinned versions where practical;
- verify source/package provenance;
- rebuild in a known toolchain;
- record compiler/toolchain changes in the PR.

## Sprint 0.5 Exit Criteria

- [ ] Build/install succeeds on the primary Windows workstation.
- [ ] `pnpm run watch` is green/stable.
- [ ] selected typecheck/test gates are run or residual failures documented.
- [ ] Cognify PR governance template is present.
- [ ] Cognify CODEOWNERS is present.
- [ ] Dependabot configuration is intentionally preserved/reconciled.
- [ ] no unreviewed third-party workflow receives AI provider secrets.
- [ ] Native Watchdog build requirements are documented.
