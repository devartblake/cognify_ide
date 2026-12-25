# Cognify AI — Native Chat and Plan (Sprint 8 F4)

**Status:** Preview; Sprint 8 certification is not yet complete. 
**Scope:** Copilot-independent read-only Chat and Plan, and Cognify's four roles. Edit and Agent are disabled until the separate permissions and runtime certification gates pass.

## First use
1. Launch **Cognify IDE**, open the Start Page and choose **Ask Cognify**, or run **Cognify: Open Cognify AI** from the Command Palette.
2. Select **Chat** (questions) or **Plan** (read-only guidance), or one of Cognify's roles: **Explain**, **Guide Me**, **Fix** (proposes a change; you apply it) or **Review**. For a role, paste the code or the error you mean into the prompt, or start from the editor: **Explain with Cognify**, **Review with Cognify** and **Fix with Cognify** open the panel with the request filled in and the code attached (see [Ask Cognify](ASK_COGNIFY.md)).
3. Enter your own text and use **Send** or **Ctrl+Enter** (Cmd+Enter on macOS).
4. When prompted, choose a provider (**OpenAI, Anthropic, Gemini, Ollama**) and a model. Current provider and model are shown above the prompt.
5. For a cloud provider, choose **Configure Provider** to store its API key through VS Code SecretStorage; keys are not saved in the project.
6. **Change Model** clears the selection; the next request asks for a new provider and model. **Cancel** stops an in-progress response.

What is sent: the text in the prompt, the code the panel shows as attached (an editor command attaches it; **Remove Attachment** takes it out) and, for Guide Me and Fix, how the project is run and tested (clear the check box under the prompt to leave it out). The panel sends nothing else: no other files, no previous messages, no workspace secrets.

## Privacy and fallback
- `cognify.privacy.localOnly` and `cognify.privacy.confidentialWorkspace` require local inference; no cloud fallback is enabled.
- Ollama must use a genuinely local loopback endpoint; remote inference cannot implicitly count as local.
- A failed provider request is reported with sanitized status and does not silently re-route to a different provider or GitHub Copilot.
- No tool calls, workspace writes or terminal commands are executed by Chat, Plan or a role.
- A request that contains a credential, or code attached from a sensitive file such as `.env`, is not sent to a cloud provider; the panel says so and names the reason.

## Migration from `@cognify`
The `@cognify` chat participant is removed (#127). Its four commands are the panel's role modes, with the same role instructions, and the editor commands open the panel. The upstream edit that hid the migration notice for `@cognify` is removed with it: the notice has nothing of Cognify's to report.

What a role command no longer does: it isn't routed by task through Cognify's router, so it has no fallback, no record in the AI routing log and no **Why this provider?**. Those stay with the Cognify agents in Chat, which need a GitHub Copilot sign-in.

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
- **Explain with Cognify**, **Review with Cognify**, **Fix with Cognify** and **Guide Me** open the panel with the right mode, and the attached code is shown and can be removed.
