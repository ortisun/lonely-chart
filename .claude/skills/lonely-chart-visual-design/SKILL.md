---
name: lonely-chart-visual-design
description: The visual design rules of lonely-chart for the studio, the player, themes, design tokens, components, diagrams, charts, icons, images of the asset bank and motion. Use when creating or changing anything a person sees, a theme or a token, a component of libraries/components, a diagram in a story or a page, a chart, an asset, or an animation or transition. Triggers on "design", "theme", "token", "color", "palette", "typography", "layout", "icon", "diagram style", "chart", "animation", "motion", "dark mode".
---

# Visual design for lonely-chart

lonely-chart exists to make complex things clear, so its visuals are judged by one question:
does this help a person understand? This skill gives the rules that experts in typography,
information design, accessibility and motion would apply here. The decisions already taken
are in design 2 (`docs/architecture/designs/02-the-studio-and-the-player.md`), decisions 7
to 9. Read them first.

## Tokens and themes

*   **Everything visual is a token.** Color, type, spacing, radius, stroke, elevation,
    motion durations and easings, and diagram styles. A component never uses a raw value
    (design 2, decision 9).
*   **Three tiers.** Primitive tokens hold values (`blue-600`). Semantic tokens say a role
    (`color.text.muted`, `color.border.focus`, `color.status.danger`). Component tokens are
    rare and point at semantic ones. A theme changes semantic values. A component reads only
    semantic or component tokens, so a new theme needs no change to a component.
*   **One file format.** Store tokens in the format of the W3C Design Tokens Community Group
    (`$value`, `$type`, `$description`), so tools can read them, and version each theme as a
    library.
*   **Light is the default.** Images of the documents are captured in the light theme
    (`docs/contributing/documentation-standard.md`). Dark is a theme of its own, not an
    inversion: lower the saturation of accents, show elevation with lighter surfaces rather
    than shadows, and check every contrast again.

## Color

*   **Contrast is measured, not judged by eye** (WCAG 2.2). Text needs 4.5:1 against its
    background, and 3:1 when it is large (24 px, or 18.66 px bold). Lines, shapes and icons
    that a person needs to understand a diagram, and the borders of controls, need 3:1
    against what is next to them (success criterion 1.4.11). Use the `antislop-human`
    contrast checker or a calculator, and record the pair you tested.
*   **Never color alone** (success criterion 1.4.1). A category, a state or a series also
    differs by a label, a shape, a pattern or a position. Up and down candles in a market
    story differ by fill (solid and hollow) as well as by hue.
*   **Categorical palettes are safe for color-vision deficiency.** Start from the Okabe and
    Ito palette (eight colors) or test a palette with a simulator. More than six to eight
    categories at once cannot be told apart: label directly instead.
*   **Status colors are reserved.** Red, amber and green mean danger, warning and success in
    the studio and the player. A diagram category never takes them.
*   **Build ramps in OKLCH** (CSS Color 4), where equal steps of lightness look equal, so a
    ramp of tints keeps its order of contrast in every hue.

## Type

*   **Two families at most**: one for interface and text, one monospaced for code and LCL.
    Mathematics uses a math font through its renderer.
*   **A modular scale** for sizes (a ratio near 1.2 for the dense studio, larger for a
    presentation), body text of 16 px at least on the web, line height near 1.5 for body
    and tighter for headings.
*   **45 to 75 characters a line** for reading text (Bringhurst, *The Elements of Typographic
    Style*). Documentation mode and the outline of a story respect it.
*   **Tabular figures** in tables, prices and timers, so digits align and do not jump while
    they change.
*   **Projected text is large.** A scene is read from across a room. Text on a canvas is
    checked at presentation size, and a story template sets a floor near 24 points.

## Layout and hierarchy

*   **Spacing on a 4 px base**, with an 8 px rhythm for most gaps, all from spacing tokens.
*   **Group by proximity and by common region** (Gestalt principles). Related things sit
    closer to each other than to anything else. A box around a group is used only when space
    alone does not show it.
*   **One focal point a scene.** Size, contrast, weight and position say what matters. The
    spotlight action exists for this. If everything is emphasized, nothing is.
*   **Remove what does not explain** (Tufte, *The Visual Display of Quantitative
    Information*: data-ink; Mayer: coherence). Decoration, 3D effects, gradients without
    meaning and background images that compete with content are removed.
*   **Layer and separate** (Tufte, *Envisioning Information*). Grids, guides and context sit
    in light, thin strokes behind the content, so the content reads first.

## Diagrams

*   **Respect the notation.** A C4 diagram has its legend and element kinds, BPMN keeps its
    standard shapes, a sequence diagram keeps time going down. People who know the notation
    must not be misled.
*   **One direction of flow** a diagram, left to right or top to bottom, with orthogonal or
    straight connectors, as few crossings as the layout allows, and labels next to the line
    they name.
*   **Label directly**, and add a key only for what a label cannot carry. Every color and
    shape that encodes meaning appears in the key.
*   **The same entity looks the same** in every view that shows it, apart from what the view
    adds. A morph relies on this: a reader follows a thing because its look persists.

## Charts

Follow the `dataviz` skill. In short: bars start at zero, no 3D, no dual axes without a
stated reason, the unit and the period on every axis, and a source under every chart whose
data came from somewhere. A chart in a market story shows only data a viewer could have seen
at that moment of the replay.

## Icons and images

*   **One icon set**, one grid (24 px), one stroke width, one corner style. An icon whose
    meaning is not universal has a visible label or a tooltip and an accessible name.
*   **Every asset has a manifest entry with its license**, allowed by decision record 9, and
    an SVG is sanitized before it enters the bank (no script, no external reference).
*   **Images carry a text alternative** written for what the image shows in the story, not
    for its file name.

## Motion

*   **Motion explains or it goes** (Material Design, motion principles: informative, focused,
    expressive). It shows where something came from, what changed, or what belongs together.
*   **Durations by distance and role.** Interface feedback takes 100 to 300 ms. Explanatory
    motion in a story is slower and timed by the author, and the player lets the viewer
    pause, seek and change the speed.
*   **Easing by direction.** Ease-out for what enters, ease-in for what leaves, ease-in-out
    for what moves on screen. Linear only for continuous things such as a clock or a flow.
*   **Keep object constancy and stage the change** (Heer and Robertson, "Animated Transitions
    in Statistical Data Graphics", 2007). Move one group at a time, keep identity while it
    moves, and let a viewer predict where each thing ends.
*   **Every transition has a reduced form** (design 2, decision 7; WCAG 2.3.3), used when
    the system asks for reduced motion. Nothing flashes more than three times a second (WCAG
    2.3.1).

## Before you finish

*   No raw value in a component: every color, size, space and duration is a token.
*   Every text and every meaningful line or shape passes its contrast ratio, checked.
*   Meaning never rests on color alone.
*   The light theme is the default capture, and the dark theme was checked too.
*   Each scene has one focal point, and nothing on it is decoration only.
*   Each transition has its reduced form.
*   Each new asset has its license in its manifest.

## Related skills

`frontend-design` and `antislop:antislop-ui` for building the interface,
`antislop:antislop-human` for contrast and states, `dataviz` for charts,
`design:design-critique` and `design:accessibility-review` for a review,
`lonely-chart-ux-patterns` for behavior.

## Sources

*   Bringhurst. *The Elements of Typographic Style*, 4th edition, 2012.
*   Heer, Robertson. "Animated Transitions in Statistical Data Graphics", *IEEE Transactions
    on Visualization and Computer Graphics*, 2007.
*   Google. Material Design 3, motion and color guidance, m3.material.io.
*   Mayer. *Multimedia Learning*, 3rd edition, 2020.
*   Okabe, Ito. "Color Universal Design", 2008, jfly.uni-koeln.de/color.
*   Tufte. *The Visual Display of Quantitative Information*, 2nd edition, 2001, and
    *Envisioning Information*, 1990.
*   W3C. Web Content Accessibility Guidelines 2.2, 2023. CSS Color Module Level 4. Design
    Tokens Community Group format.
*   Wathan, Schoger. *Refactoring UI*, 2018.
