# Cognify Visual Identity

- **Status:** the owner chose direction **A, Deep Navy** on 2026-12-21 (D1). Cognify Dark and Cognify Light are built from it and are the default themes (section 8).
- **Sprint:** [Sprint 7: Cognify Visual Identity](../Sprints/SPRINT_7_VISUAL_IDENTITY.md), items S7-01 to S7-10.
- **Next step:** promotion, the release package and the owner's review (S7-12). The guide for contributors is [`COGNIFY_BRAND_AND_UI_GUIDE.md`](COGNIFY_BRAND_AND_UI_GUIDE.md).

## 1. Brand inputs (S7-01)

Recorded from the owner on 2026-12-21.

| Input | Answer |
|---|---|
| How Cognify should feel | Calm and focused. Professional and minimal. Friendly for beginners. |
| Colours | The logo's palette: deep navy `#021959`, cyan `#00C4FA`, violet `#7101FC`. |
| Logo | The icon, wordmark and banner in `resources/cognify/brand/`. No new variants are needed. |
| Products liked or disliked | Not given. The directions below start from the logo and the three feelings. |

What the feelings mean for the design:

| Feeling | Design consequence |
|---|---|
| Calm and focused | Quiet surfaces, one accent colour at a time, the code is the brightest thing on screen. |
| Professional and minimal | No gradients or glow in the workbench. The banner's glow stays in marketing and the start page's header. |
| Friendly for beginners | Clear primary actions, readable contrast, and syntax colours that separate keywords, names and text at a glance. |

## 2. Decisions

| # | Decision | Outcome |
|---|---|---|
| D1 | Design direction | **A, Deep Navy.** Chosen by the owner on 2026-12-21. |
| D2 | Where to design | A written spec and images in this folder. No Figma file. |
| D3 | Default layout | Keep upstream's layout model. Change only defaults that help beginners (S7-06). |
| D4 | Workbench change budget | At most three targeted upstream UI changes, each approved by the owner (S7-09). |
| D5 | Fonts | System fonts. A bundled font only if the design needs it, and only under the OFL or MIT licence. None of the directions below needs one. |
| D6 | Timing | This sprint is released as `cognify-v0.2.0`. |

## 3. What the three directions share

- **Type:** the system UI font and the platform's default editor font (D5). The type scale and weights are the workbench's registered ones.
- **Density, spacing and shape:** the workbench's registered spacing and radius ramps. No direction changes them, so no upstream edit is needed for colour.
- **Syntax colours:** one palette for all three, taken from the logo and balanced with warm colours so code doesn't look all blue.

  | Role | Dark | Light |
  |---|---|---|
  | Keywords | violet `#B39DFF` | violet `#6A1FE0` |
  | Functions | cyan `#5CCFF5` | deep cyan `#00708F` |
  | Types and names | teal `#56D6BE` | teal `#0F766E` |
  | Constants | blue `#82B9FF` | blue `#1D5FD1` |
  | Text (strings) | sand `#EDB583` | brown `#9A4B12` |
  | Tags and added text | green `#9BDDA6` | green `#1A7F3C` |
  | Comments | slate `#7C8AA8` | slate `#647089` |

- **Status colours** (errors, warnings, added and removed lines) stay upstream's, because users already know them.
- **High contrast themes** stay upstream's until S7-04, where Cognify variants follow from the tokens.

## 4. The directions

The owner chose **A**. B and C are kept here as the record of what was considered.

The pictures are real screenshots of Cognify IDE (the development build of 1.152) with a candidate colour theme applied. Each candidate was derived from upstream's 2026 themes by remapping the grey ramp and the accent colour, so every colour key the workbench uses is covered.

**What the pictures don't show:** the start page's layout and the chat styling are today's. Only their colours change here. The start page (S7-07) and chat styling (S7-08) are designed after the direction is chosen. The "Recent" list on the start page is hidden in the pictures.

### A. Deep Navy

Navy-tinted surfaces from the banner, cyan as the one accent, and violet kept for Cognify's AI surfaces (chat and agents), so "violet means AI" everywhere.

| | Dark | Light |
|---|---|---|
| Editor background | `#0A1322` | `#FFFFFF` |
| Side bar and panel | `#111A2A` | `#F9FAFD` |
| Menus and widgets | `#182131` | `#F9FAFD` |
| Borders | `#222B3C` | `#EFF1F4` |
| Text | `#BABFC9` | `#1D2026` |
| Secondary text | `#868C99` | `#5D6067` |
| Accent (buttons, badges) | cyan `#117D9A` | cyan `#077793` |
| Links and focus | `#20BCE5` | `#077793` |
| AI surfaces | violet | violet |

| Workbench | Start page | Chat |
|---|---|---|
| ![A dark workbench](mockups/a-dark-workbench.png) | ![A dark start page](mockups/a-dark-start.png) | ![A dark chat](mockups/a-dark-chat.png) |
| ![A light workbench](mockups/a-light-workbench.png) | ![A light start page](mockups/a-light-start.png) | ![A light chat](mockups/a-light-chat.png) |

- **Strengths:** closest to the logo and banner; the calmest of the three, because only one accent is visible outside chat; recognisably not VS Code's grey.
- **Weaknesses:** tinted dark surfaces are a stronger statement than neutral grey; cyan buttons are darker than the logo's cyan, because white text on the logo's cyan fails contrast.

### B. Graphite Violet

Near-neutral graphite surfaces with violet as the accent. Cyan appears only in links.

| | Dark | Light |
|---|---|---|
| Editor background | `#101014` | `#FFFFFF` |
| Side bar and panel | `#17171B` | `#FAFAFB` |
| Menus and widgets | `#1E1E22` | `#FAFAFB` |
| Borders | `#27272C` | `#F1F1F2` |
| Text | `#BFBFC1` | `#202022` |
| Secondary text | `#8C8C8F` | `#606062` |
| Accent (buttons, badges, focus) | violet `#7B40EE` | violet `#7734EB` |
| Links | cyan `#20BCE5` | cyan `#077793` |

| Workbench | Start page | Chat |
|---|---|---|
| ![B dark workbench](mockups/b-dark-workbench.png) | ![B dark start page](mockups/b-dark-start.png) | ![B dark chat](mockups/b-dark-chat.png) |
| ![B light workbench](mockups/b-light-workbench.png) | ![B light start page](mockups/b-light-start.png) | ![B light chat](mockups/b-light-chat.png) |

- **Strengths:** the most minimal; violet buttons stand out clearly as the primary action; neutral surfaces suit any syntax colours.
- **Weaknesses:** the surfaces are close to upstream's dark theme, so the product differs mainly by its accent; violet selection and focus are more insistent than cyan, which works against "calm"; violet can no longer mean "AI" because it is everywhere.

### C. Soft Slate

Lighter slate-blue dark surfaces with lower contrast between panes, cyan for focus, links and selection, and violet for buttons and badges.

| | Dark | Light |
|---|---|---|
| Editor background | `#161E27` | `#FFFFFF` |
| Side bar and panel | `#1D252F` | `#F9FAFC` |
| Menus and widgets | `#252D37` | `#F9FAFC` |
| Borders | `#2F3742` | `#F0F1F3` |
| Text | `#BBC0C5` | `#1E2024` |
| Secondary text | `#878D94` | `#5D6064` |
| Buttons and badges | violet `#7B40EE` | violet `#7734EB` |
| Links, focus and selection | cyan `#20BCE5` | cyan `#077793` |

| Workbench | Start page | Chat |
|---|---|---|
| ![C dark workbench](mockups/c-dark-workbench.png) | ![C dark start page](mockups/c-dark-start.png) | ![C dark chat](mockups/c-dark-chat.png) |
| ![C light workbench](mockups/c-light-workbench.png) | ![C light start page](mockups/c-light-start.png) | ![C light chat](mockups/c-light-chat.png) |

- **Strengths:** the softest dark theme, which is easier on beginners who find near-black harsh; both logo colours are visible at once.
- **Weaknesses:** two accents on one screen is busier than A; the lighter dark background leaves less room for contrast in secondary text (4.6:1, the lowest of the three).

### How the light themes differ

The three light themes share white and near-white surfaces. They differ in the accent only: cyan in A, violet in B, violet buttons with cyan focus and links in C.

## 5. Contrast

Measured on the generated candidates with the WCAG 2 formula. Text pairs were adjusted until they reached 4.5:1.

| Theme | Lowest text contrast | Pair |
|---|---|---|
| A Dark | 4.51 | badge text on the badge |
| A Light | 4.94 | search match highlight on the side bar |
| B Dark | 4.54 | text on the prominent status bar item |
| B Light | 4.94 | placeholder text in inputs |
| C Dark | 4.58 | text on the prominent status bar item |
| C Light | 4.94 | search match highlight on the side bar |

Checked: 26 pairs per theme (text, secondary text, links, line numbers, tabs, status bar, buttons, badges), and every syntax colour on the editor background. Not checked yet: focus indicators against every surface, the terminal's ANSI colours, and colours with transparency. Those are part of S7-03 and S7-10.

## 6. Recommendation

**Direction A, Deep Navy,** which the owner chose. It is the calmest of the three, it is the one that most looks like the logo and banner, and keeping violet for AI gives the product a rule a beginner can learn: violet is Cognify's AI talking.

If the dark surfaces of A feel too dark, a mix is possible at no extra cost: A's colour roles on C's lighter surfaces.

## 7. Proposed for the start page and chat

These apply to whichever direction is chosen and are designed in S7-07 and S7-08.

- **Start page:** a header with the wordmark on the banner's navy, then four large actions (New Project, Open Folder, Run Project, Ask Cognify), recent projects, and the guides. The primary action uses the accent colour. Upstream's "Get started with VS Code" walkthrough is not shown first.
- **Chat:** the `@cognify` answer footer as a compact row with a role badge (for example "Tutor") in violet, and Check AI Setup as a button in place of a link when no model is available. Copilot's own panel and branding are unchanged.
- **Product icons (S7-05):** the title bar and activity bar keep codicons until the icon set is designed. The Cognify mark in the title bar is the only brand icon in the pictures.

## 8. Cognify Dark and Cognify Light (S7-03, S7-04)

Direction A as shipped, in the built-in extension `extensions/theme-cognify`.

### Tokens

Colours are set through the workbench's colour keys. The table lists the main roles; the theme files hold every key.

| Role | Colour key | Dark | Light |
|---|---|---|---|
| Editor background | `editor.background` | `#0A1322` | `#FFFFFF` |
| Side bar, panel, title bar and status bar | `sideBar.background` | `#111A2A` | `#F9FAFD` |
| Menus, widgets and notifications | `editorWidget.background` | `#182131` | `#F9FAFD` |
| Inputs | `input.background` | `#111A2A` | `#FFFFFF` |
| Borders | `sideBar.border` | `#222B3C` | `#EFF1F4` |
| Text | `foreground` | `#BABFC9` | `#1D2026` |
| Editor text | `editor.foreground` | `#B8BEC7` | `#1D2026` |
| Secondary text | `descriptionForeground` | `#868C99` | `#5D6067` |
| Accent fill (buttons) | `button.background` | `#117D9A` | `#077793` |
| Badges | `badge.background` | `#09819F` | `#077793` |
| Links | `textLink.foreground` | `#20BCE5` | `#077793` |
| Focus outline | `focusBorder` | `#1DAFD5B3` | `#077793` |
| Selection | `editor.selectionBackground` | `#0B6982DD` | `#07779340` |
| Current line | `editor.lineHighlightBackground` | `#1C2536` | `#E8EAEE40` |
| Active tab marker | `tab.activeBorderTop` | `#1DAFD5` | `#077793` |
| AI accent (chat working border) | `chat.inputWorkingBorderColor1` | `#7B40EE` | `#7734EB` |
| AI accent (agents badge) | `agentsBadge.background` | `#7D4BEA` | `#7734EB` |
| Error text | `errorForeground` | `#f48771` | `#ad0707` |
| Warning | `list.warningForeground` | `#e5ba7d` | `#667309` |
| Added | `gitDecoration.addedResourceForeground` | `#73c991` | `#587c0c` |

- **Syntax colours:** the palette in section 3.
- **Type, spacing, radius and motion:** the workbench's registered ramps, unchanged (D5: system fonts).
- **Status colours** (error, warning, added, removed): upstream's.
- **High contrast:** upstream's high contrast themes stay the high contrast defaults. Cognify variants are not built yet.

### How the themes are made

`scripts/cognify/cognify-themes.mts` derives both themes from upstream's 2026 themes: greys take the navy tint, upstream's blue accent becomes cyan, the accent on chat and agents surfaces becomes violet, and syntax colours are replaced with Cognify's. Text colours are then adjusted until they reach 4.5:1.

- `node scripts/cognify/cognify-themes.mts --write` writes the theme files. Run it after an upstream import, so new colour keys are covered.
- `node scripts/cognify/cognify-themes.mts` checks that the committed files match and that text contrast holds. CI runs it.
- To change a colour, change the palette in the script, not the theme files.

### Defaults

- `theme-cognify` sets `workbench.colorTheme` to Cognify Dark, and the preferred dark and light themes to Cognify Dark and Cognify Light, through its `configurationDefaults`. No upstream code is changed for this.
- The first-run "Make It Yours" step offers Cognify Dark (selected), Dark 2026, Dark High Contrast, Cognify Light, Light 2026 and Light High Contrast. The Solarized themes are no longer offered there; they are still installed.
- Users who already chose a theme keep it. Users who never chose one move from Dark 2026 to Cognify Dark.

### Contrast

Checked by the script on every run: 47 text pairs in the dark theme (lowest 4.51:1, badge text) and 43 in the light theme (lowest 4.53:1, one syntax colour), including every syntax colour on the editor background.

Focus indicators, the terminal's colours, the selection and the packaged build were checked in S7-10 (section 13).

### Reference screenshots

From the development build (1.152), fresh profile.

| | Workbench | Start page | Chat |
|---|---|---|---|
| Cognify Dark | ![Dark workbench](screens/dark-workbench.png) | ![Dark start page](screens/dark-start.png) | ![Dark chat](screens/dark-chat.png) |
| Cognify Light | ![Light workbench](screens/light-workbench.png) | ![Light start page](screens/light-start.png) | ![Light chat](screens/light-chat.png) |

First-run theme step:

![First-run theme step](screens/first-run-themes.png)

## 9. Cognify Icons (S7-05)

A product icon theme, "Cognify Icons", in `extensions/theme-cognify/icons`. It is the default. Icons it doesn't define fall back to codicons.

| Icon | Where | Drawing |
|---|---|---|
| `explorer-view-icon` | Activity bar, Explorer | A folder |
| `search-view-icon` | Activity bar, Search | A magnifier |
| `source-control-view-icon` | Activity bar, Source Control | A branch with three commits |
| `run-view-icon` | Activity bar, Run and Debug | A play triangle |
| `extensions-view-icon` | Activity bar, Extensions | Three blocks and one arriving |
| `accounts-view-bar-icon` | Activity bar, Accounts | A person |
| `settings-view-bar-icon` | Activity bar, Manage | A gear |
| `remote` | Status bar, remote indicator | The logo's code mark |

- **Style:** a 16 by 16 grid, one stroke weight (1.3), round ends and joins. Heavier and rounder than codicons, to read as friendly at the activity bar's size.
- **How they are made:** `python3 extensions/theme-cognify/icons/generate_icons.py` (needs fontTools) draws the icons and writes the font, the theme file and `preview.svg`. To change an icon, change its drawing in the script.
- **Not replaced:** view toolbars, the editor's icons, and status icons such as errors and warnings, which users already know.

| Before (codicons) | Cognify Dark | Cognify Light |
|---|---|---|
| ![Codicons](screens/icons-before.png) | ![Cognify Icons, dark](screens/icons-dark.png) | ![Cognify Icons, light](screens/icons-light.png) |

## 10. Defaults (S7-06)

Set by the built-in extensions through `configurationDefaults`. A user's own setting always wins. The layout is upstream's (D3).

| Setting | Cognify's default | Upstream's | Why |
|---|---|---|---|
| `workbench.colorTheme` | Cognify Dark | Dark 2026 | Section 8. |
| `workbench.productIconTheme` | Cognify Icons | Default | Section 9. |
| `workbench.startupEditor` | `none` | `welcomePage` | The Cognify start page opens in its place. |
| `editor.minimap.enabled` | `false` | `true` | A calmer editor; beginners rarely use the minimap. |
| `files.autoSave` | `afterDelay` | `off` | Run and the preview use the file on disk. An unsaved edit that "doesn't work" is a common beginner trap. |

Fonts and font sizes are unchanged (D5).

**Known limit:** on the very first launch of a new profile the defaults of an extension are not known yet when the window opens, so upstream's Welcome tab can appear once beside the start page. From the second launch on it doesn't.

## 11. Start page (S7-07)

A page of the Cognify AI extension (`extensions/cognify-ai/src/startPage.ts`), opened by **Cognify: Start Page**.

- **Content:** a header with the mark on the banner's navy; four actions (New Project as the primary action, Open Folder, Run Project, Ask Cognify); recent folders; guides (the tour, Check AI Setup, Check Environment); and "Show this page on startup".
- **Run Project** is disabled with a reason until a trusted Cognify project is open.
- **When it opens:** when a window starts with no editor open, and on the first launch behind the Get Started tour, so it is what's left when the tour is closed. `cognify.startPage.showOnStartup` turns it off.
- **Look:** the workbench's theme colours, so it follows Cognify Dark, Cognify Light and any other theme, including high contrast.
- **Help > Welcome** opens the start page (S7-09, approved by the owner on 2026-12-21). Upstream's Welcome page opens if the Cognify AI extension is disabled.

| Cognify Dark | Cognify Light |
|---|---|
| ![Start page, dark](screens/start-page-dark.png) | ![Start page, light](screens/start-page-light.png) |

The recent entries in the pictures are examples.

## 12. Chat (S7-08)

Only what Cognify writes into the chat changes. Copilot's panel, input and branding are upstream's and GitHub's.

- **Footer under a `@cognify` answer.** Before: `Cognify · role Tutor · task explain · served by Claude Haiku 5.5 (copilot) · outcome success · input 903 tokens · Why this provider?`, all in italics. Now: the role as a violet badge, then `served by Claude Haiku 5.5 (copilot) · input 903 tokens · Why this provider?`.
- **What moved out of the footer:** the task, and the outcome when it is `success`. Both are in **Why this provider?**. A failure, a privacy limit, fallbacks, skipped models and a suggested handoff still show in the footer.
- **Role badge:** the role's name on `agentsBadge.background` with `agentsBadge.foreground`, the violet of Cognify's AI surfaces in every theme.
- **No model available:** the message ends with a **Check AI Setup** link.
- **Why a link and not a button:** the chat view folds everything before a button into its "Completed steps" summary, which hid the message itself.

| Before | After |
|---|---|
| ![Footer before](screens/dark-chat.png) | ![Footer after](screens/chat-footer-dark.png) |

Both pictures are signed out, so they show the failure case. A served answer, signed in to Copilot:

![Footer on a served answer](screens/chat-footer-served.png)

## 13. Checks on the packaged build (S7-10)

Run on 2026-12-21 against the Windows zip package built by CI from the Sprint 7 branch (1.152.0, commit `a585c80`), on a fresh profile, by script.

### Behaviour

| Check | Result |
|---|---|
| The themes and icon font are in the package | Pass (also a package check in CI) |
| First launch: Cognify Dark and Cognify Icons are applied | Pass |
| First launch: the start page and the Get Started tour open | Pass |
| Second launch: the start page opens alone | Pass |
| **Help: Welcome** opens the start page | Pass |
| **Preferences: Color Theme** lists Cognify Dark and Cognify Light | Pass |
| **Preferences: Product Icon Theme** lists Cognify Icons | Pass |
| Run Project on the start page is disabled without a project | Pass |
| `@cognify /explain`, signed out: message, Check AI Setup link, role badge | Pass |
| The "customization needs an update" notice (#127) | Not shown |
| First-run theme step: Cognify Dark is the selected card | **Fail (cosmetic).** The step highlights Dark 2026, although Cognify Dark is applied and stays applied after **Get Started**. See the finding below. |

Not run on the package: a served `@cognify` answer (checked signed in on the development build), the minimap and auto save defaults (checked on the development build), and clicking the Help menu item with the mouse.

### Contrast, measured in the running app

| | Cognify Dark | Cognify Light | Target |
|---|---|---|---|
| Focus outline against the editor, side bar, inputs, widgets and status bar | 3.8 to 4.1 | 4.9 to 5.2 | 3 (non-text) |
| Terminal text on the terminal background | 10.8 | 10.8 | 4.5 |
| Editor text on a selection | 3.9, **fixed to 4.5** after this run | 11.5 | 4.5 |
| Selection against the editor background | 2.5 | 1.4 | 3 (non-text) |

- **Selection in Cognify Dark:** text on a selection was below 4.5:1. The theme generator now darkens the selection until it reaches 4.5:1 and checks that pair. The fix is not in the package that was measured.
- **Selection against the background** is below 3:1 in both themes, as it is in upstream's 2026 themes. In a dark theme it can't reach 3:1 while text on it keeps 4.5:1; text was given priority.
- **Terminal ANSI colours:** several are below 4.5:1 against the terminal background as theme values (red, blue and magenta in dark; yellow, cyan and the bright colours in light). They are upstream's colours, and the terminal's `terminal.integrated.minimumContrastRatio` setting (4.5 by default) adjusts them when text is drawn. Cognify-specific ANSI colours are not defined.
- **Keyboard focus:** the focused row in the Explorer shows a 1 px cyan outline ([picture](packaged/dark-focus.png)).
- **High contrast:** upstream's high contrast themes, with the Cognify icons and start page, render correctly. No Cognify high contrast variant exists.

### Finding: first-run step highlights Dark 2026

On the first launch of a new profile, the theme step reads the active theme before the Cognify theme extension's default is known, so it marks Dark 2026 as selected. The window is in Cognify Dark and stays so. It did not happen in the development build. **Fixed** as the second workbench change under D4, approved by the owner on 2026-12-21: the step follows the active theme while it is shown. Reading it once when the step is drawn was tried first and was not enough: in the packaged build the theme is applied after that. Checked on the Windows zip built from `537ff6a` with a new profile: the step shows Cognify Dark selected.

### Reference screenshots

| | Workbench | Start page | Chat |
|---|---|---|---|
| Cognify Dark | ![](packaged/dark-workbench.png) | ![](packaged/dark-start.png) | ![](packaged/dark-chat.png) |
| Cognify Light | ![](packaged/light-workbench.png) | ![](packaged/light-start.png) | ![](packaged/light-chat.png) |
| Dark High Contrast | ![](packaged/hc-dark-workbench.png) | ![](packaged/hc-dark-start.png) | ![](packaged/hc-dark-chat.png) |
| Light High Contrast | ![](packaged/hc-light-workbench.png) | ![](packaged/hc-light-start.png) | ![](packaged/hc-light-chat.png) |

First-run theme step: ![](packaged/first-run-themes.png)

After an upstream import, take these again and compare.
