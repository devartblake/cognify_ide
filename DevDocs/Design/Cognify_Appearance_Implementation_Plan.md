# Cognify IDE | Backgrounds and appearance

**Design review draft** · Theoretical Minds Technology LLC · Sprint 7 follow-up

The three concept boards show the same two situations. Compare the top views for first impressions and the lower views for sustained work. The boards are visual proposals. Use the existing Start actions, editor commands and theme behavior as the functional reference.

## Recommended direction

Start with **Aurora on the Start page**. Keep the editor and terminal solid. Offer **Neural** as an alternate preset and test **Glass** on the Start page cards before considering changes to the surrounding workbench. A user should be able to turn the effect off in one action.

| Board | Start page | Active workspace | What to check |
|---|---|---|---|
| A · Aurora | Broad cyan and violet light across deep navy. Keep the brightest areas outside the action labels. | Faint color at the boundaries of the workspace. Use solid theme colors for code, suggestions and diagnostics. | Can you spot New Project immediately and read the longest recent path? |
| B · Neural | Fine connected nodes follow the outer edges. Reserve an uncluttered center for commands and files. | Concentrate detail in empty space. Reduce it to a static corner accent when the editor has content. | Do the small nodes compete with breakpoint dots, Git badges or error indicators? |
| C · Glass | A mountain landscape behind tinted action and recent-project cards. | Frosted sidebar and chat surfaces frame a nearly opaque editor. | Can you read the file tree over the lightest sky and darkest ridge? Does resizing stay smooth? |

The recommended combination uses Aurora’s color field and Glass’s card treatment. Use a static translucent fill first. Reserve live blur for an opt-in experiment with an opaque fallback.

## Palette and layering

| Preset | Base | Blend | Accent |
|---|---|---|---|
| Aurora | `#050B1F` | `#021959` | `#00C4FA` |
| Nebula | `#080D20` | `#32116D` | `#7101FC` |
| Ocean | `#061923` | `#003D52` | `#00E5CC` |
| Eclipse | `#090B12` | `#20243B` | `#536DFE` |
| Arctic | `#F4F8FF` | `#DCEBFF` | `#B9AEFF` |

For Aurora, place a cyan radial gradient near the upper left and a violet one near the lower right over navy. Start at 22% and 18% peak alpha. For light mode, start with Arctic and use dark theme-provided foregrounds appropriate for light surfaces. Apply opacity to a separate decorative layer so text, icons and focus rings stay fully opaque.

| Surface | Starting treatment |
|---|---|
| Start | Full canvas behind content. Cards get a solid or tinted backing. |
| Empty editor | 15–25% decoration, fading out when a file opens. |
| Activity bar, Explorer and chat | Try 5–10% tint. Preserve selection, warning and focus colors. |
| Code and terminal | Solid by default. Limit experimental editor artwork to 2–5%. Keep terminal output solid. |

These are starting values. Measure contrast after compositing against the actual image.

## Implementation boundaries

The [Start controller](https://github.com/devartblake/cognify_ide/blob/dev/extensions/cognify-ai/src/startPage.ts) creates a webview and limits local resources to extension media. The [Start renderer](https://github.com/devartblake/cognify_ide/blob/dev/extensions/cognify-ai/src/startPageView.ts) already draws a navy gradient in the header. Extend its decorative background independently of the action handlers. Test the Start-only change with the existing theme and a clean profile.

The [visual identity specification](https://github.com/devartblake/cognify_ide/blob/dev/DevDocs/Design/COGNIFY_VISUAL_IDENTITY.md) currently reserves gradients and glow for selected uses. Expanding the effect beyond the header needs a documented design decision. A webview cannot paint the surrounding editor. Use the built-in theme for solid tints. Treat continuous wallpaper across workbench surfaces as a separate feasibility review under [Sprint 7 decision D4](https://github.com/devartblake/cognify_ide/blob/dev/DevDocs/Sprints/SPRINT_7_VISUAL_IDENTITY.md). Record any approved upstream edits and their maintenance cost in the upstream baseline.

## Proposed delivery order

The IDs below are proposed additions to the sprint plan. They have no assigned implementation status.

| ID | Work | Acceptance evidence |
|---|---|---|
| S7-13 | Start background layer and Aurora | Switching between solid and gradient works without reloading. Recent items and actions retain keyboard order. |
| S7-14 | Neural and Glass artwork | Optimized local assets work offline. Verify cropping in narrow, wide and split editors. Record asset origin. |
| S7-15 | Local wallpaper picker | Import a PNG, JPEG or WebP through a user action. Validate size and decode before saving. Missing or corrupt images fall back to the theme. |
| S7-16 | Color mixer | Preview two to four colors, gradient angle and intensity. Cancel restores the previous appearance. Reset restores theme defaults. |
| S7-17 | Empty editor | Artwork stays behind the watermark and disappears when content opens. Verify multiple editor groups. |
| S7-18 | Workbench feasibility | Compare theme tints with one narrowly scoped wallpaper prototype. Document the files affected, upstream risk and performance before expanding. |
| S7-19 | Presets and persistence | Save per profile, support separate light and dark choices, and restore after restart. Keep local file references off synced settings. |
| S7-20 | Visual and accessibility checks | Capture packaged screenshots, accessibility results, and before/after startup, scrolling and resize measurements. |

### Proposed controls

Place controls under **Settings → Cognify → Appearance**. Begin with Solid, Gradient and Image, a preset picker, preview, Apply, Cancel and Reset. Add linear, radial and mesh blends, 0–100% decorative opacity, 0–40 px blur and cover, contain, center or tile for images. Offer only scopes supported by the installed build. Keep motion off by default and disable it when reduced motion is requested.

Keep custom images local to the user profile. Copy a validated image to a dedicated storage folder and expose only that folder and extension media to the webview. Use webview resource URIs, retain the content security policy and restrict image choices to user actions. Exclude wallpaper paths and image bytes from chat context, logs and telemetry.

## Review and verification

- Compare all three Start and coding views at the same window size. Select the preferred Start background and workspace treatment independently.
- Check dark, light and high-contrast modes. In high contrast, suppress decorative images and transparency. Verify 4.5:1 contrast for normal text and 3:1 for essential controls and focus indicators.
- Test keyboard-only operation, 200% zoom, long recent paths, an empty recent list, disabled Run, first launch, the walkthrough and startup opt-out.
- Compare cold launch, idle GPU activity, typing, scrolling and resizing with solid mode on the same machine. Fall back to opaque panels if blur causes visible lag.
- Confirm every preset works offline in the packaged build. Capture screenshots and document any approved workbench changes before release.

**Decision to record after reviewing the boards** · Start preset, workspace scope, whether frosted cards should be optional, and whether custom wallpapers belong in the first release.
