# Sprint 8 — Signed-Out and No-Copilot Certification Matrix

**Issue:** [#144](https://github.com/devartblake/cognify_ide/issues/144)  
**Status:** Gate scaffolding; real provider/integration evidence pending.

## Continuous integration (automated)

- `node scripts/cognify/check-native-ai-boundary.mts` checks that when new provider/native UI files land they do not import Copilot/vscode.lm into the direct provider boundary, and required UI/credential commands are contributed.
- Existing `Cognify (dev)` runs extension TypeScript typechecking and unit tests on Linux and Windows, shipped-build activation, fake-provider integration tests and the MVP scenario.
- Existing `Cognify (security)` runs CodeQL and a production dependency audit.

**Static checks are necessary, not sufficient**: bypass through dynamic imports or behavior cannot be ruled out by these checks. CI must grow a real direct-provider signed-out integration fixture when CAI-02/CAI-03 land.

## Manual certification / evidence required before Sprint 8 exit

| Gate | Scenario | Expected evidence | Status |
|---|---|---|---|
| A1 | Fresh installed Windows build with no GitHub Copilot installed, signed out of GitHub | Cognify-native Chat opens independently; no migration-warning dead-end | Unverified |
| A2 | OpenAI key configured in Cognify SecretStorage | Selected model streams, cancel works, no Copilot account | Unverified |
| A3 | Anthropic key configured | Same, including model discovery and 429 handling | Unverified |
| A4 | Gemini key configured | Same, including tool capability detection | Unverified |
| A5 | Ollama running on true loopback | Local inference works; with local-only enabled no cloud requests | Unverified |
| A6 | Ollama endpoint points to LAN/external host | Reject local-only routing; require explicit remote opt-in | Unverified |
| A7 | Invalid/revoked key; quota reached; 5xx; stream interruption | Structured status, safe failure, correct retry policy | Unverified |
| A8 | Sensitive file or secret in context | Cloud provider blocked, no key/error/content leak | Unverified |
| A9 | Keyboard-only and screen reader interaction | Inputs labelled, focus visible, response status accessible; contrast pass | Unverified |
| A10 | Native Chat and Plan vs Edit/Agent modes | No file/terminal side effects without Sprint 9 permissions; Edit/Agent disabled | Unverified |
| A11 | Role workflows after the `@cognify` participant was removed (#127) | Explain, Review, Fix and Guide Me open the Cognify AI panel with the code attached; nothing is sent before Send | Unverified |
| A12 | VS Code upstream quarantine sync candidate | Typecheck, packaged UI and API compatibility; any `src/vs/**` changes reviewed | Unverified |

## Required release evidence

Record tested SHA, OS/version, package artifact name and checksum, installed extensions, authentication state, provider/model identity (not API key), synthetic request, expected/actual result, sanitized screenshot/log and tester signoff. Never commit actual keys or private source to evidence. Do not mark Sprint 8 complete from static checker alone.

## F5–F6 implementation update (2026-12-24)

- Protocol-level direct HTTP integration fixtures for all four providers and a local-only zero-network scenario have been added on the F5–F6 feature branch. Their actual GitHub CI results must be checked before merge.
- A strict evidence manifest validator and seven locally tested negative/positive gate checks were prepared. These assert format and presence, **not authenticity or correctness** of real runtime evidence.
- See [F5–F6 certification execution](SPRINT_8_F5_F6_CERTIFICATION_EXECUTION.md) for the installed-build procedure and manifest schema.
- **All manual A1–A12 gates remain unverified** until actual signed-out/no-Copilot installed-build records are independently reviewed. Do not mark Sprint 8 done merely because automation is green.
