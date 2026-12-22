# Cognify Brand and UI Guide

A short guide for anyone who adds or changes something a user sees in Cognify IDE. The decisions behind it, the full token table and the reference screenshots are in [`COGNIFY_VISUAL_IDENTITY.md`](COGNIFY_VISUAL_IDENTITY.md). The plan for backgrounds is in [`Cognify_Appearance_Implementation_Plan.md`](Cognify_Appearance_Implementation_Plan.md).

## 1. The look in five rules

1. **Calm first.** Surfaces are quiet navy or near-white. The code is the brightest thing on screen.
2. **One accent: cyan.** Buttons, links, focus and selection use the logo's cyan.
3. **Violet means Cognify's AI.** Use it only on AI surfaces: the chat, agents, and the role badge under a `@cognify` answer.
4. **No glow in the workbench.** Gradients belong to the start page's header and background and to marketing, not to editors, lists or panels.
5. **Readable before pretty.** Text reaches 4.5:1 contrast. Focus outlines reach 3:1. High contrast themes must keep working.

## 2. Brand

| | |
|---|---|
| Logo | `resources/cognify/brand/` (icon, wordmark, banner). Provenance and generation: `PROVENANCE.md` there. |
| Navy | `#021959` |
| Cyan | `#00C4FA` |
| Violet | `#7101FC` |
| Fonts | The system UI font and the platform's editor font. A bundled font must be OFL- or MIT-licensed, and needs the owner's decision. |

The logo's colours are too bright or too dark to use directly for text and fills. Use the theme's colours, which are derived from them and checked for contrast.

## 3. Where the look lives

| What | Where | How to change it |
|---|---|---|
| Cognify Dark and Cognify Light | `extensions/theme-cognify/themes/cognify-*.json` | Don't edit the files. Change the palette in `scripts/cognify/cognify-themes.mts`, then run it with `--write`. |
| Cognify Aurora Dark and Light (optional themes) | `extensions/theme-cognify/themes/aurora-*.json` | Edited by hand. Not covered by the contrast check. |
| Product icons | `extensions/theme-cognify/icons/` | Change the drawing in `generate_icons.py` and run it (needs fontTools). |
| Default theme and icon theme | `configurationDefaults` in `extensions/theme-cognify/package.json` | Edit the manifest. |
| Beginner defaults (startup editor, minimap, auto save) | `configurationDefaults` in `extensions/cognify-ai/package.json` | Edit the manifest, and say why in the spec's defaults table. |
| Start page | `extensions/cognify-ai/src/startPage.ts` and `startPageView.ts` | See section 5. |
| Chat footer and role badge | `formatTraceFooter` in `extensions/cognify-ai/src/roles.ts` | See section 6. |
| First-run theme list | `onboardingThemes` in `product.json`, previews in `src/vs/workbench/contrib/welcomeOnboarding/browser/media/` | Add the entry and a `theme-preview-<id>.svg`. |

## 4. Colours: use the theme, not a hex value

- In CSS, use the workbench's variables, for example `var(--vscode-editor-background)`, `var(--vscode-foreground)`, `var(--vscode-button-background)` and `var(--vscode-focusBorder)`. They follow every theme, including high contrast.
- Don't write a hex colour in a view. The one exception is the start page's brand header, which is navy in every theme.
- For an AI surface, use the agents colours, for example `var(--vscode-agentsBadge-background)` with `var(--vscode-agentsBadge-foreground)`.
- For spacing, radius, type size and weight, follow `.github/instructions/design-tokens.instructions.md`.

**To change a colour of the Cognify themes:** edit the palette at the top of `scripts/cognify/cognify-themes.mts` (the accent, the navy tint, the syntax table), run `node scripts/cognify/cognify-themes.mts --write`, then run it without arguments. It fails if a text pair drops below 4.5:1. CI runs the same check.

## 5. Adding a themed page

The start page is the pattern to copy for a page of Cognify's own.

1. **Keep the markup free of `vscode`.** Put the HTML in a module that takes its strings and state as arguments (`startPageView.ts`), so it is unit-tested under plain Node. Escape every string.
2. **Set a strict content security policy:** `default-src 'none'`, and a nonce for the one style and the one script.
3. **Accept only known messages.** The page posts `{ type, id }`; the extension checks `id` against a fixed list and maps it to a command. Never run a command name that came from the page.
4. **Use real controls.** Buttons are `<button>`, with `:focus-visible` outlines in `var(--vscode-focusBorder)`. A disabled action says why.
5. **Localize** every string with `vscode.l10n.t`, and title-case button labels.
6. **Check it** in Cognify Dark, Cognify Light and both high contrast themes, and with the keyboard only.

## 6. Writing into the chat

Cognify can only style what it writes into a chat answer: Markdown, links, and a few HTML spans.

- **Role badge:** a `<span>` whose style is exactly `color:var(--vscode-…);background-color:var(--vscode-…);border-radius:4px;`. The renderer drops any other style. The Markdown string needs `supportHtml`.
- **Command links** need `isTrusted` with the list of commands they may run. Keep that list to the one command.
- **Don't put a button after the answer's text.** The chat view folds everything before a button into its "Completed steps" summary, which hides the text. Use a link.
- Copilot's panel, input and branding are not Cognify's to restyle.

## 7. Icons

- Cognify draws only the icons users see most: the activity bar and the remote indicator. Everything else is a codicon. Use codicons (`$(name)` or `ThemeIcon`) for anything new.
- A new Cognify icon is drawn on a 16 by 16 grid with one stroke weight (1.3) and round ends, in `generate_icons.py`. Its id is the workbench's icon id or a codicon's name.
- Status icons that carry meaning (error, warning, info) stay upstream's.

## 8. Changing upstream UI

Anything that edits a file under `src/vs/` is a workbench change. Sprint 7 allows three, each approved by the owner. Two are used: **Help > Welcome** opens the start page, and the first-run theme step reads the active theme when it is drawn. Mark the edit `Cognify`, keep it to a few lines, and record it in [`UPSTREAM_BASELINE.md`](../Governance/UPSTREAM_BASELINE.md) with what to do at the next upstream sync.

## 9. After an upstream import

1. Run `node scripts/cognify/cognify-themes.mts --write`, so the themes cover new colour keys, and commit the result.
2. Check the two workbench changes are still in place (`UPSTREAM_BASELINE.md`).
3. Take the reference screenshots again from the packaged build and compare them with `packaged/` (spec, section 13).
4. Open the start page and send a `@cognify` question: the recent list uses an internal upstream command, and the role badge depends on the Markdown renderer's allowed styles.

## 10. Known gaps

- No Cognify high contrast themes; upstream's are used.
- The Aurora themes and the start page backgrounds are not covered by the automated contrast check.
- The terminal's ANSI colours are upstream's. The terminal adjusts them to 4.5:1 when it draws text.
- A selection is below 3:1 against the editor background, as in upstream's themes, so that text on it keeps 4.5:1.
