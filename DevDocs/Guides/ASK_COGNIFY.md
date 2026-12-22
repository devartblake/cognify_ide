# Ask Cognify

Cognify's chat roles help while you work. They are for beginners and everyone else: use as much or as little as you like. They need a GitHub Copilot sign-in (see **Cognify: Check AI Setup**).

Each answer ends with a footer: the role that answered (Tutor, Coder, Reviewer), the model and its provider, the size of what was sent, and **Why this provider?**, which shows why that model was chosen and what was tried first. A footer may also suggest the next role, for example the Reviewer after a fix.

## Explain

Ask what code or an error means.

- Right-click in the editor and choose **Explain with Cognify**: it explains the selection, the current line, or the error under the cursor.
- Or ask in Chat: `@cognify /explain what is a closure?`, with code selected or attached with `#`.

## Guide Me

Get small, numbered steps toward something you want to do.

- `@cognify /guide add a page that lists users`, or **Cognify: Guide Me...** from the Command Palette.
- Cognify uses what it knows about your project, such as how it runs and tests, and says where to click and what to type.
- It shows commands for you to run. It never runs them itself.
- If your goal isn't clear, it asks one question first.

## Fix It

Have an error explained and a fix proposed.

- On an error in the editor, open the light bulb (or press `Ctrl+.`, `Cmd+.` on macOS) and choose **Fix with Cognify**. Cognify attaches the code around the error.
- When a project command such as `test` fails, Cognify offers **Fix with Cognify**. Paste the error from the terminal into the message it starts.
- Or ask in Chat: `@cognify /fix` followed by the problem. Type `@cognify` first: a bare `/fix` goes to GitHub Copilot's own `/fix`, which changes the file directly.

Cognify explains the error in a sentence or two, then proposes the smallest change as a code block. **You decide:** apply it with Chat's **Apply** button, or not. Cognify never changes your files or runs commands by itself.

## Review

Have code checked for bugs, security problems and missing edge cases: select code or attach a file with `#`, then `@cognify /review`, optionally with what to focus on (`@cognify /review focus on error handling`).

## Cognify agents

The same roles are in Chat's agent picker: **Cognify Tutor**, **Cognify Coder**, **Cognify Reviewer**, **Cognify Planner** and **Cognify Tester**. Pick one and ask in plain words, without `@cognify`.

- An agent keeps its role for the whole chat and can read your project. The Tutor, Reviewer and Planner only read. The Coder and Tester can change files and run commands, and Chat asks you before each one.
- Each agent has a button that hands the chat to the next role, for example **Make the Change** from the Tutor to the Coder.
- Use an agent when `@cognify` isn't offered: new chats can start in the **Copilot** harness, where typing `@` doesn't list it. (Typing `@cognify /explain …` in full still works; the request moves to a **Local** chat.)
- An agent's answer has no footer. Run **Cognify: Why This Provider?** from the Command Palette to see how its last request was routed.
- In a Copilot chat, also choose the agent's model (`Cognify · Tutor` and so on) in the model picker; in a Local chat the agent selects it.

## Privacy

Every request goes through Cognify's router, which follows your privacy settings (`cognify.privacy.localOnly`, `cognify.privacy.confidentialWorkspace`) and records which model answered and why: run **Cognify: Show AI Routing Log** to see it. Guide Me and Fix It include what Cognify knows about the project's build, run and test commands, never your files' contents unless you attach or select them.
