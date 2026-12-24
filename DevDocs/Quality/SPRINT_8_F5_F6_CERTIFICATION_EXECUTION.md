# Sprint 8 F5–F6 — Independent AI Certification Execution

**Status:** In progress; **not certified**. Implementation PR: pending. Applies to a specific release candidate SHA, not the latest successful CI run.

## Automated gate (F5)

`extensions/cognify-ai/src/test/nativeDirectHttpIntegration.test.ts` uses injected fake HTTP transports to exercise *real direct-provider adapters* and the Cognify-owned `DirectAssistantService` with OpenAI, Anthropic, Gemini and Ollama protocol fixtures. It verifies model discovery, streaming, no key in request URLs, no provider switching and zero cloud traffic under local-only conditions. Existing unit/integration tests still cover other errors and the legacy MVP.

The development workflow runs `node --test scripts/cognify/test/check-s8-release-evidence.test.mjs`, checking that the independent release evidence gate refuses unsafe or incomplete certification. **These automated tests do not prove a shipped installed Windows application is Copilot-independent.**

## Mandatory installed-runtime procedure (F6)

1. Select the exact `dev` or release-candidate commit and build an installer using the protected packaging workflow. Record OS version, artifact name, SHA-256 and tester.
2. Create a genuinely fresh IDE profile, remove the GitHub Copilot extension, sign out of GitHub, and list installed extensions. Capture sanitized launch evidence.
3. Perform gates A1–A12 from `SPRINT_8_NO_COPILOT_CERTIFICATION.md`. Never store API keys, source contents, raw prompts, auth tokens or provider error bodies in evidence.
4. For A2–A4, use legitimate **test** provider credentials in SecretStorage; capture configured provider/model and cancel/error behavior. For A5–A6, capture loopback versus remote Ollama network behavior.
5. Demonstrate the trusted/untrusted workspace and local-only privacy properties, accessibility/keyboard operation, Chat/Plan side-effect restrictions, existing `@cognify` migration compatibility and the upstream sync trial.
6. Record separately approved blocked/exceptions as **not passed** until the owner decides a scope change. Do not silently change required gates to optional.
7. Export sanitized evidence to a private secure location, not public GitHub issues or a public repository. Create a `certification.json` file referencing local evidence files; call the strict validator:

```sh
node scripts/cognify/check-s8-release-evidence.mjs /secure/cognify-s8-evidence/certification.json
```

## Evidence manifest shape

This example is deliberately **not** a pass. It must fail validation until all fields and gates are populated with actual results.

```json
{
  "commit": "",
  "os": "",
  "packageArtifact": "",
  "sha256": "",
  "tester": "",
  "timestamp": "",
  "githubSignedIn": null,
  "copilotInstalled": null,
  "gates": [
    {"id":"A1","status":"unverified","note":"","evidence":"logs/A1.txt"},
    {"id":"A2","status":"unverified","note":"","evidence":"logs/A2.txt"},
    {"id":"A3","status":"unverified","note":"","evidence":"logs/A3.txt"},
    {"id":"A4","status":"unverified","note":"","evidence":"logs/A4.txt"},
    {"id":"A5","status":"unverified","note":"","evidence":"logs/A5.txt"},
    {"id":"A6","status":"unverified","note":"","evidence":"logs/A6.txt"},
    {"id":"A7","status":"unverified","note":"","evidence":"logs/A7.txt"},
    {"id":"A8","status":"unverified","note":"","evidence":"logs/A8.txt"},
    {"id":"A9","status":"unverified","note":"","evidence":"logs/A9.txt"},
    {"id":"A10","status":"unverified","note":"","evidence":"logs/A10.txt"},
    {"id":"A11","status":"unverified","note":"","evidence":"logs/A11.txt"},
    {"id":"A12","status":"unverified","note":"","evidence":"logs/A12.txt"}
  ]
}
```

`check-s8-release-evidence.mjs` validates explicit signed-out/no-Copilot state, an exact A1–A12 set, evidence file existence under the declared folder, non-empty notes, commit/artifact checksums and likely secret patterns. It cannot independently authenticate the content of evidence files or prove that a screenshot or network capture is genuine. Human review and owner sign-off are mandatory.

## Exit criteria

- Linux/Windows CI and security checks green for the actual candidate.
- Real signed-out installed build Chat/Plan requests have independent direct provider and local-only evidence.
- All A1–A12 gates recorded and reviewed, or new scope formally approved via a separate architectural decision.
- Release candidate has correct artifact hash, rollback notes and owner approval.
- Sprint checklist and certification matrix updated **only after** evidence is reviewed.
