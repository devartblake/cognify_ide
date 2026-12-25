# Ask Cognify

Cognify's roles help while you work. They are for beginners and everyone else: use as much or as little as you like.

They open the **Cognify AI** panel, which needs no GitHub Copilot sign-in. Your first request asks for a provider (OpenAI, Anthropic, Google Gemini or a local Ollama) and a model; **Configure Provider** stores a provider's key. See [Cognify AI](COGNIFY_NATIVE_AI_GUIDE.md).

A command from the editor fills in the request and attaches the code it is about. The panel shows the attached code, and you can remove it. Nothing is sent until you press **Send**.

## Explain

Ask what code or an error means.

- Right-click in the editor and choose **Explain with Cognify**: it attaches the selection, the current line, or the code around the error under the cursor.
- Or choose **Explain** in the panel and type a question, for example "what is a closure?".

## Guide Me

Get small, numbered steps toward something you want to do.

- Run **Cognify: Guide Me...** from the Command Palette, or choose **Guide Me** in the panel, and type what you want to do, for example "add a page that lists users".
- Cognify adds what it knows about your project, such as how it runs and tests, and says where to click and what to type. Clear the check box under the prompt to leave that out.
- It shows commands for you to run. It never runs them itself.
- If your goal isn't clear, it asks one question first.

## Fix It

Have an error explained and a fix proposed.

- On an error in the editor, open the light bulb (or press `Ctrl+.`, `Cmd+.` on macOS) and choose **Fix with Cognify**. Cognify attaches the code around the error.
- When a project command such as `test` fails, Cognify offers **Fix with Cognify**. Paste the error from the terminal after the line it starts.
- Or choose **Fix** in the panel and describe the problem.

Cognify explains the error in a sentence or two, then proposes the smallest change as a code block. **You decide:** copy it into your file, or not. Cognify never changes your files or runs commands by itself.

## Review

Have code checked for bugs, security problems and missing edge cases: right-click in the editor and choose **Review with Cognify**. It attaches the selection, or the whole file when nothing is selected. Add what to focus on to the prompt, for example "focus on error handling". Or choose **Review** in the panel and paste the code.

## Cognify agents

The same roles are in Chat's agent picker: **Cognify Tutor**, **Cognify Coder**, **Cognify Reviewer**, **Cognify Planner** and **Cognify Tester**. Pick one and ask in plain words. The agents run in Chat, which needs a GitHub Copilot sign-in (see **Cognify: Check AI Setup**).

- An agent keeps its role for the whole chat and can read your project. The Tutor, Reviewer and Planner only read. The Coder and Tester can change files and run commands, and Chat asks you before each one.
- Each agent has a button that hands the chat to the next role, for example **Make the Change** from the Tutor to the Coder.
- An agent's request goes through Cognify's router, which picks a model for the role's task. Run **Cognify: Why This Provider?** from the Command Palette to see how its last request was routed, and **Cognify: Show AI Routing Log** for the record.
- In a Copilot chat, also choose the agent's model (`Cognify · Tutor` and so on) in the model picker; in a Local chat the agent selects it.

`@cognify` in Chat is gone: the role commands above replace `@cognify /explain`, `/guide`, `/fix` and `/review`.

## Privacy

- The panel sends what you type, the code shown as attached and, for Guide Me and Fix, the project's build, run and test commands. It sends nothing else from your files.
- It sends to the provider and model you chose, and to no other.
- `cognify.privacy.localOnly` and `cognify.privacy.confidentialWorkspace` allow only a local model.
- A request that contains a credential, or code attached from a sensitive file such as `.env`, is not sent to a cloud provider. The panel says so and names the reason.
