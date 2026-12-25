# Cognify AI — Native Chat and Plan (Sprint 8 F4)

**Status:** Preview; Sprint 8 certification is not yet complete. 
**Scope:** Copilot-independent read-only Chat and Plan. Edit and Agent are disabled until the separate permissions and runtime certification gates pass.

## First use
1. Launch **Cognify IDE**, open the Start Page and choose **Ask Cognify**, or run **Cognify: Open Cognify AI** from the Command Palette.
2. Select **Chat** (questions) or **Plan** (read-only guidance), or one of Cognify's roles: **Explain**, **Guide Me**, **Fix** (proposes a change; you apply it) or **Review**. For a role, paste the code or the error you mean into the prompt.
3. Enter your own text and use **Send** or **Ctrl+Enter** (Cmd+Enter on macOS).
4. When prompted, choose a provider (**OpenAI, Anthropic, Gemini, Ollama**) and a model. Current provider and model are shown above the prompt.
5. For a cloud provider, choose **Configure Provider** to store its API key through VS Code SecretStorage; keys are not saved in the project.
6. **Change Model** clears the selection; the next request asks for a new provider and model. **Cancel** stops an in-progress response.

Only the text explicitly entered in the prompt is sent. The native panel does **not** automatically attach source files, editor selections, previous messages, workspace secrets or diagnostic results.

## Privacy and fallback
- `cognify.privacy.localOnly` and `cognify.privacy.confidentialWorkspace` require local inference; no cloud fallback is enabled.
- Ollama must use a genuinely local loopback endpoint; remote inference cannot implicitly count as local.
- A failed provider request is reported with sanitized status and does not silently re-route to a different provider or GitHub Copilot.
- No tool calls, workspace writes or terminal commands are executed by Chat or Plan.

## Legacy compatibility and migration
The existing `@cognify` commands and role prompts are **retained** during Sprint 8. They may still use the legacy VS Code LM pathway and can require a separately installed provider or signed-in account. This is a *different route* from the native Cognify AI panel.

Use the native assistant for independent Chat/Plan. Continue using the established legacy commands only where their existing role workflow is required. Do not remove or globally suppress upstream migration notices before equivalence is demonstrated.

## Known limitations
- Native Chat/Plan is a request-oriented preview, not a durable multi-turn transcript.
- Model capability negotiation, token budgeting, history, role-specific planning parity, provider live integration testing and installed-build accessibility certification remain outstanding.
- Edit and Agent are intentionally unavailable. The Sprint 9 broker foundation is not yet a release-certified write-capable assistant.
- The A1–A12 certification record is the source of truth for sprint exit.

## Manual QA
- Native panel launches without Copilot installed or GitHub sign-in.
- Keyboard focus traverses mode, prompt, Send, Cancel, Configure Provider and Change Model.
- Screen-reader status announces selection/streaming states; contrast and focus remain usable with light/dark themes.
- Provider key is never echoed, selection changes do not leak prior prompts, cancellation works.
- Existing `@cognify` commands remain callable while native parity is in progress.
