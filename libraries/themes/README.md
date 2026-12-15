# Themes

The themes of lonely-chart, each a folder with its tokens in the format of the W3C Design
Tokens Community Group (`$value`, `$type`, `$description`). A component reads tokens, never
a raw value ([the visual design rules](../../.claude/skills/lonely-chart-visual-design/SKILL.md)).
Both themes have the same tokens, so a component works in either without a change.

The colors `color.category.*` are the categorical palette that the objects of a timeline
take ([Animate with a timeline](../../docs/guide/engine/animate-with-a-timeline.md)): blue,
orange, bluish green, vermilion, reddish purple, sky blue, yellow and gray, after the
palette of Okabe and Ito, which people with a color-vision deficiency tell apart. Each
theme has its own values, darker on the light canvas and lighter on the dark one.

| Theme | What it is |
|---|---|
| `light/` | The default theme: the canvas and the controls of the player |
| `dark/` | The theme the player uses when the system asks for a dark appearance. A theme of its own, not an inversion: its accent is lighter and less saturated, and a panel is lighter than the canvas instead of casting a shadow |

`colors.json` holds the 44 words a document may write for a color, each with the token
it names: `foreground`, `background`, `muted`, `accent`, the eight colors of the palette, and
four more shades of each of them, which the color picker of the studio offers in a row of
five as Excalidraw does: `faint-<hue>` (`color.faint.*`), `pale-<hue>` (`color.pale.*`),
`soft-<hue>` (`color.soft.*`), the hue itself, and `deep-<hue>` (`color.deep.*`). The first
three are fills on which the text keeps 4.5:1; `deep-<hue>` stands out from the canvas more
than the hue. The shades are built in OKLab from the hue, the fill of a node and the text, so
each keeps its order of contrast in both themes.
The compiler accepts exactly these words (`LCL-S014` refuses another), and the renderer draws
each one in the color of the current theme ([Build a plan, "Color an appearance"](../../docs/guide/language/build-a-plan.md#color-an-appearance)).
A test of `crates/lcl` keeps the words of the compiler and of this file equal, and checks that
each names a token of both themes.

The tokens of the studio, added on 2026-12-12, give its controls everything they draw with
([the design system](../../docs/architecture/design-system.md)): the accent under the
pointer and pressed; the divider between regions; the backgrounds of a quiet control under
the pointer, pressed and chosen; the floating surface of menus, tooltips and dialogs with its
shadow, none in the dark theme where the surface is lighter instead; the veil behind a
dialog; `color.selection` and `color.spotlight`, told apart on the canvas by weight and shape;
the guide of alignment; the three status colors, kept for diagnostics and the save state;
and the type scale, spacing, radii, sizes, the focus ring and motion. `pnpm tokens` writes
every token as a CSS variable, and `make check` compares them.

The tokens `color.presentation.black` and `color.presentation.white` are the screens of a
slide show and have the same value in both themes, as a projector shows them: the black and
white screens of the keys B and W, the end of the show, and the black around a canvas that
does not have the shape of the screen. The toolbar of the show stands on that black by its
border, since the dark panel is close to black
([Present a story](../../docs/guide/player/present-a-story.md)).

The player chooses between them by the media query `prefers-color-scheme` and follows a
change at once, keeping its place in the story
([Play a story](../../docs/guide/player/play-a-story.md)).

## Contrast

Measured with the formula of WCAG 2.2 on 2026-12-11. A test of `packages/player`,
`theme.test.ts`, computes every ratio of these tables from the tokens and fails when a
figure differs or falls under what the pair needs.

### Light

| Pair | Ratio | Needs |
|---|---|---|
| `color.text.default` on `color.node.fill` | 15.93:1 | 4.5:1 |
| `color.text.default` on `color.canvas` | 14.71:1 | 4.5:1 |
| `color.text.default` on `color.panel` | 15.93:1 | 4.5:1 |
| `color.text.muted` on `color.canvas` | 6.05:1 | 4.5:1 |
| `color.text.muted` on `color.panel` | 6.55:1 | 4.5:1 |
| `color.node.stroke` on `color.canvas` | 7.24:1 | 3:1 |
| `color.focus` on `color.canvas` | 5.59:1 | 3:1 |
| `color.focus` on `color.panel` | 6.05:1 | 3:1 |
| `color.connector` on `color.canvas` | 6.05:1 | 3:1 |
| `color.text.on-accent` on `color.accent` | 6.05:1 | 4.5:1 |
| `color.accent` on `color.panel` | 6.05:1 | 3:1 |
| `color.border` on `color.panel` | 3.13:1 | 3:1 |
| `color.category.blue` on `color.canvas` | 4.79:1 | 3:1 |
| `color.category.orange` on `color.canvas` | 4.26:1 | 3:1 |
| `color.category.teal` on `color.canvas` | 4.56:1 | 3:1 |
| `color.category.vermilion` on `color.canvas` | 4.42:1 | 3:1 |
| `color.category.purple` on `color.canvas` | 4.61:1 | 3:1 |
| `color.category.sky` on `color.canvas` | 3.89:1 | 3:1 |
| `color.category.yellow` on `color.canvas` | 4.24:1 | 3:1 |
| `color.category.gray` on `color.canvas` | 4.47:1 | 3:1 |
| `color.text.default` on `color.pale.blue` | 10.30:1 | 4.5:1 |
| `color.text.default` on `color.pale.orange` | 10.62:1 | 4.5:1 |
| `color.text.default` on `color.pale.teal` | 10.41:1 | 4.5:1 |
| `color.text.default` on `color.pale.vermilion` | 10.30:1 | 4.5:1 |
| `color.text.default` on `color.pale.purple` | 10.55:1 | 4.5:1 |
| `color.text.default` on `color.pale.yellow` | 10.78:1 | 4.5:1 |
| `color.text.default` on `color.pale.gray` | 10.84:1 | 4.5:1 |
| `color.text.default` on `color.pale.sky` | 10.93:1 | 4.5:1 |
| `color.text.default` on `color.faint.blue` | 13.55:1 | 4.5:1 |
| `color.text.default` on `color.faint.orange` | 13.71:1 | 4.5:1 |
| `color.text.default` on `color.faint.teal` | 13.55:1 | 4.5:1 |
| `color.text.default` on `color.faint.vermilion` | 13.65:1 | 4.5:1 |
| `color.text.default` on `color.faint.purple` | 13.62:1 | 4.5:1 |
| `color.text.default` on `color.faint.sky` | 13.80:1 | 4.5:1 |
| `color.text.default` on `color.faint.yellow` | 13.70:1 | 4.5:1 |
| `color.text.default` on `color.faint.gray` | 13.60:1 | 4.5:1 |
| `color.text.default` on `color.soft.blue` | 5.86:1 | 4.5:1 |
| `color.text.default` on `color.soft.orange` | 6.23:1 | 4.5:1 |
| `color.text.default` on `color.soft.teal` | 6.04:1 | 4.5:1 |
| `color.text.default` on `color.soft.vermilion` | 6.00:1 | 4.5:1 |
| `color.text.default` on `color.soft.purple` | 5.97:1 | 4.5:1 |
| `color.text.default` on `color.soft.sky` | 6.69:1 | 4.5:1 |
| `color.text.default` on `color.soft.yellow` | 6.34:1 | 4.5:1 |
| `color.text.default` on `color.soft.gray` | 6.22:1 | 4.5:1 |
| `color.deep.blue` on `color.canvas` | 7.28:1 | 3:1 |
| `color.deep.orange` on `color.canvas` | 6.73:1 | 3:1 |
| `color.deep.teal` on `color.canvas` | 7.12:1 | 3:1 |
| `color.deep.vermilion` on `color.canvas` | 6.91:1 | 3:1 |
| `color.deep.purple` on `color.canvas` | 7.14:1 | 3:1 |
| `color.deep.sky` on `color.canvas` | 6.39:1 | 3:1 |
| `color.deep.yellow` on `color.canvas` | 6.70:1 | 3:1 |
| `color.deep.gray` on `color.canvas` | 7.02:1 | 3:1 |
| `color.text.default` on `color.floating` | 15.93:1 | 4.5:1 |
| `color.text.muted` on `color.floating` | 6.55:1 | 4.5:1 |
| `color.focus` on `color.floating` | 6.05:1 | 3:1 |
| `color.border` on `color.floating` | 3.13:1 | 3:1 |
| `color.text.default` on `color.hover` | 13.95:1 | 4.5:1 |
| `color.text.muted` on `color.hover` | 5.73:1 | 4.5:1 |
| `color.text.default` on `color.pressed` | 12.27:1 | 4.5:1 |
| `color.text.default` on `color.selected` | 13.32:1 | 4.5:1 |
| `color.accent` on `color.selected` | 5.06:1 | 3:1 |
| `color.text.on-accent` on `color.accent-hover` | 7.63:1 | 4.5:1 |
| `color.text.on-accent` on `color.accent-pressed` | 9.68:1 | 4.5:1 |
| `color.selection` on `color.canvas` | 5.59:1 | 3:1 |
| `color.spotlight` on `color.canvas` | 5.59:1 | 3:1 |
| `color.guide` on `color.canvas` | 5.45:1 | 3:1 |
| `color.status.danger` on `color.panel` | 6.57:1 | 4.5:1 |
| `color.status.warning` on `color.panel` | 6.16:1 | 4.5:1 |
| `color.status.success` on `color.panel` | 5.39:1 | 4.5:1 |
| `color.status.danger` on `color.floating` | 6.57:1 | 4.5:1 |
| `color.presentation.white` on `color.presentation.black` | 21.00:1 | 4.5:1 |
| `color.focus` on `color.presentation.black` | 3.47:1 | 3:1 |
| `color.border` on `color.presentation.black` | 6.70:1 | 3:1 |
| A label a spotlight dims: the node at half opacity over `color.canvas`, so the text is `#888c91` on `#fafaf9`, each channel the mean of the two rounded down | 3.24:1 | 3:1 for large text |

### Dark

| Pair | Ratio | Needs |
|---|---|---|
| `color.text.default` on `color.node.fill` | 11.85:1 | 4.5:1 |
| `color.text.default` on `color.canvas` | 14.63:1 | 4.5:1 |
| `color.text.default` on `color.panel` | 13.12:1 | 4.5:1 |
| `color.text.muted` on `color.canvas` | 7.97:1 | 4.5:1 |
| `color.text.muted` on `color.panel` | 7.15:1 | 4.5:1 |
| `color.node.stroke` on `color.canvas` | 7.00:1 | 3:1 |
| `color.focus` on `color.canvas` | 7.63:1 | 3:1 |
| `color.focus` on `color.panel` | 6.84:1 | 3:1 |
| `color.connector` on `color.canvas` | 7.97:1 | 3:1 |
| `color.text.on-accent` on `color.accent` | 7.90:1 | 4.5:1 |
| `color.accent` on `color.panel` | 6.84:1 | 3:1 |
| `color.border` on `color.panel` | 3.74:1 | 3:1 |
| `color.category.blue` on `color.canvas` | 6.99:1 | 3:1 |
| `color.category.orange` on `color.canvas` | 7.89:1 | 3:1 |
| `color.category.teal` on `color.canvas` | 7.66:1 | 3:1 |
| `color.category.vermilion` on `color.canvas` | 6.23:1 | 3:1 |
| `color.category.purple` on `color.canvas` | 7.91:1 | 3:1 |
| `color.category.sky` on `color.canvas` | 10.27:1 | 3:1 |
| `color.category.yellow` on `color.canvas` | 13.44:1 | 3:1 |
| `color.category.gray` on `color.canvas` | 7.00:1 | 3:1 |
| `color.text.default` on `color.pale.blue` | 6.40:1 | 4.5:1 |
| `color.text.default` on `color.pale.orange` | 6.16:1 | 4.5:1 |
| `color.text.default` on `color.pale.teal` | 6.19:1 | 4.5:1 |
| `color.text.default` on `color.pale.vermilion` | 6.93:1 | 4.5:1 |
| `color.text.default` on `color.pale.purple` | 6.06:1 | 4.5:1 |
| `color.text.default` on `color.pale.yellow` | 4.68:1 | 4.5:1 |
| `color.text.default` on `color.pale.gray` | 6.36:1 | 4.5:1 |
| `color.text.default` on `color.pale.sky` | 5.56:1 | 4.5:1 |
| `color.text.default` on `color.faint.blue` | 9.36:1 | 4.5:1 |
| `color.text.default` on `color.faint.orange` | 9.13:1 | 4.5:1 |
| `color.text.default` on `color.faint.teal` | 9.24:1 | 4.5:1 |
| `color.text.default` on `color.faint.vermilion` | 9.54:1 | 4.5:1 |
| `color.text.default` on `color.faint.purple` | 9.22:1 | 4.5:1 |
| `color.text.default` on `color.faint.sky` | 8.73:1 | 4.5:1 |
| `color.text.default` on `color.faint.yellow` | 8.31:1 | 4.5:1 |
| `color.text.default` on `color.faint.gray` | 9.38:1 | 4.5:1 |
| `color.text.default` on `color.soft.blue` | 4.71:1 | 4.5:1 |
| `color.text.default` on `color.soft.orange` | 4.69:1 | 4.5:1 |
| `color.text.default` on `color.soft.teal` | 4.61:1 | 4.5:1 |
| `color.text.default` on `color.soft.vermilion` | 4.72:1 | 4.5:1 |
| `color.text.default` on `color.soft.purple` | 4.67:1 | 4.5:1 |
| `color.text.default` on `color.soft.sky` | 4.77:1 | 4.5:1 |
| `color.text.default` on `color.soft.yellow` | 4.66:1 | 4.5:1 |
| `color.text.default` on `color.soft.gray` | 4.69:1 | 4.5:1 |
| `color.deep.blue` on `color.canvas` | 9.22:1 | 3:1 |
| `color.deep.orange` on `color.canvas` | 9.92:1 | 3:1 |
| `color.deep.teal` on `color.canvas` | 9.77:1 | 3:1 |
| `color.deep.vermilion` on `color.canvas` | 8.59:1 | 3:1 |
| `color.deep.purple` on `color.canvas` | 9.95:1 | 3:1 |
| `color.deep.sky` on `color.canvas` | 11.65:1 | 3:1 |
| `color.deep.yellow` on `color.canvas` | 13.88:1 | 3:1 |
| `color.deep.gray` on `color.canvas` | 9.20:1 | 3:1 |
| `color.text.default` on `color.floating` | 11.07:1 | 4.5:1 |
| `color.text.muted` on `color.floating` | 6.03:1 | 4.5:1 |
| `color.focus` on `color.floating` | 5.77:1 | 3:1 |
| `color.border` on `color.floating` | 3.16:1 | 3:1 |
| `color.text.default` on `color.hover` | 11.05:1 | 4.5:1 |
| `color.text.muted` on `color.hover` | 6.02:1 | 4.5:1 |
| `color.text.default` on `color.pressed` | 9.26:1 | 4.5:1 |
| `color.text.default` on `color.selected` | 10.39:1 | 4.5:1 |
| `color.accent` on `color.selected` | 5.42:1 | 3:1 |
| `color.text.on-accent` on `color.accent-hover` | 9.91:1 | 4.5:1 |
| `color.text.on-accent` on `color.accent-pressed` | 12.06:1 | 4.5:1 |
| `color.selection` on `color.canvas` | 7.63:1 | 3:1 |
| `color.spotlight` on `color.canvas` | 7.63:1 | 3:1 |
| `color.guide` on `color.canvas` | 7.07:1 | 3:1 |
| `color.status.danger` on `color.panel` | 7.23:1 | 4.5:1 |
| `color.status.warning` on `color.panel` | 9.66:1 | 4.5:1 |
| `color.status.success` on `color.panel` | 8.45:1 | 4.5:1 |
| `color.status.danger` on `color.floating` | 6.09:1 | 4.5:1 |
| `color.presentation.white` on `color.presentation.black` | 21.00:1 | 4.5:1 |
| `color.focus` on `color.presentation.black` | 9.02:1 | 3:1 |
| `color.border` on `color.presentation.black` | 4.93:1 | 3:1 |
| A label a spotlight dims: the node at half opacity over `color.canvas`, so the text is `#7e8086` on `#1d2129`, each channel the mean of the two rounded down | 4.09:1 | 3:1 for large text |

## History

| Date | What changed |
|---|---|
| 2026-12-14 | The shades `faint`, `soft` and `deep` of each color of the palette, and `pale.sky`, with their contrasts, for the color picker of the studio. |
| 2026-12-12 | The screens of a slide show, `color.presentation.black` and `color.presentation.white`, the same in both themes; three pairs added to each table: the words of the end of the show, the focus ring and the toolbar's border on black. |
| 2026-12-12 | The tokens of the studio ([design 10](../../docs/architecture/designs/10-the-studio.md), decision 10): the accent under the pointer and pressed, the divider, the backgrounds of a quiet control, the floating surface and its shadow, `color.selection` apart from `color.spotlight`, the guide, the three status colors, the type scale, spacing, radii, sizes, the focus ring and motion; 18 pairs added to each table. |
| 2026-12-11 | The categorical palette `color.category`, eight colors after Okabe and Ito for the objects of a timeline, each with its contrast on the canvas in both tables. |
| 2026-12-11 | The dark theme, chosen by `prefers-color-scheme`; the contrast tables are checked by a test, and three pairs are added to the light one: text, focus and accent on the panel. The dimmed text of the light theme is written `#888c91`, each channel rounded down as the test computes it; its ratio stays 3.24:1. |
| 2026-12-11 | The light theme, with the player. |

## License

The themes are dedicated to the public domain with
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)
([decision record 9](../../docs/architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
