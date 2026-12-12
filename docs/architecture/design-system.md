---
title: "The design system"
type: concept
area: architecture
date: 2026-12-12
summary: "How the studio's controls are made: tokens become CSS variables, React Aria gives behavior and states, and the showroom shows each state in both themes."
---

# The design system

The studio is made of a few kinds of control used many times: buttons, tools, tooltips,
menus, dialogs, fields, the save state, the count of problems, splitters and banners. The
design system, `packages/design-system`, holds them once, so every region of the studio looks
and behaves the same and a theme changes all of them together. This page explains how it is
built and why. The controls and their props are listed in
[the design system](../reference/design-system.md) reference, and the decisions are those of
[design 10](designs/10-the-studio.md), decisions 1, 9 and 10.

## The idea

A control takes its look from tokens and its behavior from React Aria Components, and writes
neither by hand. For example, the main button "Play" is a `Button` of React Aria with the
class `ds-button` and `data-variant="primary"`. React Aria sets `data-hovered` while the
pointer is over it; the style sheet gives `.ds-button[data-variant="primary"][data-hovered]`
the background `var(--lc-color-accent-hover)`; and that variable is the token
`color.accent-hover`, `#184db3` in the light theme and `#a1bff7` in the dark one. A change of
theme changes the variable and nothing else.

## The parts

```mermaid
flowchart LR
    tokens["libraries/themes/<br/>tokens.json, light and dark"]
    css["tokens.css<br/>a CSS variable a token"]
    styles["styles.css<br/>reads only the variables"]
    aria["React Aria Components<br/>behavior, focus, states"]
    controls["the controls<br/>Button, ToolButton, Splitter, ..."]
    studio["the studio<br/>apps/studio, later"]
    specimens["specimens.tsx<br/>each control in each state"]
    showroom["the showroom<br/>static markup, both themes"]
    tokens -->|"pnpm tokens"| css
    css --> styles
    aria -->|"data attributes"| controls
    styles --> controls
    controls --> studio
    controls --> specimens
    specimens -->|"rendered when it is built"| showroom
    styles --> showroom
```

The tokens are the one source of every color, size, space, radius, shadow and duration.
`pnpm tokens` writes them as CSS variables into `tokens.css`; the style sheet of the controls
reads those variables; React Aria marks each state on the element; the controls go into the
studio, and their specimens into the showroom.

## The rules

*   **Every value is a token.** The style sheet writes no color, size or duration of its own,
    and a test refuses one, and refuses a variable that no token gives. A theme then changes
    the studio without a change to a control, which the visual design rules ask for.
*   **The variables are generated and checked.** `tokens.css` is written from the tokens, and
    `make check` fails when it differs from them, as it does for the generated types of the
    contracts. A token is changed in one place.
*   **A state is a data attribute.** React Aria sets `data-hovered`, `data-pressed`,
    `data-focus-visible`, `data-disabled` and `data-selected`, and the style sheet reads those.
    The pointer, the keyboard and the screen reader then see the same state, and the focus
    ring shows only when the focus came from the keyboard.
*   **Meaning never rests on color alone.** A chosen tool has a bar at its side as well as the
    accent; an error and a warning differ by their icons; the save state has a word and an
    icon for each status (WCAG 1.4.1). Red, amber and green are kept for diagnostics and the
    save state.
*   **One control React Aria lacks is written here.** The splitter follows the window splitter
    of the WAI-ARIA Authoring Practices: a `separator` with its value, the arrows, Home, End
    and Enter, and a drag.
*   **It runs under a policy with no inline style.** React Aria would insert one `<style>`
    element, for what can be pressed; the style sheet carries its rule, and a page such as
    the studio's names its element so React Aria inserts nothing. A test checks the rule and
    the name against React Aria, so an update that changes them fails
    ([Design system](../reference/design-system.md#run-under-a-strict-policy)).
*   **The player never loads it.** The player, the runtime, the renderer and the compiler's
    package neither depend on React nor import the design system, and a test refuses it
    ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)).
    The player stays small enough for the offline file.
*   **The showroom shows markup, not React.** The specimens are rendered to static markup in
    Node when the showroom is built, through Vite, and the page carries that markup and the
    style sheet. A state that a pointer or the keyboard brings is shown by the attribute React
    Aria would set. The showroom thus shows every state at once, in both themes side by side,
    and still loads no React.

## The class names

The controls use classes that begin with `ds-`, and the player's own begin with `lc-`, so the
two never meet on one page such as the showroom. The variables of the tokens begin with
`--lc-` and the path of the token, `--lc-color-accent`, apart from the player's shorter ones,
such as `--lc-accent`, which it sets from the same tokens.

## What it is not

*   **Not the studio.** It holds the controls; the shell, its regions and its keys come with
    build step 5 of design 10.
*   **Not a library of every control.** A control enters when the studio needs it. The
    command palette, the inspector's fields of numbers and colors, and the storyboard's cards
    enter with their own build steps.
*   **Not a second set of tokens.** It reads the themes of the player, and adds no value of
    its own.

## The records behind it

*   [Design 10](designs/10-the-studio.md): decision 1 (React with React Aria Components),
    decision 9 (the look) and decision 10 (the tokens of selection, spotlight, guide, divider
    and status), and build step 4.
*   [Decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md):
    the studio is a React shell over a plain TypeScript core.
*   [Design 2](designs/02-the-studio-and-the-player.md), build step 3, which this step builds.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | It runs under a policy with no inline style: React Aria's rule for what can be pressed is in the style sheet ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | The design system is built: tokens as CSS variables, eleven controls on React Aria Components, and their specimens in the showroom. |
