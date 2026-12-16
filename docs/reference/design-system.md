---
title: "The design system"
type: reference
area: reference
date: 2026-12-12
summary: "Every control of @lonely-chart/design-system with its props, states and keys, the CSS variables of the tokens, and the commands that write and check them."
---

# The design system

This page lists everything `@lonely-chart/design-system` gives: each control of the studio,
what it takes, the states it shows and the keys it answers, the CSS variables the tokens
become, and the commands that write them. It is complete for 2026-12-12. Why the package is
built this way is in [the design system](../architecture/design-system.md); the tokens and
their contrast are in [the themes](https://github.com/ortisun/lonely-chart/blob/develop/libraries/themes/README.md); every control is shown
in each state and in both themes in the section **Studio controls** of
[the showroom](../guide/player/browse-the-showroom.md#see-the-controls-of-the-studio).

## How to read an entry

A control is a React component. Its props are given in a table; a prop with a default says
it. "React Aria's props" means the props of the React Aria Components part it is built on,
apart from `className`, `style` and `children`, which the control sets itself. A state is a
data attribute on the control's element, set by React Aria Components, and the style sheet
reads it:

| Attribute | When |
|---|---|
| `data-hovered` | A pointer is over the control |
| `data-pressed` | The control is held down by a pointer or a key |
| `data-focused` | The control has the focus |
| `data-focus-visible` | The focus came from the keyboard, so the ring shows |
| `data-disabled` | The control cannot be used |
| `data-selected` | A tool is the current one |

Import the style sheet once, with the controls:

```ts
import { Button, SaveState } from "@lonely-chart/design-system";
import "@lonely-chart/design-system/styles.css";
```

## Controls

### `Button`

A button with a word on it.

| Prop | Type | What it is |
|---|---|---|
| `variant` | `"primary" \| "secondary" \| "quiet"`, `"secondary"` by default | `primary`, the main action of a region, in the accent; `secondary`, with a border; `quiet`, with none until the pointer is over it |
| `children` | `ReactNode` | The word |
| React Aria's props | `ButtonProps` of React Aria Components | `onPress`, `isDisabled`, `type` and the rest |

States: rest, hovered, pressed, focused, disabled. Enter and Space press it.

```tsx
<Button variant="primary" onPress={play}>Play</Button>
```

### `IconButton`

A square button of one icon, 32 pixels, with a tooltip.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its accessible name and the text of its tooltip |
| `icon` | `LucideIcon` | An icon of Lucide, such as `Undo2`, drawn at 16 pixels and hidden from screen readers |
| `keys` | `readonly string[]`, optional | The keys of its shortcut, shown in the tooltip ([`keyLabel`](#keylabel)) |
| React Aria's props | `ButtonProps` | Apart from `aria-label`, which `label` gives |

States: rest, hovered, pressed, focused, disabled.

```tsx
<IconButton label="Undo" icon={Undo2} keys={["Mod", "Z"]} onPress={undo} />
```

### `ToolButton`

A tool of the rail: a toggle, 40 pixels square, with an icon of 20.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its accessible name and its tooltip |
| `icon` | `LucideIcon` | Its icon |
| `keys` | `readonly string[]`, optional | The keys that choose it |
| React Aria's props | `ToggleButtonProps` | `isSelected`, `onChange`, `isDisabled` and the rest |

States: rest, hovered, selected, focused, disabled. A chosen tool has the background
`color.selected`, its icon in `color.accent` and a bar of 4 pixels at its side, so it differs
by shape as well as by color. It sets `aria-pressed`.

```tsx
<ToolButton label="Select" icon={MousePointer2} keys={["V"]} isSelected={tool === "select"} onChange={() => choose("select")} />
```

### `ToolGroup` and `ToolDivider`

A row of tools, as the toolbar of a canvas in Excalidraw or draw.io: React Aria's `Toolbar`,
so the row is one stop of Tab and the arrows go from tool to tool (the WAI-ARIA toolbar
pattern). Inside it, the bar of the tool in use stands under it rather than at its side.
`ToolDivider` is a vertical line, 1 pixel of `color.border`, between two sets of tools.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | The accessible name of the row, such as "Tools" |
| `className` | `string`, optional | A class added to `ds-tools`, for its place |
| `children` | `ReactNode` | Its `ToolButton`s and `ToolDivider`s |

States: Selection in use, Text in use, in the specimens of `packages/design-system/src/specimens.tsx`.

```tsx
<ToolGroup label="Tools">
  <ToolButton label="Selection" icon={MousePointer2} keys={["V"]} isSelected={tool === "select"} onChange={() => choose("select")} />
  <ToolButton label="Text" icon={Type} keys={["T"]} isSelected={tool === "text"} onChange={() => choose("text")} />
  <ToolDivider />
  <ToolButton label="Assets" icon={Shapes} isSelected={drawerOpen} onChange={setDrawerOpen} />
</ToolGroup>
```

### `Tip`

A tooltip on a focusable control of React Aria, its only child. It opens after 600
milliseconds under the pointer, at once when the control takes the focus from the keyboard,
and closes on Escape.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | What it says |
| `keys` | `readonly string[]`, optional | The keys of the control's shortcut |
| `children` | `ReactElement` | The control |

`TooltipBody` is the words of a tooltip alone, which the showroom shows. States: with a key,
label only.

### `MenuButton` and `MenuList`

A button that opens a menu under it, and the list of the menu alone.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | The word on the button and the name of the menu |
| `items` | `readonly MenuEntry[]` | The commands: `{ id, label, keys?, isDisabled?, divider? }`; `divider` draws a line before the command, which starts a group |
| `onAction` | `(id: string) => void`, optional | What runs a command |
| `variant` | `ButtonVariant`, `"quiet"` by default | The look of the button, for `MenuButton` |
| `autoFocus` | `boolean`, `false` by default | For `MenuList`: move the focus to the first command when the list appears, for a list a key opens, such as the list "Connect ... to" of the canvas |

States: closed, open. The arrows move between commands, Enter runs one, Escape closes the
menu, and a letter goes to the next command that starts with it. A command that cannot
apply is disabled in a menu; the palette hides it instead (design 10, decision 13).

```tsx
<MenuButton label="Scene" items={[{ id: "add", label: "Add scene", keys: ["Mod", "Enter"] }]} onAction={run} />
```

### `ContextMenu`

A menu opened at a point rather than under a button, as the right button opens one: the
`MenuList` in a popover anchored to an element of no size at `at`, so the menu starts at the
pointer and turns to stay on screen. It takes the props of `MenuList`, and:

| Prop | Type | What it is |
|---|---|---|
| `at` | `readonly [number, number]` | Where it opens, in pixels from the top left of the nearest positioned element |
| `onClose` | `() => void` | Called when a command, Escape or a press outside closes it |

The focus goes to its first command. A command calls `onClose`, then `onAction`.

```tsx
<ContextMenu label="Transport" at={[320, 140]} items={[{ id: "copy", label: "Copy", keys: ["Mod", "C"] }, { id: "front", label: "Bring to front", divider: true }]} onAction={run} onClose={close} />
```

### `CommandPalette` and `PaletteBody`

The command palette of design 10, decision 13: a combobox in a dialog, over a dimmed page,
whose field keeps the focus while the arrows move through the commands under it
(`packages/design-system/src/palette.tsx`, built on `Autocomplete` and `Menu` of React Aria
Components). The caller finds the commands for the words typed and gives them in the order
to show; the palette only shows and runs them. `PaletteBody` is the box alone, for a page
that shows it in place, as the showroom does, and takes `onClose` in place of `isOpen` and
`onOpenChange`.

| Prop | Type | What it is |
|---|---|---|
| `isOpen` | `boolean` | Whether it is open |
| `onOpenChange` | `(open: boolean) => void` | Called with false by Escape, a press outside and a command run |
| `query` | `string` | The words in its field, placeholder "Search or run a command" |
| `onQueryChange` | `(query: string) => void` | Called as the words change |
| `items` | `readonly PaletteItem[]` | The commands to show: `id`, `label`, `group`, `keys` (as `Keys` takes them) and `reason`, why it cannot run now, or none |
| `onRun` | `(id: string) => void` | Called with the command chosen, after the palette closes |

Over the list, the count says "4 commands", "1 command" or "No command holds these words.";
an empty list says "No command holds these words. Try a verb, such as zoom, group or scene."
A command with a `reason` is shown greyed with the reason under its name, cannot be run, and
is skipped by the arrows. Each row ends with its group and its keys.

```tsx
<CommandPalette isOpen={open} onOpenChange={setOpen} query={query} onQueryChange={setQuery} onRun={run} items={[{ id: "zoom-in", label: "Zoom in", group: "View", keys: ["+"] }, { id: "group", label: "Group", group: "Arrange", keys: ["Mod", "G"], reason: "Select two things or more to group them." }]} />
```

### `ModalDialog` and `DialogBody`

A modal dialog over a veiled page, and the box of a dialog alone.

| Prop | Type | What it is |
|---|---|---|
| `title` | `string` | Its heading, which names the dialog |
| `children` | `ReactNode` | What it says |
| `actions` | `ReactNode` | Its buttons, at the end |
| `isOpen`, `onOpenChange` | `boolean`, `(open: boolean) => void` | Whether it is open, and what closes it, for `ModalDialog` |

The focus stays inside while it is open and goes back to where it was when it closes. Escape
and a press outside close it through `onOpenChange`. It stays inside the window: in a narrow or
a short one its buttons wrap and the dialog scrolls.
Its veil, `.ds-overlay`, stands at layer 10, over every layer of the page it opens on: the
floating tools of the studio's canvas stand at 2. The popovers and tooltips of React Aria
stand higher still, so a menu opened in a dialog shows over it
(`apps/studio/test/layers.test.ts`).

### `Field`

A field of one line of text with its label above it.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its label |
| `description` | `string`, optional | Help under it, read with it |
| `errorMessage` | `string`, optional | The error, shown with an icon in place of the help while `isInvalid` |
| `placeholder` | `string`, optional | What the empty field says, in the muted color, such as the value used when none is written |
| React Aria's props | `TextFieldProps` | `value`, `defaultValue`, `onChange`, `onBlur`, `onKeyDown`, `inputMode`, `isInvalid`, `isDisabled` and the rest |

States: rest, focused, invalid, disabled, empty.

### `ChoiceField`

A choice of one word from a short list, with its label above it: a button that shows the
word chosen and opens the list under it, WAI-ARIA's select-only combobox (React Aria
`Select`). The arrows, Home, End and typing a letter move through the words; Enter or a click
chooses one.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its label, which names the button with the word chosen |
| `items` | `readonly { id: string; label: string }[]` | The words, in order |
| `value` | `string \| null` | The id chosen, or `null` for none |
| `onChange` | `(id: string) => void` | Called with the id chosen |
| `description` | `string`, optional | Help under it |
| `placeholder` | `string`, optional | What the button says with nothing chosen; "Not set" by default |
| `isDisabled` | `boolean`, optional | Whether it can be used |

```tsx
<ChoiceField label="Shape" items={["rectangle", "ellipse"].map((id) => ({ id, label: id }))} value="rectangle" onChange={setShape} />
```

States: rest, not set, focused, disabled. The inspector of the studio uses it for a key whose
type is a choice, such as `shape` and `connector`.

### `ChoiceGroup`

A labeled row of options, one chosen at a time, each a picture, a short word or a swatch of
color, as a row of the style panel of Excalidraw (React Aria `ToggleButtonGroup`, WAI-ARIA
radio group). It is one stop of Tab; the arrows go between its options, and Space or a click
chooses one. Each option is named for a screen reader and in a tooltip.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its label, above the row, which names the group; also `data-choice` of the row |
| `options` | `readonly ChoiceOption[]` | `{ value, label, icon?, text?, swatch? }`: its value, its name, and what its button shows; a `swatch` is any CSS color, `none` a swatch crossed out |
| `value` | `string \| null` | The value chosen; `null` presses none, for things selected that differ |
| `onChange` | `(value: string) => void` | Called with the value chosen; not called when the option pressed is pressed again |
| `hideLabel` | `boolean`, optional | Keeps the label for a screen reader only |

```tsx
<ChoiceGroup label="Stroke style" value="dashed" onChange={setLine} options={[
  { value: "solid", label: "Solid", icon: Minus },
  { value: "dashed", label: "Dashed", icon: Ellipsis },
]} />
```

States: one chosen, none chosen, hovered, focused.

### `QuickChoice` and `ColorChoice`

A `ChoiceGroup` of the options used most and a button **More** after them, which opens every
option in a popover beside it, as the arrowheads of Excalidraw. When the value
is not one of the row, the button shows it, pressed, and its name says "<moreLabel>:
<option>". A choice in the popover closes it.

| Prop | Type | What it is |
|---|---|---|
| The props of `ChoiceGroup` | | The quick options are `options` |
| `more` | `readonly ChoiceOption[]` | Every option, offered in the popover |
| `moreLabel` | `string` | The name of the button and of its popover, such as "More arrowheads for the end" |
| `moreIcon` | a Lucide icon | What the button shows when the value is in the row |
| `extra` | `(close) => ReactNode`, optional | What the popover holds under the options |

`ColorChoice` is the color picker of Excalidraw. Its row holds the quick swatches, then a
swatch of the color chosen, named "<label> color: <name>", which opens a dialog with the
colors the document uses (`used`), the grid **Colors**, the row **Shades** of the hue chosen
and the field **Hex code**. In the dialog a letter of `COLOR_KEYS` (`q` to `t`, `a` to `g`,
`z` to `b`) takes the color of the grid at its place, and `1` to `5` a shade; a choice leaves
the dialog open.

| Prop | Type | What it is |
|---|---|---|
| `label`, `value`, `options` | as `ChoiceGroup` | The quick swatches are `options` |
| `more` | `readonly (ChoiceOption \| ColorFamily)[]` | The grid; a `ColorFamily` is `{ option, shades }`, its five shades lightest first |
| `onChange` | `(value: string) => void` | A value of the options, or a hex code such as `#1f6feb` |
| `custom` | `string \| null`, optional | The hex code written, shown on the button and in the field |
| `used` | `readonly string[]`, optional | Hex codes the document uses, at most five shown |

`familyHolding(families, value)` finds the family of a swatch or of one of its shades, and
`isHexColor` checks a `#` and three or six digits.

```tsx
<ColorChoice label="Stroke" value="deep-blue" options={quick} more={[{ option: blue, shades: blues }, gray]} used={["#1f6feb"]} onChange={setStroke} />
```

### `ValueSlider`

A labeled slider of a number, as the opacity of Excalidraw's style panel: the value follows
the thumb and is taken once, at the release or at each key, so a drag is one change and one
step of undo. A `value` of null places the thumb at `max` and says "Mixed". The keys are
those of a slider of WAI-ARIA: the arrows, Page Up and Page Down, Home and End.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its name, over the track |
| `value` | `number \| null` | The value, or null when the things it stands for differ |
| `min`, `max`, `step` | `number`, optional | 0, 100 and 1 when absent |
| `unit` | `string`, optional | What follows the number |
| `onChange` | `(value: number) => void` | Takes the value at the end of a change |

States: a value, values that differ, focused.

```tsx
<ValueSlider label="Opacity" value={40} min={0} max={100} step={10} onChange={setOpacity} />
```

### `PopoverButton`

An icon button that opens a panel of controls beside it, such as the main menu of the studio:
a dialog, not a list of commands, which is a menu's. Escape and a press outside close it, and
the focus goes back to the button.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | The name of the button and of its panel |
| `icon` | a Lucide icon | What the button shows |
| `keys` | `readonly string[]`, optional | The keys in its tooltip |
| `placement` | `"bottom start"` or `"right top"` | Where the panel opens; under the button by default |
| `panelClassName` | `string`, optional | The class of the panel, for its width |
| `children` | `ReactNode` or `(close) => ReactNode` | What the panel holds |

```tsx
<PopoverButton label="Main menu" icon={Menu}>{(close) => <a href="/" onClick={close}>Home</a>}</PopoverButton>
```

### `SaveState`

Where the document stands against the file on disk.

| Prop | Type | What it is |
|---|---|---|
| `status` | `"saved" \| "saving" \| "not-saved"` | The words "Saved", "Saving" or "Not saved", each with its icon |
| `onRetry` | `() => void`, optional | What **Retry** runs; the button shows only when a save failed |

The words are a live region (`role="status"`), so a change is announced when the reader is
free. The icon of "Saving" turns once a second, and not at all with reduced motion.
`saveWords(status)` gives the words.

### `ProblemCount`

The errors and the warnings of the document, as a button.

| Prop | Type | What it is |
|---|---|---|
| `errors`, `warnings` | `number` | The counts |
| `onPress` | `() => void`, optional | What pressing it does: the studio opens the list of problems |

It shows each kind by its icon and its number, and "No problems" with a check when there is
none. Its accessible name and its tooltip say it in full: `problemsLabel(2, 1)` is
`"2 errors, 1 warning"`. States: none, warnings, errors, hovered.

### `Splitter`

The divider between two regions, a window splitter of the WAI-ARIA Authoring Practices.

| Prop | Type | What it is |
|---|---|---|
| `label` | `string` | Its name, such as "Resize the inspector" |
| `orientation` | `"vertical" \| "horizontal"` | A vertical splitter stands between regions side by side |
| `pane` | `"start" \| "end"` | Whether the region it resizes comes before it or after it |
| `value`, `min`, `max` | `number` | The size of that region in pixels, and its limits |
| `step` | `number`, 8 by default | The pixels of one press of an arrow |
| `folded` | `boolean`, `false` by default | Whether the region is folded |
| `controls` | `string`, optional | The identifier of the region, for `aria-controls` |
| `onChange`, `onFoldChange` | `(value: number) => void`, `(folded: boolean) => void` | What it changes |

| Key | What it does |
|---|---|
| An arrow along it | Moves the divider by `step`, which grows or shrinks the region by its side |
| Shift with an arrow | Moves it by four steps |
| Home, End | Gives the region its `min`, its `max` |
| Enter | Folds the region, or unfolds it |

A drag of the pointer moves it too. It is a `separator` with `aria-valuenow`, `aria-valuemin`,
`aria-valuemax` and `aria-valuetext`, which says "Folded" or "296 pixels". States: rest,
hovered, focused. `sizeAfterKey(key, shift, props)` gives the size a key gives, or `null`:
`sizeAfterKey("ArrowLeft", false, { orientation: "vertical", pane: "end", value: 288, min: 240, max: 400 })`
is `296`.

### `Banner`

A line across a region that says what holds it back.

| Prop | Type | What it is |
|---|---|---|
| `tone` | `"info" \| "warning" \| "danger"` | Its icon and its color; a danger is an alert, read at once, and the others a status |
| `children` | `ReactNode` | The message |
| `action` | `ReactNode`, optional | One action, such as "Go to line 12" |

### `Keys` and `keyLabel`

The keys of a shortcut, in the names of the person's system. `Mod` is Cmd on a Mac and Ctrl
elsewhere; the shell gives the system through `PlatformContext`, which is `"other"` by default.

| Call | Gives |
|---|---|
| `keyLabel(["Mod", "K"], "other")` | `"Ctrl+K"` |
| `keyLabel(["Mod", "Shift", "Z"], "mac")` | `"⌘⇧Z"` |

## Run under a strict policy

React Aria inserts a `<style>` element for what can be pressed, with the rule
`[data-react-aria-pressable] { touch-action: pan-x pan-y pinch-zoom; }` in an anonymous layer,
so a touch scrolls instead of starting a press. A page whose content security policy has no
`'unsafe-inline'` in `style-src`, such as [the studio's](studio.md#the-policy-of-the-page),
blocks that element. The design system's `styles.css` carries the same rule, and such a page
names React Aria's element in its head so React Aria finds it and inserts nothing:

```html
<meta id="react-aria-pressable-style" />
```

| | |
|---|---|
| **Export** | `PRESSABLE_STYLE_ID`, the string `"react-aria-pressable-style"` |
| **Limits** | React Aria inserts a second style, `overscroll-behavior: contain`, only while a dialog is open on Safari of an iPhone or an iPad; under the studio's policy that one is blocked, and a scroll there can reach the page behind the dialog |
| **Since** | 2026-12-12 |

`packages/design-system/test/controls.test.tsx` renders a button and checks that React Aria
inserts the rule `styles.css` carries under that id, and inserts nothing when the page names
it, so an update of React Aria that changes either fails the test.

## The tokens as CSS variables

Every token of `libraries/themes/` is a CSS variable named by its path, `--lc-` and the path
with a dash for each dot. The style sheet of the controls reads only these, and a test refuses
a raw color, size or duration in it and a variable that no token gives.

| Token | Variable | Light | Dark |
|---|---|---|---|
| `color.accent` | `--lc-color-accent` | `#1d5bd1` | `#82aaf5` |
| `color.selection` | `--lc-color-selection` | `#1d5bd1` | `#82aaf5` |
| `color.status.danger` | `--lc-color-status-danger` | `#b42318` | `#ff8f85` |
| `font.family.hand` | `--lc-font-family-hand` | `"Chalkboard SE", "Comic Sans MS", "Segoe Print", "Comic Neue", cursive` | the same |
| `font.size.sm` | `--lc-font-size-sm` | `14px` | `14px` |
| `space.2` | `--lc-space-2` | `8px` | `8px` |
| `shadow.floating` | `--lc-shadow-floating` | `0px 4px 16px 0px #1b22302e` | `0px 0px 0px 0px #00000000` |
| `motion.easing.standard` | `--lc-motion-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` | the same |

The table shows a few of the 72 tokens of each theme, `size.drawer` the latest, the width of the asset drawer; `packages/design-system/src/tokens.css`
holds all of them. The light theme applies on the root and inside `.lc-light`; the dark one
inside `.lc-dark`, and on the root when the system asks for a dark appearance and no class
forces the light one.

| Function | What it gives |
|---|---|
| `variableOf(path)` | The variable of a token: `variableOf("color.text.default")` is `"--lc-color-text-default"` |
| `cssValue(value, type)` | The CSS value of a token by its type. Throws for a value that does not have the shape of its type, such as "A dimension needs a number and a unit, and it has \"14px\"." |
| `declarations(tokens)` | Every token of a theme as a pair of a variable and a value |
| `cssOfThemes(light, dark)` | The style sheet of both themes. Throws "The light and dark themes must have the same tokens, in the same order." |

## Commands

| Command | What it does |
|---|---|
| `pnpm tokens` | Writes `packages/design-system/src/tokens.css` from the tokens. Run it after changing a token |
| `pnpm tokens:check` | Fails when `tokens.css` differs from the tokens; `make check` runs it |

```text
$ pnpm tokens
Wrote packages/design-system/src/tokens.css.
```

## The specimens

`@lonely-chart/design-system/specimens` gives `SPECIMENS`, every control in each of its
states, and `renderSpecimens()`, the same rendered to static markup, which the showroom shows.
A state that only a pointer or the keyboard brings is shown by the data attribute React Aria
would set, added by `force(html, forced)`. A test refuses a control the package exports with
no specimen; `Keys`, `MenuList`, `DialogBody` and `TooltipBody` are shown inside other
controls.

## Limits

*   The controls of the palette and the storyboard enter with their build steps of [design 10](../architecture/designs/10-the-studio.md#4-build-steps); this
    package holds the controls they are made of.
*   Nothing here runs in the player: the player, the runtime, the renderer and the compiler's
    package neither depend on React nor import this package, and a test refuses it.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | The token `font.family.hand`, the handwriting of a canvas. |
| 2026-12-15 | `ModalDialog` stays inside a narrow or a short window and scrolls; its last button stood outside it before ([the note](../verification/2026-12-15-out-of-the-studio.md)). |
| 2026-12-15 | `ColorChoice` is the color picker of Excalidraw, with `ColorFamily`, `COLOR_KEYS` and `familyHolding`; `ValueSlider` ([the note](../verification/2026-12-15-the-color-picker-of-the-style-panel.md)). |
| 2026-12-14 | `CommandPalette` and `PaletteBody`, the command palette of the studio ([the note](../verification/2026-12-14-finding-the-way.md)). |
| 2026-12-14 | `ContextMenu`, and `divider` on a command of a menu, for the menu of the right button of the studio ([the note](../verification/2026-12-14-making-from-what-is-selected.md)). |
| 2026-12-14 | `ChoiceGroup`, `QuickChoice`, `ColorChoice` and `PopoverButton`, for the style panel and the main menu of the studio ([the note](../verification/2026-12-14-the-style-panel-and-the-main-menu.md)). |
| 2026-12-14 | `ModalDialog`: its veil stands over the floating tools of the canvas, which stood over every dialog before. |
| 2026-12-13 | `ToolGroup` and `ToolDivider`: the row of tools over the canvas of the studio. |
| 2026-12-12 | 72 tokens: `size.drawer`, 300 pixels, the width of the asset drawer. |
| 2026-12-12 | `ChoiceField`, and the `placeholder` of `Field`, for the inspector ([the note](../verification/2026-12-12-the-inspector.md)). |
| 2026-12-12 | `autoFocus` of `MenuList`, for the list of A. |
| 2026-12-12 | The link to the themes goes to the repository, since the themes are outside the documents. |
| 2026-12-12 | Run under a strict policy: React Aria's rule for what can be pressed, carried in `styles.css`, and `PRESSABLE_STYLE_ID`. |
| 2026-12-12 | The package, with its eleven controls, the tokens as CSS variables and the specimens of the showroom ([design 10](../architecture/designs/10-the-studio.md), build step 4). |
