---
title: "The player"
type: reference
area: reference
date: 2026-12-11
summary: "Every address, control, key and message of the player, and every public function of the runtime, the SVG renderer and the player packages."
---

# The player

This page lists everything a viewer and a developer can rely on in the player: the address
it reads, its controls, its keys and its messages, then the public functions of the three
packages that make it, `@lonely-chart/visual-runtime`, `@lonely-chart/renderer-svg` and
`@lonely-chart/player`. The list is complete for the player of 2026-12-11. How to use the
player is in [Play a story](../guide/player/play-a-story.md), and why it is built this way
is in [the runtime and the player](../architecture/runtime-and-player.md).

## How to read an entry

A table gives the item, what it does and its limits. A function is given with its signature
in TypeScript, then what it returns and an example that a test runs.

## The page

### The address

| | |
|---|---|
| **Syntax** | `http://127.0.0.1:5173/?plan=<address of a plan>` |
| **Default** | No `?plan=`: the empty state, with **Open a plan** |
| **Limits** | The plan is fetched from the same origin: the page's content security policy allows no other connection |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)) |

`pnpm player` starts the development server on `127.0.0.1:5173`. The server gives a plan of
the repository at `/plans/<path from the root>`, such as
`/plans/examples/golden/osi-model/document.plan.json`. It gives only a regular file whose
name ends in `.plan.json` and whose real path, once links are resolved, lies inside the
repository. Any other path answers 404.

### The controls

| Control | Effect | Shortcut |
|---|---|---|
| **Play** / **Pause** | Starts or stops the clock. **Play** does nothing at the end of a story or of a scene that ends in a choice | Space, K |
| **Previous** | To the start of the scene when more than 600 milliseconds have played, otherwise to the scene before | Left arrow, J |
| **Next** | To the start of the next scene, or to the end of the scene when it ends in a choice or the story | Right arrow, L |
| **Restart** | To the start of the first scene | Home |
| Time slider | Sets the time in the scene, in steps of 10 milliseconds, and pauses | None |
| **Reduce motion** | Plays the reduced form of every step. Starts checked when the system asks for reduced motion | None |
| List of scenes | Goes to a scene by the shortest way along `next` from the first scene; the current scene is marked | None |
| Choice buttons | Shown at the end of a scene with choices; each goes to its scene and moves the focus to **Play** | None |

A key does nothing while the focus is in a field, or with Alt, Control or Command held. Space
on a focused button presses that button.

### The outline

| Part | What it holds |
|---|---|
| Title | The title of the scene, announced by a screen reader when it changes (`aria-live="polite"`) |
| **Shown** | The title of every entity, relation and annotation present on the canvas, dimmed ones included |
| **In this scene** | One sentence for each step that has started, in the order of the scene |

Each kind of step has its sentence: "Shows …", "Hides …", "Points at …" for a spotlight,
"Fades …", "Moves …", "Zooms to …" or "Shows the whole view.", "<entity> becomes <state>.",
"Sets <signal> to <value>." and "Changes to the view <view>." An entity is named by its
title, a relation as "<source> <label> <target>", such as "TCP/IP transport layer covers
Transport", and an annotation by its text.

### The messages

| When | Title | Text |
|---|---|---|
| No `?plan=` | Open a plan to play it | A plan is the file that `lonely-chart build <document>` writes beside a document, named `<name>.plan.json`. |
| The plan takes more than 300 milliseconds to arrive | Loading the plan… | None |
| The server refuses the address | This plan cannot be played | The plan at <address> could not be loaded: the server answered <status>. |
| The plan has another form | This plan cannot be played | This plan has the form <n>, and this player reads the form 0. Build the document again with the same version of lonely-chart as the player. |
| The plan has no story | This plan cannot be played | This plan has no story to play. Add a story with a scene to the document. |
| The file is not JSON | This plan cannot be played | The message of the browser's JSON reader |

## `@lonely-chart/visual-runtime`

The runtime computes what the canvas shows at a position of a story. It has no clock and no
DOM: every function is pure, so the same position always gives the same frame.

| Item | Signature | What it gives |
|---|---|---|
| `PlanIndex` | `new PlanIndex(plan: Plan)` | The plan with its lookups: `view`, `appearance`, `entity`, `relation`, `component`, `story`, `scene`, `size`, `keysOf`, `resolve`, `stateText`, `initialState`. Throws `PlanVersionError` when `plan.plan` is not `PLAN_VERSION` |
| `PLAN_VERSION` | `0` | The form of plan this runtime reads |
| `PlanVersionError` | `class extends Error` | The error of a plan of another form, with `version` |
| `Position` | `{ story: string; path: readonly string[]; timeMs: number }` | A place in a story: the scenes taken from the first, and the time in the last |
| `stateAt` | `(index, position, options?) => WorldState` | What is true of the world at the position: shown keys, opacity, places, states of components, emphasis, camera |
| `frameAt` | `(index, position, options?) => Frame` | The drawing at the position: the camera, the background and one `NodeFrame` per visible node, in order |
| `compose` | `(index, state) => Frame` | The drawing of a state |
| `outlineAt` | `(index, position, options?) => Outline` | `{ scene, shown, changes }`: the text of the outline |
| `pathTo` | `(story, sceneId) => string[] \| undefined` | The shortest path along `next` from the first scene |
| `onlyNext` | `(scene) => string \| undefined` | The scene that follows when the scene offers no choice |
| `sceneTitle` | `(scene) => string` | The identifier of a scene in words: `down-the-sender` gives "Down the sender" |
| `ease` | `(easing, progress) => number` | The eased progress of a CSS cubic Bézier curve |
| `SPOTLIGHT_DIM` | `0.5` | The opacity of what a spotlight does not name |
| `DEFAULT_SIZE` | `[200, 80]` | The size of an appearance that names none |
| `DEFAULT_VIEW_SIZE` | `[1920, 1080]` | The size of a view that names none |

`options` is `{ reducedMotion?: boolean }`. The runtime test
(`packages/visual-runtime/test/runtime.test.ts`) checks, among others, that a layer of the OSI
Model is halfway between its two places in the middle of the morph of "Two hosts", which
lasts 1.2 seconds:

```ts
const osi = new PlanIndex(plan);
const position = { story: "main", path: ["seven-layers", "two-hosts"], timeMs: 600 };
const application = frameAt(osi, position).nodes.find((node) => node.key === "application");
// From x = 760 in the column of seven layers to x = 160 in the sender's stack.
expect(application?.x).toBeCloseTo((760 + 160) / 2, 6);
```

## `@lonely-chart/renderer-svg`

| Item | Signature | What it does |
|---|---|---|
| `createRenderer` | `(svg: SVGSVGElement, theme: Theme) => Renderer` | Draws frames into the element |
| `Renderer.render` | `(frame: Frame) => void` | Draws a frame. A node keeps its element from frame to frame and moves by one `transform`; a node that left the frame is removed |
| `Renderer.setViewport` | `(width: number, height: number) => void` | The size of the element in pixels, for culling and the size of labels |
| `Renderer.drawn` | `number` | How many nodes the last frame drew |
| `Renderer.dispose` | `() => void` | Removes what the renderer added |
| `themeFromTokens` | `(tokens: unknown) => Theme` | The theme read from a file of design tokens, such as `libraries/themes/light/tokens.json` |
| `SMALLEST_LABEL_PIXELS` | `6` | A label whose letters would be smaller on the screen is not drawn |

Text is written with `textContent`, never as markup: a label `<img src=x onerror=alert(1)>`
is drawn as those characters, as the renderer test checks. A node wholly outside the camera
is not drawn.

## `@lonely-chart/player`

| Item | Signature | What it does |
|---|---|---|
| `Player` | `new Player(root, plan, theme, { reducedMotion })` | Builds the page in `root` and draws the start of the first story |
| `play`, `pause`, `toggle` | `() => void` | Start and stop the one clock, driven by `requestAnimationFrame` |
| `next`, `previous`, `restart` | `() => void` | As the controls of the same name |
| `seek` | `(timeMs: number) => void` | Sets the time, held between 0 and the duration of the scene |
| `jump` | `(sceneId: string) => void` | Goes to a scene by `pathTo` |
| `choose` | `(sceneId: string) => void` | Takes a choice: adds the scene to the path |
| `setReducedMotion` | `(on: boolean) => void` | Changes the motion |
| `current` | `PlayerState` | `{ story, path, timeMs, playing, reducedMotion }` |
| `dispose` | `() => void` | Stops the clock and removes every listener |

The page exposes its player as `window.lonelyChart` for tests in a browser. It is not an
interface and may change.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the player of milestone 1 ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
