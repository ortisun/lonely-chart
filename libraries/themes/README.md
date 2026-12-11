# Themes

The themes of lonely-chart, each a folder with its tokens in the format of the W3C Design
Tokens Community Group (`$value`, `$type`, `$description`). A component reads tokens, never
a raw value ([the visual design rules](../../.claude/skills/lonely-chart-visual-design/SKILL.md)).

| Theme | What it is |
|---|---|
| `light/` | The default theme: the canvas and the controls of the player |

## Contrast of the light theme

Measured with the formula of WCAG 2.2 on 2026-12-11.

| Pair | Ratio | Needs |
|---|---|---|
| `color.text.default` on `color.node.fill` | 15.93:1 | 4.5:1 |
| `color.text.default` on `color.canvas` | 14.71:1 | 4.5:1 |
| `color.text.muted` on `color.canvas` | 6.05:1 | 4.5:1 |
| `color.text.muted` on `color.panel` | 6.55:1 | 4.5:1 |
| `color.node.stroke` on `color.canvas` | 7.24:1 | 3:1 |
| `color.focus` on `color.canvas` | 5.59:1 | 3:1 |
| `color.connector` on `color.canvas` | 6.05:1 | 3:1 |
| `color.text.on-accent` on `color.accent` | 6.05:1 | 4.5:1 |
| `color.border` on `color.panel` | 3.13:1 | 3:1 |
| A label a spotlight dims: the node at half opacity over `color.canvas`, so the text is `#888c92` on `#fafaf9` | 3.24:1 | 3:1 for large text |

## License

The themes are dedicated to the public domain with
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)
([decision record 9](../../docs/architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
